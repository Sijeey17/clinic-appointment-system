
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import PatientNavigation from "@/components/layout/patient-navigation";
import PatientSignOut from "@/components/layout/patient-sign-out";
import PatientNotifications, {
    type PatientNotification,
} from "@/components/layout/patient-notifications";

export default function PatientLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-[#f3f8fb]">
                    <p className="text-sm text-slate-500">
                        Loading ClinicCare...
                    </p>
                </div>
            }
        >
            <PatientLayoutContent>
                {children}
            </PatientLayoutContent>
        </Suspense>
    );
}

async function PatientLayoutContent({
    children,
}: {
    children: React.ReactNode;
}) {
    await connection();

    const { profile } = await requireRole("patient");
    const supabase = await createClient();

    const initials = (profile.full_name || "Patient")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part: any[]) => part[0])
        .join("")
        .toUpperCase();

    // Fetch the latest 10 patient notifications.
    const {
        data: notificationRows,
        error: notificationError,
    } = await supabase
        .from("notifications")
        .select(
            "id, title, message, type, link, read_at, created_at"
        )
        .eq("recipient_id", profile.id)
        .order("created_at", { ascending: false })
        .limit(10);

    // Fetch total unread notification count.
    const {
        count: unreadCount,
        error: unreadError,
    } = await supabase
        .from("notifications")
        .select("id", {
            count: "exact",
            head: true,
        })
        .eq("recipient_id", profile.id)
        .is("read_at", null);

    if (notificationError) {
        console.error(
            "PATIENT NOTIFICATIONS ERROR:",
            notificationError
        );
    }

    if (unreadError) {
        console.error(
            "PATIENT UNREAD COUNT ERROR:",
            unreadError
        );
    }

    const notifications =
        (notificationRows ?? []) as PatientNotification[];

    return (
        <div className="min-h-screen bg-[#f3f8fb]">
            <div className="flex min-h-screen">

                {/* Desktop Sidebar */}
                <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col md:flex">

                    {/* Brand */}
                    <div className="px-7 py-7">
                        <Link href="/patient/dashboard">
                            <h1 className="text-2xl font-extrabold tracking-tight text-[#087f7e]">
                                ClinicCare
                            </h1>

                            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                                Patient Portal
                            </p>
                        </Link>
                    </div>

                    {/* Dynamic Desktop Navigation */}
                    <PatientNavigation variant="sidebar" />

                    {/* Desktop Sidebar Footer */}
                    <div className="shrink-0 border-t border-slate-100 p-4">
                        <PatientSignOut
                            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50"
                        />
                    </div>
                </aside>

                {/* Main Content */}
                <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">

                    {/* Top Header */}
                    <header className="flex items-center justify-between border-b border-slate-100 bg-white px-5 py-5 sm:px-8">
                        <div>
                            <h2 className="text-lg font-bold text-[#17384a] sm:text-xl">
                                Good morning,{" "}
                                {profile.full_name?.split(" ")[0] || "Patient"}
                            </h2>

                            <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Your ClinicCare Patient Portal
                            </p>
                        </div>

                        <div className="flex items-center gap-4">

                            {/* Functional Notification Bell */}
                            <PatientNotifications
                                initialNotifications={notifications}
                                initialUnreadCount={unreadCount ?? 0}
                            />

                            {/* Avatar */}
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d8eeeb] text-xs font-bold text-[#087f7e]">
                                {initials}
                            </div>
                        </div>
                    </header>

                    {/* Mobile Navigation */}
                    <div className="md:hidden">
                        <PatientNavigation variant="mobile" />

                        <div className="border-b border-slate-100 bg-white px-4 py-2">
                            <PatientSignOut
                                className="flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-red-500 transition hover:bg-red-50"
                            />
                        </div>
                    </div>

                    {/* Page Content */}
                    <main className="w-full p-5 sm:p-8">
                        <div className="mx-auto max-w-[1500px]">
                            {children}
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}
