const express = require('express');
const router = express.Router();
const eventController = require('../controllers/eventController');
const { authMiddleware, requireRole } = require('../middleware/auth');

// Get all upcoming events (from view)
router.get('/upcoming', eventController.getUpcomingEvents);

// Get all events with filters
router.get('/', eventController.getAllEvents);

// Get event by ID
router.get('/:id', eventController.getEventById);

// Get event feedback
router.get('/:id/feedback', eventController.getEventFeedback);

// Create event (club_lead or admin)
router.post('/', authMiddleware, requireRole('admin', 'club_lead'), eventController.createEvent);

// Update event
router.put('/:id', authMiddleware, requireRole('admin', 'club_lead'), eventController.updateEvent);

// Delete event
router.delete('/:id', authMiddleware, requireRole('admin', 'club_lead'), eventController.deleteEvent);

// Register for event (using stored procedure)
router.post('/:id/register', authMiddleware, eventController.registerForEvent);

// Unregister from event
router.delete('/:id/register', authMiddleware, eventController.unregisterFromEvent);

// Submit feedback
router.post('/:id/feedback', authMiddleware, eventController.submitFeedback);

// Approve event (admin only)
router.put('/:id/approve', authMiddleware, requireRole('admin'), eventController.approveEvent);

// Reject event (admin only)
router.put('/:id/reject', authMiddleware, requireRole('admin'), eventController.rejectEvent);

module.exports = router;