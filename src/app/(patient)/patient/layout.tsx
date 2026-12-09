
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { signOut } from "@/app/(auth)/actions";

const navigation = [
    {
        label: "Home",
        href: "/patient/dashboard",
        icon: "house",
        active: true,
    },
    {
        label: "Visits",
        href: "/patient/dashboard#appointments",
        icon: "calendar-days",
        active: false,
    },
    {
        label: "Payments",
        href: "/patient/payments",
        icon: "credit-card",
        active: false,
    },
    {
        label: "Records",
        href: "/patient/dashboard#records",
        icon: "file-text",
        active: false,
    },
    {
        label: "Messages",
        href: "/patient/dashboard#messages",
        icon: "message-square",
        active: false,
    },
    {
        label: "Profile",
        href: "/patient/profile",
        icon: "user-round",
        active: false,
    },
];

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

    const initials = (profile.full_name || "Patient")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part: any[]) => part[0])
        .join("")
        .toUpperCase();

    return (
        <div className="min-h-screen bg-[#f3f8fb]">
            <div className="flex min-h-screen">

                {/* Desktop Sidebar */}
                <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col">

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

                    {/* Navigation */}
                    <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4">
                        {navigation.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                                    item.active
                                        ? "bg-[#e6f5f3] text-[#087f7e]"
                                        : "text-slate-500 hover:bg-slate-50 hover:text-[#087f7e]"
                                }`}
                            >
                                <span className="text-lg">
                                    {item.icon === "house" && "⌂"}
                                    {item.icon === "calendar-days" && "▦"}
                                    {item.icon === "credit-card" && "▣"}
                                    {item.icon === "file-text" && "▤"}
                                    {item.icon === "message-square" && "▱"}
                                    {item.icon === "user-round" && "♙"}
                                </span>

                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* Sidebar Footer */}
                    <div className="shrink-0 border-t border-slate-100 p-4">
                        <form action={signOut}>
                            <button
                                type="submit"
                                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50"
                            >
                                <span>↪</span>
                                Sign out
                            </button>
                        </form>
                    </div>
                </aside>

                {/* Main Content */}
                <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-8">

                    {/* Top Header */}
                    <header className="flex items-center justify-between border-b border-slate-100 bg-white px-5 py-5 sm:px-8">
                        <div>
                            <h2 className="text-lg font-bold text-[#17384a] sm:text-xl">
                                Good morning, {profile.full_name?.split(" ")[0] || "Patient"}
                            </h2>

                            <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                                Your ClinicCare Patient Portal
                            </p>
                        </div>

                        <div className="flex items-center gap-4">

                            {/* Notification */}
                            <button
                                type="button"
                                aria-label="Notifications"
                                className="rounded-full p-2 text-[#087f7e] transition hover:bg-[#e6f5f3]"
                            >
                                <svg
                                    xmlns="http://www.w3.org/2000/svg"
                                    width="20"
                                    height="20"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.8"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                >
                                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                                    <path d="M10 21h4" />
                                </svg>
                            </button>

                            {/* Avatar */}
                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#d8eeeb] text-xs font-bold text-[#087f7e]">
                                {initials}
                            </div>
                        </div>
                    </header>

                    {/* Mobile Navigation */}
                    <nav className="flex gap-2 overflow-x-auto border-b border-slate-100 bg-white px-4 py-3 md:hidden">
                        {navigation.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={`shrink-0 rounded-lg px-4 py-2 text-xs font-semibold ${
                                    item.active
                                        ? "bg-[#e6f5f3] text-[#087f7e]"
                                        : "text-slate-500 hover:bg-slate-50"
                                }`}
                            >
                                {item.label}
                            </Link>
                        ))}

                        <form action={signOut} className="shrink-0">
                            <button
                                type="submit"
                                className="rounded-lg px-4 py-2 text-xs font-semibold text-red-500 hover:bg-red-50"
                            >
                                Logout
                            </button>
                        </form>
                    </nav>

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
