import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { FaCommentDots, FaHeart, FaPlay, FaReply, FaUserPlus } from "react-icons/fa6";
import { HiUserGroup } from "react-icons/hi2";
import { IoNotificationsOutline } from "react-icons/io5";
import { LoadingAnimation } from "../components/Loading";
import { NotificationData } from "../context/NotificationContext";
import { notificationText } from "../utils/notificationText";

const icons = {
  follow: { icon: FaUserPlus, color: "bg-brand-500" },
  like: { icon: FaHeart, color: "bg-rose-500" },
  comment: { icon: FaCommentDots, color: "bg-sky-500" },
  reply: { icon: FaReply, color: "bg-sky-500" },
  commentLike: { icon: FaHeart, color: "bg-rose-500" },
  group: { icon: HiUserGroup, color: "bg-emerald-500" },
};

const linkFor = (n) => {
  if (n.type === "group") return "/chat";
  if (n.type === "follow") return `/user/${n.sender?._id}`;
  return n.post ? `/post/${n.post._id}` : "/account";
};

const NotificationRow = ({ notification: n }) => {
  const { icon: Icon, color } = icons[n.type];

  return (
    <li>
      <Link
        to={linkFor(n)}
        state={n.type === "group" ? { chatId: n.chat } : undefined}
        className={`flex items-center gap-3 p-3 sm:px-4 transition-colors ${
          n.read ? "hover:bg-slate-50" : "bg-brand-50/60 hover:bg-brand-50"
        }`}
      >
        <div className="relative shrink-0">
          <img src={n.sender?.profilePic?.url} alt="" className="w-11 h-11 rounded-full object-cover" />
          <span
            className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-surface text-white flex items-center justify-center ${color}`}
          >
            <Icon className="w-2.5 h-2.5" />
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-700 break-words line-clamp-2">
            <span className="font-bold text-slate-900">{n.sender?.name || "Someone"}</span>{" "}
            {notificationText(n)}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
          </p>
        </div>

        {n.post?.type === "post" && (
          <img src={n.post.post?.url} alt="" className="w-11 h-11 rounded-lg object-cover shrink-0" />
        )}
        {n.post?.type === "reel" && (
          <span className="w-11 h-11 rounded-lg bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
            <FaPlay className="w-3.5 h-3.5" />
          </span>
        )}
        {!n.read && <span className="w-2 h-2 rounded-full bg-brand-600 shrink-0" aria-label="New" />}
      </Link>
    </li>
  );
};

const Notifications = () => {
  const { notifications, unreadCount, hasMore, loading, loadMore, markAllRead, fetchNotifications } =
    NotificationData();
  const [loadingMore, setLoadingMore] = useState(false);

  // Page khula hai toh dikh rahi notifications ko read maano
  useEffect(() => {
    if (unreadCount > 0) markAllRead();
  }, [unreadCount, markAllRead]);

  // Page chhodte waqt list refresh karo taaki dekhi hui cheezein agli baar "new" na lagein
  useEffect(() => () => fetchNotifications(), [fetchNotifications]);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    await loadMore();
    setLoadingMore(false);
  };

  return (
    <div className="px-3 sm:px-4 py-5 sm:py-8 max-w-xl mx-auto">
      <h1 className="text-xl font-extrabold text-slate-900 mb-4 px-1">Notifications</h1>

      {loading ? (
        <div className="card py-16 flex justify-center text-brand-600">
          <LoadingAnimation />
        </div>
      ) : notifications.length > 0 ? (
        <>
          <ul className="card overflow-hidden divide-y divide-slate-100">
            {notifications.map((n) => (
              <NotificationRow key={n._id} notification={n} />
            ))}
          </ul>
          {hasMore && (
            <button onClick={handleLoadMore} disabled={loadingMore} className="btn-secondary w-full mt-4">
              {loadingMore ? "Loading…" : "Load more"}
            </button>
          )}
        </>
      ) : (
        <div className="card border-dashed py-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-brand-50 text-brand-500 flex items-center justify-center mx-auto mb-4">
            <IoNotificationsOutline className="w-7 h-7" />
          </div>
          <h2 className="text-base font-bold text-slate-800">No notifications yet</h2>
          <p className="text-sm text-slate-500 max-w-xs mx-auto mt-1">
            Follows, likes and comments will show up here.
          </p>
        </div>
      )}
    </div>
  );
};

export default Notifications;
