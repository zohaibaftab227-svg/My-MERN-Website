const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { cloudinary, isConfigured } = require('../config/cloudinary');

const uploadDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Memory storage; we decide afterwards whether to push to Cloudinary or disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => (file.mimetype.startsWith('image/') ? cb(null, true) : cb(new Error('Only image files are allowed'))),
});

// Convert uploaded files into URLs (Cloudinary if configured, else local /uploads)
const saveFiles = async (files = [], req) => {
  const urls = [];
  for (const f of files) {
    if (isConfigured()) {
      const url = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream({ folder: 'apnamart' }, (err, result) => (err ? reject(err) : resolve(result.secure_url)));
        stream.end(f.buffer);
      });
      urls.push(url);
    } else {
      const name = `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(f.originalname) || '.jpg'}`;
      fs.writeFileSync(path.join(uploadDir, name), f.buffer);
      urls.push(`${req.protocol}://${req.get('host')}/uploads/${name}`);
    }
  }
  return urls;
};

module.exports = { upload, saveFiles };
