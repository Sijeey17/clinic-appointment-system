
import { Suspense } from "react";
import { connection } from "next/server";

import SubmitButton from "@/components/auth/submit-button";
import PasswordField from "@/components/auth/password-field";
import { resetPassword } from "../actions";

interface Props {
    searchParams: Promise<{
        error?: string;
    }>;
}

export default function ResetPasswordPage({ searchParams }: Props) {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-slate-50">
                    <p className="text-slate-500">Loading...</p>
                </main>
            }
        >
            <ResetPasswordContent searchParams={searchParams} />
        </Suspense>
    );
}

async function ResetPasswordContent({ searchParams }: Props) {
    await connection();

    const params = await searchParams;

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
            <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">

                <h1 className="text-2xl font-bold text-slate-900">
                    Reset Your Password
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    Enter your new password below.
                </p>

                {params.error && (
                    <div className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {params.error}
                    </div>
                )}

                <form action={resetPassword} className="mt-6 space-y-5">

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            New Password
                        </label>

                        <PasswordField
                            name="password"
                            placeholder="Enter new password"
                            autoComplete="new-password"
                            minLength={8}
                        />
                    </div>

                    <div>
                        <label className="mb-2 block text-sm font-medium">
                            Confirm New Password
                        </label>

                        <PasswordField
                            name="confirmPassword"
                            placeholder="Confirm new password"
                            autoComplete="new-password"
                            minLength={8}
                        />
                    </div>

                    <SubmitButton pendingText="Updating password...">
                        Update Password
                    </SubmitButton>

                </form>
            </div>
        </main>
    );
}
