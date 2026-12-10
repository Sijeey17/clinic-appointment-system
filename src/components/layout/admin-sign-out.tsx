
"use client";

import { useState } from "react";
import { signOut } from "@/app/(auth)/actions";

export default function AdminSignOut() {
    const [showModal, setShowModal] = useState(false);

    return (
        <>
            <button
                type="button"
                onClick={() => setShowModal(true)}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-500 transition hover:bg-red-50"
            >
                <span>↪</span>
                Sign out
            </button>

            {showModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) {
                            setShowModal(false);
                        }
                    }}
                >
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="signout-title"
                        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl"
                    >
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-xl text-red-500">
                            ↪
                        </div>

                        <h2
                            id="signout-title"
                            className="mt-4 text-center text-lg font-bold text-slate-800"
                        >
                            Sign out of ClinicCare?
                        </h2>

                        <p className="mt-2 text-center text-sm text-slate-500">
                            Are you sure you want to end your administrator session?
                        </p>

                        <div className="mt-6 flex gap-3">
                            <button
                                type="button"
                                onClick={() => setShowModal(false)}
                                className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Cancel
                            </button>

                            <form action={signOut} className="flex-1">
                                <button
                                    type="submit"
                                    className="w-full rounded-xl bg-red-500 px-4 py-3 text-sm font-semibold text-white hover:bg-red-600"
                                >
                                    Yes, sign out
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
