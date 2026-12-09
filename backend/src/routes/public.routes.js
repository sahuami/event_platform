const express = require('express');
const publicController = require('../controllers/public.controller');
const { uploadParticipantFile } = require('../middleware/upload');

const router = express.Router();

router.get('/events/:slug', publicController.getEventBySlug);
router.post('/events/:slug/register', uploadParticipantFile.any(), publicController.registerParticipant);
router.get('/events/:slug/registration/:code', publicController.getTicket);
router.post('/events/:slug/report', publicController.reportEvent);

module.exports = router;
