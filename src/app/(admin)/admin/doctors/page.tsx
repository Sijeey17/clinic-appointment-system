import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
    createDoctor,
    updateDoctor,
    toggleDoctorStatus,
} from "./actions";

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
        doctorsQuery = doctorsQuery.ilike(
            "full_name",
            `%${query}%`
        );
    }

    const { data: doctors, error } = await doctorsQuery;

    return (
        <div className="space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Doctor Management
                </h1>
                <p className="mt-1 text-slate-500">
                    Add, manage, and update clinic doctors.
                </p>
            </div>

            {message && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
                    {message}
                </div>
            )}

            {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Unable to load doctors: {error.message}
                </div>
            )}

            {/* Add Doctor */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-lg font-semibold text-slate-900">
                    Add New Doctor
                </h2>

                <form action={createDoctor} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                        <div>
                            <label
                                htmlFor="full_name"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Full Name *
                            </label>
                            <input
                                id="full_name"
                                name="full_name"
                                required
                                placeholder="Dr. Juan Dela Cruz"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="email"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Email *
                            </label>
                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                placeholder="doctor@example.com"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="phone"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Phone Number
                            </label>
                            <input
                                id="phone"
                                name="phone"
                                placeholder="09XXXXXXXXX"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="specialty"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Specialty *
                            </label>
                            <input
                                id="specialty"
                                name="specialty"
                                required
                                placeholder="Cardiology"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="consultation_fee"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Consultation Fee
                            </label>
                            <input
                                id="consultation_fee"
                                name="consultation_fee"
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="500.00"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="description"
                                className="mb-1 block text-sm font-medium text-slate-700"
                            >
                                Description
                            </label>
                            <input
                                id="description"
                                name="description"
                                placeholder="Short doctor introduction"
                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700"
                    >
                        Add Doctor
                    </button>
                </form>
            </section>

            {/* Doctor List */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5 flex flex-col justify-between gap-4 md:flex-row md:items-center">
                    <div>
                        <h2 className="text-lg font-semibold text-slate-900">
                            Registered Doctors
                        </h2>
                        <p className="text-sm text-slate-500">
                            {doctors?.length ?? 0} doctor(s) found
                        </p>
                    </div>

                    <form method="GET" className="flex gap-2">
                        <input
                            type="search"
                            name="q"
                            defaultValue={query}
                            placeholder="Search doctor name..."
                            className="rounded-lg border border-slate-300 px-3 py-2"
                        />
                        <button
                            type="submit"
                            className="rounded-lg bg-slate-800 px-4 py-2 text-white hover:bg-slate-900"
                        >
                            Search
                        </button>

                        {query && (
                            <a
                                href="/admin/doctors"
                                className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700"
                            >
                                Clear
                            </a>
                        )}
                    </form>
                </div>

                {!doctors || doctors.length === 0 ? (
                    <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
                        No doctors found.
                    </div>
                ) : (
                    <div className="space-y-6">
                        {doctors.map((doctor) => (
                            <div
                                key={doctor.id}
                                className="rounded-xl border border-slate-200 p-5"
                            >
                                <div className="mb-5 flex flex-col justify-between gap-3 md:flex-row md:items-center">
                                    <div>
                                        <h3 className="font-semibold text-slate-900">
                                            {doctor.full_name}
                                        </h3>
                                        <p className="text-sm text-slate-500">
                                            {doctor.specialty}
                                        </p>
                                    </div>

                                    <span
                                        className={`w-fit rounded-full px-3 py-1 text-xs font-medium ${
                                            doctor.is_active
                                                ? "bg-green-100 text-green-700"
                                                : "bg-red-100 text-red-700"
                                        }`}
                                    >
                                        {doctor.is_active
                                            ? "Active"
                                            : "Inactive"}
                                    </span>
                                </div>

                                {/* Edit Doctor */}
                                <form
                                    action={updateDoctor}
                                    className="space-y-4"
                                >
                                    <input
                                        type="hidden"
                                        name="id"
                                        value={doctor.id}
                                    />

                                    <div className="grid gap-4 md:grid-cols-2">
                                        <div>
                                            <label className="mb-1 block text-sm font-medium text-slate-700">
                                                Full Name
                                            </label>
                                            <input
                                                name="full_name"
                                                required
                                                defaultValue={doctor.full_name}
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-sm font-medium text-slate-700">
                                                Email
                                            </label>
                                            <input
                                                name="email"
                                                type="email"
                                                required
                                                defaultValue={doctor.email}
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-sm font-medium text-slate-700">
                                                Phone Number
                                            </label>
                                            <input
                                                name="phone"
                                                defaultValue={doctor.phone ?? ""}
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-sm font-medium text-slate-700">
                                                Specialty
                                            </label>
                                            <input
                                                name="specialty"
                                                required
                                                defaultValue={doctor.specialty}
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-sm font-medium text-slate-700">
                                                Consultation Fee
                                            </label>
                                            <input
                                                name="consultation_fee"
                                                type="number"
                                                min="0"
                                                step="0.01"
                                                defaultValue={
                                                    doctor.consultation_fee ?? ""
                                                }
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                            />
                                        </div>

                                        <div>
                                            <label className="mb-1 block text-sm font-medium text-slate-700">
                                                Description
                                            </label>
                                            <input
                                                name="description"
                                                defaultValue={
                                                    doctor.description ?? ""
                                                }
                                                className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                            />
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                    >
                                        Save Changes
                                    </button>
                                </form>

                                {/* Activate / Deactivate */}
                                <form
                                    action={toggleDoctorStatus}
                                    className="mt-4 border-t border-slate-200 pt-4"
                                >
                                    <input
                                        type="hidden"
                                        name="id"
                                        value={doctor.id}
                                    />

                                    <input
                                        type="hidden"
                                        name="is_active"
                                        value={
                                            doctor.is_active
                                                ? "false"
                                                : "true"
                                        }
                                    />

                                    <button
                                        type="submit"
                                        className={`rounded-lg px-4 py-2 text-sm font-medium ${
                                            doctor.is_active
                                                ? "bg-red-100 text-red-700 hover:bg-red-200"
                                                : "bg-green-100 text-green-700 hover:bg-green-200"
                                        }`}
                                    >
                                        {doctor.is_active
                                            ? "Deactivate Doctor"
                                            : "Activate Doctor"}
                                    </button>
                                </form>
                            </div>
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
}
