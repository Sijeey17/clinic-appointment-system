
import Link from "next/link";
import { signIn } from "../actions";
import PasswordField from "@/components/auth/password-field";
import SubmitButton from "@/components/auth/submit-button";
import { connection } from "next/server";

interface LoginPageProps {
    searchParams: Promise<{
        error?: string;
        message?: string;
    }>;
}

export default async function LoginPage({
    searchParams,
}: LoginPageProps) {
    await connection();
    const params = await searchParams;

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
            <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

                <div className="mb-8 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-bold text-white">
                        C
                    </div>

                    <h1 className="text-2xl font-bold text-slate-900">
                        ClinicCare
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Sign in to manage your clinic appointments.
                    </p>
                </div>

                {params.error && (
                    <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {params.error}
                    </div>
                )}

                {params.message && (
                    <div className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700">
                        {params.message}
                    </div>
                )}

                <form action={signIn} className="space-y-5">

                    <div>
                        <label className="mb-2 block text-sm font-medium text-slate-700">
                            Email Address
                        </label>

                        <input
                            type="email"
                            name="email"
                            placeholder="you@example.com"
                            required
                            autoComplete="email"
                            className="h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <label className="text-sm font-medium text-slate-700">
                                Password
                            </label>

                            <Link
                                href="/forgot-password"
                                className="text-sm font-medium text-blue-600 hover:underline"
                            >
                                Forgot password?
                            </Link>
                        </div>

                        <PasswordField name="password" />
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            name="rememberMe"
                            id="rememberMe"
                            className="h-4 w-4 rounded border-slate-300"
                        />

                        <label
                            htmlFor="rememberMe"
                            className="text-sm text-slate-600"
                        >
                            Remember me
                        </label>
                    </div>

                    <SubmitButton pendingText="Signing in...">
                        Sign In
                    </SubmitButton>
                </form>

                <div className="mt-7 text-center text-sm text-slate-600">
                    Don't have an account?{" "}
                    <Link
                        href="/signup"
                        className="font-semibold text-blue-600 hover:underline"
                    >
                        Create an account
                    </Link>
                </div>

                <p className="mt-8 text-center text-xs text-slate-400">
                    © 2026 ClinicCare. All rights reserved.
                </p>
            </div>
        </main>
    );
}
