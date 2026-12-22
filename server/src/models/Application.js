
import mongoose from 'mongoose';

const applicationSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    company: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    jobRole: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    location: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    jobType: {
      type: String,
      trim: true,
      enum: ['Full-time', 'Internship', 'Part-time', 'Contract', 'Other'],
      default: 'Other',
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    appliedDate: {
      type: Date,
      default: Date.now,
    },
    status: {
      type: String,
      enum: ['Applied', 'Shortlisted', 'Interview', 'Selected', 'Rejected'],
      default: 'Applied',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    resumeData: {
  type: Buffer,
  select: false,
},
resumeFileName: {
  type: String,
  default: '',
},
resumeMimeType: {
  type: String,
  default: '',
},
resumeSize: {
  type: Number,
  default: 0,
},
  },
  { timestamps: true },
);

applicationSchema.index({ student: 1, createdAt: -1 });

export default mongoose.models.Application ||
  mongoose.model('Application', applicationSchema);
