"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import socket from "@/lib/socket";

import {
  Phone,
  Video,
  X,
  MessageCircle,
} from "lucide-react";
import useWebRTC from "@/hooks/useWebRTC";

import IncomingCall from "@/components/calls/IncomingCall";
import OutgoingCall from "@/components/calls/OutgoingCall";
import VideoCall from "@/components/calls/VideoCall";

import CallHistory from "@/components/calls/CallHistory";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export default function ChatPage() {
  const router = useRouter();

  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const shouldAutoScrollRef = useRef(true);
  // ============================================
  // STATE
  // ============================================

  const [user, setUser] = useState(null);

  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");

  // Recent conversations
  const [conversations, setConversations] = useState([]);

  const [loadingConversations, setLoadingConversations] =
    useState(true);

  const [chatFilter, setChatFilter] = useState("all");

  const [activeTab, setActiveTab] = useState("chats");

  const [callbackParticipant, setCallbackParticipant] =
    useState(null);

  const [callbackError, setCallbackError] = useState("");
  const [mobileChatOpen, setMobileChatOpen] =
    useState(false);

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
  // AUDIO AND VIDEO CALLING
  // ============================================

  const currentUserId =
    user?._id || user?.id || user?.userId;

  const {
    call,
    callStatus,
    localStream,
    remoteStream,
    isMuted,
    isCameraOff,
    callError,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleCamera,
    clearCallError,
  } = useWebRTC(socket, currentUserId);


  // ============================================
  // GET CALL PARTICIPANT INFORMATION
  // ============================================

  const callParticipantId = call
    ? String(call.callerId) === String(currentUserId)
      ? call.receiverId
      : call.callerId
    : null;

  const callParticipant = callParticipantId
    ? users.find(
      (person) =>
        String(person._id || person.id) ===
        String(callParticipantId)
    ) ||
    conversations
      .flatMap((chat) => chat.participants || [])
      .find(
        (person) =>
          person &&
          String(person._id || person.id) ===
          String(callParticipantId)
      ) ||
    (
      String(selectedUser?._id) ===
        String(callParticipantId)
        ? selectedUser
        : null
    ) ||
    (
      String(callbackParticipant?._id) ===
        String(callParticipantId)
        ? callbackParticipant
        : null
    )
    : null;
  // ============================================
  // AUTOMATIC MESSAGE SCROLLING
  // ============================================

  const scrollToBottom = (behavior = "smooth") => {
    const container = messagesContainerRef.current;

    if (!container) return;

    container.scrollTo({
      top: container.scrollHeight,
      behavior,
    });
  };

  const handleMessageScroll = () => {
    const container = messagesContainerRef.current;

    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight -
      container.scrollTop -
      container.clientHeight;

    shouldAutoScrollRef.current =
      distanceFromBottom < 150;
  };

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      scrollToBottom("smooth");
    }
  }, [messages, isTyping]);

  useEffect(() => {
    if (!loadingMessages && !loadingConversation) {
      shouldAutoScrollRef.current = true;

      scrollToBottom("instant");

    }
  }, [
    conversation?._id,
    loadingMessages,
    loadingConversation,
  ]);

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

    // Load recent conversations
    fetchConversations(token);
  }, [router]);

  useEffect(() => {
    const handleMessagesSeen = ({
      conversationId,
      userId,
    }) => {
      console.log("Read receipt received:", {
        conversationId,
        userId,
      });

      setMessages((previousMessages) =>
        previousMessages.map((message) => {
          const senderId =
            message.sender?._id || message.sender;

          const messageConversationId =
            message.conversation?._id ||
            message.conversation;

          if (
            String(messageConversationId) ===
            String(conversationId) &&
            String(senderId) !== String(userId)
          ) {
            return {
              ...message,
              seen: true,
            };
          }

          return message;
        })
      );
    };

    socket.on("messages:seen", handleMessagesSeen);

    return () => {
      socket.off("messages:seen", handleMessagesSeen);
    };
  }, []);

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
  // REAL-TIME CONVERSATION UPDATES
  // ============================================

  useEffect(() => {
    const handleConversationUpdated = ({
      conversationId,
    }) => {
      console.log(
        "🔄 Conversation update received:",
        conversationId
      );

      const token = localStorage.getItem("token");

      if (!token) return;

      // Refresh sidebar silently
      fetchConversations(token, false);
    };

    socket.on(
      "conversation:updated",
      handleConversationUpdated
    );

    return () => {
      socket.off(
        "conversation:updated",
        handleConversationUpdated
      );
    };
  }, []);

  // ============================================
  // SOCKET RECONNECTION HANDLING
  // ============================================

  useEffect(() => {
    const handleReconnect = async () => {
      const token = localStorage.getItem("token");

      if (!token) return;

      console.log("🔄 Synchronizing after socket connection");

      // Refresh recent conversations
      fetchConversations(token, false);

      // Refresh users and presence
      fetchUsers(token);

      // Rejoin currently opened conversation
      if (conversation?._id) {
        socket.emit(
          "join:conversation",
          conversation._id
        );

        // Load messages missed during disconnection
        await fetchMessages(
          conversation._id,
          token
        );

        // Mark incoming messages as seen
        if (
          document.visibilityState === "visible"
        ) {
          socket.emit("message:seen", {
            conversationId: conversation._id,
          });
        }
      }
    };

    socket.on("connect", handleReconnect);

    return () => {
      socket.off("connect", handleReconnect);
    };
  }, [conversation?._id]);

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
            (item) => item._id === message._id
          );

        if (alreadyExists) {
          return previousMessages;
        }

        return [
          ...previousMessages,
          message,
        ];
      });

      // NEW: Get sender ID
      // Mark incoming message as seen
      if (
        user &&
        !isMyMessage(message) &&
        socket.connected &&
        document.visibilityState === "visible"
      ) {
        socket.emit("message:seen", {
          conversationId: conversation._id,
        });

        console.log("Incoming message marked as seen");
      }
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
  }, [conversation, user]);


  useEffect(() => {
    const markMessagesAsSeen = () => {
      if (
        conversation?._id &&
        socket.connected &&
        document.visibilityState === "visible"
      ) {
        socket.emit("message:seen", {
          conversationId: conversation._id,
        });

        console.log("Conversation marked as seen");
      }
    };

    window.addEventListener(
      "focus",
      markMessagesAsSeen
    );

    document.addEventListener(
      "visibilitychange",
      markMessagesAsSeen
    );

    return () => {
      window.removeEventListener(
        "focus",
        markMessagesAsSeen
      );

      document.removeEventListener(
        "visibilitychange",
        markMessagesAsSeen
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
  // FETCH RECENT CONVERSATIONS
  // ============================================

  const fetchConversations = async (
    token,
    showLoading = true
  ) => {
    try {
      if (showLoading) {
        setLoadingConversations(true);
      }

      const response = await fetch(
        `${API_URL}/api/conversations`,
        {
          method: "GET",

          headers: {
            Authorization: `Bearer ${token}`,
          },

          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message ||
          "Failed to fetch conversations"
        );
      }

      setConversations(data.conversations || []);

      console.log(
        "Recent conversations updated:",
        data.conversations
      );

    } catch (error) {
      console.error(
        "Fetch conversations error:",
        error
      );

      if (showLoading) {
        setError(
          error.message ||
          "Unable to load conversations"
        );
      }

    } finally {
      if (showLoading) {
        setLoadingConversations(false);
      }
    }
  };

  // ============================================
  // 5. OPEN CONVERSATION
  // ============================================

  const openConversation = async (
    selected
  ) => {
    try {
      if (loadingConversation) return;

      shouldAutoScrollRef.current = true;

      // Leave previous conversation room
      if (conversation?._id && socket.connected) {
        socket.emit(
          "leave:conversation",
          conversation._id
        );
      }

      // Reset previous typing state
      if (typingTimeout) {
        clearTimeout(typingTimeout);
        setTypingTimeout(null);
      }

      setIsTyping(false);
      setMessageText("");

      setSelectedUser(selected);
      setMobileChatOpen(true);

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
      // Refresh recent conversations
      fetchConversations(token, false);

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
      // Load previous messages
      await fetchMessages(
        currentConversation._id,
        token
      );

      // Mark messages as seen
      // Mark messages as seen
      if (
        socket.connected &&
        document.visibilityState === "visible"
      ) {
        socket.emit("message:seen", {
          conversationId: currentConversation._id,
        });

        console.log(
          "Read receipt sent:",
          currentConversation._id
        );
      }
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

    shouldAutoScrollRef.current = true;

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
  // START AUDIO OR VIDEO CALL
  // ============================================

  const handleStartCall = (callType) => {
    if (!conversation?._id || loadingConversation) {
      setError("Please open a conversation first");
      return;
    }

    if (!socket.connected) {
      setError("Socket is not connected");
      return;
    }

    if (callStatus !== "idle") {
      return;
    }

    setError("");
    clearCallError();

    startCall(conversation._id, callType);
  };

  // ============================================
  // CALL AGAIN FROM CALL HISTORY
  // ============================================

  const handleCallAgain = (callRecord) => {
    setCallbackError("");

    if (!callRecord || callStatus !== "idle") {
      return;
    }

    if (!socket.connected) {
      setCallbackError(
        "Socket is not connected. Please try again."
      );
      return;
    }

    const conversationId =
      callRecord.conversation?._id ||
      callRecord.conversation;

    if (
      !conversationId ||
      typeof conversationId !== "string"
    ) {
      setCallbackError(
        "Conversation is not available"
      );
      return;
    }

    if (
      !["audio", "video"].includes(
        callRecord.callType
      )
    ) {
      setCallbackError("Invalid call type");
      return;
    }

    const isOutgoing = callRecord.direction
      ? callRecord.direction === "outgoing"
      : String(
        callRecord.caller?._id ||
        callRecord.caller
      ) === String(currentUserId);

    const participant = isOutgoing
      ? callRecord.receiver
      : callRecord.caller;

    if (!participant?._id) {
      setCallbackError(
        "Call participant is not available"
      );
      return;
    }

    setCallbackParticipant(participant);

    setError("");
    clearCallError();

    startCall(
      conversationId,
      callRecord.callType
    );
  };

  // ============================================
  // 9. LOGOUT
  // ============================================

  const handleLogout = () => {
    // Release active call resources
    endCall();

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    socket.disconnect();

    router.push("/login");
  };

  // ============================================
  // 10. SEARCH USERS
  // ============================================

  const filteredUsers = users.filter((person) => {
    const currentUserId =
      user?._id || user?.id || user?.userId;

    const searchTerm = search.trim().toLowerCase();

    const isCurrentUser =
      String(person._id) === String(currentUserId);

    const matchesSearch =
      person.name?.toLowerCase().includes(searchTerm) ||
      person.email?.toLowerCase().includes(searchTerm);

    return !isCurrentUser && matchesSearch;
  });


  const filteredConversations = conversations.filter(
    (chat) => {
      const participant = getOtherParticipant(chat);

      if (!participant) return false;

      const searchTerm = search.trim().toLowerCase();

      const matchesSearch =
        participant.name?.toLowerCase().includes(searchTerm) ||
        participant.email?.toLowerCase().includes(searchTerm);

      const matchesFilter =
        chatFilter === "unread"
          ? chat.unreadCount > 0
          : true;

      return matchesSearch && matchesFilter;
    }
  );

  const newChatUsers = filteredUsers.filter((person) => {
    return !conversations.some((chat) =>
      chat.participants?.some(
        (participant) =>
          String(participant?._id) === String(person._id)
      )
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
      message.sender?._id ||
      message.sender?.id ||
      message.sender;

    const currentUserId =
      user._id || user.id || user.userId;

    if (!senderId || !currentUserId) {
      return false;
    }

    return String(senderId) === String(currentUserId);
  };

  // ============================================
  // GET OTHER CONVERSATION PARTICIPANT
  // ============================================

  function getOtherParticipant(chat) {
    const currentUserId =
      user?._id || user?.id || user?.userId;

    if (!currentUserId) {
      return null;
    }

    const participant = chat?.participants?.find(
      (person) =>
        person &&
        String(person._id) !== String(currentUserId)
    );

    if (!participant) return null;

    // Use latest online/offline information
    const latestUser = users.find(
      (person) =>
        String(person._id) === String(participant._id)
    );

    return {
      ...participant,
      ...latestUser,
    };
  }



  const formatChatTime = (date) => {
    if (!date) return "";

    const messageDate = new Date(date);
    const today = new Date();

    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (
      messageDate.toDateString() ===
      today.toDateString()
    ) {
      return messageDate.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      });
    }

    if (
      messageDate.toDateString() ===
      yesterday.toDateString()
    ) {
      return "Yesterday";
    }

    return messageDate.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
  };

  const getLastMessagePreview = (chat) => {
    const lastMessage = chat.lastMessage;

    if (!lastMessage) {
      return "No messages yet";
    }

    const currentUserId =
      user?._id || user?.id || user?.userId;

    const senderId =
      lastMessage.sender?._id ||
      lastMessage.sender?.id ||
      lastMessage.sender;

    const isMine =
      String(senderId) === String(currentUserId);

    let preview = lastMessage.text || "";

    switch (lastMessage.messageType) {
      case "image":
        preview = "📷 Photo";
        break;

      case "video":
        preview = "🎥 Video";
        break;

      case "audio":
        preview = "🎵 Audio";
        break;

      case "file":
        preview = "📎 Document";
        break;

      default:
        preview = lastMessage.text || "Message";
    }

    return isMine ? `You: ${preview}` : preview;
  };



  // ============================================
  // MOBILE BACK NAVIGATION
  // ============================================

  const handleMobileBack = () => {
    if (conversation?._id && socket.connected) {
      socket.emit("typing:stop", {
        conversationId: conversation._id,
      });

      socket.emit(
        "leave:conversation",
        conversation._id
      );
    }

    if (typingTimeout) {
      clearTimeout(typingTimeout);
      setTypingTimeout(null);
    }

    setMobileChatOpen(false);
    setSelectedUser(null);
    setConversation(null);
    setMessages([]);
    setMessageText("");
    setIsTyping(false);
  };

  // ============================================
  // UI
  // ============================================

  return (
    <main className="flex h-dvh w-full overflow-hidden bg-gray-100 text-gray-900">

      {/* ====================================== */}
      {/* SIDEBAR */}
      {/* ====================================== */}

      <aside
        className={`${mobileChatOpen ? "hidden" : "flex"
          } h-full w-full shrink-0 flex-col
  border-r border-gray-200 bg-white
  md:flex md:w-80 lg:w-96`}
      >

        {/* HEADER */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200 px-5">

          <h1 className="text-2xl font-bold text-green-700">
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

            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-green-700 font-semibold text-white">

              {user?.name?.charAt(0).toUpperCase() || "U"}

            </div>

            <div className="min-w-0 flex-1">

              <h2 className="truncate font-semibold text-gray-900">
                {user?.name || "Loading..."}
              </h2>

              <p className="truncate text-xs text-gray-500">
                {user?.email || ""}
              </p>

            </div>

          </div>

        </div>

        {/* ====================================== */}
        {/* SIDEBAR NAVIGATION */}
        {/* ====================================== */}

        <div className="flex shrink-0 gap-2 border-b border-gray-200 px-3 py-3">

          {/* CHATS TAB */}

          <button
            type="button"
            onClick={() => {
              setActiveTab("chats");
              setCallbackError("");
            }}
            aria-pressed={activeTab === "chats"}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${activeTab === "chats"
              ? "bg-green-100 text-green-800"
              : "text-gray-600 hover:bg-gray-100"
              }`}
          >
            <MessageCircle size={19} />
            Chats
          </button>

          {/* CALLS TAB */}

          <button
            type="button"
            onClick={() => {
              setActiveTab("calls");
              setSearch("");
              setCallbackError("");
            }}
            aria-pressed={activeTab === "calls"}
            className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition ${activeTab === "calls"
              ? "bg-green-100 text-green-800"
              : "text-gray-600 hover:bg-gray-100"
              }`}
          >
            <Phone size={19} />
            Calls
          </button>

        </div>
        {activeTab === "chats" ? (
          <>

        {/* SEARCH */}
        <div className="px-3 pb-2 pt-3">

          <div className="relative">

            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
              🔍
            </span>

            <input
              type="text"
              placeholder="Search people or chats..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl bg-gray-100 py-3 pl-10 pr-10 text-sm text-gray-900 outline-none focus:ring-2 focus:ring-green-200"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500"
              >
                ✕
              </button>
            )}

          </div>

        </div>

        {/* CHAT FILTERS */}
        <div className="flex gap-2 border-b border-gray-100 px-4 pb-3">

          <button
            onClick={() => setChatFilter("all")}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${chatFilter === "all"
              ? "bg-green-100 text-green-800"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
          >
            All
          </button>

          <button
            onClick={() => setChatFilter("unread")}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${chatFilter === "unread"
              ? "bg-green-100 text-green-800"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
          >
            Unread

            {conversations.filter(
              (chat) => chat.unreadCount > 0
            ).length > 0 && (
                <span className="ml-2">
                  {conversations.filter(
                    (chat) => chat.unreadCount > 0
                  ).length}
                </span>
              )}

          </button>

        </div>

        {/* SCROLLABLE CHAT LIST */}
        <div className="min-h-0 flex-1 overflow-y-auto">

          <div className="px-4 pb-2 pt-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              {chatFilter === "unread"
                ? "Unread chats"
                : "Recent chats"}
            </p>
          </div>

          {/* LOADING CONVERSATIONS */}
          {loadingConversations && (
            <div className="px-5 py-8 text-center">
              <p className="text-sm text-gray-500">
                Loading conversations...
              </p>
            </div>
          )}

          {/* ERROR */}
          {!loadingConversations &&
            error &&
            conversations.length === 0 && (
              <div className="px-5 py-8 text-center">
                <p className="text-sm text-red-600">
                  {error}
                </p>
              </div>
            )}

          {/* EMPTY CONVERSATIONS */}
          {!loadingConversations &&
            !error &&
            filteredConversations.length === 0 && (
              <div className="px-5 py-8 text-center">

                <div className="mb-3 text-3xl">
                  💬
                </div>

                <p className="font-medium text-gray-700">
                  {chatFilter === "unread"
                    ? "No unread messages"
                    : search.trim()
                      ? "No matching chats"
                      : "No conversations yet"}
                </p>

                <p className="mt-1 text-xs text-gray-500">
                  {chatFilter === "unread"
                    ? "You're all caught up!"
                    : "Search for someone to start chatting."}
                </p>

              </div>
            )}

          {/* RECENT CONVERSATIONS */}
          {!loadingConversations &&
            filteredConversations.map((chat) => {

              const participant = getOtherParticipant(chat);

              if (!participant) return null;

              const isSelected =
                String(selectedUser?._id) ===
                String(participant._id);

              const hasUnread = chat.unreadCount > 0;

              return (
                <button
                  key={chat._id}
                  onClick={() => {
                    setSearch("");
                    openConversation(participant);
                  }}
                  className={`flex w-full items-center gap-3 border-b border-gray-100 px-4 py-4 text-left transition ${isSelected
                    ? "bg-green-50"
                    : "hover:bg-gray-50"
                    }`}
                >

                  {/* AVATAR */}
                  <div className="relative shrink-0">

                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-200 font-semibold text-gray-700">

                      {participant.name
                        ?.charAt(0)
                        .toUpperCase() || "U"}

                    </div>

                    {participant.isOnline && (
                      <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
                    )}

                  </div>

                  {/* NAME AND MESSAGE PREVIEW */}
                  <div className="min-w-0 flex-1">

                    <h3 className="truncate font-semibold text-gray-900">
                      {participant.name}
                    </h3>

                    <p
                      className={`mt-1 truncate text-sm ${hasUnread
                        ? "font-semibold text-gray-800"
                        : "text-gray-500"
                        }`}
                    >
                      {getLastMessagePreview(chat)}
                    </p>

                  </div>

                  {/* TIME AND UNREAD COUNT */}
                  <div className="flex shrink-0 flex-col items-end gap-2">

                    <span
                      className={`text-xs ${hasUnread
                        ? "font-medium text-green-600"
                        : "text-gray-500"
                        }`}
                    >
                      {formatChatTime(
                        chat.lastMessage?.createdAt
                      )}
                    </span>

                    {hasUnread && (
                      <span className="flex min-h-5 min-w-5 items-center justify-center rounded-full bg-green-600 px-1.5 text-xs font-semibold text-white">

                        {chat.unreadCount > 99
                          ? "99+"
                          : chat.unreadCount}

                      </span>
                    )}

                  </div>

                </button>
              );
            })}

          {/* SEARCH RESULTS FOR NEW CHATS */}
          {search.trim() &&
            chatFilter === "all" && (
              <div>

                <div className="px-4 pb-2 pt-5">

                  <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                    Start a new chat
                  </p>

                </div>

                {loadingUsers && (
                  <p className="px-4 py-4 text-sm text-gray-500">
                    Searching users...
                  </p>
                )}

                {!loadingUsers &&
                  newChatUsers.length === 0 && (
                    <p className="px-4 py-4 text-sm text-gray-500">
                      No new users found.
                    </p>
                  )}

                {!loadingUsers &&
                  newChatUsers.map((person) => (
                    <button
                      key={person._id}
                      onClick={() => {
                        setSearch("");
                        openConversation(person);
                      }}
                      className="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left hover:bg-gray-50"
                    >

                      <div className="relative shrink-0">

                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gray-800 font-semibold text-white">

                          {person.name
                            ?.charAt(0)
                            .toUpperCase() || "U"}

                        </div>

                        {person.isOnline && (
                          <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white bg-green-500" />
                        )}

                      </div>

                      <div className="min-w-0 flex-1">

                        <h3 className="truncate font-semibold text-gray-900">
                          {person.name}
                        </h3>

                        <p className="mt-1 truncate text-sm text-gray-500">
                          {person.status || person.email}
                        </p>

                      </div>

                    </button>
                  ))}

              </div>
            )}

        </div>

      </>
      ) : (
      <>
        {callbackError && (
          <div
            role="alert"
            className="mx-3 mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
          >
            {callbackError}
          </div>
        )}

        <CallHistory
          socket={socket}
          currentUserId={currentUserId}
          onCallAgain={handleCallAgain}
          callStatus={callStatus}
        />
      </>
)}

    </aside>

      {/* ====================================== */ }
  {/* CHAT AREA */ }
  {/* ====================================== */ }

  <section
    className={`${mobileChatOpen ? "flex" : "hidden"
      } h-full min-h-0 min-w-0 flex-1 flex-col
  md:flex`}
  >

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

        <header className="flex h-16 shrink-0 items-center border-b border-gray-200 bg-white px-3 md:px-5">
          <button
            type="button"
            onClick={handleMobileBack}
            aria-label="Back to conversations"
            className="mr-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-gray-700 hover:bg-gray-100 md:hidden"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m12 19-7-7 7-7" />
              <path d="M5 12h14" />
            </svg>
          </button>
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gray-800 font-semibold text-white">

            {selectedUser.name
              ?.charAt(0)
              .toUpperCase()}

          </div>

          <div className="ml-3 min-w-0 flex-1">

            <h2 className="truncate font-semibold text-gray-900">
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

          {/* AUDIO AND VIDEO CALL BUTTONS */}

          <div className="ml-2 flex shrink-0 items-center gap-1 md:gap-3">

            {/* Audio Call */}

            <button
              type="button"
              onClick={() => handleStartCall("audio")}
              disabled={
                !conversation?._id ||
                loadingConversation ||
                callStatus !== "idle"
              }
              title="Audio call"
              aria-label="Start audio call"
              className="flex h-10 w-10 items-center justify-center rounded-full text-green-700 transition hover:bg-green-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Phone size={21} />
            </button>

            {/* Video Call */}

            <button
              type="button"
              onClick={() => handleStartCall("video")}
              disabled={
                !conversation?._id ||
                loadingConversation ||
                callStatus !== "idle"
              }
              title="Video call"
              aria-label="Start video call"
              className="flex h-10 w-10 items-center justify-center rounded-full text-green-700 transition hover:bg-green-50 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Video size={23} />
            </button>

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

        <div
          ref={messagesContainerRef}
          onScroll={handleMessageScroll}
          className="min-h-0 flex-1 overflow-y-auto bg-gray-50 p-3 md:p-5"
        >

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
                        className={`max-w-[85%] break-words rounded-2xl px-3 py-2 shadow-sm md:max-w-md md:px-4 md:py-3 ${mine
                          ? "rounded-tr-sm bg-green-100"
                          : "rounded-tl-sm bg-white"
                          }`}
                      >

                        <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-sm text-gray-900">
                          {
                            message.text
                          }
                        </p>

                        <div className="mt-1 flex items-center justify-end gap-1">

                          <span className="text-[11px] text-gray-500">
                            {new Date(
                              message.createdAt
                            ).toLocaleTimeString(
                              [],
                              {
                                hour: "2-digit",
                                minute: "2-digit",
                              }
                            )}
                          </span>

                          {/* Message read status */}
                          {mine && (
                            <span
                              className={`ml-1 text-sm font-semibold ${message.seen
                                ? "text-blue-600"
                                : "text-gray-500"
                                }`}
                              title={message.seen ? "Read" : "Sent"}
                            >
                              {message.seen ? "✓✓" : "✓"}
                            </span>
                          )}

                        </div>

                      </div>

                    </div>
                  );
                }
              )}

            </div>
          )}
          <div ref={messagesEndRef} />


        </div>
        {isTyping && (
          <div className="border-t border-gray-100 bg-white px-5 py-2">
            <p className="text-xs font-medium text-gray-500">
              {selectedUser?.name} is typing....
            </p>
          </div>
        )}
        {/* MESSAGE INPUT */}

        <form
          onSubmit={
            handleSendMessage
          }
          className="shrink-0 border-t border-gray-200 bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:p-3"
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
              className="min-w-0 flex-1 rounded-xl bg-gray-100 px-3 py-3 text-base text-gray-900 outline-none placeholder:text-gray-500 focus:ring-2 focus:ring-gray-300 disabled:cursor-not-allowed disabled:opacity-60 md:text-sm"
            />

            <button
              type="submit"
              disabled={
                !conversation ||
                !messageText.trim() ||
                sendingMessage
              }
              className="shrink-0 rounded-xl bg-gray-900 px-4 py-3 font-medium text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50 md:px-5"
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

  {/* ====================================== */ }
  {/* INCOMING CALL */ }
  {/* ====================================== */ }

  {
    callStatus === "incoming" && call && (
      <IncomingCall
        call={call}
        caller={callParticipant}
        onAccept={acceptCall}
        onReject={rejectCall}
      />
    )
  }

  {/* ====================================== */ }
  {/* OUTGOING CALL */ }
  {/* ====================================== */ }

  {
    callStatus === "outgoing" && call && (
      <OutgoingCall
        call={call}
        receiver={callParticipant}
        onCancel={endCall}
      />
    )
  }

  {/* ====================================== */ }
  {/* ACTIVE AUDIO OR VIDEO CALL */ }
  {/* ====================================== */ }

  {
    (
      callStatus === "connecting" ||
      callStatus === "connected"
    ) && call && (
      <VideoCall
        key={call.callId}
        call={call}
        callStatus={callStatus}
        participant={callParticipant}
        localStream={localStream}
        remoteStream={remoteStream}
        isMuted={isMuted}
        isCameraOff={isCameraOff}
        onToggleMute={toggleMute}
        onToggleCamera={toggleCamera}
        onEndCall={endCall}
      />
    )
  }

  {/* ====================================== */ }
  {/* CALL ERROR NOTIFICATION */ }
  {/* ====================================== */ }

  {
    callError && (
      <div
        role="alert"
        className="fixed inset-x-4 top-4 z-[110] mx-auto flex max-w-md items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700 shadow-lg"
      >
        <p className="flex-1 text-sm font-medium">
          {callError}
        </p>

        <button
          type="button"
          onClick={clearCallError}
          aria-label="Dismiss error"
          className="rounded-full p-1 hover:bg-red-100"
        >
          <X size={18} />
        </button>
      </div>
    )
  }

    </main >
  );
}
