import { useState, useEffect } from 'react';
import { clubAPI, userAPI } from '../services/api';  // Add userAPI here
import { useAuth } from '../context/AuthContext';

export default function Clubs() {
  const { user } = useAuth();
  const [clubs, setClubs] = useState([]);
  const [userClubs, setUserClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedClub, setSelectedClub] = useState(null);

  useEffect(() => {
    fetchClubs();
    if (user) {
      fetchUserClubs();
    }
  }, []);

  const fetchClubs = async () => {
    try {
      setLoading(true);
      const response = await clubAPI.getAll();
      setClubs(response.data);
    } catch (error) {
      console.error('Error fetching clubs:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserClubs = async () => {
    try {
      const response = await userAPI.getClubs();
      setUserClubs(response.data);
      console.log('User clubs:', response.data);
    } catch (error) {
      console.error('Error fetching user clubs:', error);
    }
  };

  const isUserMember = (clubId) => {
    return userClubs.some(club => club.club_id === clubId);
  };

  const handleJoin = async (clubId) => {
    try {
      await clubAPI.join(clubId);
      alert('Successfully joined the club!');
      fetchClubs();
      fetchUserClubs();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to join club');
    }
  };

  const handleLeave = async (clubId) => {
    if (!window.confirm('Are you sure you want to leave this club?')) return;
    
    try {
      await clubAPI.leave(clubId);
      alert('Successfully left the club');
      fetchClubs();
      fetchUserClubs();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to leave club');
    }
  };

  const handleDelete = async (clubId) => {
    if (!window.confirm('Are you sure you want to delete this club?')) return;
    
    try {
      await clubAPI.delete(clubId);
      alert('Club deleted successfully');
      fetchClubs();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to delete club');
    }
  };

  const viewMembers = async (clubId) => {
    try {
      const response = await clubAPI.getMembers(clubId);
      setSelectedClub({ id: clubId, members: response.data });
    } catch (error) {
      alert('Failed to fetch members');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading clubs...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Clubs</h1>
        
        {user?.role_name === 'admin' && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Create Club
          </button>
        )}
      </div>

      {clubs.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p className="text-gray-500">No clubs found</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {clubs.map((club) => {
            console.log('Club:', club.club_name, 'User role:', user?.role_name, 'Is member:', isUserMember(club.club_id));
            
            return (
              <div key={club.club_id} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                <div className="p-6">
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{club.club_name}</h3>
                  <p className="text-gray-600 text-sm mb-4">{club.description}</p>
                  
                  <div className="space-y-2 text-sm text-gray-500 mb-4">
                    {club.club_lead_name && (
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        Lead: {club.club_lead_name}
                      </div>
                    )}
                    
                    {club.member_count !== undefined && (
                      <div className="flex items-center">
                        <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                        </svg>
                        {club.member_count} members
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => viewMembers(club.club_id)}
                      className="w-full px-3 py-2 bg-gray-100 text-gray-700 text-sm rounded hover:bg-gray-200"
                    >
                      View Members
                    </button>
                    
                    {user?.role_name === 'student' && (
                      isUserMember(club.club_id) ? (
                        <button
                          onClick={() => handleLeave(club.club_id)}
                          className="w-full px-3 py-2 bg-red-500 text-white text-sm rounded hover:bg-red-600 font-medium"
                        >
                          Leave Club
                        </button>
                      ) : (
                        <button
                          onClick={() => handleJoin(club.club_id)}
                          className="w-full px-3 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 font-medium"
                        >
                          Join Club
                        </button>
                      )
                    )}
                    
                    {user?.role_name === 'admin' && (
                      <button
                        onClick={() => handleDelete(club.club_id)}
                        className="w-full px-3 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                      >
                        Delete Club
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showCreateModal && (
        <CreateClubModal
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchClubs();
          }}
        />
      )}

      {selectedClub && (
        <MembersModal
          members={selectedClub.members}
          onClose={() => setSelectedClub(null)}
        />
      )}
    </div>
  );
}

function CreateClubModal({ onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    clubName: '',
    description: '',
    clubLeadId: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await clubAPI.create(formData);
      alert('Club created successfully!');
      onSuccess();
    } catch (error) {
      alert(error.response?.data?.error || 'Failed to create club');
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold mb-4">Create Club</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Club Name *
            </label>
            <input
              type="text"
              required
              value={formData.clubName}
              onChange={(e) => setFormData({ ...formData, clubName: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              rows="4"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Club Lead ID (Optional)
            </label>
            <input
              type="number"
              value={formData.clubLeadId}
              onChange={(e) => setFormData({ ...formData, clubLeadId: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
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
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function MembersModal({ members, onClose }) {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[80vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-2xl font-bold">Club Members</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        {members.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No members yet</p>
        ) : (
          <div className="space-y-3">
            {members.map((member) => (
              <div key={member.user_id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium">{member.first_name} {member.last_name}</p>
                  <p className="text-sm text-gray-500">{member.email}</p>
                  <p className="text-xs text-gray-400">
                    {member.role_name} • Joined {new Date(member.joined_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}