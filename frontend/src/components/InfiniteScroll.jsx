import React, { useEffect, useRef } from "react";

// Ye element screen ke paas aate hi onReachEnd call hota hai (scroll event listener se halka)
const InfiniteScroll = ({ onReachEnd, children }) => {
  const ref = useRef(null);
  const callback = useRef(onReachEnd);
  callback.current = onReachEnd;

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && callback.current(),
      { rootMargin: "600px" }
    );
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return <div ref={ref}>{children}</div>;
};

export default InfiniteScroll;
