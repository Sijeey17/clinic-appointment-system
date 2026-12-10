
"use client";

import { useState } from "react";
import {
    createDoctor,
    updateDoctor,
    toggleDoctorStatus,
} from "@/app/(admin)/admin/doctors/actions";

export type Doctor = {
    id: string;
    full_name: string;
    email: string;
    phone: string | null;
    specialty: string;
    description: string | null;
    consultation_fee: number | null;
    is_active: boolean;
};

type Props = {
    doctors: Doctor[];
};

export default function DoctorManagement({ doctors }: Props) {
    const [selectedDoctor, setSelectedDoctor] = useState<Doctor | null>(null);
    const [statusDoctor, setStatusDoctor] = useState<Doctor | null>(null);

    return (
        <div className="space-y-8">
            {/* ADD DOCTOR */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-1 text-lg font-semibold text-slate-900">
                    Add New Doctor
                </h2>
                <p className="mb-5 text-sm text-slate-500">
                    Register a new doctor in your clinic.
                </p>

                <form action={createDoctor} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                        <Field label="Full Name *" name="full_name" required placeholder="Dr. Juan Dela Cruz" />
                        <Field label="Email *" name="email" type="email" required placeholder="doctor@example.com" />
                        <Field label="Phone Number" name="phone" placeholder="09XXXXXXXXX" />
                        <Field label="Specialty *" name="specialty" required placeholder="Cardiology" />
                        <Field label="Consultation Fee" name="consultation_fee" type="number" placeholder="500.00" />
                        <Field label="Description" name="description" placeholder="Short doctor introduction" />
                    </div>

                    <button
                        type="submit"
                        className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                    >
                        + Add Doctor
                    </button>
                </form>
            </section>

            {/* DOCTOR LIST */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="mb-5">
                    <h2 className="text-lg font-semibold text-slate-900">
                        Registered Doctors
                    </h2>
                    <p className="text-sm text-slate-500">
                        {doctors.length} doctor(s) registered
                    </p>
                </div>

                {doctors.length === 0 ? (
                    <div className="rounded-xl bg-slate-50 p-10 text-center text-sm text-slate-500">
                        No doctors found.
                    </div>
                ) : (
                    <div className="divide-y divide-slate-100">
                        {doctors.map((doctor) => (
                            <div
                                key={doctor.id}
                                className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-center"
                            >
                                <div className="flex items-center gap-4">
                                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-50 text-lg font-bold text-blue-700">
                                        {doctor.full_name.charAt(0).toUpperCase()}
                                    </div>

                                    <div>
                                        <h3 className="font-semibold text-slate-900">
                                            {doctor.full_name}
                                        </h3>
                                        <p className="text-sm text-slate-500">
                                            {doctor.specialty}
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            {doctor.email}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                            doctor.is_active
                                                ? "bg-green-100 text-green-700"
                                                : "bg-red-100 text-red-700"
                                        }`}
                                    >
                                        {doctor.is_active ? "Active" : "Inactive"}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() => setSelectedDoctor(doctor)}
                                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => setStatusDoctor(doctor)}
                                        className={`rounded-lg px-4 py-2 text-sm font-medium ${
                                            doctor.is_active
                                                ? "bg-red-50 text-red-700 hover:bg-red-100"
                                                : "bg-green-50 text-green-700 hover:bg-green-100"
                                        }`}
                                    >
                                        {doctor.is_active ? "Deactivate" : "Activate"}
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* EDIT DOCTOR MODAL */}
            {selectedDoctor && (
                <Modal
                    title="Edit Doctor Information"
                    description={`Update the information for ${selectedDoctor.full_name}.`}
                    onClose={() => setSelectedDoctor(null)}
                >
                    <form action={updateDoctor} className="space-y-4">
                        <input type="hidden" name="id" value={selectedDoctor.id} />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field
                                label="Full Name *"
                                name="full_name"
                                required
                                defaultValue={selectedDoctor.full_name}
                            />
                            <Field
                                label="Email *"
                                name="email"
                                type="email"
                                required
                                defaultValue={selectedDoctor.email}
                            />
                            <Field
                                label="Phone Number"
                                name="phone"
                                defaultValue={selectedDoctor.phone ?? ""}
                            />
                            <Field
                                label="Specialty *"
                                name="specialty"
                                required
                                defaultValue={selectedDoctor.specialty}
                            />
                            <Field
                                label="Consultation Fee"
                                name="consultation_fee"
                                type="number"
                                defaultValue={selectedDoctor.consultation_fee ?? ""}
                            />
                            <Field
                                label="Description"
                                name="description"
                                defaultValue={selectedDoctor.description ?? ""}
                            />
                        </div>

                        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
                            <button
                                type="button"
                                onClick={() => setSelectedDoctor(null)}
                                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                            >
                                Save Changes
                            </button>
                        </div>
                    </form>
                </Modal>
            )}

            {/* ACTIVATE / DEACTIVATE CONFIRMATION */}
            {statusDoctor && (
                <Modal
                    title={`${statusDoctor.is_active ? "Deactivate" : "Activate"} Doctor?`}
                    description={
                        statusDoctor.is_active
                            ? `Are you sure you want to deactivate ${statusDoctor.full_name}? They will no longer be available for new appointment bookings.`
                            : `Are you sure you want to activate ${statusDoctor.full_name}? They can become available for new appointment bookings.`
                    }
                    onClose={() => setStatusDoctor(null)}
                >
                    <form action={toggleDoctorStatus} className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <input type="hidden" name="id" value={statusDoctor.id} />
                        <input
                            type="hidden"
                            name="is_active"
                            value={statusDoctor.is_active ? "false" : "true"}
                        />

                        <button
                            type="button"
                            onClick={() => setStatusDoctor(null)}
                            className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className={`rounded-lg px-5 py-2.5 text-sm font-semibold text-white ${
                                statusDoctor.is_active
                                    ? "bg-red-600 hover:bg-red-700"
                                    : "bg-green-600 hover:bg-green-700"
                            }`}
                        >
                            Confirm {statusDoctor.is_active ? "Deactivate" : "Activate"}
                        </button>
                    </form>
                </Modal>
            )}
        </div>
    );
}

function Field({
    label,
    name,
    type = "text",
    required = false,
    placeholder,
    defaultValue,
}: {
    label: string;
    name: string;
    type?: string;
    required?: boolean;
    placeholder?: string;
    defaultValue?: string | number;
}) {
    return (
        <div>
            <label
                htmlFor={name}
                className="mb-1.5 block text-sm font-medium text-slate-700"
            >
                {label}
            </label>
            <input
                id={name}
                name={name}
                type={type}
                required={required}
                min={type === "number" ? "0" : undefined}
                step={type === "number" ? "0.01" : undefined}
                placeholder={placeholder}
                defaultValue={defaultValue}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
        </div>
    );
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
                className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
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
