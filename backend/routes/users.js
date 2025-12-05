const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { authMiddleware, requireRole } = require('../middleware/auth');

// Get current user profile
router.get('/profile', authMiddleware, userController.getProfile);

// Get user's clubs
router.get('/clubs', authMiddleware, userController.getUserClubs);

// Get user's registered events
router.get('/events', authMiddleware, userController.getUserEvents);

// Get user activity log
router.get('/activity', authMiddleware, userController.getActivityLog);

// Get user statistics
router.get('/stats', authMiddleware, userController.getUserStats);

// Update user profile
router.put('/profile', authMiddleware, userController.updateProfile);

// Get all users (admin only)
router.get('/', authMiddleware, requireRole('admin'), userController.getAllUsers);

module.exports = router;