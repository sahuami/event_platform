const express = require('express');
const { requireOrgAuth } = require('../middleware/auth');
const eventController = require('../controllers/event.controller');

const router = express.Router();

router.use(requireOrgAuth);

router.get('/', eventController.listEvents);
router.post('/', eventController.createEvent);
router.get('/:id', eventController.getEventDetail);
router.put('/:id', eventController.updateEvent);
router.patch('/:id/status', eventController.updateStatus);
router.delete('/:id', eventController.deleteEvent);

router.put('/:id/landing-page', eventController.saveLandingPage);
router.put('/:id/form-fields', eventController.saveFormFields);
router.put('/:id/tickets', eventController.saveTickets);

router.get('/:id/analytics', eventController.getAnalytics);
router.get('/:id/registrations', eventController.listRegistrations);
router.get('/:id/registrations/export', eventController.exportRegistrationsCsv);

module.exports = router;
