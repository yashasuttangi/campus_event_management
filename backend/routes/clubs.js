const express = require('express');
const router = express.Router();
const clubController = require('../controllers/clubController');
const { authMiddleware, requireRole } = require('../middleware/auth');

// Get all clubs
router.get('/', clubController.getAllClubs);

// Get club statistics
router.get('/statistics', clubController.getClubStatistics);

// Get clubs where current user is the lead (club_lead only)
router.get('/my-lead-clubs', authMiddleware, requireRole('club_lead', 'admin'), clubController.getMyLeadClubs);

// Get club by ID
router.get('/:id', clubController.getClubById);

// Get club statistics by ID
router.get('/:id/statistics', clubController.getClubStatistics);

// Get club members
router.get('/:id/members', clubController.getClubMembers);

// Create club (admin only)
router.post('/', authMiddleware, requireRole('admin'), clubController.createClub);

// Update club (admin only)
router.put('/:id', authMiddleware, requireRole('admin'), clubController.updateClub);

// Delete club (admin only)
router.delete('/:id', authMiddleware, requireRole('admin'), clubController.deleteClub);

// Join club
router.post('/:id/join', authMiddleware, clubController.joinClub);

// Leave club
router.delete('/:id/leave', authMiddleware, clubController.leaveClub);

module.exports = router;