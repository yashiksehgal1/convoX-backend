import { v2 as cloudinary } from 'cloudinary';
import path from 'path';
import fs from 'fs';

cloudinary.config({
  cloud_name: process.env.CLOUD_NAME,
  api_key: process.env.API_KEY,
  api_secret: process.env.API_SECRET
});

export const uploadOnCloudinary = async (filePath) => {
  if (!filePath) return null;

  try {
    const ext = path.extname(filePath);
    const name = path.basename(filePath, ext);

    const result = await cloudinary.uploader.upload(filePath, {
      resource_type: 'auto',
      public_id: name,
      use_filename: true,
      unique_filename: true
    });

    // ✅ delete local file
    fs.unlink(filePath, (err) => {
      if (err) console.log('File delete error:', err);
    });

    return result.secure_url;

  } catch (error) {
    console.log('Cloudinary upload error:', error.message);
    throw new Error('Cloudinary upload failed');
  }
};
