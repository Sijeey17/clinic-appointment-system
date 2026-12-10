
"use server";

import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export async function markPatientNotificationRead(
    notificationId: string
) {
    const { profile } = await requireRole("patient");
    const supabase = await createClient();

    const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", notificationId)
        .eq("recipient_id", profile.id)
        .is("read_at", null);

    if (error) {
        console.error("MARK PATIENT NOTIFICATION ERROR:", error);
        throw new Error("Unable to mark notification as read.");
    }

    return { success: true };
}

export async function markAllPatientNotificationsRead() {
    const { profile } = await requireRole("patient");
    const supabase = await createClient();

    const { error } = await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("recipient_id", profile.id)
        .is("read_at", null);

    if (error) {
        console.error("MARK ALL PATIENT NOTIFICATIONS ERROR:", error);
        throw new Error("Unable to mark notifications as read.");
    }

    return { success: true };
}
