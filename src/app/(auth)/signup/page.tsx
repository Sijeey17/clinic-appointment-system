import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";

import SignupForm from "@/components/auth/signup-form";

interface SignupPageProps {
    searchParams: Promise<{
        error?: string;
    }>;
}

export default function SignupPage({
    searchParams,
}: SignupPageProps) {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-[#f3f8fb] px-4 py-10">
                    <p className="text-sm text-slate-500">
                        Loading registration page...
                    </p>
                </main>
            }
        >
            <SignupContent searchParams={searchParams} />
        </Suspense>
    );
}

async function SignupContent({
    searchParams,
}: SignupPageProps) {
    await connection();

    const params = await searchParams;

    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f8fb] px-4 py-10">

            {/* Background Decorations */}
            <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#d8eeeb] opacity-70 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#dceefa] opacity-70 blur-3xl" />

            <div className="relative w-full max-w-lg">

                {/* Branding */}
                <div className="mb-8 text-center">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-2"
                    >
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#087f7e] text-2xl font-bold text-white shadow-lg shadow-teal-900/10">
                            +
                        </div>

                        <span className="text-3xl font-extrabold tracking-tight text-[#087f7e]">
                            ClinicCare
                        </span>
                    </Link>

                    <p className="mt-3 text-sm text-slate-500">
                        Your health, our priority.
                    </p>
                </div>

                {/* Registration Card */}
                <div className="rounded-3xl border border-slate-100 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">

                    {/* Heading */}
                    <div className="mb-7">
                        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#e5f4f2] text-2xl text-[#087f7e]">
                            +
                        </div>

                        <h1 className="text-2xl font-extrabold tracking-tight text-[#17384a]">
                            Create Patient Account
                        </h1>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            Join ClinicCare to book appointments and
                            manage your healthcare conveniently.
                        </p>
                    </div>

                    {/* Error Message */}
                    {params.error && (
                        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
                            {params.error}
                        </div>
                    )}

                    {/* Existing Signup Form */}
                    <SignupForm />

                    {/* Login Link */}
                    <div className="mt-7 border-t border-slate-100 pt-6 text-center">
                        <p className="text-sm text-slate-500">
                            Already have an account?{" "}
                            <Link
                                href="/login"
                                className="font-bold text-[#087f7e] transition hover:text-[#065f5e] hover:underline"
                            >
                                Sign in
                            </Link>
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <p className="mt-7 text-center text-xs text-slate-400">
                    © {new Date().getFullYear()} ClinicCare. All rights reserved.
                </p>

            </div>
        </main>
    );
}