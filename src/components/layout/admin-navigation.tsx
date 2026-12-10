
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
    { label: "Dashboard", href: "/admin/dashboard", icon: "▦" },
    { label: "Patients", href: "/admin/patients", icon: "♙" },
    { label: "Doctors", href: "/admin/doctors", icon: "✚" },
    { label: "Appointments", href: "/admin/appointments", icon: "▣" },
    { label: "Schedules", href: "/admin/schedules", icon: "◷" },
    { label: "Reports", href: "/admin/reports", icon: "▤" },
    { label: "Activity Logs", href: "/admin/logs", icon: "☷" },
    { label: "Payments", href: "/admin/payments", icon: "▤" },
];

function isActive(pathname: string, href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
}

export default function AdminNavigation() {
    const pathname = usePathname();

    return (
        <>
            {/* Desktop Sidebar Navigation */}
            <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4">
                {navigation.map((item) => {
                    const active = isActive(pathname, item.href);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                                active
                                    ? "bg-[#e5f4f2] text-[#087f7e]"
                                    : "text-slate-500 hover:bg-slate-50 hover:text-[#087f7e]"
                            }`}
                        >
                            <span className="w-5 text-center text-lg">
                                {item.icon}
                            </span>
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            {/* Mobile Navigation */}
            <nav className="flex gap-2 overflow-x-auto border-b border-slate-100 bg-white px-4 py-3 md:hidden">
                {navigation.map((item) => {
                    const active = isActive(pathname, item.href);

                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold ${
                                active
                                    ? "bg-[#e5f4f2] text-[#087f7e]"
                                    : "text-slate-500 hover:bg-slate-50"
                            }`}
                        >
                            {item.label}
                        </Link>
                    );
                })}
            </nav>
        </>
    );
}
