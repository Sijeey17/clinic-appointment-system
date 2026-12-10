
"use client";

import { useEffect, useState } from "react";
import {
    usePathname,
    useRouter,
    useSearchParams,
} from "next/navigation";

const statuses = [
    "all",
    "pending",
    "confirmed",
    "completed",
    "rejected",
    "cancelled",
];

interface AppointmentFiltersProps {
    initialQuery: string;
    initialStatus: string;
}

export default function AppointmentFilters({
    initialQuery,
    initialStatus,
}: AppointmentFiltersProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [query, setQuery] = useState(initialQuery);
    const [status, setStatus] = useState(initialStatus);

    useEffect(() => {
        setQuery(initialQuery);
        setStatus(initialStatus);
    }, [initialQuery, initialStatus]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());

            const trimmedQuery = query.trim();

            if (trimmedQuery) {
                params.set("q", trimmedQuery);
            } else {
                params.delete("q");
            }

            if (status !== "all") {
                params.set("status", status);
            } else {
                params.delete("status");
            }

            const nextQuery = params.toString();
            const currentQuery = searchParams.toString();

            if (nextQuery !== currentQuery) {
                const nextUrl = nextQuery
                    ? `${pathname}?${nextQuery}`
                    : pathname;

                router.replace(nextUrl, { scroll: false });
            }
        }, 350);

        return () => clearTimeout(timeout);
    }, [query, status, pathname, router, searchParams]);

    function resetFilters() {
        setQuery("");
        setStatus("all");
    }

    return (
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-4">
                <h2 className="font-bold text-[#17384a]">
                    Find Appointments
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                    Results automatically update as you type or change status.
                </p>
            </div>

            <div className="grid gap-3 lg:grid-cols-[1fr_210px_auto]">
                <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                        ⌕
                    </span>

                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search patient, doctor, email, phone..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#087f7e] focus:bg-white focus:ring-2 focus:ring-[#087f7e]/10"
                    />
                </div>

                <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700 outline-none focus:border-[#087f7e]"
                >
                    {statuses.map((item) => (
                        <option key={item} value={item}>
                            {item === "all"
                                ? "All statuses"
                                : item.charAt(0).toUpperCase() + item.slice(1)}
                        </option>
                    ))}
                </select>

                <button
                    type="button"
                    onClick={resetFilters}
                    disabled={!query && status === "all"}
                    className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    Reset
                </button>
            </div>
        </section>
    );
}
