import axios from "axios";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { UserData } from "./UserContext";

const PostContext = createContext();

const PAGE_SIZE = 10;
const emptyFeed = { items: [], cursor: null };
const emptyPage = { url: null, items: [], cursor: null, loading: true, error: null };
const emptyProfile = { userId: null, posts: [], reels: [] };

const showError = (error, fallback = "Something went wrong") =>
  toast.error(error.response?.data?.message || fallback);

const getPage = async (type, cursor, scope) => {
  const { data } = await axios.get("/api/post/feed", {
    params: { type, scope, limit: PAGE_SIZE, ...(cursor && { cursor }) },
  });
  return data;
};

export const PostContextProvider = ({ children }) => {
  const { user, setUser } = UserData();
  const [feeds, setFeeds] = useState({ post: emptyFeed, reel: emptyFeed });
  // Jis user ki profile khuli hai uske posts; feed paginated hai isliye usme sab nahi hote
  const [profile, setProfile] = useState(emptyProfile);
  // Saved, hashtag aur single post pages ki list
  const [page, setPage] = useState(emptyPage);
  // Home feed: "all" ya "following"
  const [scope, setScope] = useState("all");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [addLoading, setAddLoading] = useState(false);

  const loadingMoreRef = useRef(false);
  const pendingLikes = useRef(new Set());
  const pendingSaves = useRef(new Set());
  const profileRequest = useRef(null);
  const feedRequest = useRef(0);

  // Ek hi post feed aur profile dono me ho sakti hai, isliye har jagah update karo
  const mapLists = (mapList) => {
    setFeeds((prev) => ({
      post: { ...prev.post, items: mapList(prev.post.items) },
      reel: { ...prev.reel, items: mapList(prev.reel.items) },
    }));
    setProfile((prev) => ({ ...prev, posts: mapList(prev.posts), reels: mapList(prev.reels) }));
    setPage((prev) => ({ ...prev, items: mapList(prev.items) }));
  };

  const updatePost = (id, update) =>
    mapLists((list) => list.map((post) => (post._id === id ? { ...post, ...update(post) } : post)));

  const fetchPosts = useCallback(async () => {
    // Tab jaldi badla ho toh purane tab ka late response ignore karo
    const request = ++feedRequest.current;
    try {
      const [post, reel] = await Promise.all([getPage("post", null, scope), getPage("reel")]);
      if (request !== feedRequest.current) return;
      setFeeds({
        post: { items: post.posts, cursor: post.nextCursor },
        reel: { items: reel.posts, cursor: reel.nextCursor },
      });
    } catch (error) {
      console.log(error);
    } finally {
      if (request === feedRequest.current) setLoading(false);
    }
  }, [scope]);

  const changeScope = (next) => {
    if (next === scope) return;
    setLoading(true);
    setScope(next);
  };

  const openPage = useCallback(async (url) => {
    setPage({ ...emptyPage, url });
    const update = (result) =>
      setPage((prev) => (prev.url === url ? { ...emptyPage, url, loading: false, ...result } : prev));
    try {
      const { data } = await axios.get(url);
      // Single post ka endpoint list nahi, ek post deta hai
      update(data.posts ? { items: data.posts, cursor: data.nextCursor } : { items: [data] });
    } catch (error) {
      const status = error.response?.status;
      if (status !== 404 && status !== 400) update({ error: "Could not load this page. Try again." });
      else update({});
    }
  }, []);

  const loadMorePage = async () => {
    const { url, cursor } = page;
    if (!cursor || loadingMoreRef.current) return;

    loadingMoreRef.current = true;
    try {
      const { data } = await axios.get(url, { params: { cursor } });
      setPage((prev) =>
        prev.url === url && prev.cursor === cursor
          ? { ...prev, items: [...prev.items, ...data.posts], cursor: data.nextCursor }
          : prev
      );
    } catch (error) {
      showError(error, "Could not load more posts");
    } finally {
      loadingMoreRef.current = false;
    }
  };

  const loadMore = async (type) => {
    const { cursor } = feeds[type];
    if (!cursor || loadingMoreRef.current) return;

    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const data = await getPage(type, cursor, type === "post" ? scope : undefined);
      setFeeds((prev) => {
        // Beech me feed refresh ho gaya ho toh ye purana page mat jodo
        if (prev[type].cursor !== cursor) return prev;
        return {
          ...prev,
          [type]: { items: [...prev[type].items, ...data.posts], cursor: data.nextCursor },
        };
      });
    } catch (error) {
      showError(error, "Could not load more posts");
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  };

  const fetchUserPosts = useCallback(async (userId) => {
    profileRequest.current = userId;
    setProfile((prev) => (prev.userId === userId ? prev : { ...emptyProfile, userId }));
    try {
      const { data } = await axios.get("/api/post/user/" + userId);
      // Jaldi se doosri profile khol di ho toh purana response ignore karo
      if (profileRequest.current === userId) setProfile({ userId, ...data });
    } catch (error) {
      console.log(error);
    }
  }, []);

  async function addPost(formdata, setFile, setCaption, setFilePrev, type) {
    setAddLoading(true);
    try {
      const { data } = await axios.post("/api/post/new?type=" + type, formdata);

      toast.success(data.message);
      setFeeds((prev) => ({
        ...prev,
        [type]: { ...prev[type], items: [data.post, ...prev[type].items] },
      }));
      setFile("");
      setFilePrev("");
      setCaption("");
    } catch (error) {
      showError(error);
    } finally {
      setAddLoading(false);
    }
  }

  // Optimistic update: UI turant badalta hai, request fail ho toh wapas purani state
  async function likePost(id, isLiked) {
    if (pendingLikes.current.has(id)) return;
    pendingLikes.current.add(id);

    const setLiked = (liked) =>
      updatePost(id, (post) => {
        const others = post.likes.filter((userId) => userId !== user._id);
        return { likes: liked ? [...others, user._id] : others };
      });

    setLiked(!isLiked);
    try {
      const { data } = await axios.post("/api/post/like/" + id);
      setLiked(data.liked);
    } catch (error) {
      setLiked(isLiked);
      showError(error, "Error liking post");
    } finally {
      pendingLikes.current.delete(id);
    }
  }

  async function savePost(id) {
    if (pendingSaves.current.has(id)) return;
    pendingSaves.current.add(id);

    const wasSaved = Boolean(user.savedPosts?.includes(id));
    const setSaved = (saved) =>
      setUser((prev) => {
        const others = (prev.savedPosts || []).filter((postId) => postId !== id);
        return { ...prev, savedPosts: saved ? [...others, id] : others };
      });

    setSaved(!wasSaved);
    try {
      const { data } = await axios.post("/api/post/save/" + id);
      setSaved(data.saved);
      toast.success(data.message);
    } catch (error) {
      setSaved(wasSaved);
      showError(error, "Error saving post");
    } finally {
      pendingSaves.current.delete(id);
    }
  }

  async function addComment(id, comment, setComment, setShow, replyTo) {
    try {
      const { data } = await axios.post("/api/post/comment/" + id, { comment, replyTo });
      updatePost(id, () => ({ comments: data.comments }));
      setComment("");
      setShow(false);
    } catch (error) {
      showError(error, "Error adding comment");
    }
  }

  async function likeComment(id, commentId, isLiked) {
    if (pendingLikes.current.has(commentId)) return;
    pendingLikes.current.add(commentId);

    const setLiked = (liked) =>
      updatePost(id, (post) => ({
        comments: post.comments.map((c) => {
          if (c._id !== commentId) return c;
          const others = (c.likes || []).filter((userId) => userId !== user._id);
          return { ...c, likes: liked ? [...others, user._id] : others };
        }),
      }));

    setLiked(!isLiked);
    try {
      const { data } = await axios.post(`/api/post/comment/${id}/like/${commentId}`);
      setLiked(data.liked);
    } catch (error) {
      setLiked(isLiked);
      showError(error, "Error liking comment");
    } finally {
      pendingLikes.current.delete(commentId);
    }
  }

  async function deleteComment(id, commentId) {
    try {
      const { data } = await axios.delete(`/api/post/comment/${id}?commentId=${commentId}`);
      toast.success(data.message);
      updatePost(id, (post) => ({ comments: post.comments.filter((c) => c._id !== commentId && c.replyTo !== commentId) }));
    } catch (error) {
      showError(error, "Error deleting comment");
    }
  }

  async function editCaption(id, caption) {
    try {
      const { data } = await axios.put("/api/post/" + id, { caption });
      toast.success(data.message);
      updatePost(id, () => ({ caption }));
      return true;
    } catch (error) {
      showError(error);
      return false;
    }
  }

  async function deletePost(id) {
    try {
      const { data } = await axios.delete("/api/post/" + id);
      toast.success(data.message);
      mapLists((list) => list.filter((post) => post._id !== id));
    } catch (error) {
      showError(error, "Error deleting post");
    }
  }

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  return (
    <PostContext.Provider
      value={{
        posts: feeds.post.items,
        reels: feeds.reel.items,
        hasMore: { post: Boolean(feeds.post.cursor), reel: Boolean(feeds.reel.cursor) },
        loadMore,
        loadingMore,
        profile,
        fetchUserPosts,
        addPost,
        likePost,
        savePost,
        scope,
        changeScope,
        page,
        openPage,
        loadMorePage,
        addComment,
        likeComment,
        editCaption,
        loading,
        addLoading,
        fetchPosts,
        deletePost,
        deleteComment,
      }}
    >
      {children}
    </PostContext.Provider>
  );
};

export const PostData = () => useContext(PostContext);
