"use client";

import {
    useState,
    useEffect,
    useCallback,
    useRef,
} from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;
const PAGE_SIZE = 20;

export default function useCallHistory(
    socket,
    currentUserId,
    enabled = true
) {
    const [calls, setCalls] = useState([]);
    const [filter, setFilter] = useState("all");

    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);

    const [error, setError] = useState("");

    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [totalPages, setTotalPages] = useState(0);

    const requestIdRef = useRef(0);
    const abortControllerRef = useRef(null);

    // ==========================================
    // FETCH CALL HISTORY
    // ==========================================

    const fetchCalls = useCallback(
        async (
            pageNumber = 1,
            append = false,
            silent = false
        ) => {
            if (!currentUserId || !enabled) return;

            const token = localStorage.getItem("token");

            if (!token) {
                setError("Authentication required");
                setLoading(false);
                setLoadingMore(false);
                return;
            }

            // Cancel previous request
            abortControllerRef.current?.abort();

            const controller = new AbortController();

            abortControllerRef.current = controller;

            const requestId = ++requestIdRef.current;

            try {
                setError("");

                setLoading(!append && !silent);
                setLoadingMore(append);

                const endpoint =
                    filter === "missed"
                        ? "/api/calls/missed"
                        : "/api/calls";

                const response = await fetch(
                    `${API_URL}${endpoint}?page=${pageNumber}&limit=${PAGE_SIZE}`,
                    {
                        method: "GET",

                        headers: {
                            Authorization: `Bearer ${token}`,
                        },

                        cache: "no-store",

                        signal: controller.signal,
                    }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message ||
                        "Failed to fetch call history"
                    );
                }

                // Ignore outdated responses
                if (requestId !== requestIdRef.current) {
                    return;
                }

                const newCalls = data.calls || [];

                setCalls((previousCalls) => {
                    if (!append) {
                        return newCalls;
                    }

                    // Prevent duplicate call records
                    const uniqueCalls = new Map();

                    [...previousCalls, ...newCalls].forEach(
                        (call) => {
                            uniqueCalls.set(
                                call.callId || call._id,
                                call
                            );
                        }
                    );

                    return Array.from(
                        uniqueCalls.values()
                    );
                });

                setPage(data.page || pageNumber);
                setTotal(data.total || 0);
                setTotalPages(data.totalPages || 0);

            } catch (error) {
                if (
                    error.name === "AbortError" ||
                    requestId !== requestIdRef.current
                ) {
                    return;
                }

                console.error(
                    "Call history fetch error:",
                    error
                );

                setError(
                    error.message ||
                    "Unable to load call history"
                );

            } finally {
                if (
                    requestId === requestIdRef.current
                ) {
                    setLoading(false);
                    setLoadingMore(false);
                }
            }
        },
        [currentUserId, filter, enabled]
    );

    // ==========================================
    // INITIAL LOAD AND FILTER CHANGE
    // ==========================================

    useEffect(() => {
        if (!currentUserId || !enabled) return;

        setCalls([]);
        setPage(1);
        setTotal(0);
        setTotalPages(0);

        fetchCalls(1);

        return () => {
            requestIdRef.current++;
            abortControllerRef.current?.abort();
        };
    }, [fetchCalls, currentUserId, enabled]);

    // ==========================================
    // REAL-TIME CALL HISTORY UPDATES
    // ==========================================

    useEffect(() => {
        if (!socket || !currentUserId || !enabled) {
            return;
        }

        const handleHistoryUpdated = () => {
            console.log("Call history updated");

            fetchCalls(1, false, true);
        };

        const handleReconnect = () => {
            console.log(
                "Refreshing call history after reconnect"
            );

            fetchCalls(1, false, true);
        };

        socket.on(
            "call:history-updated",
            handleHistoryUpdated
        );

        socket.on(
            "connect",
            handleReconnect
        );

        return () => {
            socket.off(
                "call:history-updated",
                handleHistoryUpdated
            );

            socket.off(
                "connect",
                handleReconnect
            );
        };
    }, [
        socket,
        currentUserId,
        enabled,
        fetchCalls,
    ]);

    // ==========================================
    // LOAD MORE CALLS
    // ==========================================

    const hasMore = page < totalPages;

    const loadMore = () => {
        if (
            loading ||
            loadingMore ||
            !hasMore
        ) {
            return;
        }

        fetchCalls(page + 1, true);
    };

    // ==========================================
    // MANUAL REFRESH
    // ==========================================

    const refresh = () => {
        fetchCalls(1);
    };

    return {
        calls,
        filter,
        setFilter,

        loading,
        loadingMore,
        error,

        page,
        total,
        totalPages,
        hasMore,

        loadMore,
        refresh,
    };

    
}