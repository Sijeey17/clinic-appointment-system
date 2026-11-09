import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type UserRole = "patient" | "admin";

export async function requireRole(requiredRole: UserRole) {
    const supabase = await createClient();

    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        redirect("/login");
    }

    const { data: profile, error } = await supabase
        .from("profiles")
        .select("id, full_name, email, phone, role")
        .eq("id", user.id)
        .single();

    if (error || !profile) {
        redirect("/login?error=Account%20profile%20not%20found.");
    }

    if (profile.role !== requiredRole) {
        if (profile.role === "admin") {
            redirect("/admin/dashboard");
        }

        redirect("/patient/dashboard");
    }

    return {
        user,
        profile,
    };
}