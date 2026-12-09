const express = require('express');
const { requireOrgAuth } = require('../middleware/auth');
const dashboardController = require('../controllers/dashboard.controller');

const router = express.Router();

router.get('/overview', requireOrgAuth, dashboardController.getOverview);

module.exports = router;
