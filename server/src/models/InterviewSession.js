import mongoose from 'mongoose';

const turnSchema = new mongoose.Schema(
  {
    question: String,
    answer: String,
    score: { type: Number, min: 0, max: 10 },
    feedback: String,
  },
  { _id: false },
);

const interviewSessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    jobRoleId: { type: mongoose.Schema.Types.ObjectId, ref: 'JobRole', required: true },
    status: { type: String, enum: ['in_progress', 'completed'], default: 'in_progress' },
    turns: [turnSchema],
    overallScore: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export default mongoose.models.InterviewSession || mongoose.model('InterviewSession', interviewSessionSchema);
