
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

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

type DoctorRow = {
    id: string;
    full_name: string;
    specialty: string;
};

function formatDate(date: string) {
    return new Date(`${date}T00:00:00`).toLocaleDateString(
        "en-PH",
        {
            weekday: "short",
            month: "long",
            day: "numeric",
            year: "numeric",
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
        completed: "bg-emerald-100 text-emerald-700",
        rejected: "bg-red-100 text-red-700",
        cancelled: "bg-slate-200 text-slate-600",
    };

    return (
        <span
            className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                styles[status] ?? "bg-slate-100 text-slate-600"
            }`}
        >
            {status}
        </span>
    );
}

export default function PatientDashboard() {
    return (
        <Suspense
            fallback={
                <div className="py-12 text-center text-slate-500">
                    Loading your dashboard...
                </div>
            }
        >
            <PatientDashboardContent />
        </Suspense>
    );
}

async function PatientDashboardContent() {
    await connection();

    const { user, profile } = await requireRole("patient");
    const supabase = await createClient();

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
        .eq("patient_id", user.id)
        .order("appointment_date", { ascending: false })
        .order("start_time", { ascending: false });

    if (error) {
        console.error("Patient appointments error:", error);
    }

    const appointments = (
        appointmentData ?? []
    ) as unknown as AppointmentRow[];

    const doctorIds = [
        ...new Set(appointments.map((a) => a.doctor_id)),
    ];

    const { data: doctorData, error: doctorError } =
        doctorIds.length > 0
            ? await supabase
                  .from("doctors")
                  .select("id, full_name, specialty")
                  .in("id", doctorIds)
            : { data: [], error: null };

    if (doctorError) {
        console.error("Doctor fetch error:", doctorError);
    }

    const doctors = (doctorData ?? []) as unknown as DoctorRow[];

    const doctorMap = new Map(
        doctors.map((doctor) => [doctor.id, doctor])
    );

    const appointmentRecords = appointments.map((appointment) => ({
        ...appointment,
        doctor: doctorMap.get(appointment.doctor_id) ?? null,
    }));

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
    };

    // Find the next upcoming pending or confirmed appointment.
    const now = new Date();
    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
    ].join("-");

    const nextAppointment = appointmentRecords
        .filter((appointment) => {
            return (
                (appointment.status === "pending" ||
                    appointment.status === "confirmed") &&
                appointment.appointment_date >= today
            );
        })
        .sort((a, b) => {
            const dateA = `${a.appointment_date}T${a.start_time}`;
            const dateB = `${b.appointment_date}T${b.start_time}`;
            return dateA.localeCompare(dateB);
        })[0];

    return (
        <div className="space-y-5">

            {/* Welcome and Main Actions */}
            <section className="grid gap-3 lg:grid-cols-[1fr_1fr]">

                {/* Next Visit */}
                <div className="relative overflow-hidden rounded-2xl bg-[#087f7e] p-6 text-white shadow-sm">
                    <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/5" />

                    <p className="text-[10px] font-bold uppercase tracking-wider text-teal-100">
                        Your Next Visit
                    </p>

                    {nextAppointment ? (
                        <div className="relative mt-4">
                            <div className="flex items-center gap-3">
                                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-lg font-bold">
                                    {nextAppointment.doctor?.full_name
                                        ?.split(" ")
                                        .map((part) => part[0])
                                        .slice(0, 2)
                                        .join("") ?? "DR"}
                                </div>

                                <div>
                                    <h3 className="font-semibold">
                                        {nextAppointment.doctor?.full_name ??
                                            "Doctor information unavailable"}
                                    </h3>

                                    <p className="text-xs text-teal-100">
                                        {nextAppointment.doctor?.specialty ??
                                            "Specialty unavailable"}
                                    </p>
                                </div>
                            </div>

                            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-teal-50">
                                <span>
                                    {formatDate(
                                        nextAppointment.appointment_date
                                    )}
                                </span>
                                <span>·</span>
                                <span>
                                    {formatTime(nextAppointment.start_time)}
                                </span>
                                <span>·</span>
                                <StatusBadge
                                    status={nextAppointment.status}
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="relative mt-4">
                            <h3 className="text-lg font-semibold">
                                No upcoming visits
                            </h3>
                            <p className="mt-2 text-sm text-teal-100">
                                Book an appointment to get started.
                            </p>
                        </div>
                    )}
                </div>

                {/* Book Appointment */}
                <a
                    href="/patient/appointments/new"
                    className="flex min-h-24 items-center justify-center gap-3 rounded-2xl bg-[#087f7e] px-6 py-5 text-center font-semibold text-white shadow-sm transition hover:bg-[#066e6d]"
                >
                    <span className="text-xl">＋</span>
                    <span>Book an appointment</span>
                </a>
            </section>

            {/* Appointment Statistics */}
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {[
                    {
                        label: "Total Visits",
                        value: counts.total,
                    },
                    {
                        label: "Pending",
                        value: counts.pending,
                    },
                    {
                        label: "Confirmed",
                        value: counts.confirmed,
                    },
                    {
                        label: "Completed",
                        value: counts.completed,
                    },
                ].map((item) => (
                    <div
                        key={item.label}
                        className="rounded-xl bg-[#e5f4f2] p-4"
                    >
                        <p className="text-2xl font-bold text-[#087f7e]">
                            {item.value}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                            {item.label}
                        </p>
                    </div>
                ))}
            </section>

            {/* Quick Information Cards */}
            <section className="grid gap-3 md:grid-cols-3">
                <a
                    href="#appointments"
                    className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e5f4f2] text-[#087f7e]">
                            <span className="text-lg">▤</span>
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-slate-800">
                                Appointment Records
                            </h3>
                            <p className="text-xs text-slate-400">
                                View your visit history
                            </p>
                        </div>
                    </div>
                    <span className="text-slate-400">›</span>
                </a>

                <a
                    href="/patient/appointments/new"
                    className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e5f4f2] text-[#087f7e]">
                            <span className="text-lg">＋</span>
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-slate-800">
                                Book a Visit
                            </h3>
                            <p className="text-xs text-slate-400">
                                Find an available doctor
                            </p>
                        </div>
                    </div>
                    <span className="text-slate-400">›</span>
                </a>

                <a
                    href="/patient/profile"
                    className="flex items-center justify-between rounded-xl bg-white p-4 shadow-sm transition hover:shadow-md"
                >
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e5f4f2] text-[#087f7e]">
                            <span className="text-lg">♙</span>
                        </div>
                        <div>
                            <h3 className="text-sm font-semibold text-slate-800">
                                My Profile
                            </h3>
                            <p className="text-xs text-slate-400">
                                Manage your account
                            </p>
                        </div>
                    </div>
                    <span className="text-slate-400">›</span>
                </a>
            </section>

            {/* Appointment History */}
            <section id="appointments" className="space-y-4 pt-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="text-xl font-bold text-[#17384a]">
                            My Appointments
                        </h3>
                        <p className="mt-1 text-xs text-slate-500">
                            Track your appointments and their latest status.
                        </p>
                    </div>

                    <a
                        href="/patient/dashboard"
                        className="text-sm font-semibold text-[#087f7e] hover:underline"
                    >
                        ↻ Refresh appointments
                    </a>
                </div>

                {error ? (
                    <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                        Unable to load your appointments. Please refresh.
                    </div>
                ) : appointmentRecords.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                        <div className="text-4xl">📅</div>

                        <h4 className="mt-4 font-semibold text-slate-800">
                            No appointments yet
                        </h4>

                        <p className="mt-2 text-sm text-slate-500">
                            Your booked appointments will appear here.
                        </p>

                        <a
                            href="/patient/appointments/new"
                            className="mt-5 inline-flex rounded-lg bg-[#087f7e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#066e6d]"
                        >
                            Book Your First Appointment
                        </a>
                    </div>
                ) : (
                    <div className="space-y-3">
                        {appointmentRecords.map((appointment) => (
                            <article
                                key={appointment.id}
                                className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm transition hover:shadow-md"
                            >
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                                    <div className="flex items-start gap-3">
                                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#e5f4f2] text-lg text-[#087f7e]">
                                            ✚
                                        </div>

                                        <div>
                                            <h4 className="font-semibold text-slate-800">
                                                {appointment.doctor?.full_name ??
                                                    "Doctor information unavailable"}
                                            </h4>

                                            <p className="mt-1 text-xs text-slate-500">
                                                {appointment.doctor?.specialty ??
                                                    "Specialty unavailable"}
                                            </p>

                                            <p className="mt-2 text-xs text-slate-600">
                                                {formatDate(
                                                    appointment.appointment_date
                                                )}
                                                {" · "}
                                                {formatTime(
                                                    appointment.start_time
                                                )}
                                                {" – "}
                                                {formatTime(
                                                    appointment.end_time
                                                )}
                                            </p>

                                            <p className="mt-2 text-xs text-slate-500">
                                                Reason: {appointment.reason ||
                                                    "Not specified"}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-col items-start gap-2 sm:items-end">
                                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                                            Appointment Status
                                        </p>

                                        <StatusBadge
                                            status={appointment.status}
                                        />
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
