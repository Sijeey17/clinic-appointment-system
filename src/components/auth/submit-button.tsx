"use client";

import { useFormStatus } from "react-dom";

interface SubmitButtonProps {
    children: React.ReactNode;
    pendingText: string;
}

export default function SubmitButton({
    children,
    pendingText,
}: SubmitButtonProps) {
    const { pending } = useFormStatus();

    return (
        <button
            type="submit"
            disabled={pending}
            className="h-11 w-full rounded-lg bg-blue-600 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
            {pending ? pendingText : children}
        </button>
    );
}