import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

const TrendingTags = () => {
  const [tags, setTags] = useState([]);

  useEffect(() => {
    axios
      .get("/api/post/trending")
      .then(({ data }) => setTags(data))
      .catch((error) => console.log(error));
  }, []);

  if (!tags.length) return null;

  return (
    <div className="card p-5">
      <h3 className="text-sm font-bold text-slate-900 mb-3">Trending this week</h3>
      <ul className="flex flex-col gap-2.5">
        {tags.map(({ tag, count }) => (
          <li key={tag}>
            <Link to={`/tag/${encodeURIComponent(tag)}`} className="flex justify-between gap-3 text-sm group">
              <span className="font-semibold text-slate-800 truncate group-hover:text-brand-600 transition-colors">
                #{tag}
              </span>
              <span className="text-xs text-slate-400 shrink-0">
                {count} {count === 1 ? "post" : "posts"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default TrendingTags;
