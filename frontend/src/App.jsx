import React, { Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { UserData } from "./context/UserContext";
import NavigationBar from "./components/NavigationBar";
import NotFound from "./components/NotFound";
import { Loading } from "./components/Loading";

import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";
import Login from "./pages/Login";

// Home aur Login turant chahiye; baaki pages khulne pe download hote hain
const Register = lazy(() => import("./pages/Register"));
const Account = lazy(() => import("./pages/Account"));
const Reels = lazy(() => import("./pages/Reels"));
const UserAccount = lazy(() => import("./pages/UserAccount"));
const Search = lazy(() => import("./pages/Search"));
const ChatPage = lazy(() => import("./pages/ChatPage"));
const Notifications = lazy(() => import("./pages/Notifications"));
const fromPostList = (name) =>
  lazy(() => import("./pages/PostList").then((module) => ({ default: module[name] })));
const SavedPage = fromPostList("SavedPage");
const TagPage = fromPostList("TagPage");
const PostPage = fromPostList("PostPage");

const App = () => {
  const { loading, isAuth, user } = UserData();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loading />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-800">
        {isAuth && <NavigationBar />}

        {/* Sidebar on desktop, bottom tab bar on mobile -> offset content accordingly */}
        <main className={isAuth ? "md:pl-20 lg:pl-64 pb-20 md:pb-0" : ""}>
          <ErrorBoundary>
          <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={isAuth ? <Home /> : <Login />} />
            <Route path="/reels" element={isAuth ? <Reels /> : <Login />} />
            <Route
              path="/account"
              element={isAuth ? <Account user={user} /> : <Login />}
            />
            <Route
              path="/user/:id"
              element={isAuth ? <UserAccount user={user} /> : <Login />}
            />
            <Route path="/login" element={!isAuth ? <Login /> : <Home />} />
            <Route
              path="/register"
              element={!isAuth ? <Register /> : <Home />}
            />
            <Route path="/search" element={isAuth ? <Search /> : <Login />} />
            <Route
              path="/chat"
              element={isAuth ? <ChatPage user={user} /> : <Login />}
            />
            <Route
              path="/notifications"
              element={isAuth ? <Notifications /> : <Login />}
            />
            <Route path="/saved" element={isAuth ? <SavedPage /> : <Login />} />
            <Route path="/tag/:tag" element={isAuth ? <TagPage /> : <Login />} />
            <Route path="/post/:id" element={isAuth ? <PostPage /> : <Login />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </BrowserRouter>
  );
};

export default App;
