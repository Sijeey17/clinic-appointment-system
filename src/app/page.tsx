
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default function HomePage() {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-slate-50">
                    <p className="text-sm text-slate-500">
                        Checking your account...
                    </p>
                </main>
            }
        >
            <HomePageContent />
        </Suspense>
    );
}

async function HomePageContent() {
    const supabase = await createClient();

    const {
        data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
        redirect("/login");
    }

    const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (profile?.role === "admin") {
        redirect("/admin/dashboard");
    }

    if (profile?.role === "patient") {
        redirect("/patient/dashboard");
    }

    redirect("/login");
    return null;
}
