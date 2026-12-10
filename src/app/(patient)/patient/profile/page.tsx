
import { Suspense } from "react";
import { connection } from "next/server";
import { requireRole } from "@/lib/auth";
import { updatePatientProfile } from "./actions";

interface ProfilePageProps {
    searchParams: Promise<{
        success?: string;
        error?: string;
    }>;
}

export default function PatientProfilePage({
    searchParams,
}: ProfilePageProps) {
    return (
        <Suspense
            fallback={
                <div className="py-12 text-center text-slate-500">
                    Loading your profile...
                </div>
            }
        >
            <PatientProfileContent searchParams={searchParams} />
        </Suspense>
    );
}

async function PatientProfileContent({
    searchParams,
}: ProfilePageProps) {
    await connection();

    const { profile, user } = await requireRole("patient");
    const params = await searchParams;

    const email = profile.email || user.email || "";

    const initials = (profile.full_name || "Patient")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part: any[]) => part[0])
        .join("")
        .toUpperCase();

    return (
        <div className="mx-auto max-w-4xl space-y-7">

            {/* Header */}
            <div>
                <p className="text-sm font-semibold text-[#087f7e]">
                    PATIENT PORTAL
                </p>

                <h1 className="mt-1 text-3xl font-extrabold text-[#17384a]">
                    My Profile
                </h1>

                <p className="mt-2 text-sm text-slate-500">
                    View and manage your personal information.
                </p>
            </div>

            {/* Success Message */}
            {params.success && (
                <div
                    role="status"
                    className="rounded-xl border border-green-200 bg-green-50 px-5 py-4 text-sm font-medium text-green-700"
                >
                    ✓ {params.success}
                </div>
            )}

            {/* Error Message */}
            {params.error && (
                <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm font-medium text-red-700"
                >
                    {params.error}
                </div>
            )}

            {/* Profile Overview */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="flex flex-col items-center gap-4 sm:flex-row">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#d8eeeb] text-2xl font-extrabold text-[#087f7e]">
                        {initials}
                    </div>

                    <div className="text-center sm:text-left">
                        <h2 className="text-xl font-bold text-[#17384a]">
                            {profile.full_name || "Patient"}
                        </h2>

                        <p className="mt-1 text-sm text-slate-500">
                            {email}
                        </p>

                        <span className="mt-2 inline-flex rounded-full bg-[#e5f4f2] px-3 py-1 text-xs font-semibold text-[#087f7e]">
                            Patient Account
                        </span>
                    </div>
                </div>
            </section>

            {/* Edit Profile */}
            <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6">
                    <h2 className="text-lg font-bold text-[#17384a]">
                        Personal Information
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Update your name and contact information.
                    </p>
                </div>

                <form action={updatePatientProfile} className="space-y-5">

                    {/* Full Name */}
                    <div>
                        <label
                            htmlFor="full_name"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Full Name
                        </label>

                        <input
                            id="full_name"
                            name="full_name"
                            type="text"
                            required
                            maxLength={100}
                            defaultValue={profile.full_name ?? ""}
                            placeholder="Enter your full name"
                            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition focus:border-[#087f7e] focus:ring-2 focus:ring-[#087f7e]/10"
                        />
                    </div>

                    {/* Email */}
                    <div>
                        <label
                            htmlFor="email"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Email Address
                        </label>

                        <input
                            id="email"
                            type="email"
                            value={email}
                            readOnly
                            className="h-12 w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-4 text-sm text-slate-500 outline-none"
                        />

                        <p className="mt-2 text-xs text-slate-400">
                            Your registered email is read-only on this page.
                        </p>
                    </div>

                    {/* Phone */}
                    <div>
                        <label
                            htmlFor="phone"
                            className="mb-2 block text-sm font-semibold text-slate-700"
                        >
                            Phone Number
                        </label>

                        <input
                            id="phone"
                            name="phone"
                            type="tel"
                            maxLength={30}
                            defaultValue={profile.phone ?? ""}
                            placeholder="Enter your phone number"
                            className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition focus:border-[#087f7e] focus:ring-2 focus:ring-[#087f7e]/10"
                        />
                    </div>

                    {/* Submit */}
                    <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
                        <button
                            type="reset"
                            className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
                        >
                            Reset Changes
                        </button>

                        <button
                            type="submit"
                            className="rounded-xl bg-[#087f7e] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#066b6a]"
                        >
                            Save Changes
                        </button>
                    </div>
                </form>
            </section>

            {/* Account Information */}
            <section className="rounded-2xl border border-[#d8eeeb] bg-[#eaf6f4] p-5">
                <h3 className="font-bold text-[#087f7e]">
                    Account Security
                </h3>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                    Your account is protected by ClinicCare authentication.
                    Your email address cannot be changed from this profile
                    form.
                </p>
            </section>
        </div>
    );
}
