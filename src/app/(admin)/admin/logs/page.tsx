
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";

import ActivityLogFilters from "@/components/logs/activity-log-filters";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";

interface LogsPageProps {
    searchParams: Promise<{
        search?: string;
        module?: string;
        action?: string;
        page?: string;
    }>;
}

type ActivityLog = {
    id: string;
    actor_id: string | null;
    action: string;
    module: string;
    description: string;
    entity_id: string | null;
    created_at: string;
};

type Profile = {
    id: string;
    full_name: string | null;
    email: string | null;
};

const PAGE_SIZE = 20;

const modules = [
    "Appointments",
    "Doctors",
    "Patients",
    "Schedules",
    "Payments",
];

const actions = [
    "CREATE",
    "UPDATE",
    "UPDATE_STATUS",
    "ACTIVATE",
    "DEACTIVATE",
    "DELETE_PATIENT",
    "SAVE_SCHEDULE",
    "DELETE_SCHEDULE",
    "ADD_UNAVAILABLE_DATE",
    "REMOVE_UNAVAILABLE_DATE",
    "PAYMENT_COMPLETED",
];

function formatDateTime(value: string) {
    return new Date(value).toLocaleString("en-PH", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Manila",
    });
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

function actionStyle(action: string) {
    if (
        action === "CREATE" ||
        action === "ACTIVATE" ||
        action === "PAYMENT_COMPLETED"
    ) {
        return "bg-green-50 text-green-700";
    }

    if (
        action === "DEACTIVATE" ||
        action.includes("DELETE") ||
        action.includes("REMOVE")
    ) {
        return "bg-red-50 text-red-700";
    }

    if (action === "UPDATE_STATUS") {
        return "bg-blue-50 text-blue-700";
    }

    return "bg-teal-50 text-teal-700";
}

function buildPageUrl(
    page: number,
    search: string,
    module: string,
    action: string
) {
    const params = new URLSearchParams();

    if (search) params.set("search", search);
    if (module) params.set("module", module);
    if (action) params.set("action", action);

    params.set("page", String(page));

    return `/admin/logs?${params.toString()}`;
}

export default function ActivityLogsPage({
    searchParams,
}: LogsPageProps) {
    return (
        <Suspense
            fallback={
                <div className="py-12 text-center text-slate-500">
                    Loading activity logs...
                </div>
            }
        >
            <ActivityLogsContent searchParams={searchParams} />
        </Suspense>
    );
}

async function ActivityLogsContent({
    searchParams,
}: LogsPageProps) {
    await connection();
    await requireRole("admin");

    const params = await searchParams;
    const supabase = await createClient();

    const search = (params.search ?? "").trim().slice(0, 100);

    const selectedModule = modules.includes(params.module ?? "")
        ? params.module!
        : "";

    const selectedAction = actions.includes(params.action ?? "")
        ? params.action!
        : "";

    const requestedPage = Number(params.page ?? "1");

    const currentPage =
        Number.isSafeInteger(requestedPage) && requestedPage > 0
            ? requestedPage
            : 1;

    // Sanitize search input before using it in PostgREST filters.
    const safeSearch = search
        .replace(/[,()%_\\]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

    // Search administrator profiles by name or email.
    let matchingActorIds: string[] = [];

    if (safeSearch) {
        const { data: matchingProfiles, error: profileSearchError } =
            await supabase
                .from("profiles")
                .select("id")
                .or(
                    `full_name.ilike.%${safeSearch}%,email.ilike.%${safeSearch}%`
                )
                .limit(500);

        if (profileSearchError) {
            console.error(
                "Activity log administrator search error:",
                profileSearchError
            );
        } else {
            matchingActorIds = (matchingProfiles ?? []).map(
                (profile) => profile.id
            );
        }
    }

    // Build activity log query.
    let query = supabase
        .from("activity_logs")
        .select(
            "id, actor_id, action, module, description, entity_id, created_at",
            { count: "exact" }
        );

    if (safeSearch) {
        const searchConditions = [
            `description.ilike.%${safeSearch}%`,
            `action.ilike.%${safeSearch}%`,
            `module.ilike.%${safeSearch}%`,
            `entity_id.ilike.%${safeSearch}%`,
            ...matchingActorIds.map(
                (id) => `actor_id.eq.${id}`
            ),
        ];

        query = query.or(searchConditions.join(","));
    }

    if (selectedModule) {
        query = query.eq("module", selectedModule);
    }

    if (selectedAction) {
        query = query.eq("action", selectedAction);
    }

    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range(from, to);

    if (error) {
        console.error("Activity logs error:", error);

        return (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
                <h2 className="font-bold text-red-700">
                    Unable to load activity logs
                </h2>

                <p className="mt-2 text-sm text-red-600">
                    {error.message}
                </p>
            </div>
        );
    }

    const logs = (data ?? []) as ActivityLog[];
    const totalRecords = count ?? 0;

    const totalPages = Math.max(
        1,
        Math.ceil(totalRecords / PAGE_SIZE)
    );

    // Load administrator profiles for the displayed records.
    const actorIds = [
        ...new Set(
            logs
                .map((log) => log.actor_id)
                .filter((id): id is string => Boolean(id))
        ),
    ];

    let profiles: Profile[] = [];

    if (actorIds.length > 0) {
        const {
            data: profileData,
            error: profileError,
        } = await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", actorIds);

        if (profileError) {
            console.error(
                "Activity log profile lookup error:",
                profileError
            );
        } else {
            profiles = (profileData ?? []) as Profile[];
        }
    }

    const profileMap = new Map(
        profiles.map((profile) => [profile.id, profile])
    );

    const startRecord =
        totalRecords === 0 ? 0 : from + 1;

    const endRecord = Math.min(
        from + logs.length,
        totalRecords
    );

    return (
        <div className="space-y-7">
            {/* Page Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm font-semibold text-[#087f7e]">
                        CLINICCARE ADMINISTRATION
                    </p>

                    <h1 className="mt-1 text-3xl font-extrabold text-[#17384a]">
                        Activity Logs
                    </h1>

                    <p className="mt-2 text-sm text-slate-500">
                        Track important actions performed in your clinic system.
                    </p>
                </div>

                <div className="rounded-xl bg-[#e5f4f2] px-5 py-3">
                    <p className="text-xs font-semibold text-[#087f7e]">
                        TOTAL ACTIVITIES
                    </p>

                    <p className="mt-1 text-2xl font-extrabold text-[#17384a]">
                        {totalRecords.toLocaleString("en-PH")}
                    </p>
                </div>
            </div>

            {/* Live Search and Filters */}
            <ActivityLogFilters
                initialSearch={search}
                initialModule={selectedModule}
                initialAction={selectedAction}
                modules={modules}
                actions={actions}
            />

            {/* Activity Table */}
            <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                    <div>
                        <h2 className="font-bold text-[#17384a]">
                            System Activity History
                        </h2>

                        <p className="mt-1 text-xs text-slate-400">
                            Latest activities appear first.
                        </p>
                    </div>

                    <span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600">
                        {totalRecords.toLocaleString("en-PH")} records
                    </span>
                </div>

                {logs.length === 0 ? (
                    <div className="px-5 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e5f4f2] text-2xl text-[#087f7e]">
                            ◷
                        </div>

                        <h3 className="mt-4 font-bold text-slate-700">
                            No activity found
                        </h3>

                        <p className="mt-2 text-sm text-slate-400">
                            Try changing your search or filters.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] text-left text-sm">
                            <thead className="bg-slate-50">
                                <tr className="text-xs uppercase tracking-wide text-slate-400">
                                    <th className="px-5 py-4">
                                        Administrator
                                    </th>

                                    <th className="px-5 py-4">
                                        Activity
                                    </th>

                                    <th className="px-5 py-4">
                                        Module
                                    </th>

                                    <th className="px-5 py-4">
                                        Record ID
                                    </th>

                                    <th className="px-5 py-4">
                                        Date &amp; Time
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {logs.map((log) => {
                                    const actor = log.actor_id
                                        ? profileMap.get(log.actor_id)
                                        : null;

                                    return (
                                        <tr
                                            key={log.id}
                                            className="border-t border-slate-100 transition hover:bg-slate-50/70"
                                        >
                                            <td className="px-5 py-4">
                                                <p className="font-semibold text-slate-800">
                                                    {actor?.full_name ??
                                                        "Unknown administrator"}
                                                </p>

                                                <p className="mt-1 text-xs text-slate-400">
                                                    {actor?.email ??
                                                        "Account unavailable"}
                                                </p>
                                            </td>

                                            <td className="max-w-sm px-5 py-4">
                                                <span
                                                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${actionStyle(log.action)}`}
                                                >
                                                    {actionLabel(log.action)}
                                                </span>

                                                <p className="mt-2 leading-6 text-slate-600">
                                                    {log.description}
                                                </p>
                                            </td>

                                            <td className="px-5 py-4">
                                                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">
                                                    {log.module}
                                                </span>
                                            </td>

                                            <td className="px-5 py-4 font-mono text-xs text-slate-400">
                                                {log.entity_id
                                                    ? `${log.entity_id.slice(0, 8)}...`
                                                    : "—"}
                                            </td>

                                            <td className="whitespace-nowrap px-5 py-4 text-xs text-slate-500">
                                                {formatDateTime(log.created_at)}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}

                {/* Pagination */}
                {totalRecords > 0 && (
                    <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <p className="text-xs text-slate-500">
                            Showing {startRecord}–{endRecord} of{" "}
                            {totalRecords.toLocaleString("en-PH")} activities
                        </p>

                        <div className="flex items-center gap-2">
                            <Link
                                href={buildPageUrl(
                                    Math.max(1, currentPage - 1),
                                    search,
                                    selectedModule,
                                    selectedAction
                                )}
                                aria-disabled={currentPage <= 1}
                                className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                                    currentPage <= 1
                                        ? "pointer-events-none border-slate-100 text-slate-300"
                                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                                Previous
                            </Link>

                            <span className="px-2 text-xs font-semibold text-slate-600">
                                Page {currentPage} of {totalPages}
                            </span>

                            <Link
                                href={buildPageUrl(
                                    Math.min(totalPages, currentPage + 1),
                                    search,
                                    selectedModule,
                                    selectedAction
                                )}
                                aria-disabled={currentPage >= totalPages}
                                className={`rounded-lg border px-4 py-2 text-xs font-semibold ${
                                    currentPage >= totalPages
                                        ? "pointer-events-none border-slate-100 text-slate-300"
                                        : "border-slate-200 text-slate-600 hover:bg-slate-50"
                                }`}
                            >
                                Next
                            </Link>
                        </div>
                    </div>
                )}
            </section>

            <p className="text-center text-xs text-slate-400">
                ClinicCare Activity Logs · Administrative audit history
            </p>
        </div>
    );
}
