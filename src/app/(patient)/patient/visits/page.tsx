
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

type Appointment = {
    id: string;
    doctor_id: string;
    appointment_date: string;
    start_time: string;
    end_time: string;
    reason: string | null;
    status: string;
};

type Doctor = {
    id: string;
    full_name: string;
    specialty: string;
};

function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString("en-PH", {
        weekday: "long",
        month: "long",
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
        cancelled: "bg-slate-200 text-slate-600",
    };

    return (
        <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${styles[status] ?? "bg-slate-100 text-slate-600"}`}>
            {status}
        </span>
    );
}

export default function PatientVisitsPage() {
    return (
        <Suspense fallback={<div className="py-12 text-center text-slate-500">Loading your visits...</div>}>
            <PatientVisitsContent />
        </Suspense>
    );
}

async function PatientVisitsContent() {
    await connection();

    const { user } = await requireRole("patient");
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("appointments")
        .select("id, doctor_id, appointment_date, start_time, end_time, reason, status")
        .eq("patient_id", user.id)
        .order("appointment_date", { ascending: false })
        .order("start_time", { ascending: false });

    const appointments = (data ?? []) as Appointment[];

    const doctorIds = [...new Set(appointments.map((a) => a.doctor_id))];

    const { data: doctorData } = doctorIds.length
        ? await supabase
            .from("doctors")
            .select("id, full_name, specialty")
            .in("id", doctorIds)
        : { data: [] };

    const doctors = (doctorData ?? []) as Doctor[];
    const doctorMap = new Map(doctors.map((d) => [d.id, d]));

    const records = appointments.map((appointment) => ({
        ...appointment,
        doctor: doctorMap.get(appointment.doctor_id),
    }));

    const upcomingCount = records.filter(
        (a) => ["pending", "confirmed"].includes(a.status)
    ).length;

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#087f7e]">
                        Patient Portal
                    </p>
                    <h1 className="mt-1 text-2xl font-bold text-[#17384a]">
                        My Visits
                    </h1>
                    <p className="mt-2 text-sm text-slate-500">
                        View and track all your clinic appointments.
                    </p>
                </div>

                <Link
                    href="/patient/appointments/new"
                    className="rounded-xl bg-[#087f7e] px-5 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#066e6d]"
                >
                    + Book Appointment
                </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-white p-5 shadow-sm">
                    <p className="text-2xl font-bold text-[#087f7e]">{records.length}</p>
                    <p className="mt-1 text-xs text-slate-500">Total Appointments</p>
                </div>
                <div className="rounded-xl bg-white p-5 shadow-sm">
                    <p className="text-2xl font-bold text-amber-600">{upcomingCount}</p>
                    <p className="mt-1 text-xs text-slate-500">Pending / Confirmed</p>
                </div>
                <div className="col-span-2 rounded-xl bg-white p-5 shadow-sm sm:col-span-1">
                    <p className="text-2xl font-bold text-emerald-600">
                        {records.filter((a) => a.status === "completed").length}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Completed</p>
                </div>
            </div>

            <section className="space-y-4">
                <h2 className="text-lg font-bold text-[#17384a]">
                    Appointment History
                </h2>

                {error ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                        Unable to load your appointments. Please try again.
                    </div>
                ) : records.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                        <p className="text-3xl">📅</p>
                        <h3 className="mt-3 font-semibold text-slate-800">
                            No appointments yet
                        </h3>
                        <p className="mt-2 text-sm text-slate-500">
                            Your appointments will appear here after booking.
                        </p>
                        <Link
                            href="/patient/appointments/new"
                            className="mt-5 inline-flex rounded-lg bg-[#087f7e] px-5 py-3 text-sm font-semibold text-white"
                        >
                            Book Your First Appointment
                        </Link>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {records.map((appointment) => (
                            <article key={appointment.id} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <h3 className="font-semibold text-slate-800">
                                            {appointment.doctor?.full_name ?? "Doctor unavailable"}
                                        </h3>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {appointment.doctor?.specialty ?? "Specialty unavailable"}
                                        </p>
                                        <p className="mt-3 text-sm text-slate-700">
                                            {formatDate(appointment.appointment_date)}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-500">
                                            {formatTime(appointment.start_time)} – {formatTime(appointment.end_time)}
                                        </p>
                                        <p className="mt-2 text-xs text-slate-500">
                                            Reason: {appointment.reason || "Not specified"}
                                        </p>
                                    </div>

                                    <div className="sm:text-right">
                                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Status
                                        </p>
                                        <StatusBadge status={appointment.status} />
                                    </div>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
