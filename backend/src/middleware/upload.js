const path = require('path');
const fs = require('fs');
const multer = require('multer');
const { AppError } = require('../utils/apiResponse');

const uploadDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 40);
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${baseName || 'file'}-${uniqueSuffix}${ext}`);
  },
});

const allowedImageMime = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
]);

const allowedDocMime = new Set([
  ...allowedImageMime,
  'application/pdf',
]);

const uploadImage = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (allowedImageMime.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPG, PNG, WebP, GIF, or SVG images are allowed', 400));
    }
  },
});

const uploadParticipantFile = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (allowedDocMime.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only image files or PDF documents (max 5MB) are allowed', 400));
    }
  },
});

module.exports = {
  uploadImage,
  uploadParticipantFile,
};
