// Group messages me sender poora user object hota hai, one-to-one me sirf id
export const senderId = (sender) => sender?._id || sender;

// Kisi insaan ke saath one-to-one chat; groups ko ignore karta hai
export const findDirectChat = (chats, userId) =>
  chats.find((chat) => !chat.isGroup && chat.users?.[0]?._id === userId);

export const chatName = (chat) => (chat.isGroup ? chat.name : chat.users?.[0]?.name);

// Group ke liye wahi base URL jisse messages, naam aur members sab chalte hain
export const groupUrl = (chat) => `/api/messages/group/${chat._id}`;
