
"use server";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function finish(message: string): never {
    redirect(
        `/admin/schedules?message=${encodeURIComponent(message)}`
    );
}

function refreshSchedulePages() {
    revalidatePath("/admin/schedules");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/reports");
    revalidatePath("/admin/logs");
    revalidatePath("/patient/dashboard");
    revalidatePath("/patient/appointments/new");
}

const dayNames = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

export async function saveDoctorSchedule(formData: FormData) {
    const { user } = await requireRole("admin");
    const supabase = await createClient();

    const doctor_id = String(formData.get("doctor_id") ?? "").trim();
    const day_of_week = Number(formData.get("day_of_week"));
    const start_time = String(formData.get("start_time") ?? "").trim();
    const end_time = String(formData.get("end_time") ?? "").trim();
    const slot_duration = Number(formData.get("slot_duration"));
    const is_available =
        formData.get("is_available") === "true";

    if (
        !doctor_id ||
        !Number.isInteger(day_of_week) ||
        day_of_week < 0 ||
        day_of_week > 6
    ) {
        finish("Please select a valid doctor and day.");
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
        !timePattern.test(start_time) ||
        !timePattern.test(end_time) ||
        start_time >= end_time
    ) {
        finish("Please enter a valid schedule time.");
    }

    if (![15, 30, 60].includes(slot_duration)) {
        finish("Please select a valid appointment duration.");
    }

    const { data: doctor, error: doctorError } = await supabase
        .from("doctors")
        .select("full_name")
        .eq("id", doctor_id)
        .single();

    if (doctorError || !doctor) {
        finish("Selected doctor was not found.");
    }

    const { error } = await supabase
        .from("doctor_schedules")
        .upsert(
            {
                doctor_id,
                day_of_week,
                start_time,
                end_time,
                slot_duration,
                is_available,
            },
            {
                onConflict: "doctor_id,day_of_week",
            }
        );

    if (error) {
        finish(`Unable to save schedule: ${error.message}`);
    }

    await logActivity(supabase, {
        actorId: user.id,
        action: "SAVE_SCHEDULE",
        module: "Schedules",
        description: `Saved ${dayNames[day_of_week]} schedule for ${doctor.full_name} (${start_time}–${end_time}).`,
        entityId: doctor_id,
    });

    refreshSchedulePages();
    finish("Doctor schedule saved successfully.");
}

export async function deleteDoctorSchedule(formData: FormData) {
    const { user } = await requireRole("admin");
    const supabase = await createClient();

    const id = String(formData.get("id") ?? "").trim();

    if (!id) {
        finish("Schedule ID is missing.");
    }

    const { data: schedule, error: fetchError } = await supabase
        .from("doctor_schedules")
        .select("doctor_id, day_of_week")
        .eq("id", id)
        .single();

    if (fetchError || !schedule) {
        finish("Schedule not found.");
    }

    const { data: doctor } = await supabase
        .from("doctors")
        .select("full_name")
        .eq("id", schedule.doctor_id)
        .maybeSingle();

    const { error } = await supabase
        .from("doctor_schedules")
        .delete()
        .eq("id", id);

    if (error) {
        finish(`Unable to delete schedule: ${error.message}`);
    }

    await logActivity(supabase, {
        actorId: user.id,
        action: "DELETE_SCHEDULE",
        module: "Schedules",
        description: `Deleted ${dayNames[schedule.day_of_week]} schedule for ${doctor?.full_name ?? "a doctor"}.`,
        entityId: id,
    });

    refreshSchedulePages();
    finish("Schedule deleted successfully.");
}

export async function addUnavailableDate(formData: FormData) {
    const { user } = await requireRole("admin");
    const supabase = await createClient();

    const doctor_id = String(formData.get("doctor_id") ?? "").trim();
    const unavailable_date = String(
        formData.get("unavailable_date") ?? ""
    ).trim();
    const reason = String(formData.get("reason") ?? "").trim();

    if (!doctor_id || !unavailable_date) {
        finish("Please select a doctor and unavailable date.");
    }

    const parsedDate = new Date(
        `${unavailable_date}T00:00:00.000Z`
    );

    if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate.toISOString().slice(0, 10) !== unavailable_date
    ) {
        finish("Please enter a valid unavailable date.");
    }

    const { data: doctor, error: doctorError } = await supabase
        .from("doctors")
        .select("full_name")
        .eq("id", doctor_id)
        .single();

    if (doctorError || !doctor) {
        finish("Selected doctor was not found.");
    }

    const { data: unavailableRecord, error } = await supabase
        .from("doctor_unavailable_dates")
        .insert({
            doctor_id,
            unavailable_date,
            reason: reason || null,
        })
        .select("id")
        .single();

    if (error || !unavailableRecord) {
        finish(`Unable to block date: ${error?.message ?? "Unknown error"}`);
    }

    await logActivity(supabase, {
        actorId: user.id,
        action: "ADD_UNAVAILABLE_DATE",
        module: "Schedules",
        description: `Blocked ${unavailable_date} for ${doctor.full_name}${reason ? `. Reason: ${reason}` : ""}.`,
        entityId: unavailableRecord.id,
    });

    refreshSchedulePages();
    finish("Unavailable date added successfully.");
}

export async function deleteUnavailableDate(formData: FormData) {
    const { user } = await requireRole("admin");
    const supabase = await createClient();

    const id = String(formData.get("id") ?? "").trim();

    if (!id) {
        finish("Unavailable date ID is missing.");
    }

    const { data: record, error: fetchError } = await supabase
        .from("doctor_unavailable_dates")
        .select("doctor_id, unavailable_date")
        .eq("id", id)
        .single();

    if (fetchError || !record) {
        finish("Unavailable date not found.");
    }

    const { data: doctor } = await supabase
        .from("doctors")
        .select("full_name")
        .eq("id", record.doctor_id)
        .maybeSingle();

    const { error } = await supabase
        .from("doctor_unavailable_dates")
        .delete()
        .eq("id", id);

    if (error) {
        finish(`Unable to remove unavailable date: ${error.message}`);
    }

    await logActivity(supabase, {
        actorId: user.id,
        action: "REMOVE_UNAVAILABLE_DATE",
        module: "Schedules",
        description: `Removed unavailable date ${record.unavailable_date} for ${doctor?.full_name ?? "a doctor"}.`,
        entityId: id,
    });

    refreshSchedulePages();
    finish("Unavailable date removed successfully.");
}


export async function updateDoctorSchedule(formData: FormData) {
    const { user } = await requireRole("admin");
    const supabase = await createClient();

    const id = String(formData.get("id") ?? "").trim();
    const doctor_id = String(formData.get("doctor_id") ?? "").trim();
    const day_of_week = Number(formData.get("day_of_week"));
    const start_time = String(formData.get("start_time") ?? "").trim();
    const end_time = String(formData.get("end_time") ?? "").trim();
    const slot_duration = Number(formData.get("slot_duration"));
    const is_available = formData.get("is_available") === "true";

    if (!id || !doctor_id ||
        !Number.isInteger(day_of_week) ||
        day_of_week < 0 || day_of_week > 6) {
        finish("Please provide a valid schedule and doctor.");
    }

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (
        !timePattern.test(start_time) ||
        !timePattern.test(end_time) ||
        start_time >= end_time
    ) {
        finish("End time must be later than start time.");
    }

    if (![15, 30, 60].includes(slot_duration)) {
        finish("Please select a valid appointment duration.");
    }

    const { data: doctor, error: doctorError } = await supabase
        .from("doctors")
        .select("full_name")
        .eq("id", doctor_id)
        .single();

    if (doctorError || !doctor) {
        finish("Selected doctor was not found.");
    }

    const { data: existing, error: existingError } = await supabase
        .from("doctor_schedules")
        .select("id")
        .eq("id", id)
        .maybeSingle();

    if (existingError || !existing) {
        finish("Schedule not found.");
    }

    const { error } = await supabase
        .from("doctor_schedules")
        .update({
            doctor_id,
            day_of_week,
            start_time,
            end_time,
            slot_duration,
            is_available,
        })
        .eq("id", id);

    if (error) {
        finish(`Unable to update schedule: ${error.message}`);
    }

    await logActivity(supabase, {
        actorId: user.id,
        action: "UPDATE_SCHEDULE",
        module: "Schedules",
        description: `Updated ${dayNames[day_of_week]} schedule for ${doctor.full_name} (${start_time}–${end_time}).`,
        entityId: id,
    });

    refreshSchedulePages();
    finish("Doctor schedule updated successfully.");
}
