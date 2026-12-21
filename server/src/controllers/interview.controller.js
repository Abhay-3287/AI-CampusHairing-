import mongoose from 'mongoose';
import JobRole from '../models/JobRole.js';
import InterviewSession from '../models/InterviewSession.js';
import {
  generateInterviewQuestion,
  evaluateInterviewAnswer,
  TOTAL_INTERVIEW_QUESTIONS,
} from '../services/llm.service.js';

function calculateOverallScore(turns) {
  const scoredTurns = turns.filter((turn) => typeof turn.score === 'number');
  if (!scoredTurns.length) return 0;
  const averageOutOfTen = scoredTurns.reduce((sum, turn) => sum + turn.score, 0) / scoredTurns.length;
  return Math.round(averageOutOfTen * 10);
}

export async function startInterview(req, res, next) {
  try {
    const jobRole = await JobRole.findOne({ _id: req.body.jobRoleId, isActive: true });
    if (!jobRole) return res.status(404).json({ message: 'Active job role not found.' });

    const firstQuestion = await generateInterviewQuestion({ jobRole, previousTurns: [] });
    const session = await InterviewSession.create({
      userId: req.user._id,
      jobRoleId: jobRole._id,
      status: 'in_progress',
      turns: [{ question: firstQuestion }],
      overallScore: 0,
    });
    await session.populate('jobRoleId', 'title company requiredSkills');

    return res.status(201).json({ session, totalQuestions: TOTAL_INTERVIEW_QUESTIONS });
  } catch (error) {
    return next(error);
  }
}

export async function submitAnswer(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid interview session ID.' });
    }

    const session = await InterviewSession.findById(req.params.id)
      .populate('jobRoleId', 'title company requiredSkills');

    if (!session) return res.status(404).json({ message: 'Interview session not found.' });
    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden' });
    }
    if (session.status !== 'in_progress') {
      return res.status(400).json({ message: 'This interview session is already completed.' });
    }

    const lastIndex = session.turns.length - 1;
    const currentTurn = session.turns[lastIndex];
    if (!currentTurn || currentTurn.answer) {
      return res.status(400).json({ message: 'No pending question to answer.' });
    }

    const evaluation = await evaluateInterviewAnswer({
      jobRole: session.jobRoleId,
      question: currentTurn.question,
      answer: req.body.answer,
    });

    currentTurn.answer = req.body.answer;
    currentTurn.score = evaluation.score;
    currentTurn.feedback = evaluation.feedback;

    if (session.turns.length < TOTAL_INTERVIEW_QUESTIONS) {
      const nextQuestion = await generateInterviewQuestion({
        jobRole: session.jobRoleId,
        previousTurns: session.turns,
      });
      session.turns.push({ question: nextQuestion });
      session.overallScore = calculateOverallScore(session.turns);
    } else {
      session.status = 'completed';
      session.overallScore = calculateOverallScore(session.turns);
    }

    await session.save();
    return res.status(200).json({
      session,
      lastEvaluation: evaluation,
      totalQuestions: TOTAL_INTERVIEW_QUESTIONS,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getMyInterviews(req, res, next) {
  try {
    const sessions = await InterviewSession.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company');

    return res.status(200).json({ sessions, totalQuestions: TOTAL_INTERVIEW_QUESTIONS });
  } catch (error) {
    return next(error);
  }
}

export async function getInterviewById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid interview session ID.' });
    }

    const session = await InterviewSession.findById(req.params.id)
      .populate('jobRoleId', 'title company requiredSkills');

    if (!session) return res.status(404).json({ message: 'Interview session not found.' });
    if (session.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    return res.status(200).json({ session, totalQuestions: TOTAL_INTERVIEW_QUESTIONS });
  } catch (error) {
    return next(error);
  }
}
