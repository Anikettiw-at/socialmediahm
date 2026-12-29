import React, { useState } from "react";
import toast from "react-hot-toast";
import { BsThreeDots } from "react-icons/bs";
import { IoHeartOutline, IoHeartSharp, IoChatbubbleOutline, IoSend, IoBookmark, IoBookmarkOutline, IoShareSocialOutline } from "react-icons/io5";
import { UserData } from "../context/UserContext";
import { PostData } from "../context/PostContext";
import { formatDistanceToNow } from "date-fns";
import { Link } from "react-router-dom";
import { MdDelete, MdEdit } from "react-icons/md";
import Caption from "./Caption";
import SimpleModal from "./SimpleModal";
import { LoadingAnimation } from "./Loading";
import LikeModal from "./LikeModal";
import { SocketData } from "../context/SocketContext";

const PostCard = ({ type, value, autoPlay = true }) => {
  const [show, setShow] = useState(false);
  const { user } = UserData();
  const { likePost, savePost, addComment, deletePost, editCaption } = PostData();
  const isLike = Boolean(value?.likes?.includes(user?._id));

  const timeAgo = value?.createdAt
    ? formatDistanceToNow(new Date(value.createdAt), { addSuffix: true })
    : "";

  const likeHandler = () => {
    likePost(value._id, isLike);
  };

  const isSaved = Boolean(user?.savedPosts?.includes(value?._id));

  const shareHandler = async () => {
    const url = `${window.location.origin}/post/${value._id}`;
    try {
      // Phone pe share sheet, desktop pe link copy
      if (navigator.share) return await navigator.share({ title: `Post by ${value.owner?.name}`, url });
      await navigator.clipboard.writeText(url);
      toast.success("Link copied");
    } catch (error) {
      // User ne share sheet band ki toh ye error nahi hai
      if (error.name !== "AbortError") toast.error("Could not share this post");
    }
  };

  // Instagram-style double tap: only likes, never unlikes
  const [burst, setBurst] = useState(false);
  const doubleTapHandler = () => {
    if (!isLike) likeHandler();
    setBurst(true);
    setTimeout(() => setBurst(false), 700);
  };

  const [comment, setComment] = useState("");
  const [replyingTo, setReplyingTo] = useState(null); // wo comment jiska reply likha ja raha hai

  const toggleForm = () => {
    setReplyingTo(null);
    setShow(!show);
  };

  const replyHandler = (target) => {
    setReplyingTo(target);
    setShow(true);
  };

  const addCommentHandler = async (e) => {
    e.preventDefault();
    await addComment(value._id, comment, setComment, setShow, replyingTo?._id);
  };

  const [showModal, setShowModal] = useState(false);

  const closeModal = () => {
    setShowModal(false);
  };

  const [deleting, setDeleting] = useState(false);
  const deleteHandler = async () => {
    setDeleting(true);
    await deletePost(value._id);
    setDeleting(false);
  };

  const [showInput, setShowInput] = useState(false);
  const editHandler = () => {
    setShowModal(false);
    setShowInput(true);
  };

  const [caption, setCaption] = useState(value?.caption ? value.caption : "");
  const [captionLoading, setCaptionLoading] = useState(false);

  async function updateCaption() {
    setCaptionLoading(true);
    const saved = await editCaption(value._id, caption.trim());
    setCaptionLoading(false);
    if (saved) setShowInput(false);
  }

  const [open, setOpen] = useState(false);

  const oncloseLIke = () => {
    setOpen(false);
  };

  const { onlineUsers } = SocketData();

  if (!value || !user) return null;

  const likesCount = value.likes?.length || 0;
  const commentsCount = value.comments?.length || 0;

  return (
    <article className="card w-full overflow-hidden animate-fadeIn">
      <SimpleModal isOpen={showModal} onClose={closeModal} title="Post options">
        <div className="flex flex-col gap-2">
          <button onClick={editHandler} className="btn-secondary w-full justify-start">
            <MdEdit className="w-4 h-4" /> Edit caption
          </button>
          <button onClick={deleteHandler} className="btn-danger w-full justify-start" disabled={deleting}>
            {deleting ? (
              <LoadingAnimation />
            ) : (
              <>
                <MdDelete className="w-4 h-4" /> Delete post
              </>
            )}
          </button>
        </div>
      </SimpleModal>

      {open && <LikeModal onClose={oncloseLIke} id={value._id} />}

      {/* HEADER */}
      <div className="flex items-center justify-between px-4 sm:px-5 pt-4">
        <div className="flex items-center gap-3 min-w-0">
          <Link className="relative shrink-0" to={`/user/${value.owner?._id}`} aria-label={value.owner?.name}>
            <img
              src={value.owner?.profilePic?.url}
              alt=""
              className="w-10 h-10 rounded-full object-cover ring-2 ring-brand-100"
            />
            {onlineUsers?.includes(value.owner?._id) && (
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 rounded-full border-2 border-surface"></span>
            )}
          </Link>
          <div className="min-w-0">
            <Link
              to={`/user/${value.owner?._id}`}
              className="block text-sm font-bold text-slate-900 hover:text-brand-600 transition-colors truncate"
            >
              {value.owner?.name}
            </Link>
            <Link to={`/post/${value._id}`} className="text-xs text-slate-400 hover:underline">
              {timeAgo}
            </Link>
          </div>
        </div>

        {value.owner?._id === user._id && (
          <button
            onClick={() => setShowModal(true)}
            aria-label="Post options"
            className="text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full p-2 transition-all"
          >
            <BsThreeDots className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* CAPTION */}
      <div className="px-4 sm:px-5 pt-3 pb-3">
        {showInput ? (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              className="input py-2"
              type="text"
              placeholder="Enter caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              required
            />
            <div className="flex gap-2 shrink-0">
              <button onClick={updateCaption} className="btn-primary py-2" disabled={captionLoading}>
                {captionLoading ? <LoadingAnimation /> : "Save"}
              </button>
              <button className="btn-secondary py-2" onClick={() => setShowInput(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          value.caption && <Caption text={value.caption} />
        )}
      </div>

      {/* MEDIA */}
      <div className="relative bg-black flex items-center justify-center">
        {type === "post" ? (
          <img
            src={value.post?.url}
            alt=""
            loading="lazy"
            onDoubleClick={doubleTapHandler}
            className="w-full max-h-[560px] object-contain select-none cursor-pointer"
          />
        ) : (
          <video
            src={value.post?.url}
            className="w-full max-h-[70vh] object-contain aspect-[9/16]"
            autoPlay={autoPlay}
            loop
            playsInline
            controls
          />
        )}
        {burst && (
          <IoHeartSharp className="pointer-events-none absolute w-24 h-24 text-white drop-shadow-xl animate-heartBurst" />
        )}
      </div>

      {/* ACTIONS */}
      <div className="flex items-center gap-1 px-2 sm:px-3 pt-2">
        <button
          onClick={likeHandler}
          aria-label={isLike ? "Unlike" : "Like"}
          className={`p-2 rounded-full text-2xl transition-all active:scale-75 hover:bg-rose-50 ${
            isLike ? "text-rose-500" : "text-slate-600 hover:text-rose-500"
          }`}
        >
          {isLike ? <IoHeartSharp /> : <IoHeartOutline />}
        </button>
        <button
          onClick={toggleForm}
          aria-label="Comment"
          className="p-2 rounded-full text-2xl text-slate-600 hover:text-brand-600 hover:bg-brand-50 transition-all"
        >
          <IoChatbubbleOutline />
        </button>
        <button
          onClick={shareHandler}
          aria-label="Share"
          className="p-2 rounded-full text-2xl text-slate-600 hover:text-brand-600 hover:bg-brand-50 transition-all"
        >
          <IoShareSocialOutline />
        </button>
        <button
          onClick={() => savePost(value._id)}
          aria-label={isSaved ? "Remove from saved" : "Save"}
          className={`ml-auto p-2 rounded-full text-2xl transition-all active:scale-75 hover:bg-brand-50 ${
            isSaved ? "text-brand-600" : "text-slate-600 hover:text-brand-600"
          }`}
        >
          {isSaved ? <IoBookmark /> : <IoBookmarkOutline />}
        </button>
      </div>

      <div className="px-4 sm:px-5 flex items-center gap-3 text-sm">
        <button className="font-bold text-slate-900 hover:underline" onClick={() => setOpen(true)}>
          {likesCount} {likesCount === 1 ? "like" : "likes"}
        </button>
        <span className="text-slate-300">•</span>
        <button className="text-slate-500 hover:text-slate-800" onClick={toggleForm}>
          {commentsCount} {commentsCount === 1 ? "comment" : "comments"}
        </button>
      </div>

      {/* COMMENTS */}
      <div className="px-4 sm:px-5 pb-4 pt-3">
        {commentsCount > 0 && (
          <div className="scroll-thin max-h-[260px] overflow-y-auto space-y-1 pr-1">
            {value.comments
              .filter((c) => !c.replyTo)
              .map((c) => (
                <div key={c._id}>
                  <Comment value={c} user={user} owner={value.owner?._id} id={value._id} onReply={replyHandler} />
                  <div className="ml-9 border-l border-slate-200 pl-1 empty:hidden">
                    {value.comments
                      .filter((reply) => reply.replyTo === c._id)
                      .map((reply) => (
                        <Comment
                          key={reply._id}
                          value={reply}
                          user={user}
                          owner={value.owner?._id}
                          id={value._id}
                          onReply={replyHandler}
                        />
                      ))}
                  </div>
                </div>
              ))}
          </div>
        )}

        {show && replyingTo && (
          <p className="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span>
              Replying to <b className="text-slate-700">{replyingTo.user?.name}</b>
            </span>
            <button type="button" onClick={() => setReplyingTo(null)} className="font-semibold hover:underline">
              Cancel
            </button>
          </p>
        )}

        {show && (
          <form onSubmit={addCommentHandler} className="flex items-center gap-2 mt-3">
            <img src={user.profilePic?.url} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
            <div className="relative flex-1">
              <input
                type="text"
                autoFocus
                key={replyingTo?._id || "comment"}
                className="input py-2.5 pr-11 rounded-full"
                placeholder={replyingTo ? "Write a reply…" : "Add a comment…"}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
              />
              <button
                type="submit"
                aria-label="Post comment"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-brand-600 hover:bg-brand-700 text-white flex items-center justify-center transition-colors"
              >
                <IoSend className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}
      </div>
    </article>
  );
};

export default PostCard;

export const Comment = ({ value, user, owner, id, onReply }) => {
  const { deleteComment, likeComment } = PostData();

  const deleteCommentHandler = () => {
    deleteComment(id, value._id);
  };

  if (!value || !user) return null;

  const likes = value.likes || [];
  const isLike = likes.includes(user._id);

  return (
    <div className="group flex items-start justify-between gap-2 p-2 rounded-xl hover:bg-slate-50 transition-colors">
      <div className="flex items-start gap-2.5 min-w-0">
        <Link to={`/user/${value.user?._id}`} className="shrink-0">
          <img
            src={value.user?.profilePic?.url}
            className="w-7 h-7 rounded-full object-cover"
            alt=""
          />
        </Link>
        <div className="min-w-0">
          <p className="text-sm text-slate-700 leading-snug break-words">
            <Link to={`/user/${value.user?._id}`} className="font-bold text-slate-900 hover:underline mr-1.5">
              {value.user?.name}
            </Link>
            {value.comment}
          </p>
          <div className="mt-1 flex items-center gap-3 text-xs font-semibold text-slate-400">
            <button
              onClick={() => likeComment(id, value._id, isLike)}
              aria-label={isLike ? "Unlike comment" : "Like comment"}
              aria-pressed={isLike}
              className={`flex items-center gap-1 ${isLike ? "text-rose-500" : "hover:text-rose-500"}`}
            >
              {isLike ? <IoHeartSharp /> : <IoHeartOutline />}
              {likes.length > 0 && likes.length}
            </button>
            <button onClick={() => onReply(value)} className="hover:text-slate-700">
              Reply
            </button>
          </div>
        </div>
      </div>

      {(owner === user._id || value.user?._id === user._id) && (
        <button
          onClick={deleteCommentHandler}
          aria-label="Delete comment"
          className="text-slate-300 hover:text-rose-500 p-1 rounded-lg md:opacity-0 group-hover:opacity-100 transition-all shrink-0"
        >
          <MdDelete className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
