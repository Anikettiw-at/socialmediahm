<div align="center">

# 💬 SocialHM

**A full-stack MERN social media app: share posts and reels, follow friends, chat in real time and write captions with AI.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-socialmediahm.vercel.app-6326f2?style=for-the-badge&logo=vercel&logoColor=white)](https://socialmediahm.vercel.app/)

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-38BDF8?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=node.js&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?logo=mongodb&logoColor=white)
![Socket.io](https://img.shields.io/badge/Socket.io-realtime-010101?logo=socket.io&logoColor=white)
![Gemini](https://img.shields.io/badge/Google-Gemini%20AI-8E75B2?logo=googlegemini&logoColor=white)

</div>

---

## 🌐 Live demo

👉 **https://socialmediahm.vercel.app/**

Create an account (any email works) and start posting, following and chatting.

## 📸 Screenshots

> Screenshots were taken with demo users and sample content.

### Home feed
![Home feed with post composer, suggestions and active users](docs/screenshots/feed.png)

### Real-time chat
![Two-pane chat with online status](docs/screenshots/chat.png)

### Profile
![Profile page with cover, stats and posts](docs/screenshots/profile.png)

<table>
  <tr>
    <td width="50%"><b>Login</b><br><img src="docs/screenshots/login.png" alt="Login page"></td>
    <td width="50%"><b>Discover people</b><br><img src="docs/screenshots/search.png" alt="User search"></td>
  </tr>
</table>

### 🌙 Dark mode

![Home feed in dark mode](docs/screenshots/dark/feed.png)

<table>
  <tr>
    <td width="50%"><b>Chat</b><br><img src="docs/screenshots/dark/chat.png" alt="Chat in dark mode"></td>
    <td width="50%"><b>Login</b><br><img src="docs/screenshots/dark/login.png" alt="Login in dark mode"></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/dark/mobile-feed.png" alt="Mobile feed in dark mode" width="30%">
  &nbsp;
  <img src="docs/screenshots/dark/mobile-chat.png" alt="Mobile chat in dark mode" width="30%">
  &nbsp;
  <img src="docs/screenshots/dark/mobile-profile.png" alt="Mobile profile in dark mode" width="30%">
</p>

### 📱 Mobile

<p align="center">
  <img src="docs/screenshots/mobile-feed.png" alt="Mobile feed" width="30%">
  &nbsp;
  <img src="docs/screenshots/mobile-chat.png" alt="Mobile chat" width="30%">
  &nbsp;
  <img src="docs/screenshots/mobile-profile.png" alt="Mobile profile" width="30%">
</p>

## ✨ Features

| | Feature | Details |
|---|---|---|
| 🔐 | **Authentication** | Register with a profile photo, log in and log out. JWT stored in an HTTP-only cookie, passwords hashed with bcrypt |
| 📝 | **Posts** | Upload images with captions, edit captions, delete your own posts |
| 🎬 | **Reels** | Upload short videos and browse them one at a time |
| ❤️ | **Likes & comments** | Like or unlike posts (or double-tap the photo), see who liked them, add and delete comments, like a comment or reply to it |
| 👥 | **Follow system** | Follow or unfollow users and view follower and following lists |
| 💬 | **Real-time chat** | One-to-one messaging over Socket.io with timestamps and live online status |
| 👨‍👩‍👧 | **Group chats** | Create a group, rename it, add or remove members, or leave. Messages arrive live and show who sent them |
| 🔔 | **Real-time notifications** | Follows, likes, comments, replies and group invites arrive instantly, with an unread badge and full history |
| 👀 | **Typing & read receipts** | Live "Typing…" indicator, "Seen" status and unread counts in one-to-one chats |
| ♾️ | **Infinite scroll** | Cursor-paginated feed that loads more posts as you scroll |
| #️⃣ | **Hashtags & trending** | Hashtags in captions are clickable, with a page per tag and a "Trending this week" list |
| 🔖 | **Saved posts** | Bookmark posts to a private list |
| 🧭 | **Following feed** | Switch the home feed between everyone and people you follow |
| 🔗 | **Share links** | Every post has its own page. Share it from your phone's share sheet or copy the link |
| 🟢 | **Online presence** | Green dot on avatars of users who are currently online |
| ✨ | **AI caption generator** | Enter a topic and Google Gemini writes a ready-to-post caption (rate-limited to 5 per minute per user) |
| 🔎 | **Discover people** | Search users by name and get "Suggested for you" recommendations |
| 👤 | **Profile management** | Change your profile photo, name, bio and password. A password change logs out your other devices |
| 📱 | **Responsive UI** | Sidebar navigation on desktop, bottom tab bar on mobile |
| 🌙 | **Dark mode** | Light and dark themes. Follows your system setting by default, and your choice is remembered |

## 🛠 Tech stack

**Frontend:** React 18, Vite, React Router v6, Tailwind CSS, Axios, Socket.io-client, react-hot-toast, react-icons, date-fns

**Backend:** Node.js, Express, MongoDB with Mongoose, Socket.io, JWT, bcrypt, Multer and DataURI, Cloudinary for media storage, Google Generative AI (Gemini)

**Testing:** Node.js test runner, Supertest and in-memory MongoDB, run on every push with GitHub Actions

**Deployment:** Vercel

## 📁 Project structure

```
Mern-Social-master/
├── backend/
│   ├── config/          # loads .env
│   ├── controllers/     # auth, user, post, message, group and notification logic
│   ├── database/        # MongoDB connection
│   ├── middlewares/     # isAuth (JWT), validation, uploads, rate limiter, error handler
│   ├── models/          # User, Post, Chat, Messages, Notification
│   ├── routes/          # /api/auth, /api/user, /api/post, /api/messages, /api/notifications, /api/ai
│   ├── socket/          # Socket.io server and online-users map
│   ├── tests/           # API and socket tests
│   ├── utils/           # token generation, CORS whitelist, notifications, helpers
│   ├── app.js           # Express app setup
│   └── index.js         # starts the server
├── frontend/
│   └── src/
│       ├── components/  # PostCard, AddPost, NavigationBar, modals, chat UI
│       ├── context/     # User, Post, Chat and Socket React contexts
│       └── pages/       # Home, Reels, Search, Chat, Account, UserAccount, Login, Register
├── vercel.json
└── package.json
```

## 🚀 Getting started

### Prerequisites

- Node.js 20.19 or later
- A MongoDB database (local or [MongoDB Atlas](https://www.mongodb.com/atlas))
- A [Cloudinary](https://cloudinary.com/) account
- A [Google Gemini API key](https://aistudio.google.com/app/apikey), needed for the AI caption feature

### 1. Clone the repo

```bash
git clone https://github.com/Anikettiw-at/socialmediahm.git
cd socialmediahm
```

### 2. Configure environment variables

Copy `.env.example` to `.env` in the project root and fill it in:

```env
PORT=7000
MONGO_URL=your_mongodb_connection_string
JWT_SEC=your_jwt_secret

Cloudinary_Cloud_Name=your_cloud_name
Cloudinary_Api=your_cloudinary_api_key
Cloudinary_Secret=your_cloudinary_api_secret

GEMINI_API_KEY=your_gemini_api_key

# Optional: extra allowed frontend origins (comma-separated)
CLIENT_URL=http://localhost:5173
# Optional: fatal, error, warn, info (default), debug or silent
LOG_LEVEL=info
```

For a deployed frontend, set `VITE_BACKEND_URL` to your backend URL. It defaults to `http://localhost:7000`.

### 3. Install dependencies

```bash
npm install
npm install --prefix frontend
```

### 4. Run in development

Start the backend on port 7000:

```bash
npm run dev
```

In a second terminal, start the frontend on port 5173:

```bash
npm run dev --prefix frontend
```

Then open http://localhost:5173.

### 5. Run the tests

```bash
npm test
```

The tests use an in-memory MongoDB, which is downloaded on the first run. To use your own database server instead, set `TEST_MONGO_URL`.

### 6. Production build

```bash
npm run build
```

### 7. Add hashtags to older posts (once)

Posts created before the hashtag feature are not on hashtag pages yet. This fills them in, using the database in your `.env`. It is safe to run more than once.

```bash
npm run backfill:tags
```

## 🩺 Running in production

- **Startup:** the server stops with a clear message if `MONGO_URL` or `JWT_SEC` is missing, and keeps retrying if the database is down.
- **Health check:** point your host at `/api/health`. It returns 503 until the database is connected.
- **Shutdown:** on `SIGTERM` the server finishes open requests, then closes sockets and the database.
- **Logs:** JSON logs with a request id, also sent as the `X-Request-Id` header and in 500 responses. Cookies are never logged.
- **Frontend routing:** `frontend/vercel.json` serves the app for every page URL, so shared links and refreshes work. It applies when the Vercel root directory is `frontend`.

## 🧠 Design decisions

- **Cursor pagination instead of `skip`:** the feed asks for posts older than the last `_id`, so later pages stay fast and new posts never cause duplicates.
- **Optimistic likes:** the UI updates immediately and rolls back if the request fails.
- **Atomic updates:** likes, follows and comments use `$addToSet`, `$pull` and `$push`, so simultaneous requests do not overwrite each other.
- **Unread counts in one aggregation:** this avoids running one query per conversation.
- **Revocable logins:** each JWT carries a version number. Changing the password raises it, so older tokens stop working without storing sessions.
- **Chat history in pages:** a chat opens with the newest 50 messages and loads older ones on request.
- **Smaller first load:** pages other than Home and Login are downloaded when first opened.
- **Known limit:** rate limits and the online-user list live in memory, so running several server instances would need Redis and the Socket.io Redis adapter.

## 📡 API overview

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register (multipart, includes profile photo) |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/logout` | Log out |
| GET | `/api/user/me` | Current user |
| GET | `/api/user/all?search=` | Search users |
| GET | `/api/user/suggestions` | People to follow |
| GET | `/api/user/:id` | User profile |
| PUT | `/api/user/:id` | Update name, bio or profile photo |
| POST | `/api/user/:id` | Change password |
| POST | `/api/user/follow/:id` | Follow or unfollow |
| GET | `/api/user/followdata/:id` | Followers and followings |
| POST | `/api/post/new?type=post\|reel` | Create a post or reel |
| GET | `/api/post/feed?type=post\|reel&scope=following&cursor=&limit=` | Paginated feed |
| GET | `/api/post/tag/:tag` | Posts with a hashtag |
| GET | `/api/post/trending` | Top hashtags of the last 7 days |
| GET | `/api/post/saved` | Your saved posts |
| POST | `/api/post/save/:id` | Save or unsave a post |
| GET | `/api/post/single/:id` | One post |
| GET | `/api/post/user/:id` | Posts and reels of one user |
| GET | `/api/post/:id` | Users who liked a post |
| PUT / DELETE | `/api/post/:id` | Edit caption or delete post |
| POST | `/api/post/like/:id` | Like or unlike |
| POST / DELETE | `/api/post/comment/:id` | Add a comment (send `replyTo` to reply) or delete one with its replies |
| POST | `/api/post/comment/:id/like/:commentId` | Like or unlike a comment |
| GET | `/api/messages/chats` | Your conversations |
| GET / POST | `/api/messages/:id`, `/api/messages` | Read (50 at a time, `?before=` for older) or send messages |
| PUT | `/api/messages/seen/:id` | Mark a user's messages as seen |
| POST | `/api/messages/group` | Create a group (name and member ids) |
| GET, POST, PUT | `/api/messages/group/:id` | Read messages, send a message, rename (admin) |
| POST | `/api/messages/group/:id/members` | Add a member (admin) |
| DELETE | `/api/messages/group/:id/members/:userId` | Remove a member (admin) or leave |
| GET | `/api/notifications?before=` | Notifications, 20 per page |
| PUT | `/api/notifications/read` | Mark all as read |
| GET | `/api/health` | Server and database health |
| POST | `/api/ai/generate-post` | Generate a caption with Gemini |

## 🔒 Security

- CORS whitelist for the API and the Socket.io connection
- Socket connections are authenticated
- HTTP-only JWT cookies
- Rate limiting on the whole API, with tighter limits on login, registration, posting, messages and AI
- Changing the password logs out every other device
- Emails and saved posts are only visible to their owner
- Request validation with Zod, which also blocks NoSQL operator injection
- Upload type and size limits
- Security headers with Helmet
- Internal error details are never sent to the client
- Regex-escaped user search to prevent ReDoS
- Atomic MongoDB updates for likes and follows

## 🤝 Contributing

Pull requests are welcome. For major changes, open an issue first to discuss what you'd like to change.

## 👨‍💻 Author

**Aniket Tiwari** · [GitHub @Anikettiw-at](https://github.com/Anikettiw-at)

If you like this project, consider giving it a ⭐!
