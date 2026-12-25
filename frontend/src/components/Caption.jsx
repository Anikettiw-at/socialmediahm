import React from "react";
import { Link } from "react-router-dom";

// Backend (utils/hashtags.js) ke saath same pattern
const HASHTAG = /(#[\p{L}\p{N}\p{M}_]{1,50})/gu;

// split() capture group bhi list me rakhta hai, isliye har doosra hissa hashtag hota hai
const Caption = ({ text }) => (
  <p className="text-[15px] text-slate-700 leading-relaxed whitespace-pre-line break-words">
    {text.split(HASHTAG).map((part, i) =>
      i % 2 ? (
        <Link
          key={i}
          to={`/tag/${encodeURIComponent(part.slice(1).toLowerCase())}`}
          className="font-semibold text-brand-600 hover:underline"
        >
          {part}
        </Link>
      ) : (
        part
      )
    )}
  </p>
);

export default Caption;
