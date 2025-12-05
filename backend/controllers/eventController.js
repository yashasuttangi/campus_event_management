const db = require("../config/database");

class EventController {
  // Get all upcoming events (from view)
  async getUpcomingEvents(req, res) {
    try {
      const [events] = await db.query("SELECT * FROM vw_upcoming_events");
      res.json(events);
    } catch (error) {
      console.error("Error fetching upcoming events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  }

  // Get all events with filters
  async getAllEvents(req, res) {
    try {
      const { status, clubId, startDate, endDate } = req.query;

      let query = `
      SELECT e.event_id, e.club_id, e.title, e.description, e.start_date, 
             e.end_date, e.location, c.club_name, es.status_name,
             CONCAT(u.first_name, ' ', u.last_name) as created_by_name,
             (SELECT COUNT(*) FROM Event_registrations 
              WHERE event_id = e.event_id) as registration_count
      FROM Events e
      JOIN Clubs c ON e.club_id = c.club_id
      JOIN Event_status es ON e.status_id = es.status_id
      JOIN Users u ON e.created_by = u.user_id
      WHERE 1=1
    `;

      const params = [];

      if (status) {
        query += " AND es.status_name = ?";
        params.push(status);
      }

      if (clubId) {
        query += " AND e.club_id = ?";
        params.push(clubId);
      }

      if (startDate) {
        query += " AND e.start_date >= ?";
        params.push(startDate);
      }

      if (endDate) {
        query += " AND e.end_date <= ?";
        params.push(endDate);
      }

      query += " ORDER BY e.start_date DESC";

      const [events] = await db.query(query, params);
      res.json(events);
    } catch (error) {
      console.error("Error fetching events:", error);
      res.status(500).json({ error: "Failed to fetch events" });
    }
  }

  // Get event by ID with rating
  async getEventById(req, res) {
    try {
      const [events] = await db.query(
        `SELECT e.*, c.club_name, es.status_name,
                CONCAT(u.first_name, ' ', u.last_name) as created_by_name,
                (SELECT COUNT(*) FROM Event_registrations 
                 WHERE event_id = e.event_id) as registration_count,
                fn_get_event_avg_rating(e.event_id) as avg_rating
         FROM Events e
         JOIN Clubs c ON e.club_id = c.club_id
         JOIN Event_status es ON e.status_id = es.status_id
         JOIN Users u ON e.created_by = u.user_id
         WHERE e.event_id = ?`,
        [req.params.id]
      );

      if (events.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      res.json(events[0]);
    } catch (error) {
      console.error("Error fetching event:", error);
      res.status(500).json({ error: "Failed to fetch event" });
    }
  }

  // Get event feedback
  async getEventFeedback(req, res) {
    try {
      const [feedback] = await db.query(
        `SELECT ef.*, CONCAT(u.first_name, ' ', u.last_name) as user_name
         FROM event_feedback ef
         JOIN Users u ON ef.user_id = u.user_id
         WHERE ef.event_id = ?
         ORDER BY ef.submitted_at DESC`,
        [req.params.id]
      );

      res.json(feedback);
    } catch (error) {
      console.error("Error fetching feedback:", error);
      res.status(500).json({ error: "Failed to fetch feedback" });
    }
  }

  // Create event (club_lead or admin)
  async createEvent(req, res) {
    const connection = await db.getConnection();

    try {
      const { clubId, title, description, startDate, endDate, location } =
        req.body;

      // Validate input
      if (!clubId || !title || !startDate || !endDate) {
        return res.status(400).json({
          error: "Club ID, title, start date, and end date are required",
        });
      }

      // Validate dates
      if (new Date(endDate) < new Date(startDate)) {
        return res.status(400).json({
          error: "End date must be after start date",
        });
      }

      // Verify user permissions
      if (req.user.role_name === "club_lead") {
        const [clubs] = await connection.query(
          "SELECT club_lead_id FROM Clubs WHERE club_id = ?",
          [clubId]
        );

        if (clubs.length === 0) {
          return res.status(404).json({ error: "Club not found" });
        }

        if (clubs[0].club_lead_id !== req.user.user_id) {
          return res.status(403).json({
            error: "You can only create events for clubs you lead",
          });
        }
      }

      await connection.beginTransaction();

      // Default status: Pending (1)
      const [result] = await connection.query(
        `INSERT INTO Events (club_id, title, description, start_date, 
                             end_date, location, status_id, created_by) 
         VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
        [
          clubId,
          title,
          description,
          startDate,
          endDate,
          location,
          req.user.user_id,
        ]
      );

      // Trigger will automatically notify club members

      await connection.commit();

      res.status(201).json({
        message: "Event created successfully",
        eventId: result.insertId,
      });
    } catch (error) {
      await connection.rollback();
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Failed to create event" });
    } finally {
      connection.release();
    }
  }

  // Update event
  async updateEvent(req, res) {
    const connection = await db.getConnection();

    try {
      const eventId = req.params.id;
      const { title, description, startDate, endDate, location } = req.body;

      // Validate dates if provided
      if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        return res.status(400).json({
          error: "End date must be after start date",
        });
      }

      // Verify permissions
      const [events] = await connection.query(
        `SELECT e.created_by, c.club_lead_id 
         FROM Events e 
         JOIN Clubs c ON e.club_id = c.club_id 
         WHERE e.event_id = ?`,
        [eventId]
      );

      if (events.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      if (
        req.user.role_name === "club_lead" &&
        events[0].club_lead_id !== req.user.user_id
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      await connection.beginTransaction();

      await connection.query(
        `UPDATE Events 
         SET title = ?, description = ?, start_date = ?, 
             end_date = ?, location = ?
         WHERE event_id = ?`,
        [title, description, startDate, endDate, location, eventId]
      );

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
         VALUES (?, 8, ?)`,
        [req.user.user_id, `Updated event ID: ${eventId}`]
      );

      await connection.commit();

      res.json({ message: "Event updated successfully" });
    } catch (error) {
      await connection.rollback();
      console.error("Error updating event:", error);
      res.status(500).json({ error: "Failed to update event" });
    } finally {
      connection.release();
    }
  }

  // Delete event
  async deleteEvent(req, res) {
    const connection = await db.getConnection();

    try {
      const eventId = req.params.id;

      // Verify permissions
      const [events] = await connection.query(
        `SELECT e.created_by, c.club_lead_id 
         FROM Events e 
         JOIN Clubs c ON e.club_id = c.club_id 
         WHERE e.event_id = ?`,
        [eventId]
      );

      if (events.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      if (
        req.user.role_name === "club_lead" &&
        events[0].club_lead_id !== req.user.user_id
      ) {
        return res.status(403).json({ error: "Access denied" });
      }

      await connection.beginTransaction();

      await connection.query("DELETE FROM Events WHERE event_id = ?", [
        eventId,
      ]);

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
         VALUES (?, 11, ?)`,
        [req.user.user_id, `Deleted event ID: ${eventId}`]
      );

      await connection.commit();

      res.json({ message: "Event deleted successfully" });
    } catch (error) {
      await connection.rollback();
      console.error("Error deleting event:", error);
      res.status(500).json({ error: "Failed to delete event" });
    } finally {
      connection.release();
    }
  }

  // Register for event (using stored procedure)
  async registerForEvent(req, res) {
    const connection = await db.getConnection();

    try {
      const eventId = req.params.id;

      // Get event name first
      const [events] = await connection.query(
        "SELECT title FROM Events WHERE event_id = ?",
        [eventId]
      );

      if (events.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      const eventTitle = events[0].title;

      // Call stored procedure
      await connection.query("CALL register_for_event(?, ?, @status)", [
        eventId,
        req.user.user_id,
      ]);

      const [[result]] = await connection.query("SELECT @status as status");

      if (result.status.startsWith("ERROR")) {
        return res.status(400).json({ error: result.status });
      }

      res.json({ message: "Successfully registered for event" });
    } catch (error) {
      console.error("Error registering for event:", error);
      res.status(500).json({ error: "Failed to register for event" });
    } finally {
      connection.release();
    }
  }

  // Unregister from event
  async unregisterFromEvent(req, res) {
    const connection = await db.getConnection();

    try {
      const eventId = req.params.id;

      // Get event name first
      const [events] = await connection.query(
        "SELECT title FROM Events WHERE event_id = ?",
        [eventId]
      );

      if (events.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      const eventTitle = events[0].title;

      await connection.beginTransaction();

      const [result] = await connection.query(
        "DELETE FROM Event_registrations WHERE event_id = ? AND user_id = ?",
        [eventId, req.user.user_id]
      );

      if (result.affectedRows === 0) {
        await connection.rollback();
        return res.status(400).json({ error: "Not registered for this event" });
      }

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
       VALUES (?, 13, ?)`,
        [req.user.user_id, `Unregistered from event: ${eventTitle}`]
      );

      await connection.commit();

      res.json({ message: "Successfully unregistered from event" });
    } catch (error) {
      await connection.rollback();
      console.error("Error unregistering from event:", error);
      res.status(500).json({ error: "Failed to unregister from event" });
    } finally {
      connection.release();
    }
  }

  // Submit feedback
  async submitFeedback(req, res) {
    const connection = await db.getConnection();

    try {
      const eventId = req.params.id;
      const { rating, comments } = req.body;

      // Validate rating
      if (!rating || rating < 1 || rating > 5) {
        return res
          .status(400)
          .json({ error: "Rating must be between 1 and 5" });
      }

      // Get event title
      const [events] = await connection.query(
        "SELECT title FROM Events WHERE event_id = ?",
        [eventId]
      );

      if (events.length === 0) {
        return res.status(404).json({ error: "Event not found" });
      }

      const eventTitle = events[0].title;

      // Check if user was registered for event
      const [registrations] = await connection.query(
        "SELECT * FROM Event_registrations WHERE event_id = ? AND user_id = ?",
        [eventId, req.user.user_id]
      );

      if (registrations.length === 0) {
        return res.status(400).json({
          error: "You must be registered for the event to submit feedback",
        });
      }

      await connection.beginTransaction();

      await connection.query(
        `INSERT INTO event_feedback (event_id, user_id, rating, comments) 
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE rating = ?, comments = ?`,
        [eventId, req.user.user_id, rating, comments, rating, comments]
      );

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
       VALUES (?, 14, ?)`,
        [req.user.user_id, `Submitted feedback for event: ${eventTitle}`]
      );

      await connection.commit();

      res.json({ message: "Feedback submitted successfully" });
    } catch (error) {
      await connection.rollback();
      console.error("Error submitting feedback:", error);
      res.status(500).json({ error: "Failed to submit feedback" });
    } finally {
      connection.release();
    }
  }

  // Approve event (admin only)
  async approveEvent(req, res) {
    const connection = await db.getConnection();

    try {
      const eventId = req.params.id;

      await connection.beginTransaction();

      const [result] = await connection.query(
        "UPDATE Events SET status_id = 2 WHERE event_id = ?",
        [eventId]
      );

      if (result.affectedRows === 0) {
        await connection.rollback();
        return res.status(404).json({ error: "Event not found" });
      }

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
         VALUES (?, 9, ?)`,
        [req.user.user_id, `Approved event ID: ${eventId}`]
      );

      await connection.commit();

      res.json({ message: "Event approved successfully" });
    } catch (error) {
      await connection.rollback();
      console.error("Error approving event:", error);
      res.status(500).json({ error: "Failed to approve event" });
    } finally {
      connection.release();
    }
  }

  // Reject event (admin only)
  async rejectEvent(req, res) {
    const connection = await db.getConnection();

    try {
      const eventId = req.params.id;

      await connection.beginTransaction();

      const [result] = await connection.query(
        "UPDATE Events SET status_id = 3 WHERE event_id = ?",
        [eventId]
      );

      if (result.affectedRows === 0) {
        await connection.rollback();
        return res.status(404).json({ error: "Event not found" });
      }

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
         VALUES (?, 10, ?)`,
        [req.user.user_id, `Rejected event ID: ${eventId}`]
      );

      await connection.commit();

      res.json({ message: "Event rejected successfully" });
    } catch (error) {
      await connection.rollback();
      console.error("Error rejecting event:", error);
      res.status(500).json({ error: "Failed to reject event" });
    } finally {
      connection.release();
    }
  }
}

module.exports = new EventController();
