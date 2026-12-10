
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
} from "@/app/(admin)/admin/notifications/actions";

export interface AdminNotification {
    id: string;
    title: string;
    message: string;
    type: string;
    link: string | null;
    read_at: string | null;
    created_at: string;
}

interface Props {
    initialNotifications: AdminNotification[];
    initialUnreadCount: number;
}

export default function AdminNotifications({
    initialNotifications,
    initialUnreadCount,
}: Props) {
    const router = useRouter();

    const [notifications, setNotifications] =
        useState(initialNotifications);

    const [unreadCount, setUnreadCount] =
        useState(initialUnreadCount);

    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    async function openNotification(
        notification: AdminNotification
    ) {
        if (!notification.read_at) {
            setNotifications((current) =>
                current.map((item) =>
                    item.id === notification.id
                        ? {
                            ...item,
                            read_at: new Date().toISOString(),
                        }
                        : item
                )
            );

            setUnreadCount((count) => Math.max(0, count - 1));

            try {
                await markAdminNotificationRead(notification.id);
            } catch (error) {
                console.error(error);
            }
        }

        setIsOpen(false);

        if (notification.link) {
            router.push(notification.link);
        }
    }

    async function markAllAsRead() {
        setIsLoading(true);

        try {
            await markAllAdminNotificationsRead();

            setNotifications((current) =>
                current.map((item) => ({
                    ...item,
                    read_at: item.read_at ?? new Date().toISOString(),
                }))
            );

            setUnreadCount(0);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    }

    function getIcon(type: string) {
        switch (type) {
            case "appointment":
                return "📅";
            case "payment":
                return "💳";
            case "success":
                return "✅";
            case "warning":
                return "⚠️";
            default:
                return "🔔";
        }
    }

    function formatDate(date: string) {
        return new Intl.DateTimeFormat("en-PH", {
            dateStyle: "medium",
            timeStyle: "short",
        }).format(new Date(date));
    }

    return (
        <div className="relative">
            {/* Notification Bell */}
            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Open notifications"
                aria-expanded={isOpen}
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                    <path d="M10 21h4" />
                </svg>

                {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                )}
            </button>

            {/* Dropdown */}
            {isOpen && (
                <>
                    <button
                        type="button"
                        aria-label="Close notifications"
                        className="fixed inset-0 z-40 cursor-default"
                        onClick={() => setIsOpen(false)}
                    />

                    <div className="absolute right-0 z-50 mt-3 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
                            <div>
                                <h3 className="font-bold text-slate-800">
                                    Notifications
                                </h3>

                                <p className="mt-0.5 text-xs text-slate-400">
                                    {unreadCount} unread notifications
                                </p>
                            </div>

                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    disabled={isLoading}
                                    onClick={markAllAsRead}
                                    className="text-xs font-semibold text-[#087f7e] hover:underline disabled:opacity-50"
                                >
                                    {isLoading
                                        ? "Updating..."
                                        : "Mark all read"}
                                </button>
                            )}
                        </div>

                        {/* Notification List */}
                        <div className="max-h-[400px] overflow-y-auto">
                            {notifications.length === 0 ? (
                                <div className="px-5 py-12 text-center">
                                    <div className="text-3xl">🔔</div>

                                    <p className="mt-3 text-sm font-semibold text-slate-700">
                                        No notifications yet
                                    </p>

                                    <p className="mt-1 text-xs text-slate-400">
                                        New clinic updates will appear here.
                                    </p>
                                </div>
                            ) : (
                                notifications.map((notification) => (
                                    <Link
                                        key={notification.id}
                                        href={notification.link || "/admin/dashboard"}
                                        onClick={(event) => {
                                            event.preventDefault();
                                            void openNotification(notification);
                                        }}
                                        className={`flex gap-3 border-b border-slate-100 px-4 py-4 transition hover:bg-slate-50 ${
                                            !notification.read_at
                                                ? "bg-[#f0faf9]"
                                                : "bg-white"
                                        }`}
                                    >
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-lg">
                                            {getIcon(notification.type)}
                                        </div>

                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="text-sm font-bold text-slate-800">
                                                    {notification.title}
                                                </p>

                                                {!notification.read_at && (
                                                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#087f7e]" />
                                                )}
                                            </div>

                                            <p className="mt-1 text-xs leading-5 text-slate-500">
                                                {notification.message}
                                            </p>

                                            <p className="mt-2 text-[10px] text-slate-400">
                                                {formatDate(notification.created_at)}
                                            </p>
                                        </div>
                                    </Link>
                                ))
                            )}
                        </div>

                        {/* Footer */}
                        <div className="border-t border-slate-100 px-4 py-3">
                            <p className="text-center text-[11px] text-slate-400">
                                Showing your 10 most recent notifications
                            </p>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
