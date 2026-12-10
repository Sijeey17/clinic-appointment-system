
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

export default function PatientRecordsPage() {
    return (
        <Suspense fallback={<div className="py-12 text-center text-slate-500">Loading your records...</div>}>
            <PatientRecordsContent />
        </Suspense>
    );
}

async function PatientRecordsContent() {
    await connection();

    const { user } = await requireRole("patient");
    const supabase = await createClient();

    const { data, error } = await supabase
        .from("appointments")
        .select("id, doctor_id, appointment_date, start_time, end_time, reason, status")
        .eq("patient_id", user.id)
        .eq("status", "completed")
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

    return (
        <div className="space-y-6">
            <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#087f7e]">
                    Patient Portal
                </p>
                <h1 className="mt-1 text-2xl font-bold text-[#17384a]">
                    My Records
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                    Review your completed clinic visits and appointment details.
                </p>
            </div>

            <div className="rounded-xl bg-[#e5f4f2] p-5">
                <p className="text-2xl font-bold text-[#087f7e]">
                    {records.length}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                    Completed appointments
                </p>
            </div>

            {error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                    Unable to load your records. Please try again.
                </div>
            ) : records.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <p className="text-3xl">📋</p>
                    <h3 className="mt-3 font-semibold text-slate-800">
                        No completed visits yet
                    </h3>
                    <p className="mt-2 text-sm text-slate-500">
                        Your completed appointments will appear here.
                    </p>
                    <Link
                        href="/patient/visits"
                        className="mt-5 inline-flex rounded-lg bg-[#087f7e] px-5 py-3 text-sm font-semibold text-white"
                    >
                        View My Visits
                    </Link>
                </div>
            ) : (
                <div className="space-y-3">
                    {records.map((record) => (
                        <article key={record.id} className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm">
                            <div className="flex items-start gap-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-lg text-emerald-700">
                                    ✓
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                        <div>
                                            <h3 className="font-semibold text-slate-800">
                                                {record.doctor?.full_name ?? "Doctor unavailable"}
                                            </h3>
                                            <p className="mt-1 text-xs text-slate-500">
                                                {record.doctor?.specialty ?? "Specialty unavailable"}
                                            </p>
                                        </div>

                                        <span className="w-fit rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                                            Completed
                                        </span>
                                    </div>

                                    <div className="mt-4 rounded-lg bg-slate-50 p-4">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Visit Date
                                        </p>
                                        <p className="mt-1 text-sm font-medium text-slate-700">
                                            {formatDate(record.appointment_date)}
                                        </p>

                                        <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Appointment Time
                                        </p>
                                        <p className="mt-1 text-sm text-slate-700">
                                            {formatTime(record.start_time)} – {formatTime(record.end_time)}
                                        </p>

                                        <p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Visit Reason
                                        </p>
                                        <p className="mt-1 text-sm text-slate-700">
                                            {record.reason || "No reason provided."}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}
