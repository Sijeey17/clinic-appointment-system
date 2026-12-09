
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

type SearchParams = Promise<{
    from?: string;
    to?: string;
}>;

type AppointmentRow = {
    id: string;
    patient_id: string;
    doctor_id: string;
    appointment_date: string;
    start_time: string;
    end_time: string;
    reason: string | null;
    status: string;
    created_at: string;
};

type PatientRow = {
    id: string;
    full_name: string | null;
};

type DoctorRow = {
    id: string;
    full_name: string;
    specialty: string;
};

const statuses = [
    "pending",
    "confirmed",
    "completed",
    "rejected",
    "cancelled",
];

function isValidDate(value?: string) {
    return Boolean(
        value &&
        /^\d{4}-\d{2}-\d{2}$/.test(value) &&
        !Number.isNaN(Date.parse(`${value}T00:00:00`))
    );
}

function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(
        "en-PH",
        {
            year: "numeric",
            month: "long",
            day: "numeric",
        }
    );
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        pending: "bg-amber-100 text-amber-700",
        confirmed: "bg-blue-100 text-blue-700",
        completed: "bg-green-100 text-green-700",
        rejected: "bg-red-100 text-red-700",
        cancelled: "bg-slate-200 text-slate-700",
    };

    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                styles[status] ?? "bg-slate-100 text-slate-700"
            }`}
        >
            {status}
        </span>
    );
}

function StatCard({
    label,
    value,
    description,
    color,
}: {
    label: string;
    value: number;
    description: string;
    color: string;
}) {
    return (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
                {label}
            </p>

            <p className={`mt-3 text-3xl font-extrabold ${color}`}>
                {value.toLocaleString("en-PH")}
            </p>

            <p className="mt-2 text-xs text-slate-400">
                {description}
            </p>
        </div>
    );
}

export default function ReportsPage({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    return (
        <Suspense
            fallback={
                <div className="py-12 text-center text-slate-500">
                    Loading reports...
                </div>
            }
        >
            <ReportsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function ReportsContent({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    await connection();

    const params = await searchParams;
    const supabase = await createClient();

    const validFrom = isValidDate(params.from)
        ? params.from!
        : "";

    const validTo = isValidDate(params.to)
        ? params.to!
        : "";

    const invalidDate =
        (Boolean(params.from) && !validFrom) ||
        (Boolean(params.to) && !validTo);

    const reversedRange =
        Boolean(validFrom && validTo && validFrom > validTo);

    const applyDateFilter = !invalidDate && !reversedRange;

    let appointmentQuery = supabase
        .from("appointments")
        .select(`
            id,
            patient_id,
            doctor_id,
            appointment_date,
            start_time,
            end_time,
            reason,
            status,
            created_at
        `);

    if (applyDateFilter && validFrom) {
        appointmentQuery = appointmentQuery.gte(
            "appointment_date",
            validFrom
        );
    }

    if (applyDateFilter && validTo) {
        appointmentQuery = appointmentQuery.lte(
            "appointment_date",
            validTo
        );
    }

    const { data: appointmentData, error } =
        await appointmentQuery
            .order("appointment_date", { ascending: false })
            .order("start_time", { ascending: false });

    if (error) {
        console.error("Reports fetch error:", error);

        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
                Failed to generate reports. Please check your database
                permissions.
            </div>
        );
    }

    const appointments =
        (appointmentData ?? []) as AppointmentRow[];

    const patientIds = [
        ...new Set(appointments.map((a) => a.patient_id)),
    ];

    const doctorIds = [
        ...new Set(appointments.map((a) => a.doctor_id)),
    ];

    const [patientsResult, doctorsResult] = await Promise.all([
        patientIds.length
            ? supabase
                  .from("profiles")
                  .select("id, full_name")
                  .in("id", patientIds)
            : Promise.resolve({ data: [], error: null }),

        doctorIds.length
            ? supabase
                  .from("doctors")
                  .select("id, full_name, specialty")
                  .in("id", doctorIds)
            : Promise.resolve({ data: [], error: null }),
    ]);

    if (patientsResult.error || doctorsResult.error) {
        console.error(
            "Reports relationship fetch error:",
            patientsResult.error ?? doctorsResult.error
        );

        return (
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
                Failed to load patient or doctor information.
            </div>
        );
    }

    const patients =
        (patientsResult.data ?? []) as PatientRow[];

    const doctors =
        (doctorsResult.data ?? []) as DoctorRow[];

    const patientMap = new Map(
        patients.map((patient) => [patient.id, patient])
    );

    const doctorMap = new Map(
        doctors.map((doctor) => [doctor.id, doctor])
    );

    // Appointment statistics
    const counts = {
        total: appointments.length,
        pending: appointments.filter(
            (a) => a.status === "pending"
        ).length,
        confirmed: appointments.filter(
            (a) => a.status === "confirmed"
        ).length,
        completed: appointments.filter(
            (a) => a.status === "completed"
        ).length,
        rejected: appointments.filter(
            (a) => a.status === "rejected"
        ).length,
        cancelled: appointments.filter(
            (a) => a.status === "cancelled"
        ).length,
    };

    const uniquePatients = new Set(
        appointments.map((a) => a.patient_id)
    ).size;

    const uniqueDoctors = new Set(
        appointments.map((a) => a.doctor_id)
    ).size;

    // Doctor statistics
    const doctorStats = doctors
        .map((doctor) => {
            const records = appointments.filter(
                (a) => a.doctor_id === doctor.id
            );

            return {
                ...doctor,
                total: records.length,
                completed: records.filter(
                    (a) => a.status === "completed"
                ).length,
                pending: records.filter(
                    (a) => a.status === "pending"
                ).length,
            };
        })
        .filter((doctor) => doctor.total > 0)
        .sort((a, b) => b.total - a.total);

    // Patient statistics
    const patientStats = patients
        .map((patient) => {
            const records = appointments.filter(
                (a) => a.patient_id === patient.id
            );

            return {
                ...patient,
                total: records.length,
                completed: records.filter(
                    (a) => a.status === "completed"
                ).length,
            };
        })
        .filter((patient) => patient.total > 0)
        .sort((a, b) => b.total - a.total);

    // Status distribution
    const statusStats = statuses.map((status) => ({
        status,
        count: counts[status as keyof typeof counts],
        percentage:
            counts.total > 0
                ? Math.round(
                      (counts[status as keyof typeof counts] /
                          counts.total) *
                          100
                  )
                : 0,
    }));

    // Recent appointment records
    const recentAppointments = appointments.slice(0, 8);

    const dateDescription =
        validFrom || validTo
            ? `${validFrom || "Beginning"} to ${
                  validTo || "Present"
              }`
            : "All appointment dates";

    return (
        <div className="space-y-8">

            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm font-semibold text-[#087f7e]">
                        CLINICCARE ANALYTICS
                    </p>

                    <h1 className="mt-1 text-3xl font-extrabold text-[#17384a]">
                        Reports & Analytics
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Monitor appointments, doctors, and patient
                        activity.
                    </p>
                </div>

                <div className="rounded-xl bg-[#e5f4f2] px-4 py-3">
                    <p className="text-xs font-semibold text-[#087f7e]">
                        REPORT PERIOD
                    </p>

                    <p className="mt-1 text-sm font-bold text-[#17384a]">
                        {dateDescription}
                    </p>
                </div>
            </div>

            {/* Date Filters */}
            <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="mb-4">
                    <h2 className="font-bold text-slate-800">
                        Filter Reports
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Select a date range to view appointment
                        statistics.
                    </p>
                </div>

                <form
                    method="GET"
                    className="flex flex-col gap-4 sm:flex-row sm:items-end"
                >
                    <div className="flex-1">
                        <label
                            htmlFor="from"
                            className="mb-2 block text-sm font-medium text-slate-600"
                        >
                            From
                        </label>

                        <input
                            id="from"
                            type="date"
                            name="from"
                            defaultValue={validFrom}
                            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#087f7e] focus:ring-2 focus:ring-[#087f7e]/10"
                        />
                    </div>

                    <div className="flex-1">
                        <label
                            htmlFor="to"
                            className="mb-2 block text-sm font-medium text-slate-600"
                        >
                            To
                        </label>

                        <input
                            id="to"
                            type="date"
                            name="to"
                            defaultValue={validTo}
                            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-[#087f7e] focus:ring-2 focus:ring-[#087f7e]/10"
                        />
                    </div>

                    <button
                        type="submit"
                        className="h-11 rounded-xl bg-[#087f7e] px-6 text-sm font-semibold text-white transition hover:bg-[#066b6a]"
                    >
                        Generate Report
                    </button>

                    <a
                        href="/admin/reports"
                        className="flex h-11 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                    >
                        Reset
                    </a>
                </form>

                {(invalidDate || reversedRange) && (
                    <p className="mt-3 text-sm text-red-600">
                        Please enter valid dates and make sure the
                        starting date is not after the ending date.
                        The report below currently shows all dates.
                    </p>
                )}
            </section>

            {/* Overview Cards */}
            <section>
                <div className="mb-4">
                    <h2 className="text-lg font-bold text-[#17384a]">
                        Appointment Overview
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Summary of appointments within the selected period.
                    </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard
                        label="Total Appointments"
                        value={counts.total}
                        description="All recorded appointments"
                        color="text-[#087f7e]"
                    />

                    <StatCard
                        label="Pending"
                        value={counts.pending}
                        description="Awaiting clinic action"
                        color="text-amber-600"
                    />

                    <StatCard
                        label="Confirmed"
                        value={counts.confirmed}
                        description="Approved appointments"
                        color="text-blue-600"
                    />

                    <StatCard
                        label="Completed"
                        value={counts.completed}
                        description="Finished appointments"
                        color="text-green-600"
                    />
                </div>
            </section>

            {/* Additional Statistics */}
            <section className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">
                        Unique Patients
                    </p>

                    <p className="mt-2 text-3xl font-extrabold text-[#17384a]">
                        {uniquePatients}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                        Patients with appointments in this period
                    </p>
                </div>

                <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                    <p className="text-sm font-medium text-slate-500">
                        Active Doctors in Reports
                    </p>

                    <p className="mt-2 text-3xl font-extrabold text-[#17384a]">
                        {uniqueDoctors}
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                        Doctors with recorded appointments in this period
                    </p>
                </div>
            </section>

            {/* Status Distribution */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="mb-6">
                    <h2 className="text-lg font-bold text-[#17384a]">
                        Appointment Status Distribution
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Breakdown of appointment statuses.
                    </p>
                </div>

                <div className="space-y-5">
                    {statusStats.map((item) => (
                        <div key={item.status}>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-sm font-medium capitalize text-slate-700">
                                    {item.status}
                                </span>

                                <span className="text-sm font-semibold text-slate-600">
                                    {item.count} ({item.percentage}%)
                                </span>
                            </div>

                            <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                                <div
                                    className={`h-full rounded-full ${
                                        {
                                            pending: "bg-amber-500",
                                            confirmed: "bg-blue-500",
                                            completed: "bg-green-500",
                                            rejected: "bg-red-500",
                                            cancelled: "bg-slate-400",
                                        }[item.status]
                                    }`}
                                    style={{
                                        width: `${item.percentage}%`,
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            {/* Doctor Statistics */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="mb-5">
                    <h2 className="text-lg font-bold text-[#17384a]">
                        Doctor Performance
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Appointment records grouped by doctor.
                    </p>
                </div>

                {doctorStats.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-400">
                        No doctor appointment records found.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[550px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                                    <th className="px-4 py-3">Doctor</th>
                                    <th className="px-4 py-3">Specialty</th>
                                    <th className="px-4 py-3 text-center">Total</th>
                                    <th className="px-4 py-3 text-center">Completed</th>
                                    <th className="px-4 py-3 text-center">Pending</th>
                                </tr>
                            </thead>

                            <tbody>
                                {doctorStats.map((doctor) => (
                                    <tr
                                        key={doctor.id}
                                        className="border-b border-slate-50 last:border-0"
                                    >
                                        <td className="px-4 py-4 font-semibold text-slate-800">
                                            {doctor.full_name}
                                        </td>

                                        <td className="px-4 py-4 text-slate-500">
                                            {doctor.specialty}
                                        </td>

                                        <td className="px-4 py-4 text-center font-semibold text-[#087f7e]">
                                            {doctor.total}
                                        </td>

                                        <td className="px-4 py-4 text-center text-green-600">
                                            {doctor.completed}
                                        </td>

                                        <td className="px-4 py-4 text-center text-amber-600">
                                            {doctor.pending}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Patient Statistics */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="mb-5">
                    <h2 className="text-lg font-bold text-[#17384a]">
                        Patient Activity
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Patients ranked by number of appointments.
                    </p>
                </div>

                {patientStats.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-400">
                        No patient appointment records found.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[450px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                                    <th className="px-4 py-3">Patient</th>
                                    <th className="px-4 py-3 text-center">Appointments</th>
                                    <th className="px-4 py-3 text-center">Completed</th>
                                </tr>
                            </thead>

                            <tbody>
                                {patientStats.slice(0, 10).map((patient) => (
                                    <tr
                                        key={patient.id}
                                        className="border-b border-slate-50 last:border-0"
                                    >
                                        <td className="px-4 py-4 font-semibold text-slate-800">
                                            {patient.full_name ?? "Unknown patient"}
                                        </td>

                                        <td className="px-4 py-4 text-center font-semibold text-[#087f7e]">
                                            {patient.total}
                                        </td>

                                        <td className="px-4 py-4 text-center text-green-600">
                                            {patient.completed}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Recent Appointments */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-lg font-bold text-[#17384a]">
                            Recent Appointments
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            Latest appointment records in the selected period.
                        </p>
                    </div>

                    <a
                        href="/admin/appointments"
                        className="text-sm font-semibold text-[#087f7e] hover:underline"
                    >
                        View all appointments
                    </a>
                </div>

                {recentAppointments.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-400">
                        No appointment records available.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                                    <th className="px-4 py-3">Patient</th>
                                    <th className="px-4 py-3">Doctor</th>
                                    <th className="px-4 py-3">Date</th>
                                    <th className="px-4 py-3">Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {recentAppointments.map((appointment) => (
                                    <tr
                                        key={appointment.id}
                                        className="border-b border-slate-50 last:border-0"
                                    >
                                        <td className="px-4 py-4 font-medium text-slate-800">
                                            {patientMap.get(appointment.patient_id)?.full_name ??
                                                "Unknown patient"}
                                        </td>

                                        <td className="px-4 py-4 text-slate-600">
                                            {doctorMap.get(appointment.doctor_id)?.full_name ??
                                                "Unknown doctor"}
                                        </td>

                                        <td className="px-4 py-4 text-slate-600">
                                            {formatDate(appointment.appointment_date)}
                                        </td>

                                        <td className="px-4 py-4">
                                            <StatusBadge status={appointment.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <p className="text-center text-xs text-slate-400">
                ClinicCare Reports & Analytics · Generated from appointment records
            </p>
        </div>
    );
}
