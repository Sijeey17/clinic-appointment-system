
"use client";

import { useEffect, useState } from "react";
import {
    usePathname,
    useRouter,
    useSearchParams,
} from "next/navigation";

export default function DoctorSearch({
    initialQuery,
}: {
    initialQuery: string;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [query, setQuery] = useState(initialQuery);

    useEffect(() => {
        setQuery(initialQuery);
    }, [initialQuery]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());
            const trimmedQuery = query.trim();

            if (trimmedQuery) {
                params.set("q", trimmedQuery);
            } else {
                params.delete("q");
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
    }, [query, pathname, router, searchParams]);

    return (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="relative">
                <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    ⌕
                </span>

                <input
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search by doctor name, specialty, or email..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#159b9b] focus:bg-white focus:ring-2 focus:ring-[#159b9b]/10"
                />
            </div>

            <p className="mt-2 text-xs text-slate-400">
                Results update automatically as you type.
            </p>
        </section>
    );
}
