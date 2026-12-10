
"use client";

import { useState } from "react";
import {
    saveDoctorSchedule,
    updateDoctorSchedule,
    deleteDoctorSchedule,
    addUnavailableDate,
    deleteUnavailableDate,
} from "@/app/(admin)/admin/schedules/actions";

const DAYS = [
    "Sunday", "Monday", "Tuesday", "Wednesday",
    "Thursday", "Friday", "Saturday",
];

type Doctor = {
    id: string;
    full_name: string;
    specialty: string;
    is_active: boolean;
};

type Schedule = {
    id: string;
    doctor_id: string;
    day_of_week: number;
    start_time: string;
    end_time: string;
    slot_duration: number;
    is_available: boolean;
};

type UnavailableDate = {
    id: string;
    doctor_id: string;
    unavailable_date: string;
    reason: string | null;
};

type Props = {
    doctors: Doctor[];
    schedules: Schedule[];
    unavailableDates: UnavailableDate[];
};

function formatTime(time: string) {
    return time.slice(0, 5);
}

function Modal({
    title,
    description,
    onClose,
    children,
}: {
    title: string;
    description: string;
    onClose: () => void;
    children: React.ReactNode;
}) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                className="my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
            >
                <div className="mb-6">
                    <h2 className="text-xl font-bold text-slate-900">
                        {title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                        {description}
                    </p>
                </div>
                {children}
            </div>
        </div>
    );
}

function ScheduleFields({
    doctors,
    schedule,
    action,
    onCancel,
}: {
    doctors: Doctor[];
    schedule?: Schedule;
    action: (formData: FormData) => void | Promise<void>;
    onCancel?: () => void;
}) {
    const [startTime, setStartTime] = useState(
        schedule ? formatTime(schedule.start_time) : ""
    );
    const [endTime, setEndTime] = useState(
        schedule ? formatTime(schedule.end_time) : ""
    );

    const invalidTime =
        Boolean(startTime && endTime && startTime >= endTime);

    return (
        <form action={action} className="space-y-4">
            {schedule && (
                <input type="hidden" name="id" value={schedule.id} />
            )}

            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Select Doctor *">
                    <select
                        name="doctor_id"
                        required
                        defaultValue={schedule?.doctor_id ?? ""}
                        className="field"
                    >
                        <option value="" disabled>Choose a doctor</option>
                        {doctors.map((doctor) => (
                            <option key={doctor.id} value={doctor.id}>
                                {doctor.full_name}
                                {!doctor.is_active ? " (Inactive)" : ""}
                            </option>
                        ))}
                    </select>
                </Field>

                <Field label="Day of Week *">
                    <select
                        name="day_of_week"
                        required
                        defaultValue={
                            schedule ? String(schedule.day_of_week) : ""
                        }
                        className="field"
                    >
                        <option value="" disabled>Select a day</option>
                        {DAYS.map((day, index) => (
                            <option key={day} value={index}>{day}</option>
                        ))}
                    </select>
                </Field>

                <Field label="Start Time *">
                    <input
                        type="time"
                        name="start_time"
                        required
                        value={startTime}
                        onChange={(event) => setStartTime(event.target.value)}
                        className="field"
                    />
                </Field>

                <Field label="End Time *">
                    <input
                        type="time"
                        name="end_time"
                        required
                        min={startTime || undefined}
                        value={endTime}
                        onChange={(event) => setEndTime(event.target.value)}
                        className="field"
                    />
                </Field>

                <Field label="Appointment Duration *">
                    <select
                        name="slot_duration"
                        required
                        defaultValue={String(schedule?.slot_duration ?? 30)}
                        className="field"
                    >
                        <option value="15">15 minutes</option>
                        <option value="30">30 minutes</option>
                        <option value="60">60 minutes</option>
                    </select>
                </Field>

                <Field label="Schedule Status *">
                    <select
                        name="is_available"
                        defaultValue={
                            schedule
                                ? String(schedule.is_available)
                                : "true"
                        }
                        className="field"
                    >
                        <option value="true">Available</option>
                        <option value="false">Unavailable</option>
                    </select>
                </Field>
            </div>

            {invalidTime && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    End time must be later than start time.
                </p>
            )}

            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                {onCancel && (
                    <button
                        type="button"
                        onClick={onCancel}
                        className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                        Cancel
                    </button>
                )}

                <button
                    type="submit"
                    disabled={invalidTime || !startTime || !endTime}
                    className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {schedule ? "Save Changes" : "Save Schedule"}
                </button>
            </div>
        </form>
    );
}

function Field({
    label,
    children,
}: {
    label: string;
    children: React.ReactNode;
}) {
    return (
        <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
                {label}
            </label>
            {children}
        </div>
    );
}

export default function ScheduleManagement({
    doctors,
    schedules,
    unavailableDates,
}: Props) {
    const [editing, setEditing] = useState<Schedule | null>(null);
    const [deleteSchedule, setDeleteSchedule] = useState<Schedule | null>(null);
    const [deleteDate, setDeleteDate] = useState<UnavailableDate | null>(null);
    const [searchTerm, setSearchTerm] = useState("");

    function doctorName(id: string) {
        return doctors.find((doctor) => doctor.id === id)?.full_name
            ?? "Unknown Doctor";
    }
    const normalizedSearch = searchTerm.trim().toLowerCase();

    const filteredSchedules = schedules.filter((schedule) => {
        const doctor = doctors.find(
            (item) => item.id === schedule.doctor_id
        );

        const searchableText = [
            doctor?.full_name,
            doctor?.specialty,
            DAYS[schedule.day_of_week],
            formatTime(schedule.start_time),
            formatTime(schedule.end_time),
            `${schedule.slot_duration} min`,
            schedule.is_available ? "available" : "unavailable",
        ]
            .join(" ")
            .toLowerCase();

        return searchableText.includes(normalizedSearch);
    });

    const filteredUnavailableDates = unavailableDates.filter((item) => {
        const doctor = doctors.find(
            (doctor) => doctor.id === item.doctor_id
        );

        const searchableText = [
            doctor?.full_name,
            doctor?.specialty,
            item.unavailable_date,
            item.reason,
        ]
            .join(" ")
            .toLowerCase();

        return searchableText.includes(normalizedSearch);
    });

    return (
        <div className="space-y-8">
            {/* LIVE SEARCH */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <label
                    htmlFor="schedule-search"
                    className="mb-2 block text-sm font-semibold text-slate-700"
                >
                    Search Schedules
                </label>

                <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                className="h-5 w-5"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <circle cx="11" cy="11" r="7" />
                                <path d="m20 20-4-4" />
                            </svg>
                        </span>

                        <input
                            id="schedule-search"
                            type="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search doctor, day, time, date, or reason..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100"
                        />
                    </div>

                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm("")}
                            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
                        >
                            Clear Search
                        </button>
                    )}
                </div>

                <p className="mt-2 text-xs text-slate-400">
                    Search results update automatically as you type.
                </p>
            </section>
            {/* CREATE WEEKLY SCHEDULE */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">
                    Set Doctor Weekly Schedule
                </h2>
                <p className="mb-5 mt-1 text-sm text-slate-500">
                    Add a working schedule for a doctor.
                </p>

                {doctors.length === 0 ? (
                    <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                        No doctors found. Please add a doctor first.
                    </p>
                ) : (
                    <ScheduleFields
                        doctors={doctors}
                        action={saveDoctorSchedule}
                    />
                )}
            </section>

            {/* EXISTING SCHEDULES */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Weekly Doctor Schedules
                    </h2>
                    <p className="text-sm text-slate-500">
                        {filteredSchedules.length} of {schedules.length} schedule(s) shown
                    </p>
                </div>

                {filteredSchedules.length === 0 ? (
                    <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
                        {searchTerm
                            ? "No matching schedules found."
                            : "No schedules have been created yet."}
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
                                    <th className="p-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredSchedules.map((schedule) => (
                                    <tr key={schedule.id} className="border-b last:border-0">
                                        <td className="p-3 font-medium text-slate-900">
                                            {doctorName(schedule.doctor_id)}
                                        </td>
                                        <td className="p-3">
                                            {DAYS[schedule.day_of_week] ?? "Unknown"}
                                        </td>
                                        <td className="p-3 whitespace-nowrap">
                                            {formatTime(schedule.start_time)} – {formatTime(schedule.end_time)}
                                        </td>
                                        <td className="p-3">
                                            {schedule.slot_duration} min
                                        </td>
                                        <td className="p-3">
                                            <span className={`rounded-full px-3 py-1 text-xs font-medium ${
                                                schedule.is_available
                                                    ? "bg-green-100 text-green-700"
                                                    : "bg-red-100 text-red-700"
                                            }`}>
                                                {schedule.is_available ? "Available" : "Unavailable"}
                                            </span>
                                        </td>
                                        <td className="p-3">
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setEditing(schedule)}
                                                    className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteSchedule(schedule)}
                                                    className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* BLOCK UNAVAILABLE DATE */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">
                    Block Unavailable Dates
                </h2>
                <p className="mb-5 mt-1 text-sm text-slate-500">
                    Prevent patients from booking a doctor on a particular date.
                </p>

                {doctors.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        Add a doctor before blocking dates.
                    </p>
                ) : (
                    <form action={addUnavailableDate} className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-3">
                            <Field label="Select Doctor *">
                                <select name="doctor_id" required defaultValue="" className="field">
                                    <option value="" disabled>Choose a doctor</option>
                                    {doctors.map((doctor) => (
                                        <option key={doctor.id} value={doctor.id}>
                                            {doctor.full_name}
                                        </option>
                                    ))}
                                </select>
                            </Field>
                            <Field label="Unavailable Date *">
                                <input
                                    type="date"
                                    name="unavailable_date"
                                    required
                                    min={new Date().toISOString().slice(0, 10)}
                                    className="field"
                                />
                            </Field>
                            <Field label="Reason">
                                <input
                                    name="reason"
                                    placeholder="Holiday, leave, etc."
                                    className="field"
                                />
                            </Field>
                        </div>
                        <button
                            type="submit"
                            className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                        >
                            Block Date
                        </button>
                    </form>
                )}
            </section>

            {/* UNAVAILABLE DATE LIST */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-5 text-lg font-semibold text-slate-900">
                    Unavailable Dates
                </h2>

                {filteredUnavailableDates.length === 0 ? (
                    <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
                        {searchTerm
                            ? "No matching unavailable dates found."
                            : "No unavailable dates registered."}
                    </div>
                ) : (
                    <div className="space-y-3">
                        {filteredUnavailableDates.map((item) => (
                            <div
                                key={item.id}
                                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                            >
                                <div>
                                    <p className="font-medium text-slate-900">
                                        {doctorName(item.doctor_id)}
                                    </p>
                                    <p className="text-sm text-slate-600">
                                        {item.unavailable_date}
                                    </p>
                                    <p className="text-sm text-slate-500">
                                        {item.reason || "No reason specified"}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setDeleteDate(item)}
                                    className="rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                                >
                                    Remove
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* EDIT MODAL */}
            {editing && (
                <Modal
                    title="Edit Doctor Schedule"
                    description={`Update the weekly availability for ${doctorName(editing.doctor_id)}.`}
                    onClose={() => setEditing(null)}
                >
                    <ScheduleFields
                        key={editing.id}
                        doctors={doctors}
                        schedule={editing}
                        action={updateDoctorSchedule}
                        onCancel={() => setEditing(null)}
                    />
                </Modal>
            )}

            {/* DELETE SCHEDULE CONFIRMATION */}
            {deleteSchedule && (
                <Modal
                    title="Delete Schedule?"
                    description={`Delete ${DAYS[deleteSchedule.day_of_week]} schedule for ${doctorName(deleteSchedule.doctor_id)}? This cannot be undone.`}
                    onClose={() => setDeleteSchedule(null)}
                >
                    <form action={deleteDoctorSchedule} className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <input type="hidden" name="id" value={deleteSchedule.id} />
                        <button
                            type="button"
                            onClick={() => setDeleteSchedule(null)}
                            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                        >
                            Confirm Delete
                        </button>
                    </form>
                </Modal>
            )}

            {/* REMOVE UNAVAILABLE DATE CONFIRMATION */}
            {deleteDate && (
                <Modal
                    title="Remove Unavailable Date?"
                    description={`Remove ${deleteDate.unavailable_date} from ${doctorName(deleteDate.doctor_id)}'s unavailable dates?`}
                    onClose={() => setDeleteDate(null)}
                >
                    <form action={deleteUnavailableDate} className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <input type="hidden" name="id" value={deleteDate.id} />
                        <button
                            type="button"
                            onClick={() => setDeleteDate(null)}
                            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
                        >
                            Confirm Remove
                        </button>
                    </form>
                </Modal>
            )}
        </div>
    );
}
