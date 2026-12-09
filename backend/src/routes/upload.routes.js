const express = require('express');
const { requireOrgAuth } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');
const { sendSuccess, AppError } = require('../utils/apiResponse');

const router = express.Router();

router.post('/image', requireOrgAuth, uploadImage.single('file'), (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please select an image to upload', 400));
  }
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Image uploaded',
    data: {
      url: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
    },
  });
});

router.post('/images', requireOrgAuth, uploadImage.array('files', 8), (req, res, next) => {
  if (!req.files || req.files.length === 0) {
    return next(new AppError('Please select at least one image', 400));
  }
  const files = req.files.map((file) => ({
    url: `/uploads/${file.filename}`,
    filename: file.filename,
  }));
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Images uploaded',
    data: { files },
  });
});

module.exports = router;
