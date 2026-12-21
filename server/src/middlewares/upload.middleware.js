import multer from 'multer';

const MAX_RESUME_SIZE = 5 * 1024 * 1024;

const parseResumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_RESUME_SIZE, files: 1 },
  fileFilter(req, file, callback) {
    if (file.mimetype !== 'application/pdf') {
      const error = new Error('Only application/pdf files are allowed.');
      error.statusCode = 400;
      return callback(error);
    }
    return callback(null, true);
  },
}).single('resume');

export function uploadResume(req, res, next) {
  parseResumeUpload(req, res, (error) => {
    if (!error) return next();

    const message = error.code === 'LIMIT_FILE_SIZE'
      ? 'Resume PDF must be 5 MB or smaller.'
      : error.message || 'Resume upload failed.';
    return res.status(error.statusCode || 400).json({ message });
  });
}