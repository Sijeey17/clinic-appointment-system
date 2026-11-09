
"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordFieldProps {
    name: string;
    placeholder?: string;
    required?: boolean;
    autoComplete?: string;
    minLength?: number;
}

export default function PasswordField({
    name,
    placeholder = "Enter your password",
    required = true,
    autoComplete = "current-password",
    minLength,
}: PasswordFieldProps) {
    const [visible, setVisible] = useState(false);

    return (
        <div className="relative">
            <input
                type={visible ? "text" : "password"}
                name={name}
                placeholder={placeholder}
                required={required}
                minLength={minLength}
                autoComplete={autoComplete}
                className="h-11 w-full rounded-lg border border-gray-300 bg-white px-3 pr-12 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <button
                type="button"
                onClick={() => setVisible(!visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-800"
                aria-label={visible ? "Hide password" : "Show password"}
            >
                {visible ? (
                    <EyeOff size={19} />
                ) : (
                    <Eye size={19} />
                )}
            </button>
        </div>
    );
}
