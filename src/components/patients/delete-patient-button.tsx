
"use client";

import { useState } from "react";
import { deletePatient } from "@/app/(admin)/admin/patients/actions";

interface DeletePatientButtonProps {
    patientId: string;
    patientName: string;
}

export default function DeletePatientButton({
    patientId,
    patientName,
}: DeletePatientButtonProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setIsOpen(true)}
                className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50"
            >
                Delete
            </button>

            {isOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
                    <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
                            <span className="text-xl">!</span>
                        </div>

                        <h2 className="mt-4 text-lg font-bold text-slate-900">
                            Delete patient account?
                        </h2>

                        <p className="mt-2 text-sm leading-6 text-slate-500">
                            You are about to permanently delete{" "}
                            <span className="font-semibold text-slate-800">
                                {patientName}
                            </span>
                            's account. This action cannot be undone and may
                            also delete associated records.
                        </p>

                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setIsOpen(false)}
                                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Cancel
                            </button>

                            <form action={deletePatient}>
                                <input
                                    type="hidden"
                                    name="patient_id"
                                    value={patientId}
                                />

                                <button
                                    type="submit"
                                    className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                                >
                                    Yes, delete
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
