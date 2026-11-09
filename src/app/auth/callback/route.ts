import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { NextRequest } from "next/server";

export async function GET(request: NextRequest) {
    const { searchParams, origin } = new URL(request.url);

    const code = searchParams.get("code");
    const next = searchParams.get("next") ?? "/patient/dashboard";

    // Prevent external redirect attacks.
    const safeNext =
        next.startsWith("/") && !next.startsWith("//")
            ? next
            : "/patient/dashboard";

    if (code) {
        const supabase = await createClient();

        const { error } = await supabase.auth.exchangeCodeForSession(code);

        if (!error) {
            return NextResponse.redirect(`${origin}${safeNext}`);
        }
    }

    return NextResponse.redirect(
        `${origin}/login?error=Unable%20to%20verify%20your%20email%20or%20complete%20authentication.`
    );
}