
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface ActivityLogFiltersProps {
    initialSearch: string;
    initialModule: string;
    initialAction: string;
    modules: string[];
    actions: string[];
}

function actionLabel(action: string) {
    const labels: Record<string, string> = {
        CREATE: "Created",
        UPDATE: "Updated",
        UPDATE_STATUS: "Status Updated",
        ACTIVATE: "Activated",
        DEACTIVATE: "Deactivated",
        DELETE_PATIENT: "Patient Deleted",
        SAVE_SCHEDULE: "Schedule Saved",
        DELETE_SCHEDULE: "Schedule Deleted",
        ADD_UNAVAILABLE_DATE: "Date Blocked",
        REMOVE_UNAVAILABLE_DATE: "Date Unblocked",
        PAYMENT_COMPLETED: "Payment Completed",
    };

    return labels[action] ?? action.replaceAll("_", " ");
}

export default function ActivityLogFilters({
    initialSearch,
    initialModule,
    initialAction,
    modules,
    actions,
}: ActivityLogFiltersProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const [search, setSearch] = useState(initialSearch);
    const [selectedModule, setSelectedModule] = useState(initialModule);
    const [selectedAction, setSelectedAction] = useState(initialAction);

    useEffect(() => {
        setSearch(initialSearch);
        setSelectedModule(initialModule);
        setSelectedAction(initialAction);
    }, [initialSearch, initialModule, initialAction]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            const params = new URLSearchParams(searchParams.toString());

            if (search.trim()) {
                params.set("search", search.trim());
            } else {
                params.delete("search");
            }

            if (selectedModule) {
                params.set("module", selectedModule);
            } else {
                params.delete("module");
            }

            if (selectedAction) {
                params.set("action", selectedAction);
            } else {
                params.delete("action");
            }

            // Reset pagination whenever filters change.
            params.delete("page");

            const query = params.toString();
            const currentQuery = searchParams.toString();

            if (query !== currentQuery) {
                router.replace(
                    query ? `${pathname}?${query}` : pathname,
                    { scroll: false }
                );
            }
        }, 350);

        return () => clearTimeout(timeout);
    }, [
        search,
        selectedModule,
        selectedAction,
        pathname,
        router,
        searchParams,
    ]);

    function resetFilters() {
        setSearch("");
        setSelectedModule("");
        setSelectedAction("");
    }

    return (
        <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <div className="mb-4">
                <h2 className="font-bold text-[#17384a]">
                    Search and Filters
                </h2>

                <p className="mt-1 text-xs text-slate-400">
                    Results update automatically as you search.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="md:col-span-1">
                    <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Search activities
                    </label>

                    <input
                        type="search"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Search administrator, activity, record ID..."
                        className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#087f7e] focus:ring-2 focus:ring-[#087f7e]/10"
                    />
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Module
                    </label>

                    <select
                        value={selectedModule}
                        onChange={(event) =>
                            setSelectedModule(event.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087f7e]"
                    >
                        <option value="">All Modules</option>

                        {modules.map((module) => (
                            <option key={module} value={module}>
                                {module}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-600">
                        Action
                    </label>

                    <select
                        value={selectedAction}
                        onChange={(event) =>
                            setSelectedAction(event.target.value)
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#087f7e]"
                    >
                        <option value="">All Actions</option>

                        {actions.map((action) => (
                            <option key={action} value={action}>
                                {actionLabel(action)}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="mt-4 flex justify-end">
                <button
                    type="button"
                    onClick={resetFilters}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                    Reset Filters
                </button>
            </div>
        </section>
    );
}
