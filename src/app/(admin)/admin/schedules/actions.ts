
"use server";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function finish(message: string): never {
    redirect(
        `/admin/schedules?message=${encodeURIComponent(message)}`
    );
}

function refreshSchedulePages() {
    revalidatePath("/admin/schedules");
    revalidatePath("/patient/dashboard");
    revalidatePath("/patient/appointments/new");
}

export async function saveDoctorSchedule(formData: FormData) {
    await requireRole("admin");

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

    refreshSchedulePages();
    finish("Doctor schedule saved successfully.");
}

export async function deleteDoctorSchedule(formData: FormData) {
    await requireRole("admin");

    const supabase = await createClient();
    const id = String(formData.get("id") ?? "").trim();

    if (!id) {
        finish("Schedule ID is missing.");
    }

    const { error } = await supabase
        .from("doctor_schedules")
        .delete()
        .eq("id", id);

    if (error) {
        finish(`Unable to delete schedule: ${error.message}`);
    }

    refreshSchedulePages();
    finish("Schedule deleted successfully.");
}

export async function addUnavailableDate(formData: FormData) {
    await requireRole("admin");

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

    const { error } = await supabase
        .from("doctor_unavailable_dates")
        .insert({
            doctor_id,
            unavailable_date,
            reason: reason || null,
        });

    if (error) {
        finish(`Unable to block date: ${error.message}`);
    }

    refreshSchedulePages();
    finish("Unavailable date added successfully.");
}

export async function deleteUnavailableDate(formData: FormData) {
    await requireRole("admin");

    const supabase = await createClient();
    const id = String(formData.get("id") ?? "").trim();

    if (!id) {
        finish("Unavailable date ID is missing.");
    }

    const { error } = await supabase
        .from("doctor_unavailable_dates")
        .delete()
        .eq("id", id);

    if (error) {
        finish(`Unable to remove unavailable date: ${error.message}`);
    }

    refreshSchedulePages();
    finish("Unavailable date removed successfully.");
}
