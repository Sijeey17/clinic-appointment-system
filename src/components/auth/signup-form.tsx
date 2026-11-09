"use client";

import { useActionState } from "react";
import { signUp, type SignupState } from "@/app/(auth)/actions";
import PasswordField from "@/components/auth/password-field";
import SubmitButton from "@/components/auth/submit-button";

const initialState: SignupState = {
    errors: {},
    values: {
        fullName: "",
        email: "",
        phone: "",
    },
};

export default function SignupForm() {
    const [state, formAction] = useActionState(signUp, initialState);

    const inputClass = (hasError?: boolean) =>
        `w-full rounded-xl border px-4 py-3 outline-none transition ${
            hasError
                ? "border-red-500 focus:ring-2 focus:ring-red-200"
                : "border-slate-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        }`;

    const labelClass = "mb-2 block text-sm font-medium text-slate-800";

    const errorClass = "mt-1 text-sm text-red-600";

    return (
        <form action={formAction} className="space-y-5">

            {state.message && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                    {state.message}
                </div>
            )}

            {/* Full Name */}
            <div>
                <label htmlFor="fullName" className={labelClass}>
                    Full Name
                </label>

                <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="Enter your full name"
                    defaultValue={state.values.fullName}
                    className={inputClass(!!state.errors.fullName)}
                />

                {state.errors.fullName && (
                    <p className={errorClass}>
                        {state.errors.fullName}
                    </p>
                )}
            </div>

            {/* Email */}
            <div>
                <label htmlFor="email" className={labelClass}>
                    Email Address
                </label>

                <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="you@example.com"
                    defaultValue={state.values.email}
                    className={inputClass(!!state.errors.email)}
                />

                {state.errors.email && (
                    <p className={errorClass}>
                        {state.errors.email}
                    </p>
                )}
            </div>

            {/* Phone */}
            <div>
                <label htmlFor="phone" className={labelClass}>
                    Phone Number
                </label>

                <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="Enter your phone number"
                    defaultValue={state.values.phone}
                    className={inputClass(!!state.errors.phone)}
                />

                {state.errors.phone && (
                    <p className={errorClass}>
                        {state.errors.phone}
                    </p>
                )}
            </div>

            {/* Password */}
            <div>
                <label className={labelClass}>
                    Password
                </label>

                <div className={
                    state.errors.password
                        ? "[&_input]:!border-red-500"
                        : ""
                }>
                    <PasswordField
                        name="password"
                        placeholder="Create a password"
                    />
                </div>

                {state.errors.password ? (
                    <p className={errorClass}>
                        {state.errors.password}
                    </p>
                ) : (
                    <p className="mt-1 text-xs text-slate-500">
                        Minimum 8 characters, including uppercase,
                        lowercase, and a number.
                    </p>
                )}
            </div>

            {/* Confirm Password */}
            <div>
                <label className={labelClass}>
                    Confirm Password
                </label>

                <div className={
                    state.errors.confirmPassword
                        ? "[&_input]:!border-red-500"
                        : ""
                }>
                    <PasswordField
                        name="confirmPassword"
                        placeholder="Confirm your password"
                    />
                </div>

                {state.errors.confirmPassword && (
                    <p className={errorClass}>
                        {state.errors.confirmPassword}
                    </p>
                )}
            </div>
                <SubmitButton pendingText="Creating account...">
                    Create Account
                </SubmitButton>
        </form>
    );
}