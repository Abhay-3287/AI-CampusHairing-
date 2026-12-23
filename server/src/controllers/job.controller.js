import mongoose from 'mongoose';
import JobRole from '../models/JobRole.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function queryJobs(req, res, next, { activeOnly }) {
  try {
    const { page, limit, search, sortBy, status } = req.validatedQuery;
    const filter = {};

    if (activeOnly) {
      filter.isActive = true;
    } else if (status === 'active') {
      filter.isActive = true;
    } else if (status === 'inactive') {
      filter.isActive = false;
    }

    if (search) {
      const pattern = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { title: pattern },
        { company: pattern },
        { location: pattern },
        { requiredSkills: pattern },
      ];
    }

    const sort = sortBy === 'createdAt' ? { createdAt: -1 } : { [sortBy]: 1 };
    const [jobs, total] = await Promise.all([
      JobRole.find(filter)
        .sort(sort)
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('createdBy', 'name email role'),
      JobRole.countDocuments(filter),
    ]);

    return res.status(200).json({
      jobs,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getJobs(req, res, next) {
  return queryJobs(req, res, next, { activeOnly: true });
}

export async function getAdminJobs(req, res, next) {
  return queryJobs(req, res, next, { activeOnly: false });
}

export async function createJob(req, res, next) {
  try {
    const job = await JobRole.create({
      ...req.body,
      createdBy: req.user._id,
    });
    return res.status(201).json({ job });
  } catch (error) {
    next(error);
  }
}

export async function updateJob(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job role ID' });
    }

    const job = await JobRole.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true },
    );

    if (!job) return res.status(404).json({ message: 'Job role not found' });
    return res.status(200).json({ job });
  } catch (error) {
    next(error);
  }
}

export async function deactivateJob(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Invalid job role ID' });
    }

    const job = await JobRole.findByIdAndUpdate(
      req.params.id,
      { $set: { isActive: false } },
      { new: true, runValidators: true },
    );

    if (!job) return res.status(404).json({ message: 'Job role not found' });
    return res.status(200).json({ job });
  } catch (error) {
    next(error);
  }
}
