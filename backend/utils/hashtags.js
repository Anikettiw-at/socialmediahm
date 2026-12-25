const MAX_TAGS = 30;

// Har bhasha ke letters allowed hain, sirf English nahi
export const extractTags = (caption = "") => {
  const found = caption.match(/#[\p{L}\p{N}\p{M}_]{1,50}/gu) || [];
  return [...new Set(found.map((tag) => tag.slice(1).toLowerCase()))].slice(0, MAX_TAGS);
};
