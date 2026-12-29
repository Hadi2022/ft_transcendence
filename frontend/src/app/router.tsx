import { createBrowserRouter, Navigate } from "react-router";
import HomePage from "../pages/home/HomePage";
import AuthLayout from "../layouts/AuthLayout";
import LoginPage from "../pages/auth/LoginPage";
import RegisterPage from "../pages/auth/RegisterPage";
import MainLayout from "../layouts/MainLayout";
import GuestRoute from "../components/GuestRoute";
import ProfilePage from "../pages/profile/ProfilePage";
import ProtectedRoute from "../components/ProtectedRoute";
import EditProfilePage from "../pages/settings/EditProfilePage";
import SettingsLayout from "../layouts/SettingsLayout";
import CreatePostPage from "../pages/posts/CreatePostPage";
import PostPage from "../pages/posts/PostPage";
import FeedPage from "../pages/feed/FeedPage";
import FollowListPage from "../pages/follows/FollowListPage";
import FriendsPage from "../pages/friends/FriendsPage";
import SearchPage from "../pages/search/SearchPage";
import AnalyticsPage from "../pages/analytics/AnalyticsPage";

export const router = createBrowserRouter([
    {
        element: <AuthLayout />,
        children: [{
            element: <GuestRoute />,
            children: [
                { path: "/login", element: <LoginPage /> },
                { path: "/register", element: <RegisterPage /> },
            ],
        }]
    },
    {
        path: "/",
        element: <MainLayout />,
        children: [
            { index: true, element: <HomePage /> },
            { path: "users/:username", element: <ProfilePage />},
            {
                element: <ProtectedRoute />,
                children: [
					{ path: "feed", element: <FeedPage /> },
                    { path: "search", element: <SearchPage /> },
                    { path: "analytics", element: <AnalyticsPage /> },
                    { path: "posts/new", element: <CreatePostPage /> },
                    { path: "posts/:id", element: <PostPage /> },
                    { path: "users/:username/followers", element: <FollowListPage type="followers" />},
                    { path: "users/:username/following", element: <FollowListPage type="following" />},
                    { path: "friends", element: <FriendsPage /> },
                    { path: "settings", element: <SettingsLayout />,
                        children: [
                            { index: true, element: <Navigate replace to="profile" /> },
                            {path: "profile", element: <EditProfilePage /> }
                        ]
                    }
                ]
            }
        ]
    }
])