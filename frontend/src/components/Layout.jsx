import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState, useEffect } from "react";
import { notificationAPI } from "../services/api";

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const isActive = (path) => {
    return location.pathname === path;
  };

  const navLinkClass = (path) => {
    return `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
      isActive(path)
        ? "bg-indigo-700 text-white"
        : "text-indigo-100 hover:bg-indigo-700 hover:text-white"
    }`;
  };

  useEffect(() => {
    if (user?.role_name === "student") {
      fetchUnreadCount();
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    try {
      const response = await notificationAPI.getAll();
      const unread = response.data.filter((n) => !n.is_read).length;
      console.log("");
      setUnreadCount(unread);
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation */}
      <nav className="bg-indigo-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/dashboard" className="flex items-center">
                <svg
                  className="w-8 h-8 text-white mr-2"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
                <span className="text-white text-xl font-bold">
                  Campus Events
                </span>
              </Link>

              <div className="hidden md:ml-10 md:flex md:space-x-2">
                <Link to="/dashboard" className={navLinkClass("/dashboard")}>
                  Dashboard
                </Link>
                <Link to="/events" className={navLinkClass("/events")}>
                  Events
                </Link>
                <Link to="/clubs" className={navLinkClass("/clubs")}>
                  Clubs
                </Link>
                <Link to="/profile" className={navLinkClass("/profile")}>
                  Profile
                </Link>
                {user?.role === "admin" && (
                  <Link to="/admin" className={navLinkClass("/admin")}>
                    Admin
                  </Link>
                )}
                {user?.role_name === "student" && (
                  <Link
                    to="/notifications"
                    className={navLinkClass("/notifications")}
                  >
                    Notifications
                    {unreadCount > 0 && (
                      <span className="ml-1 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                )}
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-white text-sm">
                <span className="font-medium">
                  {user?.firstName || user?.first_name}{" "}
                  {user?.lastName || user?.last_name}
                </span>
                <span className="ml-2 px-2 py-1 bg-indigo-700 rounded text-xs">
                  {user?.role}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-white text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors text-sm font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <div className="md:hidden px-4 pb-3 space-y-1">
          <Link
            to="/dashboard"
            className={navLinkClass("/dashboard") + " block"}
          >
            Dashboard
          </Link>
          <Link to="/events" className={navLinkClass("/events") + " block"}>
            Events
          </Link>
          <Link to="/clubs" className={navLinkClass("/clubs") + " block"}>
            Clubs
          </Link>
          <Link to="/profile" className={navLinkClass("/profile") + " block"}>
            Profile
          </Link>
          {user?.role === "admin" && (
            <Link to="/admin" className={navLinkClass("/admin") + " block"}>
              Admin
            </Link>
          )}
          {user?.role_name === "student" && (
            <Link
              to="/notifications"
              className={navLinkClass("/notifications")}
            >
              Notifications
              {unreadCount > 0 && (
                <span className="ml-1 px-2 py-0.5 bg-red-500 text-white text-xs rounded-full">
                  {unreadCount}
                </span>
              )}
            </Link>
          )}
        </div>
      </nav>

      {/* Main Content */}
      <main className="min-h-[calc(100vh-4rem)]">{children}</main>
    </div>
  );
}
