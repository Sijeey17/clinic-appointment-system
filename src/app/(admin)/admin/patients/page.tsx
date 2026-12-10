import PatientSearch from "@/components/patients/patient-search";
import { Suspense } from "react";
import { connection } from "next/server";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/auth";
import DeletePatientButton from "@/components/patients/delete-patient-button";

interface PatientsPageProps {
    searchParams: Promise<{
        search?: string;
        page?: string;
        success?: string;
        error?: string;
    }>;
}

const PAGE_SIZE = 10;

export default function PatientsPage(props: PatientsPageProps) {
    return (
        <Suspense
            fallback={
                <div className="p-8 text-slate-500">
                    Loading patients...
                </div>
            }
        >
            <PatientsContent {...props} />
        </Suspense>
    );
}

async function PatientsContent({
    searchParams,
}: PatientsPageProps) {
    await connection();
    await requireRole("admin");

    const params = await searchParams;

    const success = params.success;
    const errorMessage = params.error;
    const search = (params.search ?? "").trim().slice(0, 100);

    const requestedPage = Number(params.page ?? "1");
    const currentPage =
        Number.isSafeInteger(requestedPage) && requestedPage > 0
            ? requestedPage
            : 1;

    const supabase = await createClient();

    let query = supabase
        .from("profiles")
        .select("id, full_name, email, phone, created_at", {
            count: "exact",
        })
        .eq("role", "patient")
        .order("created_at", { ascending: false });

    if (search) {
        const safeSearch = search.replace(/[,%()\\]/g, " ").trim();

        if (safeSearch) {
            query = query.or(
                `full_name.ilike.%${safeSearch}%,email.ilike.%${safeSearch}%,phone.ilike.%${safeSearch}%`
            );
        }
    }

    const from = (currentPage - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const {
        data: patients,
        error,
        count,
    } = await query.range(from, to);

    const totalPatients = count ?? 0;
    const totalPages = Math.max(
        1,
        Math.ceil(totalPatients / PAGE_SIZE)
    );

    const formatDate = (date: string | null) => {
        if (!date) return "—";

        return new Date(date).toLocaleDateString("en-PH", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    return (
        <div className="space-y-6">

            {/* Page Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        Patients
                    </h1>

                    <p className="mt-1 text-sm text-slate-500">
                        View and manage registered patient records.
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
                    <p className="text-xs font-medium text-slate-500">
                        Total Registered Patients
                    </p>

                    <p className="mt-1 text-2xl font-bold text-[#159b9b]">
                        {totalPatients.toLocaleString("en-PH")}
                    </p>
                </div>
            </div>

            {/* Success Message */}
            {success && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
                    {success}
                </div>
            )}

            {/* Error Message */}
            {errorMessage && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {errorMessage}
                </div>
            )}

            {/* Live Search */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <PatientSearch initialSearch={search} />
                <p className="mt-2 text-xs text-slate-400">
                    Search updates automatically as you type.
                </p>
            </section>

            {/* Patient Records */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-100 px-5 py-4">
                    <h2 className="font-semibold text-slate-900">
                        Patient Records
                    </h2>

                    <p className="mt-1 text-xs text-slate-500">
                        {search
                            ? `Search results for "${search}"`
                            : "Recently registered patients"}
                    </p>
                </div>

                {error ? (
                    <div className="p-8 text-center">
                        <p className="font-semibold text-red-600">
                            Unable to load patient records.
                        </p>

                        <p className="mt-2 text-sm text-slate-500">
                            {error.message}
                        </p>
                    </div>
                ) : patients && patients.length > 0 ? (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[900px] text-left">
                                <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                                    <tr>
                                        <th className="px-5 py-4 font-semibold">
                                            Patient
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Email
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Phone
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Registered
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Status
                                        </th>

                                        <th className="px-5 py-4 font-semibold">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>

                                <tbody className="divide-y divide-slate-100">
                                    {patients.map((patient) => {
                                        const initials = (
                                            patient.full_name || "Patient"
                                        )
                                            .split(" ")
                                            .filter(Boolean)
                                            .slice(0, 2)
                                            .map((part: any[]) => part[0])
                                            .join("")
                                            .toUpperCase();

                                        return (
                                            <tr
                                                key={patient.id}
                                                className="transition hover:bg-slate-50"
                                            >
                                                <td className="px-5 py-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e5f5f5] text-sm font-bold text-[#159b9b]">
                                                            {initials}
                                                        </div>

                                                        <div>
                                                            <p className="font-semibold text-slate-800">
                                                                {patient.full_name || "Unnamed Patient"}
                                                            </p>

                                                            <p className="text-xs text-slate-400">
                                                                Patient Account
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-600">
                                                    {patient.email || "—"}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-600">
                                                    {patient.phone || "Not provided"}
                                                </td>

                                                <td className="px-5 py-4 text-sm text-slate-600">
                                                    {formatDate(patient.created_at)}
                                                </td>

                                                <td className="px-5 py-4">
                                                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                                                        Registered
                                                    </span>
                                                </td>

                                                <td className="px-5 py-4">
                                                    <DeletePatientButton
                                                        patientId={patient.id}
                                                        patientName={
                                                            patient.full_name ||
                                                            "this patient"
                                                        }
                                                    />
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination */}
                        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row">
                            <p className="text-sm text-slate-500">
                                Showing {from + 1}–
                                {Math.min(
                                    from + patients.length,
                                    totalPatients
                                )}{" "}
                                of {totalPatients} patients
                            </p>

                            <div className="flex items-center gap-2">
                                {currentPage > 1 && (
                                    <Link
                                        href={`/admin/patients?search=${encodeURIComponent(search)}&page=${currentPage - 1}`}
                                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                                    >
                                        Previous
                                    </Link>
                                )}

                                <span className="px-3 text-sm text-slate-500">
                                    Page {currentPage} of {totalPages}
                                </span>

                                {currentPage < totalPages && (
                                    <Link
                                        href={`/admin/patients?search=${encodeURIComponent(search)}&page=${currentPage + 1}`}
                                        className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
                                    >
                                        Next
                                    </Link>
                                )}
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="px-5 py-16 text-center">
                        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl text-slate-400">
                            👤
                        </div>

                        <h3 className="mt-4 font-semibold text-slate-800">
                            No patients found
                        </h3>

                        <p className="mt-1 text-sm text-slate-500">
                            {search
                                ? "Try another name, email, or phone number."
                                : "Registered patient accounts will appear here."}
                        </p>
                    </div>
                )}
            </section>
        </div>
    );
}
