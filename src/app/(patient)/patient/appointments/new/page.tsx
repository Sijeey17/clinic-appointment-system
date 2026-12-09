
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { bookAppointment } from "./actions";

type BookingPageProps = {
    searchParams: Promise<{
        doctor?: string;
        date?: string;
        message?: string;
    }>;
};

function validDate(date: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;

    const parsed = new Date(`${date}T00:00:00.000Z`);

    return (
        !Number.isNaN(parsed.getTime()) &&
        parsed.toISOString().slice(0, 10) === date
    );
}

function toMinutes(time: string) {
    const [hours, minutes] = time.slice(0, 5).split(":").map(Number);
    return hours * 60 + minutes;
}

function formatTime(minutes: number) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    const period = hours >= 12 ? "PM" : "AM";
    const displayHour = hours % 12 || 12;

    return `${displayHour}:${String(mins).padStart(2, "0")} ${period}`;
}

export default function NewAppointmentPage({
    searchParams,
}: BookingPageProps) {
    return (
        <Suspense
            fallback={
                <div className="py-10 text-center text-slate-500">
                    Loading appointment booking...
                </div>
            }
        >
            <BookingPageContent searchParams={searchParams} />
        </Suspense>
    );
}

async function BookingPageContent({
    searchParams,
}: BookingPageProps) {
    await connection();

    const params = await searchParams;

    const selectedDoctor = params.doctor ?? "";
    const selectedDate =
        params.date && validDate(params.date) ? params.date : "";
    const message = params.message ?? "";

    const supabase = await createClient();

    const { data: doctors, error: doctorsError } = await supabase
        .from("doctors")
        .select("id, full_name, specialty, description, consultation_fee")
        .eq("is_active", true)
        .order("full_name");

    const doctorList = doctors ?? [];

    const doctorExists = doctorList.some(
        (doctor) => doctor.id === selectedDoctor
    );

    let schedule = null;
    let unavailable = false;
    let bookedAppointments: {
        start_time: string;
        end_time: string;
    }[] = [];

    let availabilityError = "";

    if (selectedDoctor && selectedDate && doctorExists) {
        const weekday = new Date(
            `${selectedDate}T00:00:00.000Z`
        ).getUTCDay();

        const [
            scheduleResult,
            unavailableResult,
            appointmentsResult,
        ] = await Promise.all([
            supabase
                .from("doctor_schedules")
                .select("start_time, end_time, slot_duration, is_available")
                .eq("doctor_id", selectedDoctor)
                .eq("day_of_week", weekday)
                .eq("is_available", true)
                .maybeSingle(),

            supabase
                .from("doctor_unavailable_dates")
                .select("id")
                .eq("doctor_id", selectedDoctor)
                .eq("unavailable_date", selectedDate)
                .maybeSingle(),

            supabase
                .from("appointments")
                .select("start_time, end_time")
                .eq("doctor_id", selectedDoctor)
                .eq("appointment_date", selectedDate)
                .in("status", ["pending", "confirmed"]),
        ]);

        if (
            scheduleResult.error ||
            unavailableResult.error ||
            appointmentsResult.error
        ) {
            availabilityError = "Unable to retrieve appointment availability.";
        } else {
            schedule = scheduleResult.data;
            unavailable = Boolean(unavailableResult.data);
            bookedAppointments = appointmentsResult.data ?? [];
        }
    }

    const availableSlots: {
        value: string;
        label: string;
    }[] = [];

    if (
        schedule &&
        !unavailable &&
        schedule.slot_duration > 0 &&
        !availabilityError
    ) {
        const start = toMinutes(schedule.start_time);
        const end = toMinutes(schedule.end_time);
        const duration = schedule.slot_duration;

        for (
            let time = start;
            time + duration <= end;
            time += duration
        ) {
            const slotEnd = time + duration;

            const isBooked = bookedAppointments.some((appointment) => {
                const bookedStart = toMinutes(appointment.start_time);
                const bookedEnd = toMinutes(appointment.end_time);

                return time < bookedEnd && slotEnd > bookedStart;
            });

            if (!isBooked) {
                const hours = Math.floor(time / 60);
                const minutes = time % 60;

                const value =
                    `${String(hours).padStart(2, "0")}:` +
                    `${String(minutes).padStart(2, "0")}`;

                availableSlots.push({
                    value,
                    label: formatTime(time),
                });
            }
        }
    }

    const selectedDoctorInfo = doctorList.find(
        (doctor) => doctor.id === selectedDoctor
    );

    return (
        <div className="mx-auto max-w-5xl space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Book an Appointment
                </h1>

                <p className="mt-1 text-slate-500">
                    Choose a doctor, select a date, and reserve an available time.
                </p>
            </div>

            {/* Message */}
            {message && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
                    {message}
                </div>
            )}

            {doctorsError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Unable to load doctors: {doctorsError.message}
                </div>
            )}

            {/* Doctor and Date Selection */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-lg font-semibold text-slate-900">
                    1. Choose Doctor and Appointment Date
                </h2>

                {doctorList.length === 0 ? (
                    <p className="rounded-lg bg-slate-50 p-5 text-sm text-slate-500">
                        No active doctors are currently available.
                    </p>
                ) : (
                    <form method="GET" className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label
                                    htmlFor="doctor"
                                    className="mb-1 block text-sm font-medium text-slate-700"
                                >
                                    Select Doctor *
                                </label>

                                <select
                                    id="doctor"
                                    name="doctor"
                                    required
                                    defaultValue={selectedDoctor}
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3"
                                >
                                    <option value="" disabled>
                                        Choose a doctor
                                    </option>

                                    {doctorList.map((doctor) => (
                                        <option
                                            key={doctor.id}
                                            value={doctor.id}
                                        >
                                            {doctor.full_name} — {doctor.specialty}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="date"
                                    className="mb-1 block text-sm font-medium text-slate-700"
                                >
                                    Appointment Date *
                                </label>

                                <input
                                    id="date"
                                    name="date"
                                    type="date"
                                    required
                                    defaultValue={selectedDate}
                                    className="w-full rounded-lg border border-slate-300 px-3 py-3"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="rounded-lg bg-blue-600 px-5 py-3 font-medium text-white hover:bg-blue-700"
                        >
                            Check Available Times
                        </button>
                    </form>
                )}
            </section>

            {/* Doctor Information */}
            {selectedDoctorInfo && (
                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-3 text-lg font-semibold text-slate-900">
                        Selected Doctor
                    </h2>

                    <p className="text-lg font-semibold text-blue-700">
                        {selectedDoctorInfo.full_name}
                    </p>

                    <p className="text-sm text-slate-600">
                        {selectedDoctorInfo.specialty}
                    </p>

                    {selectedDoctorInfo.description && (
                        <p className="mt-2 text-sm text-slate-500">
                            {selectedDoctorInfo.description}
                        </p>
                    )}

                    <p className="mt-3 font-medium text-slate-800">
                        Consultation Fee:{" "}
                        {selectedDoctorInfo.consultation_fee == null
                            ? "Not specified"
                            : `₱${Number(selectedDoctorInfo.consultation_fee).toFixed(2)}`}
                    </p>
                </section>
            )}

            {/* Available Time Slots */}
            {selectedDoctor && selectedDate && (
                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-2 text-lg font-semibold text-slate-900">
                        2. Available Appointment Times
                    </h2>

                    <p className="mb-5 text-sm text-slate-500">
                        Available times for {selectedDate}
                    </p>

                    {availabilityError ? (
                        <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                            {availabilityError}
                        </p>
                    ) : unavailable ? (
                        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-700">
                            This doctor is unavailable on the selected date.
                        </p>
                    ) : !schedule ? (
                        <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                            This doctor has no available schedule on the selected weekday.
                        </p>
                    ) : availableSlots.length === 0 ? (
                        <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                            All appointment slots are booked for this date.
                        </p>
                    ) : (
                        <>
                            <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                                {availableSlots.map((slot) => (
                                    <div
                                        key={slot.value}
                                        className="rounded-lg border border-green-200 bg-green-50 p-3 text-center text-sm font-medium text-green-800"
                                    >
                                        {slot.label}
                                    </div>
                                ))}
                            </div>

                            <form
                                action={bookAppointment}
                                className="space-y-4 border-t border-slate-200 pt-5"
                            >
                                <input
                                    type="hidden"
                                    name="doctor_id"
                                    value={selectedDoctor}
                                />

                                <input
                                    type="hidden"
                                    name="appointment_date"
                                    value={selectedDate}
                                />

                                <div>
                                    <label
                                        htmlFor="start_time"
                                        className="mb-1 block text-sm font-medium text-slate-700"
                                    >
                                        Choose Your Appointment Time *
                                    </label>

                                    <select
                                        id="start_time"
                                        name="start_time"
                                        required
                                        defaultValue=""
                                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3"
                                    >
                                        <option value="" disabled>
                                            Select an available time
                                        </option>

                                        {availableSlots.map((slot) => (
                                            <option
                                                key={slot.value}
                                                value={slot.value}
                                            >
                                                {slot.label}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label
                                        htmlFor="reason"
                                        className="mb-1 block text-sm font-medium text-slate-700"
                                    >
                                        Reason for Appointment
                                    </label>

                                    <textarea
                                        id="reason"
                                        name="reason"
                                        rows={3}
                                        maxLength={1000}
                                        placeholder="Briefly describe the reason for your visit..."
                                        className="w-full rounded-lg border border-slate-300 px-3 py-3"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    className="w-full rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
                                >
                                    Submit Appointment Request
                                </button>

                                <p className="text-center text-xs text-slate-500">
                                    Your appointment will be submitted with Pending status.
                                </p>
                            </form>
                        </>
                    )}
                </section>
            )}
        </div>
    );
}
