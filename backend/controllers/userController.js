const db = require('../config/database');

class UserController {
  // Get current user profile
  async getProfile(req, res) {
    try {
      const [users] = await db.query(
        `SELECT u.user_id, u.first_name, u.last_name, u.email, 
                r.role_name, u.created_at
         FROM Users u
         JOIN roles r ON u.role_id = r.role_id
         WHERE u.user_id = ?`,
        [req.user.user_id]
      );

      if (users.length === 0) {
        return res.status(404).json({ error: 'User not found' });
      }

      res.json(users[0]);
    } catch (error) {
      console.error('Error fetching profile:', error);
      res.status(500).json({ error: 'Failed to fetch profile' });
    }
  }

  // Get user's clubs
  async getUserClubs(req, res) {
    try {
      const [clubs] = await db.query(
        `SELECT c.club_id, c.club_name, c.description, cm.joined_at,
                CONCAT(u.first_name, ' ', u.last_name) as club_lead_name
         FROM club_members cm
         JOIN Clubs c ON cm.club_id = c.club_id
         LEFT JOIN Users u ON c.club_lead_id = u.user_id
         WHERE cm.user_id = ?
         ORDER BY cm.joined_at DESC`,
        [req.user.user_id]
      );

      res.json(clubs);
    } catch (error) {
      console.error('Error fetching user clubs:', error);
      res.status(500).json({ error: 'Failed to fetch clubs' });
    }
  }

  // Get user's registered events
  async getUserEvents(req, res) {
    try {
      const [events] = await db.query(
        `SELECT e.event_id, e.title, e.description, e.start_date, 
                e.end_date, e.location, c.club_name, 
                es.status_name, er.registered_at
         FROM Event_registrations er
         JOIN Events e ON er.event_id = e.event_id
         JOIN Clubs c ON e.club_id = c.club_id
         JOIN Event_status es ON e.status_id = es.status_id
         WHERE er.user_id = ?
         ORDER BY e.start_date DESC`,
        [req.user.user_id]
      );

      res.json(events);
    } catch (error) {
      console.error('Error fetching user events:', error);
      res.status(500).json({ error: 'Failed to fetch events' });
    }
  }

  // Get user activity log
  async getActivityLog(req, res) {
    try {
      const limit = parseInt(req.query.limit) || 50;
      
      const [activities] = await db.query(
        `SELECT ua.activity_id, at.activity_name, ua.details, 
                ua.activity_time
         FROM user_activity ua
         JOIN activity_types at ON ua.activity_type_id = at.activity_type_id
         WHERE ua.user_id = ?
         ORDER BY ua.activity_time DESC
         LIMIT ?`,
        [req.user.user_id, limit]
      );

      res.json(activities);
    } catch (error) {
      console.error('Error fetching activity log:', error);
      res.status(500).json({ error: 'Failed to fetch activity log' });
    }
  }

  // Get user statistics (using function)
  async getUserStats(req, res) {
    try {
      const [[clubCount]] = await db.query(
        'SELECT fn_get_user_club_count(?) as club_count',
        [req.user.user_id]
      );

      const [[eventCount]] = await db.query(
        `SELECT COUNT(*) as event_count 
         FROM Event_registrations 
         WHERE user_id = ?`,
        [req.user.user_id]
      );

      const [[feedbackCount]] = await db.query(
        `SELECT COUNT(*) as feedback_count 
         FROM event_feedback 
         WHERE user_id = ?`,
        [req.user.user_id]
      );

      res.json({
        clubCount: clubCount.club_count,
        eventCount: eventCount.event_count,
        feedbackCount: feedbackCount.feedback_count
      });
    } catch (error) {
      console.error('Error fetching user stats:', error);
      res.status(500).json({ error: 'Failed to fetch statistics' });
    }
  }

  // Update user profile
  async updateProfile(req, res) {
    const connection = await db.getConnection();
    
    try {
      const { firstName, lastName } = req.body;

      if (!firstName || !lastName) {
        return res.status(400).json({ 
          error: 'First name and last name are required' 
        });
      }

      await connection.beginTransaction();

      await connection.query(
        `UPDATE Users 
         SET first_name = ?, last_name = ?
         WHERE user_id = ?`,
        [firstName, lastName, req.user.user_id]
      );

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
         VALUES (?, 16, 'Updated profile information')`,
        [req.user.user_id]
      );

      await connection.commit();

      res.json({ message: 'Profile updated successfully' });

    } catch (error) {
      await connection.rollback();
      console.error('Error updating profile:', error);
      res.status(500).json({ error: 'Failed to update profile' });
    } finally {
      connection.release();
    }
  }

  // Get all users (admin only)
  async getAllUsers(req, res) {
    try {
      const [users] = await db.query(
        `SELECT u.user_id, u.first_name, u.last_name, u.email,
                r.role_name, u.created_at
         FROM Users u
         JOIN roles r ON u.role_id = r.role_id
         ORDER BY u.created_at DESC`
      );

      res.json(users);
    } catch (error) {
      console.error('Error fetching users:', error);
      res.status(500).json({ error: 'Failed to fetch users' });
    }
  }
}

module.exports = new UserController();