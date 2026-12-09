
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { signOut } from "@/app/(auth)/actions";

const navigation = [
    {
        label: "Dashboard",
        href: "/admin/dashboard",
        icon: "layout-dashboard",
    },
    {
        label: "Patients",
        href: "/admin/patients",
        icon: "users",
    },
    {
        label: "Doctors",
        href: "/admin/doctors",
        icon: "stethoscope",
    },
    {
        label: "Appointments",
        href: "/admin/appointments",
        icon: "calendar-days",
    },
    {
        label: "Schedules",
        href: "/admin/schedules",
        icon: "clock",
    },
    {
        label: "Reports",
        href: "/admin/reports",
        icon: "chart",
    },
    {
        label: "Activity Logs",
        href: "/admin/logs",
        icon: "clipboard",
    },
    {
        label: "Payments",
        href: "/admin/payments",
        icon: "credit-card",
    },
];

const icons: Record<string, string> = {
    "layout-dashboard": "▦",
    users: "♙",
    stethoscope: "✚",
    "calendar-days": "▣",
    clock: "◷",
    chart: "▤",
    clipboard: "☷",
    "credit-card": "▤",
};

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

    const initials = (profile.full_name || "Admin")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part: any[]) => part[0])
        .join("")
        .toUpperCase();

    return (
        <div className="h-screen overflow-hidden bg-[#f3f8fb">
            <div className="flex h-full min-h-0">

                {/* Sidebar */}
                <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-slate-100 bg-white">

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

                    <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4">
                        {navigation.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                                    item.href === "/admin/dashboard"
                                        ? "bg-[#e5f4f2] text-[#087f7e]"
                                        : "text-slate-500 hover:bg-slate-50 hover:text-[#087f7e]"
                                }`}
                            >
                                <span className="w-5 text-center text-lg">
                                    {icons[item.icon]}
                                </span>
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    <div className="shrink-0 border-t border-slate-100 p-4">
                        <form action={signOut}>
                            <button
                                type="submit"
                                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 hover:bg-red-50"
                            >
                                <span>↪</span>
                                Sign out
                            </button>
                        </form>
                    </div>
                </aside>

                {/* Main Content */}
                <div className="min-h-0 w-full flex-1 overflow-y-auto p-5 sm:p-8">

                    <header className="flex items-center justify-between border-b border-slate-100 bg-white px-5 py-5 sm:px-8">
                        <div>
                            <h2 className="text-lg font-bold text-[#17384a] sm:text-xl">
                                Clinic Administration
                            </h2>
                            <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Manage your clinic operations
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d8eeeb] text-xs font-bold text-[#087f7e]">
                                {initials}
                            </div>
                            <span className="hidden text-sm font-medium text-slate-600 sm:block">
                                {profile.full_name}
                            </span>
                        </div>
                    </header>

                    {/* Mobile Navigation */}
                    <nav className="flex gap-2 overflow-x-auto border-b border-slate-100 bg-white px-4 py-3 md:hidden">
                        {navigation.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${
                                    item.href === "/admin/dashboard"
                                        ? "bg-[#e5f4f2] text-[#087f7e]"
                                        : "text-slate-500 hover:bg-slate-50"
                                }`}
                            >
                                {item.label}
                            </Link>
                        ))}

                        <form action={signOut}>
                            <button className="shrink-0 rounded-lg px-3 py-2 text-xs font-semibold text-red-500">
                                Logout
                            </button>
                        </form>
                    </nav>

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
