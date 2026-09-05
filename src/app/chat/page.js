"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import socket from "@/lib/socket";

const API_URL = "http://localhost:5000";

export default function ChatPage() {
  const router = useRouter();

  // ============================================
  // STATE
  // ============================================

  const [user, setUser] = useState(null);

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");

  const [selectedUser, setSelectedUser] = useState(null);
  const [conversation, setConversation] = useState(null);

  const [messages, setMessages] = useState([]);
  const [messageText, setMessageText] = useState("");

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingConversation, setLoadingConversation] =
    useState(false);
  const [loadingMessages, setLoadingMessages] =
    useState(false);

  const [sendingMessage, setSendingMessage] =
    useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [typingTimeout, setTypingTimeout] = useState(null);

  const [error, setError] = useState("");

  // ============================================
  // 1. LOAD USER + USERS
  // ============================================

  useEffect(() => {
    const token = localStorage.getItem("token");
    const storedUser = localStorage.getItem("user");

    if (!token) {
      router.push("/login");
      return;
    }

    // Load logged-in user
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);

        console.log(
          "Logged-in user:",
          parsedUser
        );

        setUser(parsedUser);
      } catch (error) {
        console.error(
          "Failed to parse stored user:",
          error
        );

        localStorage.removeItem("user");
      }
    }

    // Load all users
    fetchUsers(token);
  }, [router]);

  // ============================================
  // 2. SOCKET CONNECTION
  // ============================================

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      return;
    }

    socket.auth = {
      token,
    };

    // Prevent duplicate connection
    if (!socket.connected) {
      socket.connect();
    }

    const handleConnect = () => {
      console.log(
        "🟢 Connected to ChatVerse Socket:",
        socket.id
      );
    };

    const handleConnectError = (error) => {
      console.error(
        "🔴 Socket connection error:",
        error.message
      );
    };

    const handleDisconnect = () => {
      console.log(
        "🔴 Socket disconnected"
      );
    };

    socket.on("connect", handleConnect);

    socket.on(
      "connect_error",
      handleConnectError
    );

    socket.on(
      "disconnect",
      handleDisconnect
    );

    return () => {
      socket.off(
        "connect",
        handleConnect
      );

      socket.off(
        "connect_error",
        handleConnectError
      );

      socket.off(
        "disconnect",
        handleDisconnect
      );
    };
  }, []);

  useEffect(() => {
    const handleUserOnline = ({ userId }) => {
      console.log("🟢 User online:", userId);

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          String(item._id) === String(userId)
            ? {
              ...item,
              isOnline: true,
              lastSeen: null,
            }
            : item
        )
      );

      setSelectedUser((previousUser) => {
        if (
          previousUser &&
          String(previousUser._id) ===
          String(userId)
        ) {
          return {
            ...previousUser,
            isOnline: true,
            lastSeen: null,
          };
        }

        return previousUser;
      });
    };

    const handleUserOffline = ({
      userId,
      lastSeen,
    }) => {
      console.log(
        "🔴 User offline:",
        userId
      );

      setUsers((previousUsers) =>
        previousUsers.map((item) =>
          String(item._id) === String(userId)
            ? {
              ...item,
              isOnline: false,
              lastSeen,
            }
            : item
        )
      );

      setSelectedUser((previousUser) => {
        if (
          previousUser &&
          String(previousUser._id) ===
          String(userId)
        ) {
          return {
            ...previousUser,
            isOnline: false,
            lastSeen,
          };
        }

        return previousUser;
      });
    };

    socket.on(
      "user:online",
      handleUserOnline
    );

    socket.on(
      "user:offline",
      handleUserOffline
    );

    return () => {
      socket.off(
        "user:online",
        handleUserOnline
      );

      socket.off(
        "user:offline",
        handleUserOffline
      );
    };
  }, []);

  // ============================================
  // 3. RECEIVE REAL-TIME MESSAGE
  // ============================================

  useEffect(() => {
    const handleReceiveMessage = (message) => {
      console.log(
        "📩 New message received:",
        message
      );

      // Only add message if it belongs
      // to currently opened conversation
      if (
        !conversation ||
        message.conversation?.toString() !==
        conversation._id?.toString()
      ) {
        return;
      }

      setMessages((previousMessages) => {
        // Prevent duplicate messages
        const alreadyExists =
          previousMessages.some(
            (item) =>
              item._id === message._id
          );

        if (alreadyExists) {
          return previousMessages;
        }

        return [
          ...previousMessages,
          message,
        ];
      });
    };

    const handleMessageError = (error) => {
      console.error(
        "Message error:",
        error.message
      );

      setError(
        error.message ||
        "Socket message error"
      );
    };

    socket.on(
      "receive:message",
      handleReceiveMessage
    );

    socket.on(
      "message:error",
      handleMessageError
    );

    return () => {
      socket.off(
        "receive:message",
        handleReceiveMessage
      );

      socket.off(
        "message:error",
        handleMessageError
      );
    };
  }, [conversation]);


  useEffect(() => {
    const handleTypingStart = ({
      userId,
    }) => {
      if (
        selectedUser &&
        String(userId) ===
        String(selectedUser._id)
      ) {
        setIsTyping(true);
      }
    };

    const handleTypingStop = ({
      userId,
    }) => {
      if (
        selectedUser &&
        String(userId) ===
        String(selectedUser._id)
      ) {
        setIsTyping(false);
      }
    };

    socket.on(
      "typing:start",
      handleTypingStart
    );

    socket.on(
      "typing:stop",
      handleTypingStop
    );

    return () => {
      socket.off(
        "typing:start",
        handleTypingStart
      );

      socket.off(
        "typing:stop",
        handleTypingStop
      );
    };
  }, [selectedUser]);

  // ============================================
  // 4. FETCH USERS
  // ============================================

  const fetchUsers = async (token) => {
    try {
      setLoadingUsers(true);
      setError("");

      const response = await fetch(
        `${API_URL}/api/auth/users`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          "Failed to fetch users"
        );
      }

      console.log(
        "Users loaded:",
        data.users
      );

      setUsers(data.users || []);
    } catch (error) {
      console.error(
        "Fetch users error:",
        error
      );

      setError(
        error.message ||
        "Unable to load users"
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  // ============================================
  // 5. OPEN CONVERSATION
  // ============================================

  const openConversation = async (
    selected
  ) => {
    try {
      setSelectedUser(selected);

      setConversation(null);
      setMessages([]);

      setLoadingConversation(true);
      setError("");

      const token =
        localStorage.getItem("token");

      if (!token) {
        router.push("/login");
        return;
      }

      // Create or get existing conversation
      const response = await fetch(
        `${API_URL}/api/conversations`,
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",

            Authorization:
              `Bearer ${token}`,
          },

          body: JSON.stringify({
            userId: selected._id,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          "Failed to open conversation"
        );
      }

      const currentConversation =
        data.conversation;

      console.log(
        "Conversation:",
        currentConversation
      );

      setConversation(
        currentConversation
      );

      // Join Socket.IO room
      if (socket.connected) {
        socket.emit(
          "join:conversation",
          currentConversation._id
        );

        console.log(
          "Joined conversation:",
          currentConversation._id
        );
      } else {
        console.warn(
          "Socket is not connected"
        );
      }

      // Load previous messages
      await fetchMessages(
        currentConversation._id,
        token
      );
    } catch (error) {
      console.error(
        "Open conversation error:",
        error
      );

      setError(
        error.message ||
        "Unable to open conversation"
      );
    } finally {
      setLoadingConversation(false);
    }
  };

  // ============================================
  // 6. FETCH MESSAGES
  // ============================================

  const fetchMessages = async (
    conversationId,
    token
  ) => {
    try {
      setLoadingMessages(true);

      const response = await fetch(
        `${API_URL}/api/messages/${conversationId}`,
        {
          method: "GET",

          headers: {
            Authorization:
              `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          "Failed to load messages"
        );
      }

      console.log(
        "Messages loaded:",
        data.messages
      );

      setMessages(
        data.messages || []
      );
    } catch (error) {
      console.error(
        "Fetch messages error:",
        error
      );

      setError(
        error.message ||
        "Unable to load messages"
      );
    } finally {
      setLoadingMessages(false);
    }
  };

  // ============================================
  // 7. SEND MESSAGE USING SOCKET.IO
  // ============================================
  const handleSendMessage = (e) => {
    e?.preventDefault();

    if (!messageText.trim()) {
      return;
    }

    if (!conversation) {
      return;
    }

    if (!socket.connected) {
      setError(
        "Socket is not connected. Please refresh the page."
      );

      return;
    }

    socket.emit("send:message", {
      conversationId: conversation._id,
      text: messageText.trim(),
    });

    // Stop typing immediately
    socket.emit("typing:stop", {
      conversationId: conversation._id,
    });

    if (typingTimeout) {
      clearTimeout(typingTimeout);
      setTypingTimeout(null);
    }

    setMessageText("");
  };

  // ============================================
  // 8. ENTER KEY
  // ============================================

  const handleKeyDown = (e) => {
    if (
      e.key === "Enter" &&
      !e.shiftKey
    ) {
      e.preventDefault();

      handleSendMessage(e);
    }
  };

  // ============================================
  // 9. LOGOUT
  // ============================================

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    if (socket.connected) {
      socket.disconnect();
    }

    router.push("/login");
  };

  // ============================================
  // 10. SEARCH USERS
  // ============================================

  const filteredUsers =
    users.filter((item) => {
      const name =
        item.name?.toLowerCase() || "";

      const email =
        item.email?.toLowerCase() || "";

      const searchText =
        search.toLowerCase();

      return (
        name.includes(searchText) ||
        email.includes(searchText)
      );
    });

  // ============================================
  // 11. CHECK MESSAGE OWNER
  // ============================================

  const isMyMessage = (message) => {
    if (!message || !user) {
      return false;
    }

    const senderId =
      typeof message.sender ===
        "object"
        ? message.sender?._id
        : message.sender;

    const currentUserId =
      user?._id;

    if (
      !senderId ||
      !currentUserId
    ) {
      return false;
    }

    return (
      String(senderId) ===
      String(currentUserId)
    );
  };

  // ============================================
  // UI
  // ============================================

  return (
    <main className="flex h-screen bg-gray-100 text-gray-900">

      {/* ====================================== */}
      {/* SIDEBAR */}
      {/* ====================================== */}

      <aside className="flex w-full max-w-sm flex-col border-r border-gray-200 bg-white">

        {/* HEADER */}

        <div className="flex h-16 items-center justify-between border-b border-gray-200 px-5">

          <h1 className="text-xl font-bold text-gray-900">
            ChatVerse
          </h1>

          <button
            onClick={handleLogout}
            className="rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            Logout
          </button>

        </div>

        {/* CURRENT USER */}

        <div className="border-b border-gray-200 px-4 py-4">

          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-900 font-semibold text-white">

              {user?.name
                ?.charAt(0)
                .toUpperCase() || "U"}

            </div>

            <div className="min-w-0">

              <h2 className="truncate font-semibold text-gray-900">
                {user?.name ||
                  "Loading..."}
              </h2>

              <p className="truncate text-xs font-medium text-gray-500">
                {user?.email || ""}
              </p>

            </div>

          </div>

        </div>

        {/* SEARCH */}

        <div className="border-b border-gray-100 p-3">

          <div className="relative">

            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
              🔍
            </span>

            <input
              type="text"
              placeholder="Search people..."
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
              className="w-full rounded-xl bg-gray-100 py-3 pl-10 pr-4 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-gray-300"
            />

          </div>

        </div>

        {/* PEOPLE */}

        <div className="flex-1 overflow-y-auto">

          <div className="px-4 pb-2 pt-4">

            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              People
            </p>

          </div>

          {/* Loading */}

          {loadingUsers && (
            <div className="px-5 py-8 text-center">

              <p className="font-medium text-gray-600">
                Loading users...
              </p>

            </div>
          )}

          {/* Error */}

          {!loadingUsers &&
            error &&
            users.length === 0 && (
              <div className="px-5 py-8 text-center">

                <p className="font-medium text-red-600">
                  {error}
                </p>

              </div>
            )}

          {/* No users */}

          {!loadingUsers &&
            !error &&
            filteredUsers.length === 0 && (
              <div className="px-5 py-10 text-center">

                <p className="font-medium text-gray-700">
                  No users found
                </p>

                <p className="mt-1 text-sm text-gray-500">
                  Try another search.
                </p>

              </div>
            )}

          {/* User list */}

          {!loadingUsers &&
            filteredUsers.map(
              (item) => (
                <button
                  key={item._id}
                  onClick={() =>
                    openConversation(
                      item
                    )
                  }
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition ${selectedUser?._id ===
                    item._id
                    ? "bg-gray-100"
                    : "hover:bg-gray-50"
                    }`}
                >

                  {/* Avatar */}

                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-gray-800 font-semibold text-white">

                    {item.name
                      ?.charAt(0)
                      .toUpperCase() ||
                      "U"}

                  </div>

                  {/* User details */}

                  <div className="min-w-0 flex-1">

                    <h3 className="truncate font-semibold text-gray-900">
                      {item.name}
                    </h3>

                    <p className="mt-1 truncate text-sm text-gray-600">
                      {item.status ||
                        item.email}
                    </p>

                  </div>

                  {/* Online indicator */}

                  {item.isOnline && (
                    <div className="flex items-center gap-2">
                      <div
                        className={`h-2.5 w-2.5 rounded-full ${item.isOnline
                          ? "bg-green-500"
                          : "bg-gray-400"
                          }`}
                      />

                      <span
                        className={`text-xs font-medium ${item.isOnline
                          ? "text-green-600"
                          : "text-gray-500"
                          }`}
                      >
                        {item.isOnline
                          ? "Online"
                          : "Offline"}
                      </span>
                    </div>
                  )}

                </button>
              )
            )}

        </div>

      </aside>

      {/* ====================================== */}
      {/* CHAT AREA */}
      {/* ====================================== */}

      <section className="hidden min-w-0 flex-1 flex-col md:flex">

        {/* NO CHAT SELECTED */}

        {!selectedUser && (
          <div className="flex flex-1 flex-col items-center justify-center bg-gray-50">

            <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-gray-200 text-4xl">
              💬
            </div>

            <h2 className="text-2xl font-bold text-gray-900">
              Welcome to ChatVerse
            </h2>

            <p className="mt-2 max-w-md text-center text-gray-600">
              Search for a person and select
              them to start a conversation.
            </p>

          </div>
        )}

        {/* CHAT */}

        {selectedUser && (
          <>
            {/* CHAT HEADER */}

            <header className="flex h-16 items-center border-b border-gray-200 bg-white px-5">

              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-800 font-semibold text-white">

                {selectedUser.name
                  ?.charAt(0)
                  .toUpperCase()}

              </div>

              <div className="ml-3">

                <h2 className="font-semibold text-gray-900">
                  {selectedUser.name}
                </h2>

                <div className="flex items-center gap-2">

                  <div
                    className={`h-2 w-2 rounded-full ${selectedUser.isOnline
                      ? "bg-green-500"
                      : "bg-gray-400"
                      }`}
                  />

                  <p
                    className={`text-xs font-medium ${selectedUser.isOnline
                      ? "text-green-600"
                      : "text-gray-500"
                      }`}
                  >
                    {selectedUser.isOnline
                      ? "Online"
                      : selectedUser.lastSeen
                        ? `Last seen ${new Date(
                          selectedUser.lastSeen
                        ).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}`
                        : "Offline"}
                  </p>

                </div>
              </div>

            </header>

            {/* ERROR */}

            {error && (
              <div className="border-b border-red-200 bg-red-50 px-5 py-3">

                <p className="text-sm font-medium text-red-700">
                  {error}
                </p>

              </div>
            )}

            {/* MESSAGES */}

            <div className="flex-1 overflow-y-auto bg-gray-50 p-5">

              {loadingConversation ||
                loadingMessages ? (
                <div className="flex h-full items-center justify-center">

                  <div className="text-center">

                    <div className="mb-3 text-3xl">
                      ⏳
                    </div>

                    <p className="font-medium text-gray-700">
                      Loading messages...
                    </p>

                  </div>

                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full items-center justify-center">

                  <div className="text-center">

                    <div className="mb-4 text-4xl">
                      👋
                    </div>

                    <h2 className="text-xl font-bold text-gray-900">
                      No messages yet
                    </h2>

                    <p className="mt-2 text-gray-600">
                      Send a message to{" "}
                      {selectedUser.name}.
                    </p>

                  </div>

                </div>
              ) : (
                <div className="flex flex-col gap-3">

                  {messages.map(
                    (message) => {
                      const mine =
                        isMyMessage(
                          message
                        );

                      return (
                        <div
                          key={
                            message._id
                          }
                          className={`flex ${mine
                            ? "justify-end"
                            : "justify-start"
                            }`}
                        >

                          <div
                            className={`max-w-md rounded-2xl px-4 py-3 shadow-sm ${mine
                              ? "rounded-tr-sm bg-green-100"
                              : "rounded-tl-sm bg-white"
                              }`}
                          >

                            <p className="break-words text-sm text-gray-900">
                              {
                                message.text
                              }
                            </p>

                            <div className="mt-1 flex justify-end">

                              <span className="text-[11px] text-gray-500">
                                {message.createdAt
                                  ? new Date(
                                    message.createdAt
                                  ).toLocaleTimeString(
                                    [],
                                    {
                                      hour: "2-digit",
                                      minute:
                                        "2-digit",
                                    }
                                  )
                                  : ""}
                              </span>

                            </div>

                          </div>

                        </div>
                      );
                    }
                  )}

                </div>
              )}

            </div>
            {isTyping && (
              <div className="border-t border-gray-100 bg-white px-5 py-2">
                <p className="text-xs font-medium text-gray-500">
                  {selectedUser?.name} is typing...
                </p>
              </div>
            )}
            {/* MESSAGE INPUT */}

            <form
              onSubmit={
                handleSendMessage
              }
              className="border-t border-gray-200 bg-white p-3"
            >

              <div className="flex items-center gap-2">

                <button
                  type="button"
                  className="rounded-lg p-2 text-xl text-gray-700 hover:bg-gray-100"
                >
                  📎
                </button>


                <input
                  type="text"
                  value={messageText}
                  onChange={(e) => {
                    const value = e.target.value;

                    setMessageText(value);

                    if (!conversation || !socket.connected) {
                      return;
                    }

                    // Tell other user that we started typing
                    socket.emit("typing:start", {
                      conversationId: conversation._id,
                    });

                    // Clear previous timer
                    if (typingTimeout) {
                      clearTimeout(typingTimeout);
                    }

                    // Stop typing after 1 second
                    const timeout = setTimeout(() => {
                      socket.emit("typing:stop", {
                        conversationId: conversation._id,
                      });
                    }, 1000);

                    setTypingTimeout(timeout);
                  }}
                  onKeyDown={
                    handleKeyDown
                  }
                  placeholder="Type a message..."
                  disabled={
                    !conversation ||
                    sendingMessage
                  }
                  className="flex-1 rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-900 outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-gray-300 disabled:cursor-not-allowed disabled:opacity-60"
                />

                <button
                  type="submit"
                  disabled={
                    !conversation ||
                    !messageText.trim() ||
                    sendingMessage
                  }
                  className="rounded-xl bg-gray-900 px-5 py-3 font-medium text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sendingMessage
                    ? "..."
                    : "➤"}
                </button>

              </div>

            </form>

          </>
        )}

      </section>

    </main>
  );
}