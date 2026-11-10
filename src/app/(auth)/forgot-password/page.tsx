import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";

import { forgotPassword } from "../actions";
import SubmitButton from "@/components/auth/submit-button";

interface Props {
    searchParams: Promise<{
        error?: string;
        message?: string;
    }>;
}

export default function ForgotPasswordPage({ searchParams }: Props) {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-slate-50">
                    <p className="text-slate-500">Loading...</p>
                </main>
            }
        >
            <ForgotPasswordContent searchParams={searchParams} />
        </Suspense>
    );
}

async function ForgotPasswordContent({ searchParams }: Props) {
    await connection();

    const params = await searchParams;

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
            <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">

                <h1 className="text-2xl font-bold text-slate-900">
                    Forgot Password?
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    Enter your registered email address and we'll send you
                    instructions to reset your password.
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

                <form action={forgotPassword} className="mt-6 space-y-4">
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

                    <SubmitButton pendingText="Sending reset link...">
                        Send Reset Link
                    </SubmitButton>
                </form>

                <Link
                    href="/login"
                    className="mt-6 block text-center text-sm font-medium text-blue-600 hover:underline"
                >
                    Back to Login
                </Link>
            </div>
        </main>
    );
}
