import { requireRole } from "@/lib/auth";
import { signOut } from "@/app/(auth)/actions";

import { connection } from "next/server";

export default async function PatientLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    await connection();

    const { profile } = await requireRole("patient");

    return (
        <div className="min-h-screen bg-slate-50">

            <header className="flex items-center justify-between border-b bg-white px-6 py-4">
                <div>
                    <h1 className="text-xl font-bold text-blue-700">
                        ClinicCare
                    </h1>
                    <p className="text-xs text-slate-500">
                        Patient Portal
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <span className="text-sm text-slate-600">
                        Welcome, {profile.full_name}
                    </span>

                    <form action={signOut}>
                        <button className="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100">
                            Logout
                        </button>
                    </form>
                </div>
            </header>

            <main className="p-6">
                {children}
            </main>
        </div>
    );
}