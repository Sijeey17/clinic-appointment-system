
"use server";

import { createClient } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function finish(message: string): never {
    redirect(`/admin/doctors?message=${encodeURIComponent(message)}`);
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
    const supabase = await createClient();
    let message = "Doctor added successfully.";
    let success = false;

    try {
        const doctor = getDoctorFields(formData);
        const { error } = await supabase.from("doctors").insert(doctor);

        if (error) {
            message = error.message;
        } else {
            success = true;
        }
    } catch (error) {
        message =
            error instanceof Error
                ? error.message
                : "Unable to add doctor.";
    }

    if (success) {
        revalidatePath("/admin/doctors");
        revalidatePath("/patient/dashboard");
        revalidatePath("/patient/appointments/new");
    }

    finish(message);
}

export async function updateDoctor(formData: FormData) {
    const supabase = await createClient();

    const id = String(formData.get("id") ?? "").trim();

    if (!id) {
        finish("Doctor ID is missing.");
    }

    let message = "Doctor updated successfully.";
    let success = false;

    try {
        const doctor = getDoctorFields(formData);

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
        revalidatePath("/admin/doctors");
        revalidatePath("/patient/dashboard");
        revalidatePath("/patient/appointments/new");
    }

    finish(message);
}

export async function toggleDoctorStatus(formData: FormData) {
    const supabase = await createClient();

    const id = String(formData.get("id") ?? "").trim();
    const is_active = formData.get("is_active") === "true";

    if (!id) {
        finish("Doctor ID is missing.");
    }

    const { error } = await supabase
        .from("doctors")
        .update({ is_active })
        .eq("id", id);

    if (error) {
        finish(error.message);
    }

    revalidatePath("/admin/doctors");
    revalidatePath("/patient/dashboard");
    revalidatePath("/patient/appointments/new");

    finish(
        is_active
            ? "Doctor activated successfully."
            : "Doctor deactivated successfully."
    );
}
