
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateAppointmentStatus } from "./actions";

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
    return new Date(`${date}T00:00:00`).toLocaleDateString(
        "en-PH",
        {
            year: "numeric",
            month: "long",
            day: "numeric",
        }
    );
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

function AppointmentActions({
    id,
    status,
}: {
    id: string;
    status: string;
}) {
    const actions = [];

    if (status === "pending") {
        actions.push(
            {
                label: "Confirm",
                status: "confirmed",
                style: "bg-green-600 hover:bg-green-700 text-white",
            },
            {
                label: "Reject",
                status: "rejected",
                style: "bg-red-600 hover:bg-red-700 text-white",
            },
            {
                label: "Cancel",
                status: "cancelled",
                style: "bg-slate-600 hover:bg-slate-700 text-white",
            }
        );
    }

    if (status === "confirmed") {
        actions.push(
            {
                label: "Complete",
                status: "completed",
                style: "bg-green-600 hover:bg-green-700 text-white",
            },
            {
                label: "Cancel",
                status: "cancelled",
                style: "bg-red-600 hover:bg-red-700 text-white",
            }
        );
    }

    if (actions.length === 0) {
        return (
            <span className="text-sm text-slate-400">
                No actions available
            </span>
        );
    }

    return (
        <div className="flex flex-wrap gap-2">
            {actions.map((action) => (
                <form action={updateAppointmentStatus} key={action.status}>
                    <input
                        type="hidden"
                        name="appointment_id"
                        value={id}
                    />

                    <input
                        type="hidden"
                        name="status"
                        value={action.status}
                    />

                    <button
                        type="submit"
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${action.style}`}
                    >
                        {action.label}
                    </button>
                </form>
            ))}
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

    // Fetch appointments first.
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
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
                Failed to load appointments. Please check your database
                permissions.
            </div>
        );
    }

    const appointments = (appointmentData ?? []) as AppointmentRow[];

    // Get unique patient and doctor IDs.
    const patientIds = [
        ...new Set(appointments.map((a) => a.patient_id)),
    ];

    const doctorIds = [
        ...new Set(appointments.map((a) => a.doctor_id)),
    ];

    // Fetch patients and doctors separately to avoid relationship
    // inference and array/object type errors.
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
            <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700">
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

    // Attach patient and doctor details to each appointment.
    const appointmentRecords = appointments.map((appointment) => ({
        ...appointment,
        patient: patientMap.get(appointment.patient_id) ?? null,
        doctor: doctorMap.get(appointment.doctor_id) ?? null,
    }));

    // Calculate counts from all appointments.
    const counts = {
        total: appointments.length,
        pending: appointments.filter((a) => a.status === "pending").length,
        confirmed: appointments.filter((a) => a.status === "confirmed").length,
        completed: appointments.filter((a) => a.status === "completed").length,
    };

    // Apply status and search filters.
    const filteredAppointments = appointmentRecords.filter(
        (appointment) => {
            const matchesStatus =
                selectedStatus === "all" ||
                appointment.status === selectedStatus;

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

            const matchesSearch =
                !search || searchableText.includes(search);

            return matchesStatus && matchesSearch;
        }
    );

    return (
        <div className="space-y-8">
            {/* Page Header */}
            <div>
                <h1 className="text-3xl font-bold text-slate-900">
                    Appointment Management
                </h1>

                <p className="mt-2 text-slate-500">
                    Review and manage patient appointments.
                </p>
            </div>

            {/* Success and Error Messages */}
            {params.success && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
                    {params.success}
                </div>
            )}

            {params.error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {params.error}
                </div>
            )}

            {/* Statistics */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                    {
                        label: "Total Appointments",
                        value: counts.total,
                        color: "text-slate-900",
                    },
                    {
                        label: "Pending",
                        value: counts.pending,
                        color: "text-amber-600",
                    },
                    {
                        label: "Confirmed",
                        value: counts.confirmed,
                        color: "text-blue-600",
                    },
                    {
                        label: "Completed",
                        value: counts.completed,
                        color: "text-green-600",
                    },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                        <p className="text-sm text-slate-500">
                            {item.label}
                        </p>

                        <p className={`mt-2 text-3xl font-bold ${item.color}`}>
                            {item.value}
                        </p>
                    </div>
                ))}
            </div>

            {/* Search and Filters */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <form
                    method="GET"
                    className="flex flex-col gap-3 md:flex-row"
                >
                    <input
                        type="search"
                        name="q"
                        defaultValue={params.q ?? ""}
                        placeholder="Search patient, doctor, email, or reason..."
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
                    />

                    <select
                        name="status"
                        defaultValue={selectedStatus}
                        className="rounded-lg border border-slate-300 px-4 py-3"
                    >
                        {statuses.map((status) => (
                            <option key={status} value={status}>
                                {status === "all"
                                    ? "All statuses"
                                    : status.charAt(0).toUpperCase() +
                                      status.slice(1)}
                            </option>
                        ))}
                    </select>

                    <button
                        type="submit"
                        className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
                    >
                        Search
                    </button>

                    <a
                        href="/admin/appointments"
                        className="rounded-lg border border-slate-300 px-6 py-3 text-center font-semibold text-slate-600 hover:bg-slate-50"
                    >
                        Clear
                    </a>
                </form>
            </div>

            {/* Appointment Records */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold text-slate-900">
                        Appointment Records
                    </h2>

                    <span className="text-sm text-slate-500">
                        {filteredAppointments.length} result(s)
                    </span>
                </div>

                {filteredAppointments.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center">
                        <h3 className="font-semibold text-slate-700">
                            No appointments found
                        </h3>

                        <p className="mt-2 text-sm text-slate-500">
                            Try changing your search or status filter.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {filteredAppointments.map((appointment) => (
                            <article
                                key={appointment.id}
                                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                            >
                                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                                    <div className="space-y-4">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <h3 className="text-lg font-bold text-slate-900">
                                                {appointment.patient?.full_name ??
                                                    "Unknown patient"}
                                            </h3>

                                            <StatusBadge
                                                status={appointment.status}
                                            />
                                        </div>

                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Patient
                                                </p>

                                                <p className="mt-1 text-sm text-slate-700">
                                                    {appointment.patient?.email ??
                                                        "No email"}
                                                </p>

                                                <p className="text-sm text-slate-500">
                                                    {appointment.patient?.phone ??
                                                        "No phone"}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Doctor
                                                </p>

                                                <p className="mt-1 font-medium text-slate-800">
                                                    {appointment.doctor?.full_name ??
                                                        "Unknown doctor"}
                                                </p>

                                                <p className="text-sm text-slate-500">
                                                    {appointment.doctor?.specialty ??
                                                        ""}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Appointment Date
                                                </p>

                                                <p className="mt-1 text-sm font-medium text-slate-800">
                                                    {formatDate(
                                                        appointment.appointment_date
                                                    )}
                                                </p>
                                            </div>

                                            <div>
                                                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                    Appointment Time
                                                </p>

                                                <p className="mt-1 text-sm font-medium text-slate-800">
                                                    {formatTime(
                                                        appointment.start_time
                                                    )}{" "}
                                                    –{" "}
                                                    {formatTime(
                                                        appointment.end_time
                                                    )}
                                                </p>
                                            </div>
                                        </div>

                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                                                Reason for Visit
                                            </p>

                                            <p className="mt-1 text-sm text-slate-700">
                                                {appointment.reason ||
                                                    "No reason provided"}
                                            </p>
                                        </div>
                                    </div>

                                    {/* Status Actions */}
                                    <div className="border-t border-slate-100 pt-4 lg:min-w-48 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
                                        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                                            Manage Status
                                        </p>

                                        <AppointmentActions
                                            id={appointment.id}
                                            status={appointment.status}
                                        />
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
