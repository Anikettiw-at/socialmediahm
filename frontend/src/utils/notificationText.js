export const notificationText = ({ type, text, post }) => {
  const item = post?.type === "reel" ? "reel" : "post";

  switch (type) {
    case "follow":
      return "started following you";
    case "like":
      return `liked your ${item}`;
    case "comment":
      return `commented on your ${item}: "${text}"`;
    case "group":
      return `added you to the group "${text}"`;
    default:
      return "";
  }
};
