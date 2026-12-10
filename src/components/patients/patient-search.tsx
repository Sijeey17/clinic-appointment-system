
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface PatientSearchProps {
    initialSearch: string;
}

export default function PatientSearch({
    initialSearch,
}: PatientSearchProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [search, setSearch] = useState(initialSearch);

    useEffect(() => {
        setSearch(initialSearch);
    }, [initialSearch]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());
            const trimmedSearch = search.trim();

            if (trimmedSearch) {
                params.set("search", trimmedSearch);
            } else {
                params.delete("search");
            }

            // Always return to the first page after changing search.
            params.delete("page");

            const query = params.toString();
            const nextUrl = query ? `${pathname}?${query}` : pathname;
            const currentUrl = `${pathname}?${searchParams.toString()}`;

            if (nextUrl !== currentUrl) {
                router.replace(nextUrl, { scroll: false });
            }
        }, 350);

        return () => clearTimeout(timeout);
    }, [search, pathname, router, searchParams]);

    return (
        <div className="relative w-full">
            <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by name, email, or phone..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 pr-10 text-sm text-slate-700 outline-none transition focus:border-[#159b9b] focus:ring-2 focus:ring-[#159b9b]/10"
            />

            <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">
                {search ? "⌕" : "⌕"}
            </span>
        </div>
    );
}
