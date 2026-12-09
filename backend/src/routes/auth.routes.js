const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireOrgAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

const router = express.Router();

router.post('/register', uploadImage.single('logo'), authController.register);
router.post('/login', authController.login);
router.get('/me', requireOrgAuth, authController.getMe);
router.put('/profile', requireOrgAuth, authController.updateProfile);

module.exports = router;
