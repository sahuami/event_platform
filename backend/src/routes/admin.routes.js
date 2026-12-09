const express = require('express');
const { requireAdminAuth } = require('../middleware/auth');
const adminController = require('../controllers/admin.controller');

const router = express.Router();

router.post('/login', adminController.login);

router.use(requireAdminAuth);

router.get('/me', adminController.getMe);
router.get('/overview', adminController.getOverview);
router.get('/organizations', adminController.listOrganizations);
router.patch('/organizations/:id/status', adminController.toggleOrganization);
router.get('/events', adminController.listEvents);
router.patch('/events/:id/moderate', adminController.moderateEvent);

module.exports = router;
