const express = require('express');
const eventController = require('../controllers/eventController');
const participantController = require('../controllers/participantController');
const { authenticateToken } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.get('/events', eventController.listEvents);
router.get('/events/:id', eventController.getEvent);
router.post('/events', authenticateToken, requireRole('organizer'), eventController.createEvent);
router.put('/events/:id', authenticateToken, requireRole('organizer'), eventController.updateEvent);
router.delete('/events/:id', authenticateToken, requireRole('organizer'), eventController.deleteEvent);
router.post(
  '/events/:id/register',
  authenticateToken,
  requireRole('attendee'),
  participantController.register,
);
router.delete(
  '/events/:id/register',
  authenticateToken,
  requireRole('attendee'),
  participantController.cancel,
);
router.get('/my-events', authenticateToken, requireRole('attendee'), participantController.myEvents);

module.exports = router;
