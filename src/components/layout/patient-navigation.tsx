
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const navigation = [
    {
        label: "Home",
        href: "/patient/dashboard",
        icon: "⌂",
    },
    {
        label: "Visits",
        href: "/patient/visits",
        icon: "▦",
    },
    {
        label: "Payments",
        href: "/patient/payments",
        icon: "▣",
    },
    {
        label: "Records",
        href: "/patient/records",
        icon: "▤",
    },
    {
        label: "Profile",
        href: "/patient/profile",
        icon: "♙",
    },
];

interface PatientNavigationProps {
    variant: "sidebar" | "mobile";
}

export default function PatientNavigation({
    variant,
}: PatientNavigationProps) {
    const pathname = usePathname();
    const [currentHash, setCurrentHash] = useState("");

    useEffect(() => {
        const updateHash = () => {
            setCurrentHash(window.location.hash);
        };

        updateHash();

        window.addEventListener("hashchange", updateHash);
        window.addEventListener("popstate", updateHash);

        return () => {
            window.removeEventListener("hashchange", updateHash);
            window.removeEventListener("popstate", updateHash);
        };
    }, [pathname]);

    function isActive(href: string) {
        const [path, hash] = href.split("#");

        if (pathname !== path) {
            return false;
        }

        if (hash) {
            return currentHash === `#${hash}`;
        }

        // Home is active only when dashboard has no section hash.
        if (path === "/patient/dashboard") {
            return currentHash === "";
        }

        return true;
    }

    if (variant === "mobile") {
        return (
            <nav className="flex gap-2 overflow-x-auto border-b border-slate-100 bg-white px-4 py-3 md:hidden">
                {navigation.map((item) => {
                    const active = isActive(item.href);

                    return (
                        <Link
                            key={item.label}
                            href={item.href}
                            aria-current={active ? "page" : undefined}
                            className={`shrink-0 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                                active
                                    ? "bg-[#e6f5f3] text-[#087f7e]"
                                    : "text-slate-500 hover:bg-slate-50"
                            }`}
                        >
                            {item.label}
                        </Link>
                    );
                })}
            </nav>
        );
    }

    return (
        <nav className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4">
            {navigation.map((item) => {
                const active = isActive(item.href);

                return (
                    <Link
                        key={item.label}
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${
                            active
                                ? "bg-[#e6f5f3] text-[#087f7e]"
                                : "text-slate-500 hover:bg-slate-50 hover:text-[#087f7e]"
                        }`}
                    >
                        <span className="text-lg">{item.icon}</span>
                        {item.label}
                    </Link>
                );
            })}
        </nav>
    );
}
