import React, { useEffect } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { IoHeartSharp, IoChatbubble, IoPersonAdd, IoNotificationsOutline } from "react-icons/io5";
import { NotificationData } from "../context/NotificationContext";
import { Loading } from "../components/Loading";

const types = {
  like: { icon: IoHeartSharp, color: "bg-rose-500", text: "liked your" },
  comment: { icon: IoChatbubble, color: "bg-brand-600", text: "commented on your" },
  follow: { icon: IoPersonAdd, color: "bg-emerald-500", text: "started following you" },
};

const NotificationItem = ({ value }) => {
  const { icon: Icon, color, text } = types[value.type];

  return (
    <Link
      to={`/user/${value.sender?._id}`}
      className={`flex items-center gap-3 p-3.5 transition-colors hover:bg-slate-50 ${
        value.read ? "" : "bg-brand-50/60"
      }`}
    >
      <div className="relative shrink-0">
        <img src={value.sender?.profilePic?.url} alt="" className="w-11 h-11 rounded-full object-cover" />
        <span
          className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full border-2 border-surface text-white flex items-center justify-center ${color}`}
        >
          <Icon className="w-2.5 h-2.5" />
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm text-slate-700 break-words">
          <span className="font-bold text-slate-900">{value.sender?.name || "Someone"}</span> {text}
          {value.type !== "follow" && ` ${value.post?.type || "post"}`}
        </p>
        <p className="text-xs text-slate-400 mt-0.5">
          {formatDistanceToNow(new Date(value.createdAt), { addSuffix: true })}
        </p>
      </div>

      {value.post?.type === "post" && (
        <img src={value.post.post?.url} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0" />
      )}
    </Link>
  );
};

const Notifications = () => {
  const { notifications, unreadCount, loading, hasMore, loadMore, markAllRead } = NotificationData();

  // Page khula ho aur nayi notification aaye toh wo bhi read ho jaye
  useEffect(() => {
    if (unreadCount > 0) markAllRead();
  }, [unreadCount, markAllRead]);

  if (loading) return <Loading />;

  return (
    <div className="px-3 sm:px-4 py-5 sm:py-8">
      <div className="max-w-xl mx-auto flex flex-col gap-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Notifications</h1>
          <p className="text-sm text-slate-500 mt-0.5">Likes, comments and new followers.</p>
        </div>

        {notifications.length > 0 ? (
          <div className="card divide-y divide-slate-100 overflow-hidden">
            {notifications.map((e) => (
              <NotificationItem key={e._id} value={e} />
            ))}
          </div>
        ) : (
          <div className="card border-dashed py-16 text-center px-6">
            <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-500 flex items-center justify-center mx-auto mb-4">
              <IoNotificationsOutline className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">No notifications yet</p>
            <p className="text-xs text-slate-400 mt-1">Activity on your posts will show up here.</p>
          </div>
        )}

        {hasMore && (
          <button onClick={loadMore} className="btn-secondary self-center">
            Load more
          </button>
        )}
      </div>
    </div>
  );
};

export default Notifications;
