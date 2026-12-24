import React, { useEffect, useRef, useState } from "react";
import { ChatData } from "../../context/ChatContext";
import { SocketData } from "../../context/SocketContext";
import toast from "react-hot-toast";
import axios from "axios";
import { IoSend } from "react-icons/io5";
import { groupUrl, senderId } from "../../utils/chat";

const MessageInput = ({ setMessages, selectedChat }) => {
  const [textMsg, setTextMsg] = useState("");
  const { setChats } = ChatData();
  const { socket } = SocketData();
  // Typing sirf one-to-one chat me bhejte hain
  const receiverId = selectedChat.isGroup ? null : selectedChat.users[0]?._id;

  // Har key press pe event bhejne ke bajay sirf shuru aur ruknay pe bhejo
  const typingTimer = useRef(null);
  const stopTyping = () => {
    if (!typingTimer.current) return;
    clearTimeout(typingTimer.current);
    typingTimer.current = null;
    socket?.emit("typing", { to: receiverId, isTyping: false });
  };

  const changeHandler = (e) => {
    setTextMsg(e.target.value);
    if (!receiverId) return;
    if (!typingTimer.current) socket?.emit("typing", { to: receiverId, isTyping: true });
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(stopTyping, 2000);
  };

  // Chat badalne ya page chhodne pe typing band karo
  useEffect(() => stopTyping, [receiverId, socket]);

  const handleMessage = async (e) => {
    e.preventDefault();
    if (!textMsg.trim()) return;
    stopTyping();

    try {
      const { data } = await (selectedChat.isGroup
        ? axios.post(groupUrl(selectedChat), { message: textMsg })
        : axios.post("/api/messages", {
            message: textMsg,
            recieverId: selectedChat.users[0]._id,
          }));

      setMessages((message) => [...message, data]);
      setTextMsg("");
      setChats((prev) => {
        const current = prev.find((chat) => chat._id === selectedChat._id);
        if (!current) return prev;
        // Sabse naya message wali chat upar aati hai
        return [
          {
            ...current,
            latestMessage: { text: data.text, sender: senderId(data.sender) },
          },
          ...prev.filter((chat) => chat !== current),
        ];
      });
    } catch (error) {
      console.log(error);
      toast.error(error.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <div className="p-3 sm:p-4 bg-surface border-t border-slate-100">
      <form onSubmit={handleMessage} className="flex items-center gap-2">
        <input
          type="text"
          placeholder="Type a message…"
          className="input rounded-full py-3 px-5"
          value={textMsg}
          onChange={changeHandler}
          required
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={!textMsg.trim()}
          className="w-11 h-11 shrink-0 rounded-full bg-gradient-to-br from-brand-600 to-fuchsia-500 text-white shadow-md shadow-brand-500/30 flex items-center justify-center transition-all hover:brightness-110 active:scale-90 disabled:opacity-40"
        >
          <IoSend className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};

export default MessageInput;