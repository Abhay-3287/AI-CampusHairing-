export const jobRoles = [
  { id: 'jr-1', title: 'Frontend Developer', company: 'NovaTech', description: 'Build accessible React interfaces and reusable design systems.', requiredSkills: ['React', 'JavaScript', 'CSS', 'REST APIs'], isActive: true },
  { id: 'jr-2', title: 'Backend Engineer', company: 'CloudForge', description: 'Create secure Node.js services and scalable MongoDB data models.', requiredSkills: ['Node.js', 'Express', 'MongoDB', 'REST APIs'], isActive: true },
  { id: 'jr-3', title: 'Data Analyst', company: 'InsightWorks', description: 'Analyze placement and business datasets to produce actionable insights.', requiredSkills: ['SQL', 'Python', 'Excel', 'Tableau'], isActive: true },
  { id: 'jr-4', title: 'Full Stack Intern', company: 'CampusBridge', description: 'Develop MERN features across frontend and backend applications.', requiredSkills: ['React', 'Node.js', 'MongoDB', 'Git'], isActive: true },
  { id: 'jr-5', title: 'QA Automation Engineer', company: 'TestCraft', description: 'Automate browser and API test suites for reliable releases.', requiredSkills: ['JavaScript', 'Selenium', 'API Testing', 'Git'], isActive: true },
];

export const resumeScans = [
  { id: 'scan-1', jobTitle: 'Frontend Developer', heuristicScore: 78, matchedSkills: ['React', 'JavaScript', 'CSS'], missingSkills: ['TypeScript', 'REST APIs'], createdAt: '2026-12-17' },
  { id: 'scan-2', jobTitle: 'Backend Engineer', heuristicScore: 64, matchedSkills: ['Node.js', 'MongoDB'], missingSkills: ['Express', 'Docker'], createdAt: '2026-12-15' },
  { id: 'scan-3', jobTitle: 'Full Stack Intern', heuristicScore: 82, matchedSkills: ['React', 'Node.js', 'Git'], missingSkills: ['Testing'], createdAt: '2026-12-10' },
];

export const batchAnalytics = {
  totalStudents: 248,
  totalScans: 536,
  averageHeuristicScore: 71,
  topMissingSkills: [
    { skill: 'System Design', count: 188 },
    { skill: 'TypeScript', count: 174 },
    { skill: 'Docker', count: 151 },
    { skill: 'SQL', count: 128 },
    { skill: 'Testing', count: 112 },
  ],
};
