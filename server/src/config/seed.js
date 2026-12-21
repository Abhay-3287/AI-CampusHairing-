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
    description: 'Build accessible React interfaces, responsive layouts, and reusable design systems for web applications.',
    requiredSkills: ['React', 'JavaScript', 'CSS', 'REST APIs', 'TypeScript'],
  },
  {
    title: 'Backend Engineer',
    company: 'CloudForge',
    description: 'Design secure Node.js/Express REST APIs, authentication flows, and scalable MongoDB data models.',
    requiredSkills: ['Node.js', 'Express', 'MongoDB', 'REST APIs', 'Docker'],
  },
  {
    title: 'Full Stack Intern',
    company: 'CampusBridge',
    description: 'Develop end-to-end MERN features across frontend dashboards and backend APIs with automated testing.',
    requiredSkills: ['React', 'Node.js', 'MongoDB', 'Git', 'Testing'],
  },
  {
    title: 'Data Analyst',
    company: 'InsightWorks',
    description: 'Analyze placement and product datasets using SQL and Python to generate actionable readiness insights.',
    requiredSkills: ['SQL', 'Python', 'Excel', 'Tableau'],
  },
  {
    title: 'QA Automation Engineer',
    company: 'TestCraft',
    description: 'Build and maintain browser and API automation suites to ensure reliable, regression-free releases.',
    requiredSkills: ['JavaScript', 'Selenium', 'API Testing', 'Git', 'CI/CD'],
  },
];

export async function seedDemoData() {
  if (process.env.NODE_ENV === 'production' || process.env.SEED_DEMO_DATA === 'false') {
    return;
  }

  let admin = await User.findOne({ email: DEMO_ADMIN_EMAIL });
  if (!admin) {
    const passwordHash = await bcrypt.hash(DEMO_ADMIN_PASSWORD, 10);
    admin = await User.create({
      name: 'Placement Officer',
      email: DEMO_ADMIN_EMAIL,
      passwordHash,
      role: 'admin',
      provider: 'local',
    });
    console.log(`Seeded dev admin account: ${DEMO_ADMIN_EMAIL} / ${DEMO_ADMIN_PASSWORD}`);
  }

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
  if (jobCount === 0) {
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
