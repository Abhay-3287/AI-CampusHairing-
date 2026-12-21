import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import JobRole from '../models/JobRole.js';
import ResumeScan from '../models/ResumeScan.js';
import { analyzeResumeWithLLM } from '../services/llm.service.js';

export async function createScan(req, res, next) {
  if (!req.file) return res.status(400).json({ message: 'A PDF resume file is required.' });

  let resumeText;
  try {
    // Copy into a plain unpooled Uint8Array (not a pooled Node Buffer) for pdf.js v1.10 compatibility on Node 24.
    const arrayBuffer = new ArrayBuffer(req.file.buffer.byteLength);
    const pdfBytes = new Uint8Array(arrayBuffer);
    pdfBytes.set(req.file.buffer);
    const parsedPdf = await pdfParse(pdfBytes);
    resumeText = parsedPdf.text?.trim();
  } catch (err) {
    console.error('PDF parse failed:', err?.message || err);
    return res.status(400).json({ message: 'The uploaded file could not be read as a PDF.' });
  }

  if (!resumeText) return res.status(400).json({ message: 'The PDF does not contain extractable text.' });

  try {
    const jobRole = await JobRole.findOne({ _id: req.body.jobRoleId, isActive: true });
    if (!jobRole) return res.status(404).json({ message: 'Active job role not found.' });

    const analysis = await analyzeResumeWithLLM({ resumeText, jobRole });
    const scan = await ResumeScan.create({
      ...analysis,
      userId: req.user._id,
      jobRoleId: jobRole._id,
    });
    await scan.populate('jobRoleId', 'title company requiredSkills');

    return res.status(201).json({ scan });
  } catch (error) {
    return next(error);
  }
}

export async function createTextScan(req, res, next) {
  try {
    const jobRole = await JobRole.findOne({ _id: req.body.jobRoleId, isActive: true });
    if (!jobRole) return res.status(404).json({ message: 'Active job role not found.' });

    const analysis = await analyzeResumeWithLLM({ resumeText: req.body.resumeText, jobRole });
    const scan = await ResumeScan.create({
      ...analysis,
      userId: req.user._id,
      jobRoleId: jobRole._id,
    });
    await scan.populate('jobRoleId', 'title company requiredSkills');

    return res.status(201).json({ scan });
  } catch (error) {
    return next(error);
  }
}

export async function getMyScans(req, res, next) {
  try {
    const scans = await ResumeScan.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .populate('jobRoleId', 'title company requiredSkills');

    return res.status(200).json({ scans });
  } catch (error) {
    return next(error);
  }
}