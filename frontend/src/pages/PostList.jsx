import React, { useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import InfiniteScroll from "../components/InfiniteScroll";
import PostCard from "../components/PostCard";
import PostSkeleton from "../components/PostSkeleton";
import { PostData } from "../context/PostContext";

const PostList = ({ url, title, subtitle, empty }) => {
  const { page, openPage, loadMorePage } = PostData();

  useEffect(() => {
    openPage(url);
  }, [url, openPage]);

  // Pehle render me page abhi pichle URL ka ho sakta hai
  const { items, cursor, loading, error } = page.url === url ? page : { items: [], loading: true };

  return (
    <div className="px-3 sm:px-4 py-5 sm:py-8">
      <div className="max-w-xl mx-auto flex flex-col gap-5">
        {title && (
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight break-words">{title}</h1>
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
        )}

        {loading ? (
          <PostSkeleton />
        ) : items.length > 0 ? (
          <>
            {items.map((post) => (
              <PostCard key={post._id} value={post} type={post.type} autoPlay={false} />
            ))}
            {cursor && (
              <InfiniteScroll key={items.length} onReachEnd={loadMorePage}>
                <PostSkeleton />
              </InfiniteScroll>
            )}
          </>
        ) : (
          <div className="card border-dashed py-16 px-6 text-center">
            <p className="text-sm font-semibold text-slate-700">{error || empty}</p>
            <Link to="/" className="inline-block mt-3 text-sm font-semibold text-brand-600 hover:underline">
              Back to home
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export const SavedPage = () => (
  <PostList
    url="/api/post/saved"
    title="Saved"
    subtitle="Only you can see what you save."
    empty="Nothing saved yet. Tap the bookmark on a post to keep it here."
  />
);

export const TagPage = () => {
  const { tag } = useParams();
  return (
    <PostList url={`/api/post/tag/${encodeURIComponent(tag)}`} title={`#${tag}`} empty="No posts with this hashtag yet" />
  );
};

export const PostPage = () => {
  const { id } = useParams();
  return <PostList url={`/api/post/single/${id}`} empty="This post is not available" />;
};
