import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChatData } from "../../context/ChatContext";
import { UserData } from "../../context/UserContext";
import axios from "axios";
import toast from "react-hot-toast";
import { LoadingAnimation } from "../Loading";
import Message from "./Message";
import MessageInput from "./MessageInput";
import { SocketData } from "../../context/SocketContext";
import { Link } from "react-router-dom";
import { IoArrowBack, IoInformationCircleOutline } from "react-icons/io5";
import GroupAvatar from "./GroupAvatar";
import GroupInfoModal from "./GroupInfoModal";
import { groupUrl, senderId } from "../../utils/chat";

const PAGE_SIZE = 50; // backend/utils/messagePage.js ke barabar

const MessageContainer = ({ selectedChat, isOnline, onlineCount, onBack }) => {
  const [messages, setMessages] = useState([]);
  const { user } = UserData();
  const [loading, setLoading] = useState(false);
  const { socket } = SocketData();
  const messageContainerRef = useRef(null);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  // Purane messages upar judne se pehle neeche tak kitni height thi
  const keepFromBottom = useRef(null);
  const [showInfo, setShowInfo] = useState(false);
  const { setChats } = ChatData();
  const [isTyping, setIsTyping] = useState(false);
  // Typing aur seen sirf one-to-one chat me; group me otherId null rehta hai
  const otherId = selectedChat?.isGroup ? null : selectedChat?.users?.[0]?._id;

  const markSeen = async () => {
    if (!otherId) return;
    try {
      await axios.put("/api/messages/seen/" + otherId);
      setChats((prev) =>
        prev.map((chat) => (chat._id === selectedChat._id ? { ...chat, unreadCount: 0 } : chat))
      );
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    if (!socket) return;

    // Chat list ka preview ChatPage update karta hai; yahan sirf open chat me message jodo.
    // Named handler off karo, warna socket.off("newMessage") ChatPage ka listener bhi hata deta
    const handleNewMessage = (message) => {
      if (selectedChat?._id === message.chatId) {
        setMessages((prev) => [...prev, message]);
        setIsTyping(false);
        markSeen();
      }
    };

    const handleSeen = ({ chatId }) => {
      if (selectedChat?._id !== chatId) return;
      setMessages((prev) => prev.map((m) => (m.sender === otherId ? m : { ...m, seen: true })));
    };

    // "typing: false" kho jaye (tab band, net gaya) toh bhi indicator atka na rahe
    let typingTimeout;
    const handleTyping = ({ from, isTyping: typing }) => {
      if (from !== otherId) return;
      clearTimeout(typingTimeout);
      setIsTyping(typing);
      if (typing) typingTimeout = setTimeout(() => setIsTyping(false), 10000);
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messagesSeen", handleSeen);
    socket.on("typing", handleTyping);
    return () => {
      clearTimeout(typingTimeout);
      setIsTyping(false);
      socket.off("newMessage", handleNewMessage);
      socket.off("messagesSeen", handleSeen);
      socket.off("typing", handleTyping);
    };
  }, [socket, selectedChat?._id]);

  const isGroup = selectedChat?.isGroup;
  const messagesUrl = !selectedChat
    ? null
    : isGroup
    ? groupUrl(selectedChat)
    : `/api/messages/${selectedChat.users[0]?._id}`;

  useEffect(() => {
    if (!messagesUrl) return;

    // Jaldi chat badlo toh pichli chat ka late response nayi chat me na dikhe
    let active = true;
    setMessages([]);
    setHasOlder(false);
    setShowInfo(false);
    setLoading(true);
    markSeen();

    axios
      .get(messagesUrl)
      .then(({ data }) => {
        if (!active) return;
        setMessages(data);
        setHasOlder(data.length === PAGE_SIZE);
      })
      .catch((error) => console.log(error))
      .finally(() => active && setLoading(false));

    return () => {
      active = false;
    };
  }, [messagesUrl]);

  const messagesUrlRef = useRef(messagesUrl);
  messagesUrlRef.current = messagesUrl;

  const loadOlder = async () => {
    setLoadingOlder(true);
    try {
      const { data } = await axios.get(messagesUrl, { params: { before: messages[0]._id } });
      // Beech me chat badal di ho toh ye messages nayi chat me mat jodo
      if (messagesUrlRef.current !== messagesUrl) return;
      const box = messageContainerRef.current;
      if (box) keepFromBottom.current = box.scrollHeight - box.scrollTop;
      setMessages((prev) => [...data, ...prev]);
      setHasOlder(data.length === PAGE_SIZE);
    } catch (error) {
      toast.error("Could not load older messages");
    } finally {
      setLoadingOlder(false);
    }
  };

  // Naya message aaye toh neeche jao; purane load hon toh user wahi rahe jahan padh raha tha
  useLayoutEffect(() => {
    const box = messageContainerRef.current;
    if (!box) return;
    box.scrollTop = box.scrollHeight - (keepFromBottom.current ?? 0);
    keepFromBottom.current = null;
  }, [messages, isTyping, loading]);

  if (!selectedChat) return null;

  // Instagram ki tarah "Seen" sirf aakhri message pe, wo bhi apna ho tab
  const last = messages.at(-1);
  const seenId = !isGroup && last?.seen && last.sender === user?._id ? last._id : null;

  return (
    <div className="flex flex-col h-full w-full bg-surface">
      {/* Chat Header */}
      <div className="flex w-full h-16 items-center gap-3 px-3 sm:px-4 border-b border-slate-100 bg-surface shrink-0">
        <button
          onClick={onBack}
          aria-label="Back to conversations"
          className="md:hidden w-9 h-9 rounded-full text-slate-600 hover:bg-slate-100 flex items-center justify-center"
        >
          <IoArrowBack className="w-5 h-5" />
        </button>
        {isGroup ? (
          <button
            onClick={() => setShowInfo(true)}
            aria-label="Group info"
            className="flex items-center gap-3 min-w-0 flex-1 text-left group"
          >
            <GroupAvatar className="w-10 h-10" />
            <span className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-bold text-slate-900 truncate group-hover:text-brand-600 transition-colors">
                {selectedChat.name}
              </span>
              <span className="text-xs font-medium text-slate-400">
                {selectedChat.users.length + 1} members
                {onlineCount > 0 && `, ${onlineCount} online`}
              </span>
            </span>
            <IoInformationCircleOutline className="w-6 h-6 text-slate-400 shrink-0" />
          </button>
        ) : (
        <Link to={`/user/${selectedChat.users[0]?._id}`} className="flex items-center gap-3 min-w-0 group">
          <div className="relative shrink-0">
            <img
              src={selectedChat.users[0]?.profilePic?.url}
              className="w-10 h-10 rounded-full object-cover"
              alt=""
            />
            {isOnline && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-surface"></span>
            )}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-sm font-bold text-slate-900 truncate group-hover:text-brand-600 transition-colors">
              {selectedChat.users[0]?.name}
            </span>
            <span className={`text-xs font-medium ${isOnline ? "text-emerald-600" : "text-slate-400"}`}>
              {isTyping ? "Typing…" : isOnline ? "Active now" : "Offline"}
            </span>
          </div>
        </Link>
        )}
      </div>
      {showInfo && <GroupInfoModal chat={selectedChat} onClose={() => setShowInfo(false)} />}

      {/* Messages Stream Wrapper */}
      <div className="flex-1 relative flex flex-col bg-slate-50 min-h-0">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/80 backdrop-blur-sm z-10 text-brand-600">
            <LoadingAnimation />
          </div>
        ) : (
          <div
            ref={messageContainerRef}
            className="scroll-thin flex-1 flex flex-col gap-2 p-4 overflow-y-auto"
          >
            {hasOlder && (
              <button
                onClick={loadOlder}
                disabled={loadingOlder}
                className="self-center shrink-0 px-3 py-1.5 text-xs font-semibold text-brand-600 hover:underline disabled:opacity-50"
              >
                {loadingOlder ? "Loading…" : "Load older messages"}
              </button>
            )}
            {messages && messages.length > 0 ? (
              messages.map((e, i) => {
                const sender = senderId(e.sender);
                const ownMessage = sender === user?._id;
                // Ek hi insaan ke lagataar messages me naam sirf pehle pe
                const firstInRow = i === 0 || senderId(messages[i - 1].sender) !== sender;
                return (
                  <Message
                    key={e._id}
                    message={e.text}
                    time={e.createdAt}
                    ownMessage={ownMessage}
                    showSeen={e._id === seenId}
                    senderName={isGroup && !ownMessage && firstInRow ? e.sender?.name : null}
                  />
                );
              })
            ) : (
              <div className="my-auto text-center py-8">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">No Messages Yet</p>
                <p className="text-xs text-slate-400 mt-1">Say hello to start the conversation!</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input Tray Anchor */}
      <div className="shrink-0">
        <MessageInput
          setMessages={setMessages}
          selectedChat={selectedChat}
        />
      </div>
    </div>
  );
};

export default MessageContainer;