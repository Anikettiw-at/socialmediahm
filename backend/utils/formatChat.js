// Client ko chat.users me sirf doosre log chahiye, khud nahi
export const formatChat = (chat, userId) => ({
  ...chat,
  users: chat.users.filter((user) => !user._id.equals(userId)),
});
