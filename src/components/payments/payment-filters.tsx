
"use client";

import { useEffect, useState } from "react";
import {
    usePathname,
    useRouter,
    useSearchParams,
} from "next/navigation";

export default function PaymentFilters({
    initialSearch,
    initialStatus,
}: {
    initialSearch: string;
    initialStatus: string;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [search, setSearch] = useState(initialSearch);
    const [status, setStatus] = useState(initialStatus);

    useEffect(() => {
        setSearch(initialSearch);
    }, [initialSearch]);

    useEffect(() => {
        setStatus(initialStatus);
    }, [initialStatus]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());

            if (search.trim()) {
                params.set("search", search.trim());
            } else {
                params.delete("search");
            }

            if (status !== "all") {
                params.set("status", status);
            } else {
                params.delete("status");
            }

            const query = params.toString();
            const nextUrl = query ? `${pathname}?${query}` : pathname;

            router.replace(nextUrl, { scroll: false });
        }, 350);

        return () => clearTimeout(timeout);
    }, [search, status, pathname, router, searchParams]);

    function resetFilters() {
        setSearch("");
        setStatus("all");
        router.replace(pathname, { scroll: false });
    }

    return (
        <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row">
            <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search patient, doctor, email, method..."
                className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-[#087f7e] focus:ring-2 focus:ring-[#087f7e]/10"
            />

            <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087f7e]"
            >
                <option value="all">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
            </select>

            <button
                type="button"
                onClick={resetFilters}
                disabled={!search && status === "all"}
                className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
                Reset
            </button>
        </div>
    );
}
