
import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { signOut } from "@/app/(auth)/actions";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-slate-50">
                    <p className="text-slate-500">Loading Admin Dashboard...</p>
                </div>
            }
        >
            <AdminLayoutContent>
                {children}
            </AdminLayoutContent>
        </Suspense>
    );
}

async function AdminLayoutContent({
    children,
}: {
    children: React.ReactNode;
}) {
    await connection();

    const profile = await requireRole("admin");

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="border-b bg-white px-6 py-4">
                <div className="mx-auto flex max-w-7xl items-center justify-between">
                    <h1 className="text-xl font-bold">
                        Clinic Appointment System
                    </h1>

                    <div className="flex items-center gap-4">
                        <span>{profile.profile.full_name}</span>

                        <form action={signOut}>
                            <button
                                type="submit"
                                className="rounded-lg bg-red-500 px-4 py-2 text-white"
                            >
                                Logout
                            </button>
                        </form>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl p-6">
                {children}
            </main>
        </div>
    );
}
