import React from "react";
import { UserData } from "../../context/UserContext";
import { chatName } from "../../utils/chat";
import GroupAvatar from "./GroupAvatar";

const Chat = ({ chat, setSelectedChat, isOnline, isSelected }) => {
  const { user: loggedInUser } = UserData();

  // Group me saare log chhod de tab bhi group dikhna chahiye; one-to-one me nahi
  if (!chat?.users || (!chat.isGroup && chat.users.length === 0)) return null;

  const { text = "", sender } = chat.latestMessage || {};
  const unread = isSelected ? 0 : chat.unreadCount || 0;
  const isOwnLatest = sender && loggedInUser?._id === sender;
  const senderName =
    chat.isGroup && text
      ? chat.users.find((u) => u._id === sender)?.name?.split(" ")[0]
      : null;

  return (
    <button
      onClick={() => setSelectedChat(chat)}
      className={`w-full flex items-center gap-3 p-2.5 rounded-xl text-left transition-colors ${
        isSelected ? "bg-brand-50" : "hover:bg-slate-50"
      }`}
    >
      <div className="relative shrink-0">
        {chat.isGroup ? (
          <GroupAvatar />
        ) : (
          <img src={chat.users[0].profilePic?.url} alt="" className="w-12 h-12 rounded-full object-cover" />
        )}
        {isOnline && (
          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full border-2 border-surface"></span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className={`text-sm font-bold truncate ${isSelected ? "text-brand-700" : "text-slate-900"}`}>
          {chatName(chat)}
        </p>
        <p className={`text-xs truncate ${unread ? "font-bold text-slate-800" : "text-slate-500"}`}>
          {isOwnLatest && <span className="text-slate-400">You: </span>}
          {senderName && <span className="text-slate-400">{senderName}: </span>}
          {text || "No messages yet"}
        </p>
      </div>

      {unread > 0 && (
        <span className="shrink-0 min-w-[20px] h-5 px-1.5 rounded-full bg-brand-600 text-white text-[11px] font-bold leading-5 text-center">
          {unread > 99 ? "99+" : unread}
        </span>
      )}
    </button>
  );
};

export default Chat;
