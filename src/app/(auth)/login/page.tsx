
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
                <main className="flex min-h-screen items-center justify-center bg-slate-50">
                    <p className="text-slate-500">Loading...</p>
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
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
            <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">

                <h1 className="text-2xl font-bold text-slate-900">
                    Welcome Back!
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    Sign in to your ClinicCare account.
                </p>

                {params.error && (
                    <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {params.error}
                    </div>
                )}

                {params.message && (
                    <div className="mt-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {params.message}
                    </div>
                )}

                <form action={signIn} className="mt-6 space-y-5">

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Email Address
                        </label>

                        <input
                            type="email"
                            name="email"
                            placeholder="you@example.com"
                            required
                            className="h-11 w-full rounded-lg border px-3 text-sm outline-none focus:border-blue-500"
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Password
                        </label>

                        <PasswordField
                            name="password"
                            placeholder="Enter your password"
                            autoComplete="current-password"
                        />
                    </div>

                    <div className="flex items-center justify-between text-sm">
                        <label className="flex items-center gap-2">
                            <input
                                type="checkbox"
                                name="rememberMe"
                                className="rounded border-slate-300"
                            />
                            Remember me
                        </label>

                        <Link
                            href="/forgot-password"
                            className="font-medium text-blue-600 hover:underline"
                        >
                            Forgot Password?
                        </Link>
                    </div>

                    <SubmitButton pendingText="Signing in...">
                        Sign In
                    </SubmitButton>

                </form>

                <p className="mt-6 text-center text-sm text-slate-600">
                    Don't have an account?{" "}
                    <Link
                        href="/signup"
                        className="font-medium text-blue-600 hover:underline"
                    >
                        Create Account
                    </Link>
                </p>

            </div>
        </main>
    );
}
