"use client";

import {
    Phone,
    Video,
    ArrowUpRight,
    ArrowDownLeft,
} from "lucide-react";

// ============================================
// FORMAT CALL DURATION
// ============================================

function formatDuration(duration) {
    const seconds = Math.max(
        0,
        Math.floor(Number(duration) || 0)
    );

    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) {
        return `${hours}h ${minutes}m ${remainingSeconds}s`;
    }

    if (minutes > 0) {
        return `${minutes}m ${remainingSeconds}s`;
    }

    return `${remainingSeconds}s`;
}

// ============================================
// FORMAT CALL DATE AND TIME
// ============================================

function formatCallTime(date) {
    if (!date) return "";

    const callDate = new Date(date);

    if (Number.isNaN(callDate.getTime())) {
        return "";
    }

    const today = new Date();

    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const time = callDate.toLocaleTimeString(
        "en-IN",
        {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        }
    );

    if (
        callDate.toDateString() ===
        today.toDateString()
    ) {
        return `Today, ${time}`;
    }

    if (
        callDate.toDateString() ===
        yesterday.toDateString()
    ) {
        return `Yesterday, ${time}`;
    }

    return `${callDate.toLocaleDateString(
        "en-IN",
        {
            day: "numeric",
            month: "short",
            year:
                callDate.getFullYear() !==
                today.getFullYear()
                    ? "numeric"
                    : undefined,
        }
    )}, ${time}`;
}

// ============================================
// CALL STATUS LABELS
// ============================================

const STATUS_LABELS = {
    completed: "Completed",
    missed: "Missed",
    rejected: "Rejected",
    cancelled: "Cancelled",
    failed: "Failed",
    disconnected: "Disconnected",
    ringing: "Ringing",
    accepted: "Accepted",
    connected: "Connected",
};

// ============================================
// CALL HISTORY ITEM
// ============================================

export default function CallHistoryItem({
    call,
    currentUserId,
    onCallAgain,
    disabled = false,
}) {
    if (!call) return null;

    // Determine incoming or outgoing call
    const isOutgoing = call.direction
        ? call.direction === "outgoing"
        : String(call.caller?._id || call.caller) ===
          String(currentUserId);

    // Get the other participant
    const participant = isOutgoing
        ? call.receiver
        : call.caller;

    const participantName =
        participant?.name || "Unknown User";

    const participantInitial =
        participantName.charAt(0).toUpperCase();

    const isVideoCall =
        call.callType === "video";

    const isMissedCall =
        call.status === "missed" && !isOutgoing;

    const isUnsuccessfulCall = [
        "missed",
        "rejected",
        "cancelled",
        "failed",
        "disconnected",
    ].includes(call.status);

    const DirectionIcon = isOutgoing
        ? ArrowUpRight
        : ArrowDownLeft;

    const CallIcon = isVideoCall
        ? Video
        : Phone;

    const statusLabel =
        STATUS_LABELS[call.status] || "Unknown";

    const canCallAgain =
        !disabled &&
        Boolean(participant?._id) &&
        Boolean(call.conversation) &&
        ["audio", "video"].includes(call.callType) &&
        typeof onCallAgain === "function";

    return (
        <div
            className="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-4 transition hover:bg-gray-50"
        >
            {/* AVATAR */}

            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gray-200 text-lg font-semibold text-gray-700">

                {participantInitial}

            </div>

            {/* CALL INFORMATION */}

            <div className="min-w-0 flex-1">

                {/* PARTICIPANT NAME */}

                <h3
                    className={`truncate font-semibold ${
                        isMissedCall
                            ? "text-red-600"
                            : "text-gray-900"
                    }`}
                >
                    {participantName}
                </h3>

                {/* CALL DIRECTION AND STATUS */}

                <div className="mt-1 flex items-center gap-1">

                    <DirectionIcon
                        size={17}
                        className={`shrink-0 ${
                            isUnsuccessfulCall
                                ? "text-red-500"
                                : "text-green-600"
                        }`}
                    />

                    <span className="truncate text-sm text-gray-600">

                        {isOutgoing
                            ? "Outgoing"
                            : "Incoming"}

                        {" · "}

                        {statusLabel}

                    </span>

                </div>

                {/* CALL DATE AND DURATION */}

                <p className="mt-1 text-xs text-gray-500">

                    {formatCallTime(call.startedAt)}

                    {(call.connectedAt ||
                        call.status === "completed") && (
                        <>
                            {" · "}
                            {formatDuration(call.duration)}
                        </>
                    )}

                </p>

            </div>

            {/* CALLBACK BUTTON */}

            <button
                type="button"
                disabled={!canCallAgain}
                onClick={() => onCallAgain(call)}
                title={`${isVideoCall ? "Video" : "Audio"} call ${participantName}`}
                aria-label={`Call ${participantName} again`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-green-700 transition hover:bg-green-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >

                <CallIcon size={22} />

            </button>

        </div>
    );
}