const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const sharp = require('sharp');

const uploadRoot = path.resolve(__dirname, '../../', process.env.UPLOAD_DIR || 'uploads');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024, files: 1 },
  fileFilter(req, file, callback) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
      return callback(new Error('File harus berupa gambar JPG, PNG, atau WebP.'));
    }
    return callback(null, true);
  }
});

async function saveWebp(file, category) {
  if (!file) return null;

  const directory = path.join(uploadRoot, category);
  await fs.promises.mkdir(directory, { recursive: true });
  const filename = `${crypto.randomUUID()}.webp`;
  const fullPath = path.join(directory, filename);

  await sharp(file.buffer)
    .rotate()
    .resize({ width: 800, withoutEnlargement: true })
    .webp({ quality: 78 })
    .toFile(fullPath);

  return `/uploads/${category}/${filename}`;
}

async function removeUpload(publicPath) {
  if (!publicPath || !publicPath.startsWith('/uploads/')) return;
  const fullPath = path.resolve(uploadRoot, publicPath.slice('/uploads/'.length));
  if (!fullPath.startsWith(`${uploadRoot}${path.sep}`)) return;
  await fs.promises.rm(fullPath, { force: true });
}

module.exports = { upload, saveWebp, removeUpload };
