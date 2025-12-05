const db = require("../config/database");

class ClubController {
  // Get all clubs
  async getAllClubs(req, res) {
    try {
      const [clubs] = await db.query(
        `SELECT c.club_id, c.club_name, c.description, 
                CONCAT(u.first_name, ' ', u.last_name) as club_lead_name,
                c.created_at,
                (SELECT COUNT(*) FROM club_members WHERE club_id = c.club_id) as member_count
         FROM Clubs c
         LEFT JOIN Users u ON c.club_lead_id = u.user_id
         ORDER BY c.club_name`
      );

      res.json(clubs);
    } catch (error) {
      console.error("Error fetching clubs:", error);
      res.status(500).json({ error: "Failed to fetch clubs" });
    }
  }

  // Get club by ID
  async getClubById(req, res) {
    try {
      const [clubs] = await db.query(
        `SELECT c.club_id, c.club_name, c.description,
                CONCAT(u.first_name, ' ', u.last_name) as club_lead_name,
                u.user_id as club_lead_id, c.created_at,
                (SELECT COUNT(*) FROM club_members WHERE club_id = c.club_id) as member_count,
                (SELECT COUNT(*) FROM Events WHERE club_id = c.club_id) as event_count
         FROM Clubs c
         LEFT JOIN Users u ON c.club_lead_id = u.user_id
         WHERE c.club_id = ?`,
        [req.params.id]
      );

      if (clubs.length === 0) {
        return res.status(404).json({ error: "Club not found" });
      }

      res.json(clubs[0]);
    } catch (error) {
      console.error("Error fetching club:", error);
      res.status(500).json({ error: "Failed to fetch club" });
    }
  }

  // Get club members
  async getClubMembers(req, res) {
    try {
      const [members] = await db.query(
        `SELECT u.user_id, u.first_name, u.last_name, u.email,
                r.role_name, cm.joined_at
         FROM club_members cm
         JOIN Users u ON cm.user_id = u.user_id
         JOIN roles r ON u.role_id = r.role_id
         WHERE cm.club_id = ?
         ORDER BY cm.joined_at DESC`,
        [req.params.id]
      );

      res.json(members);
    } catch (error) {
      console.error("Error fetching members:", error);
      res.status(500).json({ error: "Failed to fetch members" });
    }
  }

  // Get club statistics (using view)
  async getClubStatistics(req, res) {
    try {
      let query = "SELECT * FROM vw_club_statistics";
      const params = [];

      if (req.params.id) {
        query += " WHERE club_id = ?";
        params.push(req.params.id);
      }

      const [stats] = await db.query(query, params);

      if (req.params.id && stats.length === 0) {
        return res.status(404).json({ error: "Club not found" });
      }

      res.json(req.params.id ? stats[0] : stats);
    } catch (error) {
      console.error("Error fetching club statistics:", error);
      res.status(500).json({ error: "Failed to fetch statistics" });
    }
  }

  // Create club (admin only)
  async createClub(req, res) {
    const connection = await db.getConnection();

    try {
      const { clubName, description, clubLeadId } = req.body;

      // Basic validation
      if (!clubName) {
        return res.status(400).json({ error: "Club name is required" });
      }

      if (!clubLeadId) {
        return res.status(400).json({ error: "Club lead is required" });
      }

      // Call stored procedure
      await connection.query(
        "CALL sp_create_club(?, ?, ?, ?, @status, @club_id)",
        [clubName, description, clubLeadId, req.user.user_id]
      );

      // Get the output parameters
      const [[result]] = await connection.query(
        "SELECT @status as status, @club_id as club_id"
      );

      // Handle the result
      if (result.status.startsWith("ERROR")) {
        console.log("Error from procedure:", result.status);
        return res
          .status(400)
          .json({ error: result.status.replace("ERROR: ", "") });
      }

      res.status(201).json({
        message:
          "Club created successfully. User has been promoted to club lead.",
        clubId: result.club_id,
      });
    } catch (error) {
      console.error("Controller error:", error);
      res
        .status(500)
        .json({ error: "Failed to create club", details: error.message });
    } finally {
      connection.release();
    }
  }

  // Update club
  async updateClub(req, res) {
    const connection = await db.getConnection();

    try {
      const clubId = req.params.id;
      const { clubName, description, clubLeadId } = req.body;

      // Verify club exists
      const [clubs] = await connection.query(
        "SELECT * FROM Clubs WHERE club_id = ?",
        [clubId]
      );

      if (clubs.length === 0) {
        return res.status(404).json({ error: "Club not found" });
      }

      await connection.beginTransaction();

      await connection.query(
        `UPDATE Clubs 
         SET club_name = ?, description = ?, club_lead_id = ?
         WHERE club_id = ?`,
        [clubName, description, clubLeadId, clubId]
      );

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
         VALUES (?, 4, ?)`,
        [req.user.user_id, `Updated club ID: ${clubId}`]
      );

      await connection.commit();

      res.json({ message: "Club updated successfully" });
    } catch (error) {
      await connection.rollback();
      console.error("Error updating club:", error);
      res.status(500).json({ error: "Failed to update club" });
    } finally {
      connection.release();
    }
  }

  // Delete club (admin only)
  async deleteClub(req, res) {
    const connection = await db.getConnection();

    try {
      const clubId = req.params.id;

      // Check if club has events
      const [[eventCount]] = await connection.query(
        "SELECT COUNT(*) as count FROM Events WHERE club_id = ?",
        [clubId]
      );

      if (eventCount.count > 0) {
        return res.status(400).json({
          error: "Cannot delete club with existing events",
        });
      }

      await connection.beginTransaction();

      const [result] = await connection.query(
        "DELETE FROM Clubs WHERE club_id = ?",
        [clubId]
      );

      if (result.affectedRows === 0) {
        await connection.rollback();
        return res.status(404).json({ error: "Club not found" });
      }

      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
         VALUES (?, 4, ?)`,
        [req.user.user_id, `Deleted club ID: ${clubId}`]
      );

      await connection.commit();

      res.json({ message: "Club deleted successfully" });
    } catch (error) {
      await connection.rollback();
      console.error("Error deleting club:", error);
      res.status(500).json({ error: "Failed to delete club" });
    } finally {
      connection.release();
    }
  }

  // Join club
  async joinClub(req, res) {
  const connection = await db.getConnection();
  
  try {
    const clubId = req.params.id;

    // Get club name first
    const [clubs] = await connection.query(
      'SELECT club_name FROM Clubs WHERE club_id = ?',
      [clubId]
    );

    if (clubs.length === 0) {
      return res.status(404).json({ error: 'Club not found' });
    }

    const clubName = clubs[0].club_name;

    // Check if already a member
    const [existing] = await connection.query(
      'SELECT * FROM club_members WHERE club_id = ? AND user_id = ?',
      [clubId, req.user.user_id]
    );

    if (existing.length > 0) {
      return res.status(400).json({ error: 'Already a member of this club' });
    }

    await connection.beginTransaction();

    await connection.query(
      'INSERT INTO club_members (club_id, user_id) VALUES (?, ?)',
      [clubId, req.user.user_id]
    );

    await connection.query(
      `INSERT INTO user_activity (user_id, activity_type_id, details) 
       VALUES (?, 5, ?)`,
      [req.user.user_id, `Joined club: ${clubName}`]  // Changed from ID to name
    );

    await connection.commit();

    res.json({ message: 'Successfully joined club' });

  } catch (error) {
    await connection.rollback();
    console.error('Error joining club:', error);
    res.status(500).json({ error: 'Failed to join club' });
  } finally {
    connection.release();
  }
}

  // Get clubs where user is the lead
  async getMyLeadClubs(req, res) {
    try {
      const [clubs] = await db.query(
        `SELECT c.club_id, c.club_name, c.description, 
              c.club_lead_id,
              CONCAT(u.first_name, ' ', u.last_name) as club_lead_name,
              c.created_at,
              (SELECT COUNT(*) FROM club_members WHERE club_id = c.club_id) as member_count,
              (SELECT COUNT(*) FROM Events WHERE club_id = c.club_id) as event_count
       FROM Clubs c
       LEFT JOIN Users u ON c.club_lead_id = u.user_id
       WHERE c.club_lead_id = ?
       ORDER BY c.club_name`,
        [req.user.user_id]
      );

      res.json(clubs);
    } catch (error) {
      console.error("Error fetching lead clubs:", error);
      res.status(500).json({ error: "Failed to fetch clubs" });
    }
  }

  // Leave club
  async leaveClub(req, res) {
  const connection = await db.getConnection();
  
  try {
    const clubId = req.params.id;

    // Get club name first
    const [clubs] = await connection.query(
      'SELECT club_name FROM Clubs WHERE club_id = ?',
      [clubId]
    );

    if (clubs.length === 0) {
      return res.status(404).json({ error: 'Club not found' });
    }

    const clubName = clubs[0].club_name;

    await connection.beginTransaction();

    const [result] = await connection.query(
      'DELETE FROM club_members WHERE club_id = ? AND user_id = ?',
      [clubId, req.user.user_id]
    );

    if (result.affectedRows === 0) {
      await connection.rollback();
      return res.status(400).json({ error: 'Not a member of this club' });
    }

    await connection.query(
      `INSERT INTO user_activity (user_id, activity_type_id, details) 
       VALUES (?, 6, ?)`,
      [req.user.user_id, `Left club: ${clubName}`]  // Changed from ID to name
    );

    await connection.commit();

    res.json({ message: 'Successfully left club' });

  } catch (error) {
    await connection.rollback();
    console.error('Error leaving club:', error);
    res.status(500).json({ error: 'Failed to leave club' });
  } finally {
    connection.release();
  }
}
}

module.exports = new ClubController();
