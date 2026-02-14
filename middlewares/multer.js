import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDir = './public/uploadedImages';

// ✅ Ensure folder exists
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = path.basename(file.originalname, ext);
    cb(null, `${name}-${Date.now()}.${ext}`);
  }
});



export const imageUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only images allowed'), false);
    }
    cb(null, true); // ✅ VERY IMPORTANT
  }
}).single('profilePic');




/* Multer creates the object of the file like this

req.file = {
  fieldname: 'profilePic',
  originalname: 'photo.png',
  encoding: '7bit',
  mimetype: 'image/png',
  destination: 'uploads/',
  filename: '1700000000000-photo.png',
  path: 'uploads/1700000000000-photo.png',
  size: 24567
}
  

*/