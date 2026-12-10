import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";

import { signIn } from "../actions";
import PasswordField from "@/components/auth/password-field";
import SubmitButton from "@/components/auth/submit-button";

interface LoginPageProps {
    searchParams: Promise<{
        error?: string;
        message?: string;
    }>;
}

export default function LoginPage({
    searchParams,
}: LoginPageProps) {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-[#f3f8fb]">
                    <p className="text-sm text-slate-500">
                        Loading ClinicCare...
                    </p>
                </main>
            }
        >
            <LoginContent searchParams={searchParams} />
        </Suspense>
    );
}

async function LoginContent({
    searchParams,
}: LoginPageProps) {
    await connection();

    const params = await searchParams;

    return (
        <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#f3f8fb] px-4 py-10">

            {/* Background Decorations */}
            <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#d8eeeb] opacity-70 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-32 -right-32 h-96 w-96 rounded-full bg-[#dceefa] opacity-70 blur-3xl" />

            <div className="relative w-full max-w-md">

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

                {/* Login Card */}
                <div className="rounded-3xl border border-slate-100 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">

                    <div className="mb-7">
                        <h1 className="text-2xl font-extrabold tracking-tight text-[#17384a]">
                            Welcome Back!
                        </h1>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            Sign in to your ClinicCare account to manage
                            your appointments and healthcare.
                        </p>
                    </div>

                    {/* Error Message */}
                    {params.error && (
                        <div className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
                            {params.error}
                        </div>
                    )}

                    {/* Success Message */}
                    {params.message && (
                        <div className="mb-5 rounded-xl border border-green-100 bg-green-50 p-4 text-sm text-green-700">
                            {params.message}
                        </div>
                    )}

                    <form action={signIn} className="space-y-5">

                        {/* Email */}
                        <div>
                            <label
                                htmlFor="email"
                                className="mb-2 block text-sm font-semibold text-slate-700"
                            >
                                Email Address
                            </label>

                            <input
                                id="email"
                                type="email"
                                name="email"
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#087f7e] focus:bg-white focus:ring-4 focus:ring-[#087f7e]/10"
                            />
                        </div>

                        {/* Password */}
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <label className="block text-sm font-semibold text-slate-700">
                                    Password
                                </label>
                            </div>

                            <PasswordField
                                name="password"
                                placeholder="Enter your password"
                                autoComplete="current-password"
                            />
                        </div>

                        {/* Remember Me and Forgot Password */}
                        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">

                            <label className="flex cursor-pointer items-center gap-2 text-slate-600">
                                <input
                                    type="checkbox"
                                    name="rememberMe"
                                    value="on"
                                    className="h-4 w-4 rounded border-slate-300 accent-[#087f7e]"
                                />
                                Remember me
                            </label>

                            <Link
                                href="/forgot-password"
                                className="font-semibold text-[#087f7e] transition hover:text-[#065f5e] hover:underline"
                            >
                                Forgot Password?
                            </Link>
                        </div>

                        {/* Submit */}
                        <div className="pt-2">
                            <SubmitButton pendingText="Signing in...">
                                Sign In
                            </SubmitButton>
                        </div>

                    </form>

                    {/* Signup Link */}
                    <div className="mt-7 border-t border-slate-100 pt-6 text-center">
                        <p className="text-sm text-slate-500">
                            Don't have an account?{" "}
                            <Link
                                href="/signup"
                                className="font-bold text-[#087f7e] transition hover:text-[#065f5e] hover:underline"
                            >
                                Sign up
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