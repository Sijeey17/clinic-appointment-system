
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export async function updatePatientProfile(formData: FormData) {
    const { user } = await requireRole("patient");

    const fullName = String(formData.get("full_name") ?? "").trim();
    const phone = String(formData.get("phone") ?? "").trim();

    if (!fullName) {
        redirect("/patient/profile?error=Full%20name%20is%20required.");
    }

    if (fullName.length > 100) {
        redirect("/patient/profile?error=Full%20name%20must%20be%20100%20characters%20or%20less.");
    }

    if (phone.length > 30) {
        redirect("/patient/profile?error=Phone%20number%20is%20too%20long.");
    }

    const supabase = await createClient();

    const { error } = await supabase
        .from("profiles")
        .update({
            full_name: fullName,
            phone: phone || null,
        })
        .eq("id", user.id);

    if (error) {
        console.error("PATIENT PROFILE UPDATE ERROR:", error);

        redirect(
            `/patient/profile?error=${encodeURIComponent(
                "Unable to update your profile. Please try again."
            )}`
        );
    }

    revalidatePath("/patient/profile");
    revalidatePath("/patient/dashboard");

    redirect("/patient/profile?success=Profile%20updated%20successfully!");
}
