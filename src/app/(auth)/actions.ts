
"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { cookies, headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

// ==========================================
// ALLOWED EMAIL DOMAINS
// ==========================================

const allowedEmailDomains = [
    "gmail.com",
    "googlemail.com",
    "outlook.com",
    "hotmail.com",
    "live.com",
    "yahoo.com",
    "icloud.com",
];

// ==========================================
// VALIDATION SCHEMAS
// ==========================================

const loginSchema = z.object({
    email: z.string().email("Enter a valid email address."),
    password: z.string().min(1, "Password is required."),
});

const signupSchema = z.object({
    fullName: z.string().min(2, "Full name is required."),

    email: z.string()
        .trim()
        .email("Enter a valid email address.")
        .toLowerCase()
        .refine(
            (email) => {
                const domain = email.split("@")[1];
                return allowedEmailDomains.includes(domain);
            },
            {
                message: "Please use Gmail, Outlook, Hotmail, Yahoo, or iCloud.",
            }
        ),

    phone: z.string().min(7, "Enter a valid phone number."),

    password: z.string()
        .min(8, "Password must be at least 8 characters.")
        .regex(/[A-Z]/, "Password needs at least one uppercase letter.")
        .regex(/[a-z]/, "Password needs at least one lowercase letter.")
        .regex(/[0-9]/, "Password needs at least one number."),

    confirmPassword: z.string(),
}).refine(
    (data) => data.password === data.confirmPassword,
    {
        message: "Passwords do not match.",
        path: ["confirmPassword"],
    }
);

// ==========================================
// LOGIN
// ==========================================


export async function signIn(formData: FormData) {
    const parsed = loginSchema.safeParse({
        email: formData.get("email"),
        password: formData.get("password"),
    });

    if (!parsed.success) {
        redirect("/login?error=Invalid%20login%20information.");
    }

    const rememberMe = formData.get("rememberMe") === "on";

    // Save the Remember Me preference so the Proxy
    // can preserve the correct cookie lifetime.
    const cookieStore = await cookies();

    cookieStore.set(
        "cliniccare-remember-me",
        rememberMe ? "true" : "false",
        {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            ...(rememberMe
                ? { maxAge: 60 * 60 * 24 * 30 }
                : {}),
        }
    );

    const supabase = await createClient({ rememberMe });

    const { error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
    });

    if (error) {
        redirect("/login?error=Invalid%20email%20or%20password.");
    }

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login?error=Unable%20to%20verify%20account.");
    }

    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (profileError || !profile) {
        await supabase.auth.signOut();
        redirect("/login?error=Account%20profile%20not%20found.");
    }

    if (profile.role === "admin") {
        redirect("/admin/dashboard");
    }

    redirect("/patient/dashboard");
}


// ==========================================
// PATIENT REGISTRATION
// ==========================================

export type SignupState = {
    errors: {
        fullName?: string;
        email?: string;
        phone?: string;
        password?: string;
        confirmPassword?: string;
    };
    values: {
        fullName: string;
        email: string;
        phone: string;
    };
    message?: string;
};

export async function signUp(
    prevState: SignupState,
    formData: FormData
): Promise<SignupState> {

    const values = {
        fullName: String(formData.get("fullName") ?? ""),
        email: String(formData.get("email") ?? ""),
        phone: String(formData.get("phone") ?? ""),
    };

    const parsed = signupSchema.safeParse({
        ...values,
        password: formData.get("password"),
        confirmPassword: formData.get("confirmPassword"),
    });

    // Display validation errors without redirecting.
    if (!parsed.success) {
        const errors: SignupState["errors"] = {};

        parsed.error.issues.forEach((issue) => {
            const field = issue.path[0] as keyof SignupState["errors"];

            if (field && !errors[field]) {
                errors[field] = issue.message;
            }
        });

        return {
            errors,
            values,
        };
    }

    const supabase = await createClient();
    const headersList = await headers();

    const origin =
        headersList.get("origin") ||
        process.env.NEXT_PUBLIC_SITE_URL ||
        "http://localhost:3000";

    const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
            data: {
                full_name: parsed.data.fullName,
                phone: parsed.data.phone,
            },
            emailRedirectTo:
                `${origin}/auth/callback?next=/patient/dashboard`,
        },
    });

    // Keep non-password fields if Supabase returns an error.
    if (error) {
        return {
            errors: {},
            values,
            message: error.message,
        };
    }

    // If email confirmation is disabled, redirect immediately.
    if (data.session) {
        redirect("/patient/dashboard");
    }

    // If email confirmation is enabled, ask the user to verify.
    redirect(
        "/login?message=" +
        encodeURIComponent(
            "Registration successful! Please check your email to verify your account."
        )
    );
}

// ==========================================
// FORGOT PASSWORD
// ==========================================

export async function forgotPassword(formData: FormData) {
    const email = String(formData.get("email") || "").trim();

    const parsed = z.string().email().safeParse(email);

    if (!parsed.success) {
        redirect("/forgot-password?error=Enter%20a%20valid%20email.");
    }

    const supabase = await createClient();

    const { error } = await supabase.auth.resetPasswordForEmail(
        parsed.data,
        {
            redirectTo: `${
                process.env.NEXT_PUBLIC_SITE_URL ||
                "http://localhost:3000"
            }/auth/callback?next=/reset-password`,
        }
    );

    if (error) {
        redirect(
            "/forgot-password?error=" +
            encodeURIComponent(error.message)
        );
    }

    redirect(
        "/forgot-password?message=If%20the%20account%20exists,%20a%20password%20reset%20email%20has%20been%20sent."
    );
}

// ==========================================
// RESET PASSWORD
// ==========================================

export async function resetPassword(formData: FormData) {
    const password = String(formData.get("password") || "");
    const confirmPassword = String(
        formData.get("confirmPassword") || ""
    );

    const passwordSchema = z.string()
        .min(8)
        .regex(/[A-Z]/)
        .regex(/[a-z]/)
        .regex(/[0-9]/);

    if (!passwordSchema.safeParse(password).success) {
        redirect(
            "/reset-password?error=Password%20must%20be%20at%20least%208%20characters%20and%20contain%20uppercase,%20lowercase,%20and%20a%20number."
        );
    }

    if (password !== confirmPassword) {
        redirect("/reset-password?error=Passwords%20do%20not%20match.");
    }

    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login?error=Your%20reset%20link%20has%20expired.");
    }

    const { error } = await supabase.auth.updateUser({
        password,
    });

    if (error) {
        redirect(
            "/reset-password?error=" +
            encodeURIComponent(error.message)
        );
    }

    redirect("/login?message=Password%20successfully%20updated.");
}

// ==========================================
// LOGOUT
// ==========================================

export async function signOut() {
    const supabase = await createClient();

    await supabase.auth.signOut();

    // Clear the Remember Me preference when the user ends their session.
    const cookieStore = await cookies();
    cookieStore.delete("cliniccare-remember-me");

    redirect("/login");
}
