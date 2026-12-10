
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";

import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

import AdminNavigation from "@/components/layout/admin-navigation";
import AdminSignOut from "@/components/layout/admin-sign-out";
import AdminNotifications, {
    type AdminNotification,
} from "@/components/layout/admin-notifications";

export default function AdminLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Suspense
            fallback={
                <div className="flex min-h-screen items-center justify-center bg-[#f3f8fb]">
                    <p className="text-slate-500">
                        Loading Admin Portal...
                    </p>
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

    const { profile } = await requireRole("admin");
    const supabase = await createClient();

    const initials = (profile.full_name || "Admin")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part: any[]) => part[0])
        .join("")
        .toUpperCase();

    // Fetch the latest 10 notifications.
    const { data: notificationRows, error: notificationError } =
        await supabase
            .from("notifications")
            .select(
                "id, title, message, type, link, read_at, created_at"
            )
            .eq("recipient_id", profile.id)
            .order("created_at", { ascending: false })
            .limit(10);

    // Fetch the total unread count.
    const { count: unreadCount, error: unreadError } =
        await supabase
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("recipient_id", profile.id)
            .is("read_at", null);

    if (notificationError) {
        console.error(
            "ADMIN NOTIFICATIONS ERROR:",
            notificationError
        );
    }

    if (unreadError) {
        console.error(
            "ADMIN UNREAD COUNT ERROR:",
            unreadError
        );
    }

    const notifications =
        (notificationRows ?? []) as AdminNotification[];

    return (
        <div className="h-screen overflow-hidden bg-[#f3f8fb]">
            <div className="flex h-full min-h-0">

                {/* Sidebar */}
                <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-100 bg-white md:flex">

                    {/* Logo */}
                    <div className="px-7 py-7">
                        <Link href="/admin/dashboard">
                            <h1 className="text-2xl font-extrabold tracking-tight text-[#087f7e]">
                                ClinicCare
                            </h1>

                            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                                Administration Portal
                            </p>
                        </Link>
                    </div>

                    {/* Navigation */}
                    <AdminNavigation />

                    {/* Logout */}
                    <div className="shrink-0 border-t border-slate-100 p-4">
                        <AdminSignOut />
                    </div>
                </aside>

                {/* Main Content */}
                <div className="flex min-h-0 min-w-0 w-full flex-1 flex-col overflow-y-auto">

                    {/* Header */}
                    <header className="flex shrink-0 items-center justify-between border-b border-slate-100 bg-white px-5 py-5 sm:px-8">
                        <div>
                            <h2 className="text-lg font-bold text-[#17384a] sm:text-xl">
                                Clinic Administration
                            </h2>

                            <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Manage your clinic operations
                            </p>
                        </div>

                        <div className="flex items-center gap-3">

                            {/* Notification Bell */}
                            <AdminNotifications
                                initialNotifications={notifications}
                                initialUnreadCount={unreadCount ?? 0}
                            />

                            {/* Administrator Profile */}
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d8eeeb] text-xs font-bold text-[#087f7e]">
                                {initials}
                            </div>

                            <span className="hidden text-sm font-medium text-slate-600 sm:block">
                                {profile.full_name || "Administrator"}
                            </span>
                        </div>
                    </header>

                    {/* Mobile Navigation */}
                    <div className="shrink-0 md:hidden">
                        <div className="border-b border-slate-100 bg-white px-4 py-3">
                            <AdminNavigation />
                        </div>

                        <div className="border-b border-slate-100 bg-white px-4 py-2">
                            <AdminSignOut />
                        </div>
                    </div>

                    {/* Page Content */}
                    <main className="w-full flex-1 p-5 sm:p-8">
                        <div className="mx-auto max-w-[1500px]">
                            {children}
                        </div>
                    </main>
                </div>
            </div>
        </div>
    );
}
