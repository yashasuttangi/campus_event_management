import { useState, useEffect } from "react";
import { eventAPI, clubAPI, userAPI } from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Events() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [userClubs, setUserClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [selectedClub, setSelectedClub] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [userEvents, setUserEvents] = useState([]);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackEvent, setFeedbackEvent] = useState(null);
  const [feedbackForm, setFeedbackForm] = useState({
    rating: 5,
    comments: "",
  });

  useEffect(() => {
    const loadData = async () => {
      if (user?.role_name === "student") {
        const userClubsData = await fetchUserClubs();
        await fetchUserEvents();
        await fetchEvents(userClubsData);
      } else {
        await fetchEvents();
      }

      if (user?.role_name === "club_lead" || user?.role_name === "admin") {
        fetchClubs();
      }
    };

    loadData();
  }, [filter, selectedClub]);

  const fetchUserEvents = async () => {
    try {
      const response = await userAPI.getEvents();
      setUserEvents(response.data);
      return response.data;
    } catch (error) {
      console.error("Error fetching user events:", error);
      return [];
    }
  };

  const fetchUserClubs = async () => {
    try {
      const response = await userAPI.getClubs();
      setUserClubs(response.data);
      return response.data;
    } catch (error) {
      console.error("Error fetching user clubs:", error);
      return [];
    }
  };

  const fetchEvents = async (userClubsData = null) => {
    try {
      setLoading(true);
      let response;

      if (filter === "upcoming") {
        response = await eventAPI.getUpcoming();
      } else {
        const params = {};
        if (filter !== "all") params.status = filter;
        if (selectedClub) params.clubId = selectedClub;
        response = await eventAPI.getAll(params);
      }

      let filteredEvents = response.data;

      // Use passed data or state
      const clubsToCheck = userClubsData || userClubs;

      // Filter events for students - only show from their clubs
      if (user?.role_name === "student") {
        if (clubsToCheck.length === 0) {
          // User is not in any clubs, show NO events
          filteredEvents = [];
        } else {
          // User is in clubs, filter by those clubs
          const userClubIds = clubsToCheck.map((club) => club.club_id);

          filteredEvents = response.data.filter((event) => {
            const belongs = userClubIds.includes(event.club_id);
            return belongs;
          });
        }
      }

      setEvents(filteredEvents);
    } catch (error) {
      console.error("Error fetching events:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchClubs = async () => {
    try {
      const response = await clubAPI.getAll();
      setClubs(response.data);
    } catch (error) {
      console.error("Error fetching clubs:", error);
    }
  };

  const isUserRegistered = (eventId) => {
    return userEvents.some((event) => event.event_id === eventId);
  };

  const handleRegister = async (eventId) => {
    try {
      await eventAPI.register(eventId);
      alert("Successfully registered for event!");
      await fetchUserEvents();
      fetchEvents();
    } catch (error) {
      alert(error.response?.data?.error || "Failed to register");
    }
  };

  const handleUnregister = async (eventId) => {
    try {
      await eventAPI.unregister(eventId);
      alert("Successfully unregistered from event");
      await fetchUserEvents();
      fetchEvents();
    } catch (error) {
      alert(error.response?.data?.error || "Failed to unregister");
    }
  };

  const handleApprove = async (eventId) => {
    try {
      await eventAPI.approve(eventId);
      alert("Event approved successfully");
      fetchEvents();
    } catch (error) {
      alert(error.response?.data?.error || "Failed to approve event");
    }
  };

  const handleReject = async (eventId) => {
    try {
      await eventAPI.reject(eventId);
      alert("Event rejected");
      fetchEvents();
    } catch (error) {
      alert(error.response?.data?.error || "Failed to reject event");
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm("Are you sure you want to delete this event?")) return;

    try {
      await eventAPI.delete(eventId);
      alert("Event deleted successfully");
      fetchEvents();
    } catch (error) {
      alert(error.response?.data?.error || "Failed to delete event");
    }
  };

  const handleOpenFeedback = (event) => {
    setFeedbackEvent(event);
    setFeedbackForm({ rating: 5, comments: "" });
    setShowFeedbackModal(true);
  };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();

    try {
      await eventAPI.submitFeedback(feedbackEvent.event_id, feedbackForm);
      alert("Feedback submitted successfully!");
      setShowFeedbackModal(false);
      setFeedbackEvent(null);
    } catch (error) {
      alert(error.response?.data?.error || "Failed to submit feedback");
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString("en-US", {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      Pending: "bg-yellow-100 text-yellow-800",
      Approved: "bg-green-100 text-green-800",
      Rejected: "bg-red-100 text-red-800",
      Completed: "bg-gray-100 text-gray-800",
    };
    return colors[status] || "bg-gray-100 text-gray-800";
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-xl">Loading events...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Events</h1>

        {(user?.role_name === "club_lead" || user?.role_name === "admin") && (
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
          >
            Create Event
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow mb-6">
        <div className="flex flex-wrap gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Events</option>
              <option value="upcoming">Upcoming</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
              <option value="Completed">Completed</option>
            </select>
          </div>

          {clubs.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Club
              </label>
              <select
                value={selectedClub}
                onChange={(e) => setSelectedClub(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">All Clubs</option>
                {clubs.map((club) => (
                  <option key={club.club_id} value={club.club_id}>
                    {club.club_name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Events List */}
      {events.length === 0 ? (
        <div className="bg-white p-8 rounded-lg shadow text-center">
          <p className="text-gray-500">
            {user?.role_name === "student"
              ? "No events available. Join clubs to see their events!"
              : "No events found"}
          </p>
          {user?.role_name === "student" && (
            <a
              href="/clubs"
              className="inline-block mt-4 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Browse Clubs
            </a>
          )}
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <div
              key={event.event_id}
              className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
            >
              <div className="p-6">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-xl font-semibold text-gray-900">
                    {event.title}
                  </h3>
                  <span
                    className={`px-2 py-1 text-xs rounded-full ${getStatusColor(
                      event.status_name
                    )}`}
                  >
                    {event.status_name}
                  </span>
                </div>

                <p className="text-sm text-indigo-600 mb-2">
                  {event.club_name}
                </p>
                <p className="text-gray-600 text-sm mb-4">
                  {event.description}
                </p>

                <div className="space-y-2 text-sm text-gray-500 mb-4">
                  <div className="flex items-center">
                    <svg
                      className="w-4 h-4 mr-2"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    {formatDate(event.start_date)}
                  </div>
                  {event.location && (
                    <div className="flex items-center">
                      <svg
                        className="w-4 h-4 mr-2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                      {event.location}
                    </div>
                  )}
                  {event.registration_count !== undefined && (
                    <div className="flex items-center">
                      <svg
                        className="w-4 h-4 mr-2"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                        />
                      </svg>
                      {event.registration_count} registered
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap gap-2">
                  {user?.role_name === "student" &&
                    event.status_name === "Approved" && (
                      <div className="flex flex-col gap-2">
                        {isUserRegistered(event.event_id) ? (
                          <>
                            <button
                              onClick={() => handleUnregister(event.event_id)}
                              className="w-full px-3 py-2 bg-red-500 text-white text-sm rounded hover:bg-red-600 font-medium"
                            >
                              Unregister
                            </button>
                            <button
                              onClick={() => handleOpenFeedback(event)}
                              className="w-full px-3 py-2 bg-yellow-500 text-white text-sm rounded hover:bg-yellow-600 font-medium"
                            >
                              ⭐ Give Feedback
                            </button>
                          </>
                        ) : (
                          <button
                            onClick={() => handleRegister(event.event_id)}
                            className="w-full px-3 py-2 bg-indigo-600 text-white text-sm rounded hover:bg-indigo-700 font-medium"
                          >
                            Register for Event
                          </button>
                        )}
                      </div>
                    )}

                  {user?.role_name === "admin" &&
                    event.status_name === "Pending" && (
                      <>
                        <button
                          onClick={() => handleApprove(event.event_id)}
                          className="flex-1 px-3 py-2 bg-green-600 text-white text-sm rounded hover:bg-green-700"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReject(event.event_id)}
                          className="flex-1 px-3 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                        >
                          Reject
                        </button>
                      </>
                    )}

                  {(user?.role_name === "admin" ||
                    user?.role_name === "club_lead") && (
                    <button
                      onClick={() => handleDelete(event.event_id)}
                      className="px-3 py-2 bg-red-600 text-white text-sm rounded hover:bg-red-700"
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Event Modal */}
      {showCreateModal && (
        <CreateEventModal
          clubs={clubs}
          onClose={() => setShowCreateModal(false)}
          onSuccess={() => {
            setShowCreateModal(false);
            fetchEvents();
          }}
        />
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && feedbackEvent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-2xl font-bold mb-2">Submit Feedback</h2>
            <p className="text-gray-600 mb-4">for {feedbackEvent.title}</p>

            <form onSubmit={handleSubmitFeedback} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Rating *
                </label>
                <div className="flex gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() =>
                        setFeedbackForm({ ...feedbackForm, rating: star })
                      }
                      className="text-3xl focus:outline-none transition-transform hover:scale-110"
                    >
                      {star <= feedbackForm.rating ? "⭐" : "☆"}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {feedbackForm.rating} out of 5 stars
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Comments
                </label>
                <textarea
                  value={feedbackForm.comments}
                  onChange={(e) =>
                    setFeedbackForm({
                      ...feedbackForm,
                      comments: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
                  rows="4"
                  placeholder="Share your experience..."
                />
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium"
                >
                  Submit Feedback
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowFeedbackModal(false);
                    setFeedbackEvent(null);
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

function CreateEventModal({ clubs, onClose, onSuccess }) {
  const [formData, setFormData] = useState({
    clubId: "",
    title: "",
    description: "",
    startDate: "",
    endDate: "",
    location: "",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await eventAPI.create(formData);
      alert("Event created successfully!");
      onSuccess();
    } catch (error) {
      alert(error.response?.data?.error || "Failed to create event");
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-2xl font-bold mb-4">Create Event</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Club *
            </label>
            <select
              required
              value={formData.clubId}
              onChange={(e) =>
                setFormData({ ...formData, clubId: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">Select a club</option>
              {clubs.map((club) => (
                <option key={club.club_id} value={club.club_id}>
                  {club.club_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
              rows="3"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date *
            </label>
            <input
              type="datetime-local"
              required
              value={formData.startDate}
              onChange={(e) =>
                setFormData({ ...formData, startDate: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date *
            </label>
            <input
              type="datetime-local"
              required
              value={formData.endDate}
              onChange={(e) =>
                setFormData({ ...formData, endDate: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Location
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) =>
                setFormData({ ...formData, location: e.target.value })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              Create Event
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
