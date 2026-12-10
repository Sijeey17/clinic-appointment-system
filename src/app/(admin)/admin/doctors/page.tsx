import DoctorSearch from "@/components/doctors/doctor-search";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import DoctorManagement, {
    type Doctor,
} from "@/components/doctors/doctor-management";

type DoctorsPageProps = {
    searchParams: Promise<{
        q?: string;
        message?: string;
    }>;
};

export default function DoctorsPage({
    searchParams,
}: DoctorsPageProps) {
    return (
        <Suspense
            fallback={
                <div className="py-10 text-center text-slate-500">
                    Loading doctors...
                </div>
            }
        >
            <DoctorsPageContent searchParams={searchParams} />
        </Suspense>
    );
}

async function DoctorsPageContent({
    searchParams,
}: DoctorsPageProps) {
    await connection();

    const params = await searchParams;
    const query = params.q?.trim() ?? "";
    const message = params.message ?? "";

    const supabase = await createClient();

    let doctorsQuery = supabase
        .from("doctors")
        .select("*")
        .order("created_at", { ascending: false });

    if (query) {
        const safeQuery = query.replace(/[,%()\\]/g, " ").trim();

        if (safeQuery) {
            doctorsQuery = doctorsQuery.or(
                `full_name.ilike.%${safeQuery}%,specialty.ilike.%${safeQuery}%,email.ilike.%${safeQuery}%`
            );
        }
    }

    const { data, error } = await doctorsQuery;

    const doctors = (data ?? []) as Doctor[];

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Doctor Management
                </h1>
                <p className="mt-1 text-slate-500">
                    Register, select, and manage clinic doctors.
                </p>
            </div>

            {message && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Unable to load doctors: {error.message}
                </div>
            )}

            {/* LIVE SEARCH */}
            <DoctorSearch initialQuery={query} />

            <DoctorManagement doctors={doctors} />
        </div>
    );
}
