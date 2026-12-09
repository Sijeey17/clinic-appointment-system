
"use server";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function finish(message: string): never {
    redirect(`/admin/doctors?message=${encodeURIComponent(message)}`);
}

function refreshDoctorPages() {
    revalidatePath("/admin/doctors");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/reports");
    revalidatePath("/admin/logs");
    revalidatePath("/patient/dashboard");
    revalidatePath("/patient/appointments/new");
}

function getDoctorFields(formData: FormData) {
    const full_name = String(formData.get("full_name") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();
    const specialty = String(formData.get("specialty") ?? "").trim();
    const description = String(formData.get("description") ?? "").trim();
    const feeValue = String(formData.get("consultation_fee") ?? "").trim();

    const consultation_fee =
        feeValue === "" ? null : Number(feeValue);

    if (!full_name || !email || !specialty) {
        throw new Error("Please complete all required fields.");
    }

    if (
        consultation_fee !== null &&
        (!Number.isFinite(consultation_fee) || consultation_fee < 0)
    ) {
        throw new Error("Please enter a valid consultation fee.");
    }

    return {
        full_name,
        email,
        phone: phone || null,
        specialty,
        description: description || null,
        consultation_fee,
    };
}

export async function createDoctor(formData: FormData) {
    const { user } = await requireRole("admin");
    const supabase = await createClient();

    let message = "Doctor added successfully.";
    let success = false;
    let doctorId = "";
    let doctorName = "";

    try {
        const doctor = getDoctorFields(formData);
        doctorName = doctor.full_name;

        const { data, error } = await supabase
            .from("doctors")
            .insert(doctor)
            .select("id")
            .single();

        if (error) {
            message = error.message;
        } else {
            success = true;
            doctorId = data.id;
        }
    } catch (error) {
        message =
            error instanceof Error
                ? error.message
                : "Unable to add doctor.";
    }

    if (success) {
        await logActivity(supabase, {
            actorId: user.id,
            action: "CREATE",
            module: "Doctors",
            description: `Added doctor ${doctorName}.`,
            entityId: doctorId,
        });

        refreshDoctorPages();
    }

    finish(message);
}

export async function updateDoctor(formData: FormData) {
    const { user } = await requireRole("admin");
    const supabase = await createClient();

    const id = String(formData.get("id") ?? "").trim();

    if (!id) {
        finish("Doctor ID is missing.");
    }

    let message = "Doctor updated successfully.";
    let success = false;
    let doctorName = "";

    try {
        const doctor = getDoctorFields(formData);
        doctorName = doctor.full_name;

        const { error } = await supabase
            .from("doctors")
            .update(doctor)
            .eq("id", id);

        if (error) {
            message = error.message;
        } else {
            success = true;
        }
    } catch (error) {
        message =
            error instanceof Error
                ? error.message
                : "Unable to update doctor.";
    }

    if (success) {
        await logActivity(supabase, {
            actorId: user.id,
            action: "UPDATE",
            module: "Doctors",
            description: `Updated doctor information for ${doctorName}.`,
            entityId: id,
        });

        refreshDoctorPages();
    }

    finish(message);
}

export async function toggleDoctorStatus(formData: FormData) {
    const { user } = await requireRole("admin");
    const supabase = await createClient();

    const id = String(formData.get("id") ?? "").trim();
    const is_active = formData.get("is_active") === "true";

    if (!id) {
        finish("Doctor ID is missing.");
    }

    const { data: doctor, error: fetchError } = await supabase
        .from("doctors")
        .select("full_name")
        .eq("id", id)
        .single();

    if (fetchError || !doctor) {
        finish("Doctor not found.");
    }

    const { error } = await supabase
        .from("doctors")
        .update({ is_active })
        .eq("id", id);

    if (error) {
        finish(error.message);
    }

    await logActivity(supabase, {
        actorId: user.id,
        action: is_active ? "ACTIVATE" : "DEACTIVATE",
        module: "Doctors",
        description: `${is_active ? "Activated" : "Deactivated"} doctor ${doctor.full_name}.`,
        entityId: id,
    });

    refreshDoctorPages();

    finish(
        is_active
            ? "Doctor activated successfully."
            : "Doctor deactivated successfully."
    );
}
