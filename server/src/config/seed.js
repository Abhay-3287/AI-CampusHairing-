import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import JobRole from '../models/JobRole.js';

const DEMO_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@campushire.ai';
const DEMO_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin@123';
const DEMO_STUDENT_EMAIL = process.env.SEED_STUDENT_EMAIL || 'student@campushire.ai';
const DEMO_STUDENT_PASSWORD = process.env.SEED_STUDENT_PASSWORD || 'Student@123';

const DEFAULT_JOB_ROLES = [
  {
    title: 'Frontend Developer',
    company: 'NovaTech',
    location: 'Bangalore / Hybrid',
    jobType: 'Full-time',
    salaryPackage: '8–12 LPA',
    eligibility: 'B.Tech / MCA, 2026 batch',
    description: 'Build accessible React interfaces, responsive layouts, and reusable design systems for web applications.',
    requiredSkills: ['React', 'JavaScript', 'CSS', 'REST APIs', 'TypeScript'],
  },
  {
    title: 'Backend Engineer',
    company: 'CloudForge',
    location: 'Pune / Remote',
    jobType: 'Full-time',
    salaryPackage: '10–14 LPA',
    eligibility: 'B.Tech / MCA CSE/IT',
    description: 'Design secure Node.js/Express REST APIs, authentication flows, and scalable MongoDB data models.',
    requiredSkills: ['Node.js', 'Express', 'MongoDB', 'REST APIs', 'Docker'],
  },
  {
    title: 'Full Stack Intern',
    company: 'CampusBridge',
    location: 'Remote',
    jobType: 'Internship',
    salaryPackage: '₹25,000/month',
    eligibility: 'Final-year MCA / B.Tech students',
    description: 'Develop end-to-end MERN features across frontend dashboards and backend APIs with automated testing.',
    requiredSkills: ['React', 'Node.js', 'MongoDB', 'Git', 'Testing'],
  },
  {
    title: 'Data Analyst',
    company: 'InsightWorks',
    location: 'Gurgaon',
    jobType: 'Full-time',
    salaryPackage: '6–9 LPA',
    eligibility: 'B.Tech / MCA / B.Sc',
    description: 'Analyze placement and product datasets using SQL and Python to generate actionable readiness insights.',
    requiredSkills: ['SQL', 'Python', 'Excel', 'Tableau'],
  },
  {
    title: 'QA Automation Engineer',
    company: 'TestCraft',
    location: 'Noida / Hybrid',
    jobType: 'Full-time',
    salaryPackage: '7–10 LPA',
    eligibility: 'B.Tech / MCA, 60%+ aggregate',
    description: 'Build and maintain browser and API automation suites to ensure reliable, regression-free releases.',
    requiredSkills: ['JavaScript', 'Selenium', 'API Testing', 'Git', 'CI/CD'],
  },
];

export async function ensureAdminAccount() {
  const isProd = process.env.NODE_ENV === 'production';
  const adminEmail = (
    process.env.ADMIN_EMAIL
    || process.env.SEED_ADMIN_EMAIL
    || (!isProd ? DEMO_ADMIN_EMAIL : '')
  ).trim().toLowerCase();
  const adminPassword = (
    process.env.ADMIN_PASSWORD
    || process.env.SEED_ADMIN_PASSWORD
    || (!isProd ? DEMO_ADMIN_PASSWORD : '')
  );
  const adminName = (process.env.ADMIN_NAME || 'Placement Admin').trim();

  if (!adminEmail || !adminPassword) {
    if (isProd) {
      console.warn('ADMIN_EMAIL / ADMIN_PASSWORD not set — skipping automatic admin account provisioning.');
    }
    return null;
  }

  let admin = await User.findOne({ email: adminEmail }).select('+passwordHash');
  if (!admin) {
    const passwordHash = await bcrypt.hash(adminPassword, 10);
    admin = await User.create({
      name: adminName,
      email: adminEmail,
      passwordHash,
      role: 'admin',
      provider: 'local',
    });
    console.log(`Admin account ready: ${adminEmail}`);
    return admin;
  }

  let changed = false;
  if (admin.role !== 'admin') {
    admin.role = 'admin';
    changed = true;
  }
  if (admin.provider !== 'local') {
    admin.provider = 'local';
    changed = true;
  }
  if (!admin.passwordHash || !(await bcrypt.compare(adminPassword, admin.passwordHash))) {
    admin.passwordHash = await bcrypt.hash(adminPassword, 10);
    changed = true;
  }
  if (changed) {
    await admin.save();
    console.log(`Admin account synced: ${adminEmail}`);
  }

  return admin;
}

export async function seedDemoData() {
  if (process.env.NODE_ENV === 'production' || process.env.SEED_DEMO_DATA === 'false') {
    return;
  }

  const admin = await ensureAdminAccount();

  let student = await User.findOne({ email: DEMO_STUDENT_EMAIL });
  if (!student) {
    const passwordHash = await bcrypt.hash(DEMO_STUDENT_PASSWORD, 10);
    student = await User.create({
      name: 'Demo Student',
      email: DEMO_STUDENT_EMAIL,
      passwordHash,
      role: 'student',
      provider: 'local',
    });
    console.log(`Seeded dev student account: ${DEMO_STUDENT_EMAIL} / ${DEMO_STUDENT_PASSWORD}`);
  }

  const jobCount = await JobRole.countDocuments();
  if (jobCount === 0 && admin) {
    await JobRole.insertMany(
      DEFAULT_JOB_ROLES.map((role) => ({
        ...role,
        isActive: true,
        createdBy: admin._id,
      })),
    );
    console.log(`Seeded ${DEFAULT_JOB_ROLES.length} sample job roles`);
  }
}
