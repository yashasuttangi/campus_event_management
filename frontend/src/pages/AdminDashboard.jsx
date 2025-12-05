import { useState, useEffect } from 'react';
import { userAPI, clubAPI, eventAPI } from '../services/api';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [pendingEvents, setPendingEvents] = useState([]);
  const [stats, setStats] = useState({ totalUsers: 0, totalClubs: 0, pendingEvents: 0 });
  const [loading, setLoading] = useState(true);
  
  // Create Club Modal State
  const [showCreateClubModal, setShowCreateClubModal] = useState(false);
  const [newClub, setNewClub] = useState({ clubName: '', description: '', clubLeadId: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [formErrors, setFormErrors] = useState({});

  useEffect(() => {
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    try {
      setLoading(true);
      const [usersRes, clubsRes, eventsRes] = await Promise.all([
        userAPI.getAllUsers(),
        clubAPI.getAll(),
        eventAPI.getAll({ status: 'Pending' })
      ]);

      setUsers(usersRes.data);
      setClubs(clubsRes.data);
      setPendingEvents(eventsRes.data);

      setStats({
        totalUsers: usersRes.data.length,
        totalClubs: clubsRes.data.length,
        pendingEvents: eventsRes.data.length
      });
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateClub = async (e) => {
    e.preventDefault();
    
    // Reset errors
    setFormErrors({});
    
    // Validation
    const errors = {};
    
    if (!newClub.clubName.trim()) {
      errors.clubName = 'Club name is required';
    }
    
    if (!newClub.clubLeadId) {
      errors.clubLeadId = 'Club lead is required';
    }
    
    // Check for duplicate club name (case-insensitive)
    const duplicateClub = clubs.find(
      club => club.club_name.toLowerCase() === newClub.clubName.trim().toLowerCase()
    );
    
    if (duplicateClub) {
      errors.clubName = 'A club with this name already exists';
    }
    
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    
    try {
      await clubAPI.create(newClub);
      alert('Club created successfully!');
      setShowCreateClubModal(false);
      setNewClub({ clubName: '', description: '', clubLeadId: '' });
      setSearchQuery('');
      setFormErrors({});
      fetchAdminData();
    } catch (error) {
      if (error.response?.data?.error?.includes('already exists')) {
        setFormErrors({ clubName: 'A club with this name already exists' });
      } else {
        alert(error.response?.data?.error || 'Failed to create club');
      }
    }
  };

  const handleApproveEvent = async (eventId) => {
    try {
      await eventAPI.approve(eventId);
      alert('Event approved successfully!');
      fetchAdminData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to approve event');
    }
  };

  const handleRejectEvent = async (eventId) => {
    try {
      await eventAPI.reject(eventId);
      alert('Event rejected');
      fetchAdminData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to reject event');
    }
  };

  const handleDeleteClub = async (clubId) => {
    if (!window.confirm('Are you sure you want to delete this club? This will also delete all associated events.')) return;
    
    try {
      await clubAPI.delete(clubId);
      alert('Club deleted successfully');
      fetchAdminData();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to delete club');
    }
  };

  // Filter users for club lead selection (exclude admins and current club leads if needed)
  const filteredUsers = users
    .filter(user => {
      // Filter out admins
      if (user.role_name === 'admin') return false;
      
      // Search filter
      const searchTerm = searchQuery.toLowerCase();
      const fullName = `${user.first_name} ${user.last_name}`.toLowerCase();
      const email = user.email.toLowerCase();
      
      return fullName.includes(searchTerm) || email.includes(searchTerm);
    });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading admin dashboard...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-600 mt-2">Manage users, clubs, and events</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-blue-100 text-blue-600">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Users</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalUsers}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-green-100 text-green-600">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Clubs</p>
              <p className="text-3xl font-bold text-gray-900">{stats.totalClubs}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center">
            <div className="p-3 rounded-full bg-yellow-100 text-yellow-600">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Pending Events</p>
              <p className="text-3xl font-bold text-gray-900">{stats.pendingEvents}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-md mb-6">
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'overview'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Overview
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'users'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Users
            </button>
            <button
              onClick={() => setActiveTab('clubs')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'clubs'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Clubs
            </button>
            <button
              onClick={() => setActiveTab('events')}
              className={`px-6 py-3 font-medium ${
                activeTab === 'events'
                  ? 'text-indigo-600 border-b-2 border-indigo-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Pending Events ({pendingEvents.length})
            </button>
          </div>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <h3 className="text-xl font-bold text-gray-900">Quick Actions</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  onClick={() => setShowCreateClubModal(true)}
                  className="p-6 border-2 border-dashed border-indigo-300 rounded-lg hover:border-indigo-500 hover:bg-indigo-50 transition-colors"
                >
                  <div className="text-center">
                    <svg className="w-12 h-12 text-indigo-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                    </svg>
                    <p className="font-semibold text-gray-900">Create New Club</p>
                    <p className="text-sm text-gray-600">Add a new club and assign a leader</p>
                  </div>
                </button>

                <button
                  onClick={() => setActiveTab('events')}
                  className="p-6 border-2 border-dashed border-yellow-300 rounded-lg hover:border-yellow-500 hover:bg-yellow-50 transition-colors"
                >
                  <div className="text-center">
                    <svg className="w-12 h-12 text-yellow-600 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                    <p className="font-semibold text-gray-900">Review Pending Events</p>
                    <p className="text-sm text-gray-600">{pendingEvents.length} events waiting for approval</p>
                  </div>
                </button>
              </div>

              {/* Recent Activity */}
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Events Pending Approval</h3>
                {pendingEvents.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No pending events</p>
                ) : (
                  <div className="space-y-3">
                    {pendingEvents.slice(0, 3).map((event) => (
                      <div key={event.event_id} className="border rounded-lg p-4 flex justify-between items-center">
                        <div>
                          <h4 className="font-semibold">{event.title}</h4>
                          <p className="text-sm text-gray-600">{event.club_name}</p>
                          <p className="text-xs text-gray-500">{new Date(event.start_date).toLocaleDateString()}</p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleApproveEvent(event.event_id)}
                            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
                          >
                            Approve
                          </button>
                          <button
                            onClick={() => handleRejectEvent(event.event_id)}
                            className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700"
                          >
                            Reject
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">All Users</h3>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Role</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {users.map((user) => (
                      <tr key={user.user_id}>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="font-medium text-gray-900">
                            {user.first_name} {user.last_name}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {user.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            user.role_name === 'admin' ? 'bg-purple-100 text-purple-800' :
                            user.role_name === 'club_lead' ? 'bg-blue-100 text-blue-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {user.role_name}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {new Date(user.created_at).toLocaleDateString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Clubs Tab */}
          {activeTab === 'clubs' && (
            <div>
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-xl font-bold text-gray-900">All Clubs</h3>
                <button
                  onClick={() => setShowCreateClubModal(true)}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Create New Club
                </button>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {clubs.map((club) => (
                  <div key={club.club_id} className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-semibold text-lg">{club.club_name}</h4>
                        <p className="text-sm text-gray-600 mt-1">{club.description}</p>
                        {club.club_lead_name && (
                          <p className="text-xs text-gray-500 mt-2">Lead: {club.club_lead_name}</p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          Members: {club.member_count || 0}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDeleteClub(club.club_id)}
                        className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Pending Events Tab */}
          {activeTab === 'events' && (
            <div>
              <h3 className="text-xl font-bold text-gray-900 mb-4">Pending Event Approvals</h3>
              {pendingEvents.length === 0 ? (
                <p className="text-gray-500 text-center py-8">No pending events</p>
              ) : (
                <div className="space-y-4">
                  {pendingEvents.map((event) => (
                    <div key={event.event_id} className="border rounded-lg p-6">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-semibold text-xl">{event.title}</h4>
                          <p className="text-indigo-600 text-sm mt-1">{event.club_name}</p>
                          <p className="text-gray-600 mt-2">{event.description}</p>
                          <div className="flex gap-4 mt-3 text-sm text-gray-500">
                            <span>📅 {new Date(event.start_date).toLocaleString()}</span>
                            {event.location && <span>📍 {event.location}</span>}
                          </div>
                          <p className="text-xs text-gray-400 mt-2">Created by: {event.created_by_name}</p>
                        </div>
                        <div className="flex gap-2 ml-4">
                          <button
                            onClick={() => handleApproveEvent(event.event_id)}
                            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                          >
                            ✓ Approve
                          </button>
                          <button
                            onClick={() => handleRejectEvent(event.event_id)}
                            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
                          >
                            ✗ Reject
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Create Club Modal */}
      {showCreateClubModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-4">Create New Club</h2>
            
            <form onSubmit={handleCreateClub} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Club Name *
                </label>
                <input
                  type="text"
                  required
                  value={newClub.clubName}
                  onChange={(e) => setNewClub({ ...newClub, clubName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g., Computer Science Club"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={newClub.description}
                  onChange={(e) => setNewClub({ ...newClub, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  rows="3"
                  placeholder="Brief description of the club..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Club Lead (User ID)
                </label>
                <select
                  value={newClub.clubLeadId}
                  onChange={(e) => setNewClub({ ...newClub, clubLeadId: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select a user</option>
                  {users.filter(u => u.role_name !== 'admin').map((user) => (
                    <option key={user.user_id} value={user.user_id}>
                      {user.first_name} {user.last_name} ({user.email})
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  This user will become a club lead
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
                >
                  Create Club
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateClubModal(false);
                    setNewClub({ clubName: '', description: '', clubLeadId: '' });
                  }}
                  className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}