import mongoose from 'mongoose';

const JOB_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract', 'Other'];

const jobRoleSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, maxlength: 3000 },
    requiredSkills: { type: [String], required: true },
    location: { type: String, trim: true, maxlength: 120, default: '' },
    jobType: { type: String, enum: JOB_TYPES, default: 'Full-time' },
    salaryPackage: { type: String, trim: true, maxlength: 100, default: '' },
    eligibility: { type: String, trim: true, maxlength: 300, default: '' },
    deadline: { type: Date, default: null },
    applyUrl: { type: String, trim: true, maxlength: 500, default: '' },
    isActive: { type: Boolean, default: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

export default mongoose.models.JobRole || mongoose.model('JobRole', jobRoleSchema);
