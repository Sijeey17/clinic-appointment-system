
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

import {
    saveDoctorSchedule,
    deleteDoctorSchedule,
    addUnavailableDate,
    deleteUnavailableDate,
} from "./actions";

type SchedulesPageProps = {
    searchParams: Promise<{
        message?: string;
    }>;
};

const DAYS = [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
];

function formatTime(time: string) {
    return time.slice(0, 5);
}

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

    const doctorList = doctors ?? [];

    function getDoctorName(doctorId: string) {
        return doctorList.find(
            (doctor) => doctor.id === doctorId
        )?.full_name ?? "Unknown Doctor";
    }

    return (
        <div className="space-y-8">
            {/* Header */}
            <div>
                <h1 className="text-2xl font-bold text-slate-900">
                    Doctor Availability & Schedules
                </h1>

                <p className="mt-1 text-slate-500">
                    Manage doctors' weekly working hours and unavailable dates.
                </p>
            </div>

            {/* Feedback */}
            {message && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
                    {message}
                </div>
            )}

            {/* Loading Errors */}
            {doctorsError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Unable to load doctors: {doctorsError.message}
                </div>
            )}

            {schedulesError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Unable to load schedules: {schedulesError.message}
                </div>
            )}

            {unavailableError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    Unable to load unavailable dates: {unavailableError.message}
                </div>
            )}

            {/* Weekly Schedule Form */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-2 text-lg font-semibold text-slate-900">
                    Set Doctor Weekly Schedule
                </h2>

                <p className="mb-5 text-sm text-slate-500">
                    Add a working schedule or update an existing doctor/day combination.
                </p>

                {doctorList.length === 0 ? (
                    <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                        No doctors found. Please add a doctor first.
                    </p>
                ) : (
                    <form action={saveDoctorSchedule} className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Select Doctor *
                                </label>

                                <select
                                    name="doctor_id"
                                    required
                                    defaultValue=""
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                                >
                                    <option value="" disabled>
                                        Choose a doctor
                                    </option>

                                    {doctorList.map((doctor) => (
                                        <option
                                            key={doctor.id}
                                            value={doctor.id}
                                        >
                                            {doctor.full_name}
                                            {!doctor.is_active
                                                ? " (Inactive)"
                                                : ""}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Day of Week *
                                </label>

                                <select
                                    name="day_of_week"
                                    required
                                    defaultValue=""
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                                >
                                    <option value="" disabled>
                                        Select a day
                                    </option>

                                    {DAYS.map((day, index) => (
                                        <option
                                            key={day}
                                            value={index}
                                        >
                                            {day}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Start Time *
                                </label>

                                <input
                                    type="time"
                                    name="start_time"
                                    required
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    End Time *
                                </label>

                                <input
                                    type="time"
                                    name="end_time"
                                    required
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Appointment Duration *
                                </label>

                                <select
                                    name="slot_duration"
                                    defaultValue="30"
                                    required
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                                >
                                    <option value="15">15 minutes</option>
                                    <option value="30">30 minutes</option>
                                    <option value="60">60 minutes</option>
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Schedule Status *
                                </label>

                                <select
                                    name="is_available"
                                    defaultValue="true"
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                                >
                                    <option value="true">Available</option>
                                    <option value="false">Unavailable</option>
                                </select>
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="rounded-lg bg-blue-600 px-5 py-2.5 font-medium text-white hover:bg-blue-700"
                        >
                            Save Schedule
                        </button>
                    </form>
                )}
            </section>

            {/* Existing Schedules */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Weekly Doctor Schedules
                    </h2>

                    <p className="text-sm text-slate-500">
                        {schedules?.length ?? 0} schedule(s) registered
                    </p>
                </div>

                {!schedules || schedules.length === 0 ? (
                    <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
                        No schedules have been created yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b bg-slate-50 text-slate-600">
                                    <th className="p-3">Doctor</th>
                                    <th className="p-3">Day</th>
                                    <th className="p-3">Working Hours</th>
                                    <th className="p-3">Duration</th>
                                    <th className="p-3">Status</th>
                                    <th className="p-3">Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {schedules.map((schedule) => (
                                    <tr
                                        key={schedule.id}
                                        className="border-b last:border-0"
                                    >
                                        <td className="p-3 font-medium text-slate-900">
                                            {getDoctorName(schedule.doctor_id)}
                                        </td>

                                        <td className="p-3">
                                            {DAYS[schedule.day_of_week] ?? "Unknown"}
                                        </td>

                                        <td className="p-3">
                                            {formatTime(schedule.start_time)}
                                            {" - "}
                                            {formatTime(schedule.end_time)}
                                        </td>

                                        <td className="p-3">
                                            {schedule.slot_duration} min
                                        </td>

                                        <td className="p-3">
                                            <span
                                                className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                    schedule.is_available
                                                        ? "bg-green-100 text-green-700"
                                                        : "bg-red-100 text-red-700"
                                                }`}
                                            >
                                                {schedule.is_available
                                                    ? "Available"
                                                    : "Unavailable"}
                                            </span>
                                        </td>

                                        <td className="p-3">
                                            <form action={deleteDoctorSchedule}>
                                                <input
                                                    type="hidden"
                                                    name="id"
                                                    value={schedule.id}
                                                />

                                                <button
                                                    type="submit"
                                                    className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-100"
                                                >
                                                    Delete
                                                </button>
                                            </form>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Unavailable Date Form */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-2 text-lg font-semibold text-slate-900">
                    Block Unavailable Dates
                </h2>

                <p className="mb-5 text-sm text-slate-500">
                    Prevent patients from booking a doctor on a particular date.
                </p>

                {doctorList.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        Add a doctor before blocking dates.
                    </p>
                ) : (
                    <form action={addUnavailableDate} className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-3">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Select Doctor *
                                </label>

                                <select
                                    name="doctor_id"
                                    required
                                    defaultValue=""
                                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                                >
                                    <option value="" disabled>
                                        Choose a doctor
                                    </option>

                                    {doctorList.map((doctor) => (
                                        <option
                                            key={doctor.id}
                                            value={doctor.id}
                                        >
                                            {doctor.full_name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Unavailable Date *
                                </label>

                                <input
                                    type="date"
                                    name="unavailable_date"
                                    required
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                />
                            </div>

                            <div>
                                <label className="mb-1 block text-sm font-medium text-slate-700">
                                    Reason
                                </label>

                                <input
                                    type="text"
                                    name="reason"
                                    placeholder="Holiday, leave, etc."
                                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="rounded-lg bg-red-600 px-5 py-2.5 font-medium text-white hover:bg-red-700"
                        >
                            Block Date
                        </button>
                    </form>
                )}
            </section>

            {/* Unavailable Date List */}
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-lg font-semibold text-slate-900">
                    Unavailable Dates
                </h2>

                {!unavailableDates || unavailableDates.length === 0 ? (
                    <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
                        No unavailable dates registered.
                    </div>
                ) : (
                    <div className="space-y-3">
                        {unavailableDates.map((item) => (
                            <div
                                key={item.id}
                                className="flex flex-col justify-between gap-3 rounded-lg border border-slate-200 p-4 sm:flex-row sm:items-center"
                            >
                                <div>
                                    <p className="font-medium text-slate-900">
                                        {getDoctorName(item.doctor_id)}
                                    </p>

                                    <p className="text-sm text-slate-600">
                                        {item.unavailable_date}
                                    </p>

                                    <p className="text-sm text-slate-500">
                                        {item.reason || "No reason specified"}
                                    </p>
                                </div>

                                <form action={deleteUnavailableDate}>
                                    <input
                                        type="hidden"
                                        name="id"
                                        value={item.id}
                                    />

                                    <button
                                        type="submit"
                                        className="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                                    >
                                        Remove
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
