
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export async function deletePatient(formData: FormData) {
    await requireRole("admin");

    const patientId = String(
        formData.get("patient_id") ?? ""
    ).trim();

    if (!patientId) {
        redirect("/admin/patients?error=Invalid patient account.");
    }

    const supabase = await createClient();

    const { error } = await supabase.rpc(
        "delete_patient_account",
        {
            p_patient_id: patientId,
        }
    );

    if (error) {
        console.error("DELETE PATIENT ERROR:", error);

        redirect(
            `/admin/patients?error=${encodeURIComponent(
                error.message
            )}`
        );
    }

    revalidatePath("/admin/patients");
    revalidatePath("/admin/dashboard");
    revalidatePath("/admin/logs");
    revalidatePath("/admin/reports");

    redirect(
        "/admin/patients?success=Patient account deleted successfully."
    );
}
