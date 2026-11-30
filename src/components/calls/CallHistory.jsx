"use client";

import {
    Phone,
    PhoneMissed,
    RefreshCw,
    LoaderCircle,
    AlertCircle,
} from "lucide-react";

import useCallHistory from "@/hooks/useCallHistory";

import CallHistoryItem from "@/components/calls/CallHistoryItem";

export default function CallHistory({
    socket,
    currentUserId,
    onCallAgain,
    callStatus = "idle",
}) {
    const {
        calls,
        filter,
        setFilter,
        loading,
        loadingMore,
        error,
        total,
        hasMore,
        loadMore,
        refresh,
    } = useCallHistory(
        socket,
        currentUserId
    );

    const isCallActive = callStatus !== "idle";

    return (
        <div className="flex min-h-0 flex-1 flex-col bg-white">

            {/* ================================== */}
            {/* CALL HISTORY HEADER */}
            {/* ================================== */}

            <div className="flex shrink-0 items-center justify-between px-4 pb-3 pt-4">

                <h2 className="text-xl font-bold text-gray-900">
                    Calls
                </h2>

                <button
                    type="button"
                    onClick={refresh}
                    disabled={loading || loadingMore}
                    title="Refresh call history"
                    aria-label="Refresh call history"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-green-700 transition hover:bg-green-50 disabled:opacity-40"
                >
                    <RefreshCw
                        size={19}
                        className={
                            loading ? "animate-spin" : ""
                        }
                    />
                </button>

            </div>

            {/* ================================== */}
            {/* CALL FILTERS */}
            {/* ================================== */}

            <div className="flex shrink-0 gap-2 border-b border-gray-100 px-4 pb-3">

                <button
                    type="button"
                    onClick={() => setFilter("all")}
                    aria-pressed={filter === "all"}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                        filter === "all"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                >
                    All
                </button>

                <button
                    type="button"
                    onClick={() => setFilter("missed")}
                    aria-pressed={filter === "missed"}
                    className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                        filter === "missed"
                            ? "bg-green-100 text-green-800"
                            : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                >
                    Missed
                </button>

            </div>

            {/* ================================== */}
            {/* SCROLLABLE CALL HISTORY */}
            {/* ================================== */}

            <div className="min-h-0 flex-1 overflow-y-auto">

                {/* SECTION TITLE */}

                <div className="flex items-center justify-between px-4 pb-2 pt-4">

                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                        {filter === "missed"
                            ? "Missed calls"
                            : "Recent calls"}
                    </p>

                    {!loading && !error && (
                        <span className="text-xs text-gray-500">
                            {total} {total === 1 ? "call" : "calls"}
                        </span>
                    )}

                </div>

                {/* ================================== */}
                {/* LOADING STATE */}
                {/* ================================== */}

                {loading && (
                    <div className="flex flex-col items-center justify-center px-5 py-12">

                        <LoaderCircle
                            size={30}
                            className="mb-3 animate-spin text-green-600"
                        />

                        <p className="text-sm text-gray-500">
                            Loading call history...
                        </p>

                    </div>
                )}

                {/* ================================== */}
                {/* ERROR STATE */}
                {/* ================================== */}

                {!loading && error && (
                    <div
                        role="alert"
                        className="mx-4 my-4 rounded-xl border border-red-200 bg-red-50 p-4 text-center"
                    >

                        <AlertCircle
                            size={28}
                            className="mx-auto mb-2 text-red-500"
                        />

                        <p className="text-sm font-medium text-red-700">
                            {error}
                        </p>

                        <button
                            type="button"
                            onClick={refresh}
                            className="mt-3 rounded-lg bg-red-100 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-200"
                        >
                            Try again
                        </button>

                    </div>
                )}

                {/* ================================== */}
                {/* EMPTY STATE */}
                {/* ================================== */}

                {!loading &&
                    !error &&
                    calls.length === 0 && (
                        <div className="flex flex-col items-center justify-center px-5 py-12 text-center">

                            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">

                                {filter === "missed" ? (
                                    <PhoneMissed
                                        size={28}
                                        className="text-gray-400"
                                    />
                                ) : (
                                    <Phone
                                        size={28}
                                        className="text-gray-400"
                                    />
                                )}

                            </div>

                            <h3 className="font-semibold text-gray-800">

                                {filter === "missed"
                                    ? "No missed calls"
                                    : "No call history"}

                            </h3>

                            <p className="mt-2 max-w-xs text-sm text-gray-500">

                                {filter === "missed"
                                    ? "You're all caught up!"
                                    : "Your audio and video calls will appear here."}

                            </p>

                        </div>
                    )}

                {/* ================================== */}
                {/* CALL HISTORY RECORDS */}
                {/* ================================== */}

                {!loading &&
                    calls.map((call) => (
                        <CallHistoryItem
                            key={call.callId || call._id}
                            call={call}
                            currentUserId={currentUserId}
                            onCallAgain={onCallAgain}
                            disabled={isCallActive}
                        />
                    ))}

                {/* ================================== */}
                {/* LOAD MORE BUTTON */}
                {/* ================================== */}

                {!loading &&
                    !error &&
                    hasMore && (
                        <div className="flex justify-center px-4 py-5">

                            <button
                                type="button"
                                onClick={loadMore}
                                disabled={loadingMore}
                                className="flex items-center gap-2 rounded-xl bg-green-50 px-5 py-2.5 text-sm font-medium text-green-700 transition hover:bg-green-100 disabled:opacity-50"
                            >

                                {loadingMore && (
                                    <LoaderCircle
                                        size={17}
                                        className="animate-spin"
                                    />
                                )}

                                {loadingMore
                                    ? "Loading..."
                                    : "Load more calls"}

                            </button>

                        </div>
                    )}

                {/* ================================== */}
                {/* END OF CALL HISTORY */}
                {/* ================================== */}

                {!loading &&
                    !error &&
                    !hasMore &&
                    calls.length > 0 && (
                        <p className="px-4 py-5 text-center text-xs text-gray-400">
                            You're all caught up
                        </p>
                    )}

            </div>

        </div>
    );
}