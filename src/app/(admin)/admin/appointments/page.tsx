import AppointmentFilters from "@/components/appointments/appointment-filters";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

import AppointmentStatusControl from "@/components/appointments/appointment-status-control";

type SearchParams = Promise<{
    status?: string;
    q?: string;
    success?: string;
    error?: string;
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
    email: string | null;
    phone: string | null;
};

type DoctorRow = {
    id: string;
    full_name: string;
    specialty: string;
};

const statuses = [
    "all",
    "pending",
    "confirmed",
    "completed",
    "rejected",
    "cancelled",
];

function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
        year: "numeric",
        month: "long",
        day: "numeric",
    });
}

function formatTime(time: string) {
    const [hours, minutes] = time.split(":");
    const date = new Date();
    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-PH", {
        hour: "numeric",
        minute: "2-digit",
    });
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        pending: "bg-amber-50 text-amber-700 ring-amber-200",
        confirmed: "bg-blue-50 text-blue-700 ring-blue-200",
        completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
        rejected: "bg-red-50 text-red-700 ring-red-200",
        cancelled: "bg-slate-100 text-slate-600 ring-slate-200",
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${
                styles[status] ?? "bg-slate-100 text-slate-600 ring-slate-200"
            }`}
        >
            <span className="h-1.5 w-1.5 rounded-full bg-current" />
            {status}
        </span>
    );
}

function StatCard({
    label,
    value,
    icon,
    color,
}: {
    label: string;
    value: number;
    icon: string;
    color: string;
}) {
    return (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg ${color}`}>
                    {icon}
                </span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-[#17384a]">
                {value}
            </p>
        </div>
    );
}

export default function AdminAppointmentsPage({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    return (
        <Suspense
            fallback={
                <div className="py-12 text-center text-slate-500">
                    Loading appointments...
                </div>
            }
        >
            <AppointmentsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function AppointmentsContent({
    searchParams,
}: {
    searchParams: SearchParams;
}) {
    await connection();

    const params = await searchParams;
    const supabase = await createClient();

    const selectedStatus = statuses.includes(params.status ?? "")
        ? params.status ?? "all"
        : "all";

    const search = (params.q ?? "").trim().toLowerCase();

    const { data: appointmentData, error } = await supabase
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
        `)
        .order("appointment_date", { ascending: false })
        .order("start_time", { ascending: false });

    if (error) {
        console.error("Appointments fetch error:", error);

        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
                Failed to load appointments. Please check your database permissions.
            </div>
        );
    }

    const appointments = (appointmentData ?? []) as AppointmentRow[];

    const patientIds = [
        ...new Set(appointments.map((appointment) => appointment.patient_id)),
    ];

    const doctorIds = [
        ...new Set(appointments.map((appointment) => appointment.doctor_id)),
    ];

    const [patientsResult, doctorsResult] = await Promise.all([
        patientIds.length
            ? supabase
                  .from("profiles")
                  .select("id, full_name, email, phone")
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
            "Patient/doctor fetch error:",
            patientsResult.error ?? doctorsResult.error
        );

        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-700">
                Failed to load patient or doctor information.
            </div>
        );
    }

    const patients = (patientsResult.data ?? []) as PatientRow[];
    const doctors = (doctorsResult.data ?? []) as DoctorRow[];

    const patientMap = new Map(
        patients.map((patient) => [patient.id, patient])
    );

    const doctorMap = new Map(
        doctors.map((doctor) => [doctor.id, doctor])
    );

    const appointmentRecords = appointments.map((appointment) => ({
        ...appointment,
        patient: patientMap.get(appointment.patient_id) ?? null,
        doctor: doctorMap.get(appointment.doctor_id) ?? null,
    }));

    const counts = {
        total: appointments.length,
        pending: appointments.filter((a) => a.status === "pending").length,
        confirmed: appointments.filter((a) => a.status === "confirmed").length,
        completed: appointments.filter((a) => a.status === "completed").length,
    };

    const filteredAppointments = appointmentRecords.filter((appointment) => {
        const matchesStatus =
            selectedStatus === "all" || appointment.status === selectedStatus;

        const searchableText = [
            appointment.patient?.full_name,
            appointment.patient?.email,
            appointment.patient?.phone,
            appointment.doctor?.full_name,
            appointment.doctor?.specialty,
            appointment.reason,
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        return matchesStatus && (!search || searchableText.includes(search));
    });

    return (
        <div className="space-y-7">
            {/* Page heading */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#087f7e]">
                        Clinic Operations
                    </p>
                    <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#17384a] sm:text-3xl">
                        Appointment Management
                    </h1>
                    <p className="mt-2 text-sm text-slate-500">
                        Review appointments and manage patient booking requests.
                    </p>
                </div>

                <div className="flex items-center gap-2 rounded-xl border border-[#d8eeeb] bg-[#eaf7f5] px-4 py-3">
                    <span className="h-2 w-2 rounded-full bg-[#087f7e]" />
                    <span className="text-xs font-semibold text-[#087f7e]">
                        Appointment Overview
                    </span>
                </div>
            </div>

            {/* Feedback */}
            {params.success && (
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700">
                    <span className="font-bold">✓</span>
                    <p>{params.success}</p>
                </div>
            )}

            {params.error && (
                <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    <span className="font-bold">!</span>
                    <p>{params.error}</p>
                </div>
            )}

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Total Appointments"
                    value={counts.total}
                    icon="▦"
                    color="bg-slate-100 text-slate-600"
                />
                <StatCard
                    label="Pending Requests"
                    value={counts.pending}
                    icon="◷"
                    color="bg-amber-50 text-amber-600"
                />
                <StatCard
                    label="Confirmed Visits"
                    value={counts.confirmed}
                    icon="✓"
                    color="bg-blue-50 text-blue-600"
                />
                <StatCard
                    label="Completed Visits"
                    value={counts.completed}
                    icon="✚"
                    color="bg-emerald-50 text-emerald-600"
                />
            </div>

            {/* Live Search and Filters */}
            <AppointmentFilters
                initialQuery={params.q ?? ""}
                initialStatus={selectedStatus}
            />

            {/* Appointment list */}
            <section className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-lg font-bold text-[#17384a]">
                            Appointment Records
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Review patient details and update appointment status.
                        </p>
                    </div>

                    <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-500 ring-1 ring-slate-200">
                        {filteredAppointments.length} result(s)
                    </span>
                </div>

                {filteredAppointments.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-2xl text-slate-400">
                            ▦
                        </div>
                        <h3 className="mt-4 font-bold text-slate-700">
                            No appointments found
                        </h3>
                        <p className="mt-2 text-sm text-slate-400">
                            Try a different search term or appointment status.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredAppointments.map((appointment) => (
                            <article
                                key={appointment.id}
                                className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition hover:shadow-md"
                            >
                                <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#e6f5f3] font-bold text-[#087f7e]">
                                            {(appointment.patient?.full_name ?? "P")
                                                .split(" ")
                                                .filter(Boolean)
                                                .slice(0, 2)
                                                .map((part) => part[0])
                                                .join("")
                                                .toUpperCase()}
                                        </div>

                                        <div>
                                            <h3 className="font-bold text-[#17384a]">
                                                {appointment.patient?.full_name ?? "Unknown patient"}
                                            </h3>
                                            <p className="mt-0.5 text-xs text-slate-400">
                                                Appointment ID: {appointment.id.slice(0, 8)}
                                            </p>
                                        </div>
                                    </div>

                                    <StatusBadge status={appointment.status} />
                                </div>

                                <div className="grid gap-6 p-5 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Patient Contact
                                        </p>
                                        <p className="mt-2 break-all text-sm font-medium text-slate-700">
                                            {appointment.patient?.email ?? "No email"}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {appointment.patient?.phone ?? "No phone"}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Assigned Doctor
                                        </p>
                                        <p className="mt-2 text-sm font-semibold text-slate-700">
                                            {appointment.doctor?.full_name ?? "Unknown doctor"}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {appointment.doctor?.specialty ?? "Specialty unavailable"}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Appointment Date
                                        </p>
                                        <p className="mt-2 text-sm font-semibold text-slate-700">
                                            {formatDate(appointment.appointment_date)}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {formatTime(appointment.start_time)} – {formatTime(appointment.end_time)}
                                        </p>
                                    </div>

                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            Reason for Visit
                                        </p>
                                        <p className="mt-2 text-sm leading-6 text-slate-700">
                                            {appointment.reason || "No reason provided"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                                    <div>
                                        <p className="text-xs font-bold text-slate-600">
                                            Manage Appointment
                                        </p>
                                        <p className="mt-1 text-[11px] text-slate-400">
                                            Confirm before applying a status change.
                                        </p>
                                    </div>

                                    <AppointmentStatusControl
                                        id={appointment.id}
                                        status={appointment.status}
                                    />
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
