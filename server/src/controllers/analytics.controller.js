import User from '../models/User.js';
import ResumeScan from '../models/ResumeScan.js';
import JobRole from '../models/JobRole.js';
import InterviewSession from '../models/InterviewSession.js';

export async function getBatchAnalytics(req, res, next) {
  try {
    const [
      totalStudents,
      totalScans,
      activeRoles,
      totalInterviews,
      scoreSummary,
      topMissingSkills,
    ] = await Promise.all([
      User.countDocuments({ role: 'student' }),
      ResumeScan.countDocuments(),
      JobRole.countDocuments({ isActive: true }),
      InterviewSession.countDocuments(),
      ResumeScan.aggregate([
        {
          $group: {
            _id: null,
            averageHeuristicScore: { $avg: '$heuristicScore' },
          },
        },
      ]),
      ResumeScan.aggregate([
        { $unwind: '$missingSkills' },
        { $group: { _id: '$missingSkills', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 5 },
        { $project: { _id: 0, skill: '$_id', count: 1 } },
      ]),
    ]);

    const averageHeuristicScore = scoreSummary.length
      ? Math.round(scoreSummary[0].averageHeuristicScore)
      : 0;

    return res.status(200).json({
      totalStudents,
      totalScans,
      activeRoles,
      totalInterviews,
      averageHeuristicScore,
      topMissingSkills,
    });
  } catch (error) {
    return next(error);
  }
}
