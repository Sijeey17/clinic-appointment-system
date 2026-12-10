
"use client";

import { useState } from "react";
import { updateAppointmentStatus } from "@/app/(admin)/admin/appointments/actions";

type NextStatus = "confirmed" | "rejected" | "cancelled" | "completed";

interface Props {
    id: string;
    status: string;
}

const actionOptions: Record<
    string,
    { label: string; status: NextStatus; style: string }[]
> = {
    pending: [
        {
            label: "Confirm",
            status: "confirmed",
            style: "bg-[#087f7e] text-white hover:bg-[#066968]",
        },
        {
            label: "Reject",
            status: "rejected",
            style: "bg-red-50 text-red-600 hover:bg-red-100",
        },
        {
            label: "Cancel",
            status: "cancelled",
            style: "bg-slate-100 text-slate-600 hover:bg-slate-200",
        },
    ],
    confirmed: [
        {
            label: "Complete",
            status: "completed",
            style: "bg-[#087f7e] text-white hover:bg-[#066968]",
        },
        {
            label: "Cancel",
            status: "cancelled",
            style: "bg-red-50 text-red-600 hover:bg-red-100",
        },
    ],
};

export default function AppointmentStatusControl({
    id,
    status,
}: Props) {
    const [selectedAction, setSelectedAction] = useState<
        (typeof actionOptions)[string][number] | null
    >(null);

    const actions = actionOptions[status] ?? [];

    if (actions.length === 0) {
        return (
            <span className="text-xs text-slate-400">
                No further actions available
            </span>
        );
    }

    return (
        <>
            <div className="flex flex-wrap gap-2">
                {actions.map((action) => (
                    <button
                        key={action.status}
                        type="button"
                        onClick={() => setSelectedAction(action)}
                        className={`rounded-lg px-3 py-2 text-xs font-semibold transition ${action.style}`}
                    >
                        {action.label}
                    </button>
                ))}
            </div>

            {selectedAction && (
                <div
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setSelectedAction(null);
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="appointment-confirm-title"
                        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
                    >
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#e6f5f3] text-xl text-[#087f7e]">
                            {selectedAction.status === "confirmed" && "✓"}
                            {selectedAction.status === "completed" && "✓"}
                            {selectedAction.status === "rejected" && "!"}
                            {selectedAction.status === "cancelled" && "×"}
                        </div>

                        <h3
                            id="appointment-confirm-title"
                            className="mt-4 text-lg font-bold text-slate-900"
                        >
                            {selectedAction.label} appointment?
                        </h3>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            Are you sure you want to change this appointment
                            status to{" "}
                            <strong className="capitalize text-slate-700">
                                {selectedAction.status}
                            </strong>
                            ? This action will update the appointment record.
                        </p>

                        <form
                            action={updateAppointmentStatus}
                            className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end"
                        >
                            <input
                                type="hidden"
                                name="appointment_id"
                                value={id}
                            />

                            <input
                                type="hidden"
                                name="status"
                                value={selectedAction.status}
                            />

                            <button
                                type="button"
                                onClick={() => setSelectedAction(null)}
                                className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Go Back
                            </button>

                            <button
                                type="submit"
                                className="rounded-xl bg-[#087f7e] px-5 py-3 text-sm font-semibold text-white hover:bg-[#066968]"
                            >
                                Yes, {selectedAction.label}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </>
    );
}
