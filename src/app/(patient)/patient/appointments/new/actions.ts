
"use server";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function finish(message: string, doctorId = "", date = ""): never {
    const params = new URLSearchParams({ message });

    if (doctorId) params.set("doctor", doctorId);
    if (date) params.set("date", date);

    redirect(`/patient/appointments/new?${params.toString()}`);
}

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

function toTime(minutes: number) {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;

    return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}:00`;
}

export async function bookAppointment(formData: FormData) {
    const { user } = await requireRole("patient");
    const supabase = await createClient();

    const doctorId = String(formData.get("doctor_id") ?? "").trim();
    const date = String(formData.get("appointment_date") ?? "").trim();
    const startTime = String(formData.get("start_time") ?? "").trim();
    const reason = String(formData.get("reason") ?? "").trim();

    if (!doctorId || !validDate(date) || !startTime) {
        finish("Please complete the appointment details.", doctorId, date);
    }

    const startMinutes = toMinutes(startTime);

    if (
        !Number.isInteger(startMinutes) ||
        startMinutes < 0 ||
        startMinutes >= 1440
    ) {
        finish("Invalid appointment time.", doctorId, date);
    }

    // Verify that the doctor exists and is active.
    const { data: doctor, error: doctorError } = await supabase
        .from("doctors")
        .select("id, is_active")
        .eq("id", doctorId)
        .eq("is_active", true)
        .maybeSingle();

    if (doctorError || !doctor) {
        finish("This doctor is unavailable.", doctorId, date);
    }

    // Find the doctor's schedule for the selected weekday.
    const weekday = new Date(`${date}T00:00:00.000Z`).getUTCDay();

    const { data: schedule, error: scheduleError } = await supabase
        .from("doctor_schedules")
        .select("start_time, end_time, slot_duration, is_available")
        .eq("doctor_id", doctorId)
        .eq("day_of_week", weekday)
        .eq("is_available", true)
        .maybeSingle();

    if (scheduleError || !schedule) {
        finish("The doctor has no available schedule on this day.", doctorId, date);
    }

    // Check whether the doctor has blocked this date.
    const { data: blockedDate, error: blockedError } = await supabase
        .from("doctor_unavailable_dates")
        .select("id")
        .eq("doctor_id", doctorId)
        .eq("unavailable_date", date)
        .maybeSingle();

    if (blockedError) {
        finish("Unable to verify doctor availability.", doctorId, date);
    }

    if (blockedDate) {
        finish("The doctor is unavailable on this date.", doctorId, date);
    }

    const duration = schedule.slot_duration;
    const endMinutes = startMinutes + duration;

    const scheduleStart = toMinutes(schedule.start_time);
    const scheduleEnd = toMinutes(schedule.end_time);

    // Ensure the selected time is within the working schedule.
    if (
        startMinutes < scheduleStart ||
        endMinutes > scheduleEnd ||
        (startMinutes - scheduleStart) % duration !== 0
    ) {
        finish("That time is outside the doctor's available slots.", doctorId, date);
    }

    const endTime = toTime(endMinutes);

    // Check existing pending and confirmed appointments.
    const { data: existingAppointments, error: appointmentsError } =
        await supabase
            .from("appointments")
            .select("start_time, end_time")
            .eq("doctor_id", doctorId)
            .eq("appointment_date", date)
            .in("status", ["pending", "confirmed"]);

    if (appointmentsError) {
        finish("Unable to check existing appointments.", doctorId, date);
    }

    const hasConflict = (existingAppointments ?? []).some((appointment) => {
        const existingStart = toMinutes(appointment.start_time);
        const existingEnd = toMinutes(appointment.end_time);

        return startMinutes < existingEnd && endMinutes > existingStart;
    });

    if (hasConflict) {
        finish("Sorry, that time slot has already been booked.", doctorId, date);
    }

    // The database exclusion constraint provides the final
    // protection against simultaneous overlapping bookings.
    const { error: insertError } = await supabase
        .from("appointments")
        .insert({
            patient_id: user.id,
            doctor_id: doctorId,
            appointment_date: date,
            start_time: toTime(startMinutes),
            end_time: endTime,
            reason: reason || null,
            status: "pending",
        });

    if (insertError) {
        if (insertError.code === "23P01") {
            finish("That appointment slot was just taken. Please choose another.", doctorId, date);
        }

        finish(`Unable to book appointment: ${insertError.message}`, doctorId, date);
    }

    revalidatePath("/patient/appointments/new");
    revalidatePath("/patient/dashboard");
    revalidatePath("/admin/appointments");

    redirect("/patient/dashboard?message=Appointment%20request%20submitted%20successfully.");
}
