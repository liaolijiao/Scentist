const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadsRoot = path.resolve(__dirname, '../../uploads');
const avatarDir = path.join(uploadsRoot, 'avatars');

function ensureUploadDirs() {
  fs.mkdirSync(avatarDir, { recursive: true });
}

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    ensureUploadDirs();
    cb(null, avatarDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
    cb(null, `${req.member.id}-${Date.now()}${safeExt}`);
  }
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!file.mimetype || !file.mimetype.startsWith('image/')) {
      cb(Object.assign(new Error('请上传图片文件'), { status: 400 }));
      return;
    }
    cb(null, true);
  }
});

function publicAvatarUrl(req, filename) {
  return `${req.protocol}://${req.get('host')}/v1/uploads/avatars/${filename}`;
}

module.exports = {
  uploadsRoot,
  avatarDir,
  ensureUploadDirs,
  avatarUpload,
  publicAvatarUrl
};
