
import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";

import SignupForm from "@/components/auth/signup-form";

interface SignupPageProps {
    searchParams: Promise<{
        error?: string;
    }>;
}

export default function SignupPage({ searchParams }: SignupPageProps) {
    return (
        <Suspense
            fallback={
                <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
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

async function SignupContent({ searchParams }: SignupPageProps) {
    await connection();

    const params = await searchParams;

    return (
        <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">

                <div className="mb-7 text-center">
                    <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-2xl font-bold text-white">
                        C
                    </div>

                    <h1 className="text-2xl font-bold text-slate-900">
                        Create Patient Account
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Register to book and manage your appointments.
                    </p>
                </div>

                {params.error && (
                    <div className="mb-5 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                        {params.error}
                    </div>
                )}

                <SignupForm />

                <div className="mt-6 text-center text-sm text-slate-600">
                    Already have an account?{" "}
                    <Link
                        href="/login"
                        className="font-semibold text-blue-600 hover:underline"
                    >
                        Sign in
                    </Link>
                </div>
            </div>
        </main>
    );
}
