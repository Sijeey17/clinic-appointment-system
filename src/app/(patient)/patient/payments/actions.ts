
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

export async function processDemoPayment(formData: FormData) {
    const { user } = await requireRole("patient");

    const appointmentId = String(
        formData.get("appointment_id") ?? ""
    );

    const paymentMethod = String(
        formData.get("payment_method") ?? ""
    );

    if (!appointmentId) {
        redirect("/patient/payments?error=Invalid appointment.");
    }

    const allowedMethods = [
        "cash",
        "card",
        "bank_transfer",
    ];

    if (!allowedMethods.includes(paymentMethod)) {
        redirect("/patient/payments?error=Invalid payment method.");
    }

    const supabase = await createClient();

    const { data, error } = await supabase.rpc(
        "simulate_appointment_payment",
        {
            p_appointment_id: appointmentId,
            p_payment_method: paymentMethod,
        }
    );

    if (error) {
        console.error("DEMO PAYMENT ERROR:", error.message);

        redirect(
            `/patient/payments?error=${encodeURIComponent(error.message)}`
        );
    }

    if (!data) {
        redirect("/patient/payments?error=Payment could not be completed.");
    }

    console.log("DEMO PAYMENT SUCCESS:", {
        paymentId: data,
        patientId: user.id,
    });

    revalidatePath("/patient/payments");
    revalidatePath("/patient/dashboard");
    revalidatePath("/admin/payments");
    revalidatePath("/admin/logs");
    revalidatePath("/admin/reports");

    redirect("/patient/payments?success=Payment completed successfully!");
}
