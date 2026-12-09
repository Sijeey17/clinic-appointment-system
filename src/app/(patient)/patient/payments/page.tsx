
import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { processDemoPayment } from "./actions";

export default function PatientPaymentsPage({
    searchParams,
}: {
    searchParams: Promise<{
        success?: string;
        error?: string;
    }>;
}) {
    return (
        <Suspense
            fallback={
                <div className="p-8 text-sm text-slate-500">
                    Loading payments...
                </div>
            }
        >
            <PatientPaymentsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function PatientPaymentsContent({
    searchParams,
}: {
    searchParams: Promise<{
        success?: string;
        error?: string;
    }>;
}) {
    await connection();

    const { user } = await requireRole("patient");
    const supabase = await createClient();
    const params = await searchParams;

    // Fetch patient's appointments
    const { data: appointments, error: appointmentError } =
        await supabase
            .from("appointments")
            .select(`
                id,
                doctor_id,
                appointment_date,
                start_time,
                status,
                created_at
            `)
            .eq("patient_id", user.id)
            .order("appointment_date", { ascending: false });

    if (appointmentError) {
        console.error("PAYMENTS APPOINTMENT ERROR:", appointmentError);
    }

    const appointmentList = appointments ?? [];
    const appointmentIds = appointmentList.map((item) => item.id);
    const doctorIds = [
        ...new Set(appointmentList.map((item) => item.doctor_id)),
    ];

    // Fetch doctors and consultation fees
    const { data: doctors, error: doctorError } = doctorIds.length
        ? await supabase
            .from("doctors")
            .select("id, full_name, specialty, consultation_fee")
            .in("id", doctorIds)
        : { data: [], error: null };

    if (doctorError) {
        console.error("PAYMENTS DOCTOR ERROR:", doctorError);
    }

    // Fetch existing payment records
    const { data: payments, error: paymentError } = appointmentIds.length
        ? await supabase
            .from("payments")
            .select(`
                id,
                appointment_id,
                amount,
                payment_method,
                status,
                paid_at,
                created_at
            `)
            .in("appointment_id", appointmentIds)
        : { data: [], error: null };

    if (paymentError) {
        console.error("PAYMENTS RECORD ERROR:", paymentError);
    }

    const doctorMap = new Map(
        (doctors ?? []).map((doctor) => [doctor.id, doctor])
    );

    const paymentMap = new Map(
        (payments ?? []).map((payment) => [
            payment.appointment_id,
            payment,
        ])
    );

    const paymentList = appointmentList.map((appointment) => ({
        ...appointment,
        doctor: doctorMap.get(appointment.doctor_id),
        payment: paymentMap.get(appointment.id),
    }));

    const paidPayments = (payments ?? []).filter(
        (payment) => payment.status === "paid"
    );

    const totalPaid = paidPayments.reduce(
        (total, payment) => total + Number(payment.amount),
        0
    );

    const pendingPayments = paymentList.filter(
        (item) =>
            !item.payment &&
            !["cancelled", "rejected"].includes(item.status)
    );

    const formatCurrency = (amount: number) =>
        new Intl.NumberFormat("en-PH", {
            style: "currency",
            currency: "PHP",
        }).format(amount);

    return (
        <div className="space-y-8">

            {/* Page Heading */}
            <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-[#087f7e]">
                    Patient Portal
                </p>

                <h1 className="mt-2 text-3xl font-bold text-[#17384a]">
                    Payments
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    Manage your consultation payments and payment history.
                </p>
            </div>

            {/* Success Message */}
            {params.success && (
                <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-medium text-green-700">
                    {params.success}
                </div>
            )}

            {/* Error Message */}
            {params.error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-700">
                    {params.error}
                </div>
            )}

            {/* Summary Cards */}
            <div className="grid gap-5 sm:grid-cols-3">

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                        Total Paid
                    </p>

                    <h2 className="mt-3 text-2xl font-bold text-[#087f7e]">
                        {formatCurrency(totalPaid)}
                    </h2>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                        Completed Payments
                    </p>

                    <h2 className="mt-3 text-2xl font-bold text-[#17384a]">
                        {paidPayments.length}
                    </h2>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                        Unpaid Appointments
                    </p>

                    <h2 className="mt-3 text-2xl font-bold text-amber-600">
                        {pendingPayments.length}
                    </h2>
                </div>
            </div>

            {/* Appointments and Payments */}
            <section className="rounded-2xl border border-slate-100 bg-white shadow-sm">

                <div className="border-b border-slate-100 p-6">
                    <h2 className="text-lg font-bold text-[#17384a]">
                        Appointment Payments
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Review your consultation fees and payment status.
                    </p>
                </div>

                {paymentList.length === 0 ? (
                    <div className="p-12 text-center">
                        <div className="text-4xl">▤</div>

                        <h3 className="mt-4 font-semibold text-[#17384a]">
                            No appointments yet
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Your appointment payments will appear here.
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {paymentList.map((item) => {
                            const paid = item.payment?.status === "paid";
                            const amount = item.payment
                                ? Number(item.payment.amount)
                                : Number(item.doctor?.consultation_fee ?? 0);

                            const canPay =
                                !item.payment &&
                                !["cancelled", "rejected"].includes(item.status) &&
                                item.doctor?.consultation_fee !== null &&
                                item.doctor?.consultation_fee !== undefined;

                            return (
                                <div
                                    key={item.id}
                                    className="space-y-5 p-6"
                                >
                                    <div className="flex flex-col justify-between gap-4 sm:flex-row">

                                        <div>
                                            <h3 className="font-bold text-[#17384a]">
                                                {item.doctor?.full_name ?? "Doctor"}
                                            </h3>

                                            <p className="mt-1 text-sm text-slate-500">
                                                {item.doctor?.specialty ?? "Consultation"}
                                            </p>

                                            <p className="mt-3 text-sm text-slate-500">
                                                Appointment:{" "}
                                                {new Date(
                                                    `${item.appointment_date}T00:00:00`
                                                ).toLocaleDateString("en-PH", {
                                                    year: "numeric",
                                                    month: "long",
                                                    day: "numeric",
                                                })}
                                            </p>

                                            <p className="mt-1 text-sm text-slate-500">
                                                Time: {String(item.start_time).slice(0, 5)}
                                            </p>
                                        </div>

                                        <div className="sm:text-right">
                                            <p className="text-xs text-slate-400">
                                                Consultation Fee
                                            </p>

                                            <p className="mt-1 text-xl font-bold text-[#087f7e]">
                                                {formatCurrency(amount)}
                                            </p>

                                            <span
                                                className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                                    paid
                                                        ? "bg-green-100 text-green-700"
                                                        : item.payment?.status === "refunded"
                                                        ? "bg-purple-100 text-purple-700"
                                                        : item.payment?.status === "failed"
                                                        ? "bg-red-100 text-red-700"
                                                        : "bg-amber-100 text-amber-700"
                                                }`}
                                            >
                                                {paid
                                                    ? "Paid"
                                                    : item.payment?.status === "refunded"
                                                    ? "Refunded"
                                                    : item.payment?.status === "failed"
                                                    ? "Failed"
                                                    : "Pending Payment"}
                                            </span>
                                        </div>
                                    </div>

                                    {paid ? (
                                        <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                                            <p className="font-semibold">
                                                Payment completed
                                            </p>

                                            <p className="mt-1">
                                                Method: {item.payment?.payment_method?.replace("_", " ")}
                                            </p>

                                            <p className="mt-1">
                                                Paid on:{" "}
                                                {item.payment?.paid_at
                                                    ? new Date(item.payment.paid_at).toLocaleString("en-PH")
                                                    : "Not available"}
                                            </p>
                                        </div>
                                    ) : canPay ? (
                                        <form
                                            action={processDemoPayment}
                                            className="rounded-xl border border-slate-100 bg-[#f8fbfc] p-5"
                                        >
                                            <input
                                                type="hidden"
                                                name="appointment_id"
                                                value={item.id}
                                            />

                                            <label
                                                htmlFor={`method-${item.id}`}
                                                className="mb-2 block text-sm font-semibold text-[#17384a]"
                                            >
                                                Select Payment Method
                                            </label>

                                            <select
                                                id={`method-${item.id}`}
                                                name="payment_method"
                                                required
                                                defaultValue=""
                                                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087f7e]"
                                            >
                                                <option value="" disabled>
                                                    Choose payment method
                                                </option>

                                                <option value="cash">
                                                    Cash
                                                </option>

                                                <option value="card">
                                                    Card (Demo)
                                                </option>

                                                <option value="bank_transfer">
                                                    Bank Transfer (Demo)
                                                </option>
                                            </select>

                                            <button
                                                type="submit"
                                                className="mt-4 w-full rounded-xl bg-[#087f7e] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#066968] sm:w-auto"
                                            >
                                                Simulate Payment
                                            </button>

                                            <p className="mt-3 text-xs text-slate-400">
                                                Demonstration only. No real money will be charged.
                                            </p>
                                        </form>
                                    ) : (
                                        <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                                            {item.status === "cancelled" ||
                                            item.status === "rejected"
                                                ? "Payment is unavailable for this appointment."
                                                : item.doctor?.consultation_fee == null
                                                ? "The consultation fee has not been configured yet."
                                                : `Appointment status: ${item.status}`}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Payment History */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-[#17384a]">
                    Payment History
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                    Your completed transactions.
                </p>

                {paidPayments.length === 0 ? (
                    <p className="mt-6 rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                        No completed payments to display.
                    </p>
                ) : (
                    <div className="mt-5 overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs uppercase tracking-wider text-slate-400">
                                    <th className="px-4 py-3">Payment Date</th>
                                    <th className="px-4 py-3">Method</th>
                                    <th className="px-4 py-3">Amount</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {paidPayments.map((payment) => (
                                    <tr
                                        key={payment.id}
                                        className="border-b border-slate-50"
                                    >
                                        <td className="px-4 py-4 text-slate-600">
                                            {payment.paid_at
                                                ? new Date(payment.paid_at).toLocaleDateString("en-PH")
                                                : "—"}
                                        </td>

                                        <td className="px-4 py-4 capitalize text-slate-600">
                                            {payment.payment_method?.replace("_", " ") ?? "—"}
                                        </td>

                                        <td className="px-4 py-4 font-semibold text-[#17384a]">
                                            {formatCurrency(Number(payment.amount))}
                                        </td>

                                        <td className="px-4 py-4">
                                            <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                                                Paid
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Demo Notice */}
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-5">
                <p className="text-sm font-semibold text-blue-800">
                    Demonstration Payment System
                </p>

                <p className="mt-1 text-sm text-blue-700">
                    ClinicCare currently uses simulated payments for academic demonstration.
                    No actual financial transactions are processed.
                </p>
            </div>
        </div>
    );
}
