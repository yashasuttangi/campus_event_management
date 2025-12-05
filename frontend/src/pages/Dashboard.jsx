import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { eventAPI, clubAPI, userAPI } from '../services/api';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user } = useAuth();
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [stats, setStats] = useState(null);
  const [recentActivity, setRecentActivity] = useState([]);
  const [userClubs, setUserClubs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
  try {
    setLoading(true);
    
    const [eventsRes, statsRes, activityRes, clubsRes] = await Promise.all([
      eventAPI.getUpcoming(),
      userAPI.getStats(),
      userAPI.getActivity(),
      userAPI.getClubs()
    ]);

    // Get user's club IDs
    const userClubIds = clubsRes.data.map(club => club.club_id);
    setUserClubs(clubsRes.data);

    // Filter events to only show from clubs user is a member of
    const relevantEvents = eventsRes.data.filter(event => {
      const belongs = userClubIds.includes(event.club_id);
      return belongs;
    });

    setUpcomingEvents(relevantEvents.slice(0, 3));
    setStats(statsRes.data);
    setRecentActivity(activityRes.data.slice(0, 5));
  } catch (error) {
    console.error('Error fetching dashboard data:', error);
  } finally {
    setLoading(false);
  }
};

  const formatActivityMessage = (activity) => {
    const { activity_name, details } = activity;
    
    // Format the activity name
    const formattedName = activity_name.replace(/_/g, ' ').toLowerCase()
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
    
    // Clean up details to be more readable
    if (!details) return formattedName;
    
    let cleanDetails = details;
    
    cleanDetails = cleanDetails.replace(/event:\s*\d+/gi, 'Event');
    cleanDetails = cleanDetails.replace(/event ID:\s*\d+/gi, 'Event');

    cleanDetails = cleanDetails.replace(/club ID:\s*\d+/gi, 'Club');
    cleanDetails = cleanDetails.replace(/club:\s*\d+/gi, 'Club');

    if (cleanDetails.includes('Created club:') || cleanDetails.includes('Created event:')) {
      return cleanDetails;
    }
    
    return cleanDetails;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-lg shadow-lg p-6 mb-6 text-white">
        <h1 className="text-3xl font-bold mb-2">
          Welcome back, {user?.first_name || user?.firstName}! 👋
        </h1>
        <p className="text-indigo-100">
          {userClubs.length > 0 
            ? `You're a member of ${userClubs.length} club${userClubs.length > 1 ? 's' : ''}`
            : 'Join clubs to see events and connect with others'}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-indigo-100 text-indigo-600">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">My Clubs</p>
              <p className="text-3xl font-bold text-gray-900">{stats?.clubCount || 0}</p>
            </div>
          </div>
          <Link to="/clubs" className="mt-4 text-sm text-indigo-600 hover:text-indigo-700 font-medium block">
            View all clubs →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">My Events</p>
              <p className="text-3xl font-bold text-gray-900">{stats?.eventCount || 0}</p>
            </div>
          </div>
          <Link to="/events" className="mt-4 text-sm text-green-600 hover:text-green-700 font-medium block">
            View all events →
          </Link>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Feedback Given</p>
              <p className="text-3xl font-bold text-gray-900">{stats?.feedbackCount || 0}</p>
            </div>
          </div>
          <Link to="/profile" className="mt-4 text-sm text-yellow-600 hover:text-yellow-700 font-medium block">
            View profile →
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Events */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Upcoming Events</h2>
          {upcomingEvents.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No upcoming events</p>
          ) : (
            <div className="space-y-4">
              {upcomingEvents.map((event) => (
                <div key={event.event_id} className="border-l-4 border-indigo-500 pl-4 py-2">
                  <h3 className="font-semibold text-gray-900">{event.title}</h3>
                  <p className="text-sm text-indigo-600">{event.club_name}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    📅 {new Date(event.start_date).toLocaleDateString()} • 
                    👥 {event.registration_count} registered
                  </p>
                </div>
              ))}
            </div>
          )}
          <Link to="/events" className="mt-4 text-sm text-indigo-600 hover:text-indigo-700 font-medium block text-center">
            View all events →
          </Link>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Activity</h2>
          {recentActivity.length === 0 ? (
            <p className="text-gray-500 text-center py-8">No recent activity</p>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((activity) => (
                <div key={activity.activity_id} className="flex items-start gap-3">
                  <div className="mt-1">
                    <div className="w-2 h-2 bg-indigo-600 rounded-full"></div>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900">
                      {activity.details || activity.activity_name.replace(/_/g, ' ').split(' ').map(w => 
                        w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
                      ).join(' ')}
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(activity.activity_time).toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          <Link to="/profile" className="mt-4 text-sm text-indigo-600 hover:text-indigo-700 font-medium block text-center">
            View all activity →
          </Link>
        </div>
      </div>

      {/* Role-specific Quick Actions */}
      <div className="mt-6 bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Link 
            to="/events" 
            className="p-4 border-2 border-dashed border-indigo-300 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-colors"
          >
            <div className="text-center">
              <svg className="w-10 h-10 text-indigo-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="font-semibold text-gray-900">Browse Events</p>
              <p className="text-xs text-gray-600 mt-1">Find and register for events</p>
            </div>
          </Link>

          <Link 
            to="/clubs" 
            className="p-4 border-2 border-dashed border-green-300 rounded-lg hover:border-green-500 hover:bg-green-50 transition-colors"
          >
            <div className="text-center">
              <svg className="w-10 h-10 text-green-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              <p className="font-semibold text-gray-900">Join Clubs</p>
              <p className="text-xs text-gray-600 mt-1">Explore and join clubs</p>
            </div>
          </Link>

          <Link 
            to="/profile" 
            className="p-4 border-2 border-dashed border-purple-300 rounded-lg hover:border-purple-500 hover:bg-purple-50 transition-colors"
          >
            <div className="text-center">
              <svg className="w-10 h-10 text-purple-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <p className="font-semibold text-gray-900">My Profile</p>
              <p className="text-xs text-gray-600 mt-1">View your activity</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}