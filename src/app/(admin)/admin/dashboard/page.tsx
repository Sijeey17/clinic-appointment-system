
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

type AppointmentRow = {
    id: string;
    patient_id: string;
    doctor_id: string;
    appointment_date: string;
    start_time: string;
    status: string;
    created_at: string;
};

type PatientRow = {
    id: string;
    full_name: string;
};

type DoctorRow = {
    id: string;
    full_name: string;
    specialty: string;
};

function getTodayInPhilippines() {
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Manila",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).formatToParts(new Date());

    const values = Object.fromEntries(
        parts.map((part) => [part.type, part.value])
    );

    return `${values.year}-${values.month}-${values.day}`;
}

function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
        month: "short",
        day: "numeric",
        year: "numeric",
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
        pending: "bg-amber-100 text-amber-700",
        confirmed: "bg-blue-100 text-blue-700",
        completed: "bg-emerald-100 text-emerald-700",
        rejected: "bg-red-100 text-red-700",
        cancelled: "bg-slate-100 text-slate-600",
    };

    return (
        <span
            className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                styles[status] ?? "bg-slate-100 text-slate-600"
            }`}
        >
            {status}
        </span>
    );
}

export default function AdminDashboard() {
    return (
        <Suspense
            fallback={
                <div className="py-12 text-center text-slate-500">
                    Loading hospital overview...
                </div>
            }
        >
            <AdminDashboardContent />
        </Suspense>
    );
}

async function AdminDashboardContent() {
    await connection();

    await requireRole("admin");

    const supabase = await createClient();
    const today = getTodayInPhilippines();

    // Fetch dashboard statistics.
    const [
        patientsResult,
        doctorsResult,
        todayResult,
        pendingResult,
        recentResult,
    ] = await Promise.all([
        supabase
            .from("profiles")
            .select("id", { count: "exact", head: true })
            .eq("role", "patient"),

        supabase
            .from("doctors")
            .select("id", { count: "exact", head: true })
            .eq("is_active", true),

        supabase
            .from("appointments")
            .select("id", { count: "exact", head: true })
            .eq("appointment_date", today),

        supabase
            .from("appointments")
            .select("id", { count: "exact", head: true })
            .eq("status", "pending"),

        supabase
            .from("appointments")
            .select(`
                id,
                patient_id,
                doctor_id,
                appointment_date,
                start_time,
                status,
                created_at
            `)
            .order("created_at", { ascending: false })
            .limit(5),
    ]);

    if (patientsResult.error) {
        console.error("Patient statistics:", patientsResult.error);
    }

    if (doctorsResult.error) {
        console.error("Doctor statistics:", doctorsResult.error);
    }

    if (todayResult.error) {
        console.error("Today's appointments:", todayResult.error);
    }

    if (pendingResult.error) {
        console.error("Pending appointments:", pendingResult.error);
    }

    if (recentResult.error) {
        console.error("Recent appointments:", recentResult.error);
    }

    const totalPatients = patientsResult.count ?? 0;
    const totalDoctors = doctorsResult.count ?? 0;
    const todayAppointments = todayResult.count ?? 0;
    const pendingAppointments = pendingResult.count ?? 0;

    const recentAppointments = (
        (recentResult.data ?? []) as unknown as AppointmentRow[]
    );

    // Fetch patient and doctor names for recent appointments.
    const patientIds = [
        ...new Set(recentAppointments.map((a) => a.patient_id)),
    ];

    const doctorIds = [
        ...new Set(recentAppointments.map((a) => a.doctor_id)),
    ];

    const [patientResult, doctorResult] = await Promise.all([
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

    if (patientResult.error) {
        console.error("Recent patients:", patientResult.error);
    }

    if (doctorResult.error) {
        console.error("Recent doctors:", doctorResult.error);
    }

    const patients = (patientResult.data ?? []) as unknown as PatientRow[];
    const doctors = (doctorResult.data ?? []) as unknown as DoctorRow[];

    const patientMap = new Map(
        patients.map((patient) => [patient.id, patient.full_name])
    );

    const doctorMap = new Map(
        doctors.map((doctor) => [doctor.id, doctor])
    );

    return (
        <div className="space-y-7">

            {/* Page Heading */}
            <section>
                <h2 className="text-2xl font-bold text-[#17384a]">
                    Hospital Overview
                </h2>

                <p className="mt-1 text-xs font-medium uppercase tracking-wider text-slate-400">
                    ClinicCare Administration · {formatDate(today)}
                </p>
            </section>

            {/* Main Statistics */}
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

                {[
                    {
                        label: "Total Patients",
                        value: totalPatients,
                        description: "Registered patient accounts",
                        icon: "♙",
                    },
                    {
                        label: "Active Doctors",
                        value: totalDoctors,
                        description: "Currently active doctors",
                        icon: "✚",
                    },
                    {
                        label: "Today's Visits",
                        value: todayAppointments,
                        description: "Appointments scheduled today",
                        icon: "▦",
                    },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-xl bg-[#e5f4f2] p-5"
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-3xl font-bold text-[#087f7e]">
                                    {item.value.toLocaleString()}
                                </p>

                                <p className="mt-1 text-sm font-semibold text-slate-700">
                                    {item.label}
                                </p>
                            </div>

                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl text-[#087f7e]">
                                {item.icon}
                            </div>
                        </div>

                        <p className="mt-3 text-xs text-slate-500">
                            {item.description}
                        </p>
                    </div>
                ))}

            </section>

            {/* Pending Appointments and Billing */}
            <section className="grid gap-4 lg:grid-cols-2">

                <Link
                    href="/admin/appointments"
                    className="flex items-center justify-between rounded-xl bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                    <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e5f4f2] text-xl text-[#087f7e]">
                            ▦
                        </div>

                        <div>
                            <h3 className="font-semibold text-slate-800">
                                {pendingAppointments} Appointment Requests
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                Review and manage pending appointments.
                            </p>
                        </div>
                    </div>

                    <span className="text-xl text-slate-400">›</span>
                </Link>

                <div className="flex items-center justify-between rounded-xl bg-white p-5 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#e5f4f2] text-xl text-[#087f7e]">
                            ₱
                        </div>

                        <div>
                            <h3 className="font-semibold text-slate-800">
                                Billing Administration
                            </h3>

                            <p className="mt-1 text-xs text-slate-500">
                                Payment module not yet configured.
                            </p>
                        </div>
                    </div>

                    <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
                        Upcoming
                    </span>
                </div>

            </section>

            {/* Management Shortcuts */}
            <section>
                <h3 className="mb-3 text-lg font-bold text-[#17384a]">
                    Management
                </h3>

                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">

                    {[
                        {
                            title: "Doctor Management",
                            description: "Manage doctors and specialties.",
                            href: "/admin/doctors",
                            icon: "✚",
                        },
                        {
                            title: "Patient Management",
                            description: "View registered patients.",
                            href: "/admin/patients",
                            icon: "♙",
                        },
                        {
                            title: "Appointment Management",
                            description: "Review and update appointments.",
                            href: "/admin/appointments",
                            icon: "▦",
                        },
                        {
                            title: "Doctor Schedules",
                            description: "Manage availability and schedules.",
                            href: "/admin/schedules",
                            icon: "◷",
                        },
                        {
                            title: "Reports",
                            description: "View clinic activity and statistics.",
                            href: "/admin/reports",
                            icon: "▤",
                        },
                        {
                            title: "Activity Logs",
                            description: "Track administrative activities.",
                            href: "/admin/logs",
                            icon: "≡",
                        },
                    ].map((item) => (
                        <Link
                            key={item.title}
                            href={item.href}
                            className="flex items-center justify-between rounded-xl bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e5f4f2] text-lg text-[#087f7e]">
                                    {item.icon}
                                </div>

                                <div>
                                    <h4 className="text-sm font-semibold text-slate-800">
                                        {item.title}
                                    </h4>

                                    <p className="mt-1 text-xs text-slate-400">
                                        {item.description}
                                    </p>
                                </div>
                            </div>

                            <span className="text-xl text-slate-400">
                                ›
                            </span>
                        </Link>
                    ))}

                </div>
            </section>

            {/* Recent Appointments */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h3 className="text-lg font-bold text-[#17384a]">
                            Recent Appointments
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                            Latest appointment activity across the clinic.
                        </p>
                    </div>

                    <Link
                        href="/admin/appointments"
                        className="text-sm font-semibold text-[#087f7e] hover:underline"
                    >
                        View all
                    </Link>
                </div>

                <div className="overflow-x-auto rounded-xl border border-slate-100 bg-white shadow-sm">
                    {recentAppointments.length === 0 ? (
                        <div className="p-10 text-center">
                            <p className="font-semibold text-slate-700">
                                No appointments yet
                            </p>

                            <p className="mt-2 text-sm text-slate-400">
                                New appointment requests will appear here.
                            </p>
                        </div>
                    ) : (
                        <table className="w-full min-w-[650px] text-left">
                            <thead className="border-b bg-slate-50">
                                <tr>
                                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Patient
                                    </th>

                                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Doctor
                                    </th>

                                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Date
                                    </th>

                                    <th className="px-5 py-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        Status
                                    </th>
                                </tr>
                            </thead>

                            <tbody className="divide-y divide-slate-100">
                                {recentAppointments.map((appointment) => (
                                    <tr
                                        key={appointment.id}
                                        className="transition hover:bg-slate-50"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="text-sm font-semibold text-slate-800">
                                                {patientMap.get(appointment.patient_id) ??
                                                    "Unknown patient"}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="text-sm text-slate-700">
                                                {doctorMap.get(appointment.doctor_id)?.full_name ??
                                                    "Unknown doctor"}
                                            </p>

                                            <p className="text-xs text-slate-400">
                                                {doctorMap.get(appointment.doctor_id)?.specialty ?? ""}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <p className="text-sm text-slate-700">
                                                {formatDate(appointment.appointment_date)}
                                            </p>

                                            <p className="text-xs text-slate-400">
                                                {formatTime(appointment.start_time)}
                                            </p>
                                        </td>

                                        <td className="px-5 py-4">
                                            <StatusBadge
                                                status={appointment.status}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </section>

        </div>
    );
}
