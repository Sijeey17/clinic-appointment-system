
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import { logActivity } from "@/lib/activity-logs";

type AppointmentStatus =
    | "confirmed"
    | "rejected"
    | "cancelled"
    | "completed";

export async function updateAppointmentStatus(
    formData: FormData
) {
    const { user } = await requireRole("admin");

    const supabase = await createClient();

    const appointmentId = String(
        formData.get("appointment_id") ?? ""
    );

    const newStatus = String(
        formData.get("status") ?? ""
    ) as AppointmentStatus;

    const allowedStatuses: AppointmentStatus[] = [
        "confirmed",
        "rejected",
        "cancelled",
        "completed",
    ];

    if (
        !appointmentId ||
        !allowedStatuses.includes(newStatus)
    ) {
        redirect("/admin/appointments?error=Invalid%20request");
    }

    const { data: appointment, error: fetchError } =
        await supabase
            .from("appointments")
            .select("id, status")
            .eq("id", appointmentId)
            .single();

    if (fetchError || !appointment) {
        redirect("/admin/appointments?error=Appointment%20not%20found");
    }

    const currentStatus = appointment.status;

    const validTransition =
        (currentStatus === "pending" &&
            ["confirmed", "rejected", "cancelled"].includes(newStatus)) ||
        (currentStatus === "confirmed" &&
            ["completed", "cancelled"].includes(newStatus));

    if (!validTransition) {
        redirect(
            "/admin/appointments?error=This%20status%20change%20is%20not%20allowed"
        );
    }

    const { error: updateError } = await supabase
        .from("appointments")
        .update({ status: newStatus })
        .eq("id", appointmentId);

    if (updateError) {
        console.error("Appointment update error:", updateError);

        redirect(
            "/admin/appointments?error=Failed%20to%20update%20appointment"
        );
    }

    await logActivity(supabase, {
        actorId: user.id,
        action: "UPDATE_STATUS",
        module: "Appointments",
        description: `Changed appointment status from ${currentStatus} to ${newStatus}.`,
        entityId: appointmentId,
    });

    revalidatePath("/admin/appointments");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/reports");
    revalidatePath("/admin/logs");
    revalidatePath("/patient/dashboard");

    redirect("/admin/appointments?success=Appointment%20updated%20successfully");
}
