
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

type PaymentStatus = "pending" | "paid" | "failed" | "refunded";

export default function AdminPaymentsPage({
    searchParams,
}: {
    searchParams: Promise<{
        status?: string;
        search?: string;
    }>;
}) {
    return (
        <Suspense
            fallback={
                <div className="p-8 text-sm text-slate-500">
                    Loading payment records...
                </div>
            }
        >
            <AdminPaymentsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function AdminPaymentsContent({
    searchParams,
}: {
    searchParams: Promise<{
        status?: string;
        search?: string;
    }>;
}) {
    await connection();

    await requireRole("admin");

    const supabase = await createClient();
    const params = await searchParams;

    const allowedStatuses: PaymentStatus[] = [
        "pending",
        "paid",
        "failed",
        "refunded",
    ];

    const selectedStatus = allowedStatuses.includes(
        params.status as PaymentStatus
    )
        ? params.status as PaymentStatus
        : "all";

    const search = (params.search ?? "").trim();

    // Fetch all payment records for dashboard statistics
    const { data: allPayments, error: allPaymentsError } =
        await supabase
            .from("payments")
            .select(`
                id,
                appointment_id,
                patient_id,
                amount,
                payment_method,
                status,
                paid_at,
                created_at
            `)
            .order("created_at", { ascending: false });

    if (allPaymentsError) {
        console.error("ADMIN PAYMENTS ERROR:", allPaymentsError);
    }

    const paymentRecords = allPayments ?? [];

    // Fetch patient profiles
    const patientIds = [
        ...new Set(paymentRecords.map((payment) => payment.patient_id)),
    ];

    const { data: patients, error: patientsError } = patientIds.length
        ? await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", patientIds)
        : { data: [], error: null };

    if (patientsError) {
        console.error("PAYMENT PATIENT ERROR:", patientsError);
    }

    // Fetch appointments
    const appointmentIds = [
        ...new Set(
            paymentRecords.map((payment) => payment.appointment_id)
        ),
    ];

    const { data: appointments, error: appointmentsError } =
        appointmentIds.length
            ? await supabase
                .from("appointments")
                .select("id, doctor_id, appointment_date, start_time")
                .in("id", appointmentIds)
            : { data: [], error: null };

    if (appointmentsError) {
        console.error("PAYMENT APPOINTMENT ERROR:", appointmentsError);
    }

    // Fetch doctors
    const doctorIds = [
        ...new Set(
            (appointments ?? []).map((appointment) => appointment.doctor_id)
        ),
    ];

    const { data: doctors, error: doctorsError } = doctorIds.length
        ? await supabase
            .from("doctors")
            .select("id, full_name, specialty")
            .in("id", doctorIds)
        : { data: [], error: null };

    if (doctorsError) {
        console.error("PAYMENT DOCTOR ERROR:", doctorsError);
    }

    const patientMap = new Map(
        (patients ?? []).map((patient) => [patient.id, patient])
    );

    const appointmentMap = new Map(
        (appointments ?? []).map((appointment) => [
            appointment.id,
            appointment,
        ])
    );

    const doctorMap = new Map(
        (doctors ?? []).map((doctor) => [doctor.id, doctor])
    );

    const enrichedPayments = paymentRecords.map((payment) => {
        const appointment = appointmentMap.get(payment.appointment_id);

        return {
            ...payment,
            patient: patientMap.get(payment.patient_id),
            appointment,
            doctor: appointment
                ? doctorMap.get(appointment.doctor_id)
                : undefined,
        };
    });

    // Dashboard statistics
    const paidPayments = paymentRecords.filter(
        (payment) => payment.status === "paid"
    );

    const pendingCount = paymentRecords.filter(
        (payment) => payment.status === "pending"
    ).length;

    const failedCount = paymentRecords.filter(
        (payment) => payment.status === "failed"
    ).length;

    const refundedCount = paymentRecords.filter(
        (payment) => payment.status === "refunded"
    ).length;

    const totalRevenue = paidPayments.reduce(
        (total, payment) => total + Number(payment.amount),
        0
    );

    // Search and filter
    const filteredPayments = enrichedPayments.filter((payment) => {
        const matchesStatus =
            selectedStatus === "all" ||
            payment.status === selectedStatus;

        const searchableText = [
            payment.patient?.full_name ?? "",
            payment.patient?.email ?? "",
            payment.doctor?.full_name ?? "",
            payment.payment_method ?? "",
            payment.id,
        ]
            .join(" ")
            .toLowerCase();

        const matchesSearch =
            !search || searchableText.includes(search.toLowerCase());

        return matchesStatus && matchesSearch;
    });

    const formatCurrency = (amount: number) =>
        new Intl.NumberFormat("en-PH", {
            style: "currency",
            currency: "PHP",
        }).format(amount);

    const formatDate = (date: string) =>
        new Date(date).toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });

    return (
        <div className="space-y-8">

            {/* Heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-[#087f7e]">
                        Administration
                    </p>

                    <h1 className="mt-2 text-3xl font-bold text-[#17384a]">
                        Payments Management
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Monitor patient payments and consultation revenue.
                    </p>
                </div>

                <Link
                    href="/admin/dashboard"
                    className="text-sm font-semibold text-[#087f7e] hover:underline"
                >
                    Back to Dashboard
                </Link>
            </div>

            {/* Statistics */}
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                        Total Revenue
                    </p>

                    <h2 className="mt-3 text-2xl font-bold text-[#087f7e]">
                        {formatCurrency(totalRevenue)}
                    </h2>

                    <p className="mt-2 text-xs text-slate-400">
                        From successful payments
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                        Total Transactions
                    </p>

                    <h2 className="mt-3 text-2xl font-bold text-[#17384a]">
                        {paymentRecords.length}
                    </h2>

                    <p className="mt-2 text-xs text-slate-400">
                        All recorded transactions
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                        Pending Payments
                    </p>

                    <h2 className="mt-3 text-2xl font-bold text-amber-600">
                        {pendingCount}
                    </h2>

                    <p className="mt-2 text-xs text-slate-400">
                        Awaiting payment
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                    <p className="text-sm text-slate-500">
                        Failed / Refunded
                    </p>

                    <h2 className="mt-3 text-2xl font-bold text-red-500">
                        {failedCount + refundedCount}
                    </h2>

                    <p className="mt-2 text-xs text-slate-400">
                        {failedCount} failed · {refundedCount} refunded
                    </p>
                </div>
            </div>

            {/* Payment Table */}
            <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">

                <div className="border-b border-slate-100 p-6">
                    <h2 className="text-lg font-bold text-[#17384a]">
                        Payment Records
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        View and search all patient transactions.
                    </p>
                </div>

                {/* Search and Filters */}
                <form
                    method="GET"
                    className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row"
                >
                    <input
                        type="search"
                        name="search"
                        defaultValue={search}
                        placeholder="Search patient, doctor, email..."
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#087f7e]"
                    />

                    <select
                        name="status"
                        defaultValue={selectedStatus}
                        className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087f7e]"
                    >
                        <option value="all">All Statuses</option>
                        <option value="paid">Paid</option>
                        <option value="pending">Pending</option>
                        <option value="failed">Failed</option>
                        <option value="refunded">Refunded</option>
                    </select>

                    <button
                        type="submit"
                        className="rounded-xl bg-[#087f7e] px-6 py-3 text-sm font-semibold text-white hover:bg-[#066968]"
                    >
                        Filter
                    </button>

                    <Link
                        href="/admin/payments"
                        className="rounded-xl border border-slate-200 px-6 py-3 text-center text-sm font-semibold text-slate-600 hover:bg-slate-50"
                    >
                        Reset
                    </Link>
                </form>

                {/* Results */}
                <div className="border-b border-slate-100 px-6 py-3 text-xs text-slate-400">
                    Showing {filteredPayments.length} of {paymentRecords.length} payments
                </div>

                {filteredPayments.length === 0 ? (
                    <div className="p-12 text-center">
                        <h3 className="font-semibold text-[#17384a]">
                            No payment records found
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Try changing your search or filter.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[950px] text-left text-sm">

                            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400">
                                <tr>
                                    <th className="px-6 py-4">Patient</th>
                                    <th className="px-6 py-4">Doctor</th>
                                    <th className="px-6 py-4">Amount</th>
                                    <th className="px-6 py-4">Method</th>
                                    <th className="px-6 py-4">Date</th>
                                    <th className="px-6 py-4">Status</th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {filteredPayments.map((payment) => (
                                    <tr
                                        key={payment.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="px-6 py-5">
                                            <p className="font-semibold text-[#17384a]">
                                                {payment.patient?.full_name ?? "Unknown Patient"}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-400">
                                                {payment.patient?.email ?? "No email"}
                                            </p>
                                        </td>

                                        <td className="px-6 py-5">
                                            <p className="font-medium text-slate-700">
                                                {payment.doctor?.full_name ?? "Unknown Doctor"}
                                            </p>

                                            <p className="mt-1 text-xs text-slate-400">
                                                {payment.doctor?.specialty ?? "—"}
                                            </p>
                                        </td>

                                        <td className="px-6 py-5 font-semibold text-[#087f7e]">
                                            {formatCurrency(Number(payment.amount))}
                                        </td>

                                        <td className="px-6 py-5 capitalize text-slate-600">
                                            {payment.payment_method?.replace("_", " ") ?? "—"}
                                        </td>

                                        <td className="px-6 py-5 text-slate-500">
                                            {formatDate(payment.paid_at ?? payment.created_at)}
                                        </td>

                                        <td className="px-6 py-5">
                                            <span
                                                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                                                    payment.status === "paid"
                                                        ? "bg-green-100 text-green-700"
                                                        : payment.status === "pending"
                                                        ? "bg-amber-100 text-amber-700"
                                                        : payment.status === "failed"
                                                        ? "bg-red-100 text-red-700"
                                                        : "bg-purple-100 text-purple-700"
                                                }`}
                                            >
                                                {payment.status.toUpperCase()}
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
                    Demonstration Payment Records
                </p>

                <p className="mt-1 text-sm text-blue-700">
                    Revenue figures represent simulated transactions for academic demonstration.
                    No real financial transactions are processed.
                </p>
            </div>
        </div>
    );
}
