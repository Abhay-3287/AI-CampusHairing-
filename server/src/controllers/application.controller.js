
import mongoose from 'mongoose';
import Application from '../models/Application.js';

function isValidPdf(file) {
  return (
    file &&
    file.mimetype === 'application/pdf' &&
    file.buffer?.subarray(0, 5).toString() === '%PDF-'
  );
}

function safeApplication(application) {
  const result = application.toObject();
  delete result.resumeData;
  return result;
}

const STATUSES = [
  'Applied',
  'Shortlisted',
  'Interview',
  'Selected',
  'Rejected',
];

const JOB_TYPES = [
  'Full-time',
  'Internship',
  'Part-time',
  'Contract',
  'Other',
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function getStudentId(req) {
  return req.user._id;
}

function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

function isValidJobUrl(url) {
  if (!url) return true;
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// GET: Student applications and statistics
export async function getApplications(req, res, next) {
  try {
    const student = getStudentId(req);
    const { status, search } = req.query;

    const filter = { student };

    if (status && status !== 'All') {
      if (!STATUSES.includes(status)) {
        return res.status(400).json({ message: 'Invalid application status' });
      }
      filter.status = status;
    }

    if (search?.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { company: pattern },
        { jobRole: pattern },
        { location: pattern },
      ];
    }

    const [applications, total, groupedStats] = await Promise.all([
      Application.find(filter).sort({ appliedDate: -1, createdAt: -1 }),
      Application.countDocuments({ student }),
      Application.aggregate([
        { $match: { student: new mongoose.Types.ObjectId(String(student)) } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const stats = {
      total,
      Applied: 0,
      Shortlisted: 0,
      Interview: 0,
      Selected: 0,
      Rejected: 0,
    };

    groupedStats.forEach((item) => {
      stats[item._id] = item.count;
    });

    return res.status(200).json({ applications, stats });
  } catch (error) {
    next(error);
  }
}

// POST: Create application
export async function createApplication(req, res, next) {
  try {
    const {
      company, jobRole, location, jobType,
      jobUrl, appliedDate, status, notes,
    } = req.body;

    if (
      typeof company !== 'string' || !company.trim() ||
      typeof jobRole !== 'string' || !jobRole.trim()
    ) {
      return res.status(400).json({
        message: 'Company and job role are required',
      });
    }

    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ message: 'Invalid application status' });
    }

    if (jobType && !JOB_TYPES.includes(jobType)) {
      return res.status(400).json({ message: 'Invalid job type' });
    }

    if (appliedDate && Number.isNaN(Date.parse(appliedDate))) {
      return res.status(400).json({ message: 'Invalid application date' });
    }

    if (!isValidJobUrl(jobUrl)) {
      return res.status(400).json({ message: 'Job posting URL must start with http:// or https://' });
    }

    if (req.file && !isValidPdf(req.file)) {
      return res.status(400).json({ message: 'Invalid PDF file.' });
    }

    const application = await Application.create({
      student: getStudentId(req),
      company: company.trim(),
      jobRole: jobRole.trim(),
      location,
      jobType,
      jobUrl,
      appliedDate,
      status,
      notes,
      ...(req.file ? {
        resumeData: req.file.buffer,
        resumeFileName: req.file.originalname,
        resumeMimeType: 'application/pdf',
        resumeSize: req.file.size,
      } : {}),
    });

    return res.status(201).json({
      message: 'Application added successfully',
      application: safeApplication(application),
    });
  } catch (error) {
    next(error);
  }
}
// PATCH: Update application
export async function updateApplication(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }

    if (req.file && !isValidPdf(req.file)) {
      return res.status(400).json({ message: 'Invalid PDF file.' });
    }

    const allowedFields = [
      'company', 'jobRole', 'location', 'jobType',
      'jobUrl', 'appliedDate', 'status', 'notes',
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0 && !req.file) {
      return res.status(400).json({
        message: 'No valid fields or resume to update',
      });
    }

    if (
      updates.company !== undefined &&
      (typeof updates.company !== 'string' || !updates.company.trim())
    ) {
      return res.status(400).json({ message: 'Valid company name is required' });
    }

    if (
      updates.jobRole !== undefined &&
      (typeof updates.jobRole !== 'string' || !updates.jobRole.trim())
    ) {
      return res.status(400).json({ message: 'Valid job role is required' });
    }

    if (updates.status && !STATUSES.includes(updates.status)) {
      return res.status(400).json({ message: 'Invalid application status' });
    }

    if (updates.jobType && !JOB_TYPES.includes(updates.jobType)) {
      return res.status(400).json({ message: 'Invalid job type' });
    }

    if (
      updates.appliedDate &&
      Number.isNaN(Date.parse(updates.appliedDate))
    ) {
      return res.status(400).json({ message: 'Invalid application date' });
    }

    if (updates.jobUrl !== undefined && !isValidJobUrl(updates.jobUrl)) {
      return res.status(400).json({ message: 'Job posting URL must start with http:// or https://' });
    }

    if (updates.company) updates.company = updates.company.trim();
    if (updates.jobRole) updates.jobRole = updates.jobRole.trim();

    const application = await Application.findOne({
      _id: id,
      student: getStudentId(req),
    });

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    Object.assign(application, updates);

    if (req.file) {
      application.resumeData = req.file.buffer;
      application.resumeFileName = req.file.originalname;
      application.resumeMimeType = 'application/pdf';
      application.resumeSize = req.file.size;
    }

    await application.save();

    return res.status(200).json({
      message: 'Application updated successfully',
      application: safeApplication(application),
    });
  } catch (error) {
    next(error);
  }
}

// GET: Download student's application resume
export async function downloadApplicationResume(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }

    const application = await Application.findOne({
      _id: id,
      student: getStudentId(req),
    }).select('+resumeData');

    if (!application || !application.resumeData) {
      return res.status(404).json({ message: 'Resume not found' });
    }

    const fileName = (application.resumeFileName || 'resume.pdf')
      .replace(/[^a-zA-Z0-9._-]/g, '_');

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `${req.query.preview === "true" ? "inline" : "attachment"}; filename="${fileName}"`,
    );
    res.setHeader('Content-Length', application.resumeData.length);

    return res.send(application.resumeData);
  } catch (error) {
    next(error);
  }
}
// DELETE: Delete application
export async function deleteApplication(req, res, next) {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({ message: 'Invalid application ID' });
    }

    const application = await Application.findOneAndDelete({
      _id: id,
      student: getStudentId(req),
    });

    if (!application) {
      return res.status(404).json({ message: 'Application not found' });
    }

    return res.status(200).json({
      message: 'Application deleted successfully',
    });
  } catch (error) {
    next(error);
  }
}



