
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import ScheduleManagement from "@/components/doctors/schedule-management";

type SchedulesPageProps = {
    searchParams: Promise<{
        message?: string;
    }>;
};

export default function SchedulesPage({
    searchParams,
}: SchedulesPageProps) {
    return (
        <Suspense
            fallback={
                <div className="py-10 text-center text-slate-500">
                    Loading doctor schedules...
                </div>
            }
        >
            <SchedulesPageContent searchParams={searchParams} />
        </Suspense>
    );
}

async function SchedulesPageContent({
    searchParams,
}: SchedulesPageProps) {
    await connection();

    const params = await searchParams;
    const message = params.message ?? "";

    const supabase = await createClient();

    const [
        { data: doctors, error: doctorsError },
        { data: schedules, error: schedulesError },
        { data: unavailableDates, error: unavailableError },
    ] = await Promise.all([
        supabase
            .from("doctors")
            .select("id, full_name, specialty, is_active")
            .order("full_name"),

        supabase
            .from("doctor_schedules")
            .select("*")
            .order("day_of_week"),

        supabase
            .from("doctor_unavailable_dates")
            .select("*")
            .order("unavailable_date", { ascending: true }),
    ]);

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Doctor Availability & Schedules
                </h1>
                <p className="mt-1 text-slate-500">
                    Manage weekly working hours and unavailable dates.
                </p>
            </div>

            {message && (
                <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
                    {message}
                </div>
            )}

            {doctorsError && (
                <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                    Unable to load doctors: {doctorsError.message}
                </p>
            )}

            {schedulesError && (
                <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                    Unable to load schedules: {schedulesError.message}
                </p>
            )}

            {unavailableError && (
                <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700">
                    Unable to load unavailable dates: {unavailableError.message}
                </p>
            )}

            {!doctorsError && !schedulesError && !unavailableError && (
                <ScheduleManagement
                    doctors={doctors ?? []}
                    schedules={schedules ?? []}
                    unavailableDates={unavailableDates ?? []}
                />
            )}
        </div>
    );
}
