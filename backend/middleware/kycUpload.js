const multer = require('multer');
const httpError = require('../utils/httpError');

const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const kycUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 3 },
  fileFilter: (req, file, cb) => {
    if (!allowedTypes.has(file.mimetype)) return cb(httpError(400, 'KYC images must be JPEG, PNG or WebP'));
    cb(null, true);
  },
});

module.exports = kycUpload;
