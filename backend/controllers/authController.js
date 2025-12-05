const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

class AuthController {
  // Register new user
  async register(req, res) {
    const connection = await db.getConnection();
    
    try {
      const { firstName, lastName, email, password, roleId = 3 } = req.body;

      // Validate input
      if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Invalid email format' });
      }

      if (password.length < 6) {
        return res.status(400).json({ 
          error: 'Password must be at least 6 characters' 
        });
      }

      // Check if user exists
      const [existing] = await connection.query(
        'SELECT user_id FROM Users WHERE email = ?',
        [email]
      );

      if (existing.length > 0) {
        return res.status(400).json({ error: 'Email already registered' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);

      await connection.beginTransaction();

      // Insert user
      const [result] = await connection.query(
        `INSERT INTO Users (role_id, first_name, last_name, email, password_hash) 
         VALUES (?, ?, ?, ?, ?)`,
        [roleId, firstName, lastName, email, hashedPassword]
      );

      // Log activity
      await connection.query(
        `INSERT INTO user_activity (user_id, activity_type_id, details) 
         VALUES (?, 1, 'User registered')`,
        [result.insertId]
      );

      await connection.commit();

      res.status(201).json({ 
        message: 'User registered successfully',
        userId: result.insertId 
      });

    } catch (error) {
      await connection.rollback();
      console.error('Registration error:', error);
      res.status(500).json({ error: 'Registration failed' });
    } finally {
      connection.release();
    }
  }

  // Login user
  async login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password required' });
    }

    const [users] = await db.query(
      `SELECT u.user_id, u.email, u.password_hash, u.first_name, u.last_name, 
              r.role_id, r.role_name
       FROM Users u
       JOIN roles r ON u.role_id = r.role_id
       WHERE u.email = ?`,
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];

    const validPassword = await bcrypt.compare(password, user.password_hash);


    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.user_id, email: user.email, role: user.role_name },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE }
    );
    
    // Send response immediately - don't log activity for now
    res.json({
      token,
      user: {
        id: user.user_id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role_name,
        roleId: user.role_id
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Login failed' });
  }
}

  async verifyToken(req, res) {
    try {
      res.json({ 
        valid: true, 
        user: req.user 
      });
    } catch (error) {
      res.status(401).json({ error: 'Invalid token' });
    }
  }
}

module.exports = new AuthController();