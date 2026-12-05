import cloudinary from 'cloudinary';
import multer from 'multer';
import multerStorageCloudinary from 'multer-storage-cloudinary';

import config from '../config/index.js';

// Configure Cloudinary
cloudinary.v2.config({
  cloud_name: config.cloudinary.cloudName,
  api_key: config.cloudinary.apiKey,
  api_secret: config.cloudinary.apiSecret
});

// ==================== PROFILE IMAGE UPLOAD CONFIGURATION ====================

// Configure Cloudinary storage for profile images (avatar)
const profileImageStorage = multerStorageCloudinary({
  cloudinary: cloudinary,
  params: {
    folder: 'profile-images',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    resource_type: 'image',
    transformation: [{ quality: 'auto' }]
  }
});

// File filter for profile images - allow only images
const profileImageFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files (jpeg, jpg, png, webp) are allowed for profile images'));
  }
};

const profileImageUpload = multer({
  storage: profileImageStorage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit for avatars
  },
  fileFilter: profileImageFileFilter
});

// Middleware for single profile image upload
export const uploadProfileImage = profileImageUpload.single('profileImage');

// ==================== KYC DOCUMENT UPLOAD CONFIGURATION ====================

// Configure Cloudinary storage for KYC documents
const kycStorage = multerStorageCloudinary({
  cloudinary: cloudinary,
  params: {
    folder: 'kyc-documents', // Folder name in Cloudinary
    allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
    resource_type: 'auto', // Allows PDFs and other file types
    transformation: [
      { quality: 'auto' } // Automatic quality optimization
    ]
  }
});

// File filter for KYC documents - allow images and PDFs
const kycFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|pdf/;
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only images (jpeg, jpg, png) and PDFs are allowed for KYC documents'));
  }
};

// Configure multer for KYC documents
const kycUpload = multer({
  storage: kycStorage,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit for documents
  },
  fileFilter: (req, file, cb) => {
    if (file?.fieldname) {
      file.fieldname = file.fieldname.trim();
    }
    return kycFileFilter(req, file, cb);
  }
});

// Middleware for multiple KYC document uploads
export const uploadKycDocuments = kycUpload.fields([
  { name: 'idCardFront', maxCount: 1 },
  { name: 'idCardBack', maxCount: 1 },
  { name: 'selfiePhoto', maxCount: 1 },
  { name: 'proCardFront', maxCount: 1 },
  { name: 'proCardBack', maxCount: 1 },
  { name: 'additionalDocs', maxCount: 5 }
]);

// ==================== PROPERTY IMAGES UPLOAD CONFIGURATION ====================

const propertyImageStorage = multerStorageCloudinary({
  cloudinary: cloudinary,
  params: {
    folder: 'property-images',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    resource_type: 'image',
    transformation: [{ quality: 'auto' }]
  }
});

const propertyImageFileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|webp/;
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only image files (jpeg, jpg, png, webp) are allowed for property images'));
  }
};

const propertyImageUpload = multer({
  storage: propertyImageStorage,
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
  fileFilter: propertyImageFileFilter,
});

export const uploadPropertyImages = propertyImageUpload.array('images', 4);

// Delete KYC document from Cloudinary
export const deleteKycDocumentFromCloudinary = async (documentUrl) => {
  try {
    // Extract public_id from Cloudinary URL
    const parts = documentUrl.split('/');
    const filename = parts[parts.length - 1];
    // Remove file extension
    const filenameWithoutExt = filename.split('.')[0];
    const publicId = 'kyc-documents/' + filenameWithoutExt;

    // For PDFs, we need to specify resource_type as 'raw'
    const isPdf = documentUrl.toLowerCase().endsWith('.pdf');
    const result = await cloudinary.v2.uploader.destroy(publicId, {
      resource_type: isPdf ? 'raw' : 'image'
    });

    return result;
  } catch (error) {
    console.error('Error deleting KYC document from Cloudinary:', error);
    throw error;
  }
};

// Error handling middleware for multer
export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large.'
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message
    });
  } else if (err) {
    return res.status(400).json({
      success: false,
      message: err.message
    });
  }
  next();
};

export default cloudinary;