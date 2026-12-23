
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';

import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';
import mammoth from 'mammoth/mammoth.browser';
import pdfWorker from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const features = [
  {
    title: 'Resume skill-gap analysis',
    description: 'Upload your resume and discover skills you need to improve.',
    icon: '\u{1F4C4}',
    path: '/resume-scanner',
    color: 'bg-blue-100',
  },
  {
    title: 'Job role matching',
    description: 'Explore job opportunities matching your skills and profile.',
    icon: '\u{1F3AF}',
    path: '/jobs',
    color: 'bg-purple-100',
  },
  {
    title: 'AI mock interviews',
    description: 'Practice role-based interviews and improve your confidence.',
    icon: '\u{1F916}',
    path: '/mock-interview',
    color: 'bg-emerald-100',
  },
  {
    title: 'Batch readiness analytics',
    description: 'Monitor placement readiness and student performance.',
    icon: '\u{1F4CA}',
    path: '/admin',
    color: 'bg-orange-100',
  },
];

const atsTools = [
  {
    id: 'ats',
    icon: '\u{1F4CA}',
    title: 'ATS Score Calculator',
    description: 'Check your resume ATS compatibility score.',
  },
  {
    id: 'keywords',
    icon: '\u{1F511}',
    title: 'Keyword Match Checker',
    description: 'Find important job description keywords missing in your resume.',
  },
  {
    id: 'format',
    icon: '\u{1F4DD}',
    title: 'Resume Format Checker',
    description: 'Check basic formatting and readability indicators.',
  },
  {
    id: 'job',
    icon: '\u{1F3AF}',
    title: 'Job Match Calculator',
    description: 'Estimate how closely your resume matches a job description.',
  },
  {
    id: 'complete',
    icon: '\u{2705}',
    title: 'Resume Completeness Checker',
    description: 'Check whether your resume includes important sections.',
  },
];

const stopWords = new Set([
  'about', 'above', 'across', 'after', 'again', 'against', 'also',
  'among', 'and', 'any', 'are', 'because', 'been', 'before', 'being',
  'below', 'between', 'both', 'but', 'can', 'could', 'did', 'does',
  'doing', 'down', 'during', 'each', 'few', 'for', 'from', 'further',
  'had', 'has', 'have', 'having', 'here', 'him', 'his', 'how', 'into',
  'its', 'itself', 'just', 'more', 'most', 'must', 'not', 'now',
  'only', 'other', 'our', 'out', 'over', 'own', 'same', 'should',
  'some', 'such', 'than', 'that', 'the', 'their', 'them', 'then',
  'there', 'these', 'they', 'this', 'those', 'through', 'under',
  'until', 'very', 'was', 'were', 'what', 'when', 'where', 'which',
  'while', 'who', 'will', 'with', 'would', 'you', 'your', 'using',
  'use', 'used', 'work', 'working', 'worked', 'experience', 'years',
  'year', 'ability', 'required', 'requirements', 'responsibilities',
  'responsibility', 'candidate', 'role', 'position', 'job', 'company',
  'team', 'teams', 'strong', 'good', 'great', 'excellent', 'join',
  'looking', 'seeking', 'hiring', 'ideal', 'preferred', 'plus',
  'bonus', 'skills', 'skill', 'knowledge', 'understanding', 'familiar',
  'familiarity', 'build', 'building', 'develop', 'developing', 'help',
  'support', 'ensure', 'including', 'related', 'relevant', 'based',
  'well', 'within', 'across', 'able', 'new', 'high', 'quality',
  'full', 'time', 'part', 'remote', 'hybrid', 'onsite', 'salary',
  'benefits', 'apply', 'equal', 'opportunity', 'employer', 'etc',
  'per', 'day', 'week', 'month', 'one', 'two', 'three', 'four', 'five',
  'degree', 'bachelor', 'master', 'field', 'similar', 'equivalent',
  'written', 'verbal', 'end', 'best', 'practices', 'tools', 'systems',
  'projects', 'project', 'solutions', 'solution', 'products', 'product',
  'environment', 'fast', 'paced', 'dynamic', 'collaborate', 'closely',
]);

const KNOWN_SKILLS = [
  'javascript', 'typescript', 'python', 'java', 'c++', 'c#', 'golang',
  'rust', 'php', 'ruby', 'kotlin', 'swift', 'dart', 'scala', 'sql',
  'html', 'css', 'sass', 'tailwind', 'bootstrap', 'react', 'next.js', 'vue',
  'angular', 'redux', 'node.js', 'express', 'nestjs', 'django', 'flask',
  'fastapi', 'spring boot', 'spring', '.net', 'graphql', 'rest api', 'rest',
  'websocket', 'microservices', 'mongodb', 'mongoose', 'postgresql', 'mysql',
  'sqlite', 'redis', 'firebase', 'supabase', 'prisma', 'elasticsearch',
  'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'linux', 'nginx', 'ci/cd',
  'github actions', 'jenkins', 'terraform', 'git', 'github', 'gitlab',
  'jira', 'postman', 'figma', 'webpack', 'vite', 'jest', 'vitest',
  'cypress', 'playwright', 'selenium', 'junit', 'pytest', 'unit testing',
  'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'pandas',
  'numpy', 'scikit-learn', 'nlp', 'llm', 'power bi', 'tableau', 'excel',
  'data structures', 'algorithms', 'oop', 'system design', 'agile', 'scrum',
  'oauth', 'jwt', 'security', 'testing', 'debugging', 'api', 'react native',
  'flutter', 'android', 'ios', 'shadcn', 'storybook', 'vercel', 'netlify',
  'communication', 'leadership', 'problem solving', 'teamwork',
];

const SKILL_ALIASES = {
  javascript: ['javascript', 'js', 'es6', 'ecmascript'],
  typescript: ['typescript', 'ts'],
  react: ['react', 'reactjs', 'react.js'],
  'next.js': ['next.js', 'nextjs'],
  'node.js': ['node.js', 'nodejs', 'node js'],
  express: ['express', 'expressjs', 'express.js'],
  mongodb: ['mongodb', 'mongo'],
  postgresql: ['postgresql', 'postgres'],
  tailwind: ['tailwind', 'tailwindcss'],
  'rest api': ['rest api', 'rest apis', 'restful', 'restful api', 'restful apis'],
  'ci/cd': ['ci/cd', 'cicd', 'continuous integration', 'continuous deployment'],
  'machine learning': ['machine learning', 'ml'],
  'deep learning': ['deep learning', 'dl'],
  'data structures': ['data structures', 'dsa'],
  'unit testing': ['unit testing', 'unit test', 'unit tests'],
  'object-oriented programming': ['oop', 'object oriented', 'object-oriented'],
  aws: ['aws', 'amazon web services'],
  gcp: ['gcp', 'google cloud'],
  html: ['html', 'html5'],
  css: ['css', 'css3'],
  vue: ['vue', 'vuejs', 'vue.js'],
  angular: ['angular', 'angularjs'],
  kubernetes: ['kubernetes', 'k8s'],
};

const STRONG_ACTION_VERBS = [
  'developed', 'built', 'designed', 'implemented', 'engineered', 'architected',
  'optimized', 'reduced', 'increased', 'improved', 'automated', 'deployed',
  'launched', 'led', 'mentored', 'migrated', 'integrated', 'created',
  'delivered', 'refactored', 'scaled', 'tested', 'analyzed', 'streamlined',
  'resolved', 'achieved', 'accelerated', 'spearheaded', 'established',
  'maintained', 'configured', 'published', 'authored', 'debugged', 'shipped',
  'boosted', 'saved', 'eliminated', 'transformed', 'orchestrated', 'collaborated',
];

const WEAK_PHRASES = [
  'responsible for', 'worked on', 'helped with', 'assisted in',
  'duties included', 'tasked with', 'hardworking', 'go-getter',
  'self-starter', 'detail-oriented', 'passionate about',
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsTerm(text, term) {
  const escaped = escapeRegExp(term.trim().toLowerCase());
  if (!escaped) return false;
  return new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, 'i').test(text);
}

function matchesKeyword(text, keyword) {
  const lower = keyword.toLowerCase();
  if (containsTerm(text, lower)) return true;
  const aliases = SKILL_ALIASES[lower];
  if (aliases) {
    return aliases.some((alias) => containsTerm(text, alias));
  }
  return false;
}

function detectKnownSkills(text) {
  const lower = text.toLowerCase();
  return KNOWN_SKILLS.filter((skill) => matchesKeyword(lower, skill));
}

function isLowQualityText(text) {
  const cleaned = text.trim().toLowerCase();
  const alphaWords = cleaned.match(/[a-z]{2,}/g) || [];
  if (alphaWords.length < 15) return true;

  const uniqueChars = new Set(cleaned.replace(/\s+/g, ''));
  if (uniqueChars.size < 10) return true;

  const uniqueWords = new Set(alphaWords);
  if (alphaWords.length >= 25 && uniqueWords.size / alphaWords.length < 0.22) {
    return true;
  }

  return false;
}

async function extractFileText(file) {
  const extension = file.name.split('.').pop().toLowerCase();

  if (file.size > 10 * 1024 * 1024) {
    throw new Error('File size must be less than 10 MB.');
  }

  if (extension === 'txt') {
    return await file.text();
  }

  if (extension === 'pdf') {
    const buffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
      data: new Uint8Array(buffer),
    }).promise;

    let extractedText = '';

    for (
      let pageNumber = 1;
      pageNumber <= pdf.numPages;
      pageNumber++
    ) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      extractedText += content.items
        .map((item) => item.str || '')
        .join(' ') + '\n';
    }

    return extractedText;
  }

  if (extension === 'docx') {
    const buffer = await file.arrayBuffer();

    const result = await mammoth.extractRawText({
      arrayBuffer: buffer,
    });

    return result.value;
  }

  throw new Error('Only PDF, DOCX and TXT files are supported.');
}

function getKeywords(text) {
  const lower = text.toLowerCase();
  const skillHits = KNOWN_SKILLS.filter((skill) => matchesKeyword(lower, skill));

  const words = lower.match(/[a-z][a-z0-9+#.-]{1,}/g) || [];
  const frequency = new Map();
  for (const raw of words) {
    const word = raw.replace(/[.-]+$/, '');
    if (word.length <= 2 || stopWords.has(word) || /^\d+$/.test(word)) continue;
    frequency.set(word, (frequency.get(word) || 0) + 1);
  }

  const rankedWords = [...frequency.entries()]
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([word]) => word);

  const combined = [...new Set([...skillHits, ...rankedWords])];
  return combined.slice(0, 35);
}

function getKeywordAnalysis(resume, jobDescription) {
  const keywords = getKeywords(jobDescription);
  const lowerResume = resume.toLowerCase();

  const matched = keywords.filter((word) => matchesKeyword(lowerResume, word));
  const missing = keywords.filter((word) => !matched.includes(word));

  const score = keywords.length
    ? Math.round((matched.length / keywords.length) * 100)
    : 0;

  return { matched, missing, score };
}

function countQuantifiedMetrics(text) {
  const matches = new Set();
  const patterns = [
    /\b\d+(?:\.\d+)?\s*%/g,
    /(?:[$₹€£]|rs\.?|inr|usd)\s*\d[\d,]*(?:\.\d+)?\s*[kmb]?/gi,
    /\b\d+(?:\.\d+)?[kmb]\+?\b/gi,
    /\b\d+(?:\.\d+)?x\b/gi,
    /\b\d+\+?\s*(?:users|customers|clients|requests|apis?|endpoints?|pages|students|teams?|members?|bugs?|tests?|records|downloads|stars|views|orders|transactions|projects?|features?|components?|ms|milliseconds|seconds?|minutes?|hours?|days?|weeks?|months?)\b/gi,
    /\b(?:reduced|increased|improved|saved|grew|boosted|cut|accelerated|achieved|processed|handled|served|generated|delivered)\b[^.\n]{0,35}\b\d+/gi,
  ];

  for (const pattern of patterns) {
    const found = text.match(pattern) || [];
    for (const item of found) {
      matches.add(item.trim().toLowerCase());
    }
  }

  return matches.size;
}

function scoreAtsResume(text, jobDescription) {
  const normalized = text.toLowerCase();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasJd = jobDescription.trim().length >= 30;
  const suggestions = [];

  if (isLowQualityText(text)) {
    return {
      type: 'ats',
      title: 'Estimated ATS Compatibility',
      score: 12,
      hasJd: false,
      checks: [
        {
          name: 'Content validity',
          score: 0,
          maxScore: 100,
          detail: 'The text is too short, repetitive, or does not resemble a readable resume.',
          pass: false,
        },
      ],
      suggestions: [
        'Upload or paste a complete resume with at least 200 words (contact info, education, skills, and projects/experience).',
      ],
      wordCount,
      metricsCount: 0,
      skillsCount: 0,
    };
  }

  // Weights always sum to exactly 100.
  const weights = hasJd
    ? { jd: 30, impact: 15, skills: 15, experience: 15, format: 15, contact: 10 }
    : { jd: 0, impact: 20, skills: 20, experience: 20, education: 10, format: 20, contact: 10 };

  const checks = [];

  // 1. Contact & Online Presence (10 pts)
  const hasEmail = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(text);
  const hasPhone = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}|\d{5}[\s.-]?\d{5})\b/.test(text);
  const hasLinkedIn = /linkedin\.com\/in\/|linkedin/i.test(normalized);
  const hasPortfolio = /github\.com\/|github|gitlab\.com\/|portfolio|leetcode|hackerrank|behance|dribbble/i.test(normalized);

  const contactScore =
    (hasEmail ? 3 : 0) +
    (hasPhone ? 3 : 0) +
    (hasLinkedIn ? 2 : 0) +
    (hasPortfolio ? 2 : 0);

  const missingContact = [];
  if (!hasEmail) missingContact.push('email');
  if (!hasPhone) missingContact.push('phone');
  if (!hasLinkedIn) missingContact.push('LinkedIn');
  if (!hasPortfolio) missingContact.push('GitHub/portfolio');

  if (!hasEmail || !hasPhone) {
    suggestions.push('Add a clear email address and phone number in your header.');
  }
  if (!hasLinkedIn || !hasPortfolio) {
    suggestions.push(`Add your ${[!hasLinkedIn && 'LinkedIn', !hasPortfolio && 'GitHub/portfolio'].filter(Boolean).join(' and ')} profile link for stronger recruiter trust.`);
  }

  checks.push({
    name: 'Contact & online profiles',
    score: contactScore,
    maxScore: weights.contact,
    pass: contactScore >= Math.ceil(weights.contact * 0.7),
    detail: missingContact.length
      ? `Missing: ${missingContact.join(', ')}`
      : 'Email, phone, LinkedIn, and portfolio/GitHub detected.',
  });

  // 2. Job Description Match (30 pts when JD provided)
  let keywordResult = null;
  if (hasJd) {
    keywordResult = getKeywordAnalysis(text, jobDescription);
    const ratio = keywordResult.score / 100;
    const jdScore = Math.round(ratio * weights.jd);

    if (keywordResult.missing.length > 0) {
      const topMissing = keywordResult.missing.slice(0, 6).join(', ');
      suggestions.push(`Include relevant missing JD keywords that you genuinely know: ${topMissing}.`);
    }

    checks.push({
      name: 'Job description keyword match',
      score: jdScore,
      maxScore: weights.jd,
      pass: ratio >= 0.65,
      detail: `${keywordResult.matched.length} of ${keywordResult.matched.length + keywordResult.missing.length} key JD terms matched (${keywordResult.score}%).`,
    });
  }

  // 3. Technical / Core Skills Breadth (15 or 20 pts)
  const detectedSkills = detectKnownSkills(text);
  const hasSkillsHeading = /\b(skills|technical skills|core competencies|tech stack|technologies)\b/i.test(normalized);
  const skillDepthMax = weights.skills - 3;
  // Scale: 12+ distinct relevant skills earns full depth credit.
  const skillDepthRatio = Math.min(1, detectedSkills.length / 12);
  const skillsScore = (hasSkillsHeading ? 3 : 0) + Math.round(skillDepthRatio * skillDepthMax);

  if (!hasSkillsHeading) {
    suggestions.push('Add a dedicated "Skills" section so ATS parsers extract your tech stack cleanly.');
  }
  if (detectedSkills.length < 6) {
    suggestions.push(`Only ${detectedSkills.length} recognizable skill(s) found. List concrete tools, languages, frameworks, and databases you know.`);
  }

  checks.push({
    name: 'Skills depth & relevance',
    score: skillsScore,
    maxScore: weights.skills,
    pass: skillsScore >= Math.ceil(weights.skills * 0.7),
    detail: `${detectedSkills.length} recognizable skill(s) detected${hasSkillsHeading ? ' with Skills section' : ' (no dedicated Skills heading)'}.`,
  });

  // 4. Experience, Projects & Action Verbs (15 or 20 pts)
  const hasExpOrProjHeading = /\b(experience|work experience|internship|internships|employment|projects|academic projects|personal projects)\b/i.test(normalized);
  const strongVerbsFound = STRONG_ACTION_VERBS.filter((verb) => containsTerm(normalized, verb));
  const weakPhrasesFound = WEAK_PHRASES.filter((phrase) => normalized.includes(phrase));
  const dateMentions = (text.match(/\b(?:19|20)\d{2}\b|\b(?:present|current)\b/gi) || []).length;

  let expScore = 0;
  if (hasExpOrProjHeading) expScore += 4;
  expScore += Math.min(7, strongVerbsFound.length >= 6 ? 7 : strongVerbsFound.length + (strongVerbsFound.length >= 2 ? 1 : 0));
  expScore += dateMentions >= 2 ? 4 : dateMentions === 1 ? 2 : 0;
  if (weights.experience === 20) {
    const projectMentions = (normalized.match(/\b(project|built|developed|implemented|internship|engineer|developer|analyst)\b/g) || []).length;
    expScore += projectMentions >= 6 ? 5 : projectMentions >= 3 ? 3 : projectMentions >= 1 ? 1 : 0;
  }
  if (weakPhrasesFound.length >= 2 && strongVerbsFound.length < 4) {
    expScore = Math.max(0, expScore - 2);
  }
  expScore = Math.min(weights.experience, expScore);

  if (!hasExpOrProjHeading) {
    suggestions.push('Add clear "Experience" and/or "Projects" headings with descriptions of what you built.');
  }
  if (strongVerbsFound.length < 4) {
    suggestions.push('Start bullet points with strong action verbs (e.g., Built, Designed, Optimized, Automated, Reduced).');
  }
  if (dateMentions < 2) {
    suggestions.push('Include start and end dates (e.g., Jan 2025 – Present) on roles, internships, and projects.');
  }
  if (weakPhrasesFound.length > 0) {
    suggestions.push(`Replace generic phrases (${weakPhrasesFound.slice(0, 2).join(', ')}) with concrete actions and outcomes.`);
  }

  checks.push({
    name: 'Experience, projects & action verbs',
    score: expScore,
    maxScore: weights.experience,
    pass: expScore >= Math.ceil(weights.experience * 0.7),
    detail: `${strongVerbsFound.length} strong action verb(s), ${dateMentions} date reference(s)${weakPhrasesFound.length ? `, ${weakPhrasesFound.length} weak phrase(s)` : ''}.`,
  });

  // 5. Quantified Impact & Metrics (15 or 20 pts)
  const metricsCount = countQuantifiedMetrics(text);
  let impactRatio = 0;
  if (metricsCount >= 6) impactRatio = 1;
  else if (metricsCount >= 4) impactRatio = 0.85;
  else if (metricsCount === 3) impactRatio = 0.68;
  else if (metricsCount === 2) impactRatio = 0.5;
  else if (metricsCount === 1) impactRatio = 0.3;
  else impactRatio = strongVerbsFound.length >= 3 ? 0.08 : 0;

  const impactScore = Math.round(impactRatio * weights.impact);
  if (metricsCount < 3) {
    suggestions.push('Quantify your impact with numbers (e.g., "Improved load time by 35%", "Built 12 REST APIs", "Served 500+ users").');
  }

  checks.push({
    name: 'Quantified impact & achievements',
    score: impactScore,
    maxScore: weights.impact,
    pass: metricsCount >= 3,
    detail: metricsCount === 0
      ? 'No measurable metrics found (%, counts, latency, revenue, scale).'
      : `${metricsCount} quantified metric(s) found.`,
  });

  // 6. Education & Certifications (10 pts when no JD provided)
  if (!hasJd) {
    const hasEduHeading = /\b(education|academic background|academics)\b/i.test(normalized);
    const hasDegree = /\b(b\.?\s?tech|b\.?\s?e|m\.?\s?tech|mca|bca|b\.?\s?sc|m\.?\s?sc|mba|bachelor|master|diploma|ph\.?d)\b/i.test(normalized);
    const hasGradeOrYear = /\b(cgpa|gpa|percentage|%|grade|first class|distinction)\b/i.test(normalized) || /\b(?:20\d{2}|19\d{2})\b/.test(text);
    const hasCert = /\b(certification|certifications|certificate|certified|coursera|udemy|aws certified|nptel|hackathon|achievement|achievements|award|awards)\b/i.test(normalized);

    const eduScore =
      (hasEduHeading ? 2 : 0) +
      (hasDegree ? 4 : 0) +
      (hasGradeOrYear ? 2 : 0) +
      (hasCert ? 2 : 0);

    if (!hasDegree || !hasEduHeading) {
      suggestions.push('Add an "Education" section listing your degree, college, and graduation year.');
    }
    if (!hasCert) {
      suggestions.push('Include relevant certifications, hackathons, or achievements to stand out.');
    }

    checks.push({
      name: 'Education & certifications',
      score: eduScore,
      maxScore: weights.education,
      pass: eduScore >= 7,
      detail: `${hasDegree ? 'Degree found' : 'No degree detected'}${hasCert ? ', certifications/achievements included' : ', no certifications/achievements found'}.`,
    });
  }

  // 7. Formatting, Structure & ATS Readability (15 or 20 pts)
  const standardHeadings = ['summary', 'objective', 'education', 'skills', 'projects', 'experience', 'internship', 'certifications', 'achievements']
    .filter((heading) => new RegExp(`\\b${heading}\\b`, 'i').test(normalized));
  const headingCount = standardHeadings.length;

  const bulletCount = (text.match(/[\u2022\u25CF\u25AA\u25E6]|(?:^|\n)\s*[-*]\s+/g) || []).length;
  const firstPersonCount = (text.match(/\b(i|me|my|myself)\b/gi) || []).length;
  const specialCharRatio = (text.match(/[!@#$%^&*_=+<>~`\\|]/g) || []).length / Math.max(1, text.length);

  let formatScore = 0;
  // Headings (max 4 with JD, max 5 without JD)
  const maxHeadings = weights.format === 15 ? 4 : 5;
  formatScore += Math.min(maxHeadings, headingCount >= 5 ? 5 : headingCount >= 4 ? 4 : headingCount >= 3 ? 3 : headingCount >= 2 ? 2 : headingCount >= 1 ? 1 : 0);
  // Word count (max 4 with JD, max 5 without JD)
  const maxWords = weights.format === 15 ? 4 : 5;
  if (wordCount >= 300 && wordCount <= 900) formatScore += maxWords;
  else if (wordCount >= 220 && wordCount <= 1150) formatScore += Math.min(maxWords, 4);
  else if (wordCount >= 150 && wordCount <= 1400) formatScore += 2;
  else if (wordCount >= 80) formatScore += 1;
  // Bullets (max 4)
  formatScore += bulletCount >= 4 ? 4 : bulletCount >= 2 ? 2 : bulletCount === 1 ? 1 : 0;
  // Clean symbols (max 3) & first-person tone (max 3 without JD)
  formatScore += specialCharRatio < 0.025 ? 3 : specialCharRatio < 0.05 ? 1 : 0;
  if (weights.format === 20) {
    formatScore += firstPersonCount <= 1 ? 3 : firstPersonCount <= 4 ? 2 : 0;
  }
  formatScore = Math.min(weights.format, formatScore);

  if (wordCount < 250) {
    suggestions.push(`Your resume is quite short (${wordCount} words). Aim for 300–800 words with concrete project/role details.`);
  } else if (wordCount > 1100) {
    suggestions.push(`Your resume is long (${wordCount} words). Trim filler so recruiters and ATS parsers stay focused (ideally 1–2 pages, 350–900 words).`);
  }
  if (bulletCount < 3) {
    suggestions.push('Format experience and project details as concise bullet points instead of long paragraphs.');
  }
  if (headingCount < 4) {
    suggestions.push('Use standard ATS-friendly headings: Summary, Education, Skills, Experience/Projects, Certifications.');
  }
  if (firstPersonCount > 3) {
    suggestions.push(`Avoid first-person pronouns ("I", "my", "me") — found ${firstPersonCount} occurrence(s).`);
  }

  checks.push({
    name: 'Structure, formatting & readability',
    score: formatScore,
    maxScore: weights.format,
    pass: formatScore >= Math.ceil(weights.format * 0.7),
    detail: `${wordCount} words, ${headingCount} standard heading(s), ${bulletCount} bullet(s), ${firstPersonCount} first-person pronoun(s).`,
  });

  const totalScore = Math.max(
    0,
    Math.min(100, checks.reduce((sum, item) => sum + item.score, 0)),
  );

  return {
    type: 'ats',
    title: hasJd ? 'ATS Job Match & Resume Score' : 'General ATS Resume Score',
    score: totalScore,
    hasJd,
    checks,
    suggestions: suggestions.slice(0, 6),
    matched: keywordResult?.matched || [],
    missing: keywordResult?.missing || [],
    detectedSkills,
    wordCount,
    metricsCount,
    skillsCount: detectedSkills.length,
  };
}

function getResumeSections(resume) {
  const text = resume.toLowerCase();

  return [
    {
      name: 'Contact information',
      found: /@/.test(text) || /\b\d{10}\b/.test(text),
    },
    {
      name: 'Professional summary',
      found: /summary|objective|profile/.test(text),
    },
    {
      name: 'Education',
      found: /education|university|college|degree|bachelor|master/.test(text),
    },
    {
      name: 'Skills',
      found: /skills|technologies|technical expertise/.test(text),
    },
    {
      name: 'Projects',
      found: /projects|project experience/.test(text),
    },
    {
      name: 'Work experience',
      found: /experience|employment|internship|work history/.test(text),
    },
    {
      name: 'Certifications',
      found: /certification|certificates|certified/.test(text),
    },
  ];
}

function calculateTool(toolId, resume, jobDescription) {
  const text = resume.trim();

  if (!text) {
    return {
      error: 'Please upload or paste your resume first.',
    };
  }

  if (toolId === 'ats') {
    return scoreAtsResume(text, jobDescription);
  }
  if (toolId === 'keywords' || toolId === 'job') {
    if (!jobDescription.trim()) {
      return {
        error: 'Please upload or paste a Job Description first.',
      };
    }

    return {
      type: 'keywords',
      title: toolId === 'job'
        ? 'Estimated Job Match'
        : 'Keyword Analysis',
      ...getKeywordAnalysis(text, jobDescription),
    };
  }

  if (toolId === 'format') {
    const checks = [
      {
        name: 'Email address included',
        pass: /[^\s@]+@[^\s@]+\.[^\s@]+/.test(text),
      },
      {
        name: 'Phone number included',
        pass: /\b\d{10}\b/.test(text),
      },
      {
        name: 'Clear section headings',
        pass: /education|skills|experience|projects/i.test(text),
      },
      {
        name: 'Bullet points used',
        pass: /[\u2022\u25CF\u25AA\u25E6]/.test(text) || /^\s*[-*]\s/m.test(text),
      },
      {
        name: 'Reasonable text length',
        pass: text.length >= 500 && text.length <= 12000,
      },
      {
        name: 'No excessive special characters',
        pass:
          (text.match(/[!@#$%^&*_=+<>]/g) || []).length <
          text.length * 0.05,
      },
    ];

    return {
      type: 'checks',
      title: 'Resume Format Review',
      checks,
      score: Math.round(
        (checks.filter((item) => item.pass).length / checks.length) * 100
      ),
    };
  }

  if (toolId === 'complete') {
    const checks = getResumeSections(text);
    const completed = checks.filter((item) => item.found).length;

    return {
      type: 'checks',
      title: 'Resume Completeness',
      checks,
      score: Math.round((completed / checks.length) * 100),
    };
  }

  return {
    error: 'Unable to calculate this tool.',
  };
}

export default function LandingPage() {
  const [health, setHealth] = useState({ status: 'loading' });

  const [selectedTool, setSelectedTool] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [jobDescription, setJobDescription] = useState('');

  const [resumeFileName, setResumeFileName] = useState('');
  const [jdFileName, setJdFileName] = useState('');

  const [uploading, setUploading] = useState('');
  const [uploadError, setUploadError] = useState('');
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.get('/health')
      .then(({ data }) => setHealth(data))
      .catch(() => setHealth({ status: 'offline' }));
  }, []);

  const isHealthy = health.status === 'ok';

  const activeTool = atsTools.find(
    (tool) => tool.id === selectedTool
  );

  const selectTool = (id) => {
    setSelectedTool(id);
    setResult(null);
    setUploadError('');
  };

  const handleFileUpload = async (file, type) => {
    if (!file) return;

    setUploading(type);
    setUploadError('');
    setResult(null);

    try {
      const extractedText = await extractFileText(file);

      if (!extractedText.trim()) {
        throw new Error(
          'No readable text found. This may be a scanned PDF.'
        );
      }

      if (type === 'resume') {
        setResumeText(extractedText);
        setResumeFileName(file.name);
      } else {
        setJobDescription(extractedText);
        setJdFileName(file.name);
      }
    } catch (error) {
      setUploadError(error.message || 'Unable to read this file.');
    } finally {
      setUploading('');
    }
  };

  const runCalculator = () => {
    setUploadError('');
    setResult(
      calculateTool(selectedTool, resumeText, jobDescription)
    );
  };

  const resetWorkspace = () => {
    setSelectedTool(null);
    setResult(null);
    setUploadError('');
  };

  const renderUpload = (type) => {
    const isResume = type === 'resume';
    const fileName = isResume ? resumeFileName : jdFileName;

    return (
      <label
        className={`mb-3 flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-4 transition ${
          isResume
            ? 'border-indigo-300 bg-indigo-50 hover:bg-indigo-100'
            : 'border-purple-300 bg-purple-50 hover:bg-purple-100'
        }`}
      >
        <span className="text-2xl">{'\u{1F4E4}'}</span>

        <span className="min-w-0 flex-1">
          <span
            className={`block text-sm font-semibold ${
              isResume ? 'text-indigo-700' : 'text-purple-700'
            }`}
          >
            {isResume ? 'Upload Resume' : 'Upload Job Description'}
          </span>

          <span className="block truncate text-xs text-slate-500">
            {fileName || 'PDF, DOCX or TXT \u00B7 Maximum 10 MB'}
          </span>
        </span>

        <span className="text-xs font-semibold text-slate-500">
          Browse
        </span>

        <input
          type="file"
          accept=".pdf,.docx,.txt"
          className="hidden"
          disabled={uploading === type}
          onChange={(event) => {
            handleFileUpload(event.target.files?.[0], type);
            event.target.value = '';
          }}
        />
      </label>
    );
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-14">

      {/* Hero Section */}
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <div
            className={`mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium ${
              isHealthy
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isHealthy ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
            />

            Backend:{' '}
            {isHealthy
              ? 'Healthy'
              : health.status === 'loading'
                ? 'Checking...'
                : 'Offline'}
          </div>

          <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
            Prepare smarter. Interview confidently.
          </h1>

          <p className="mt-5 max-w-xl text-lg text-slate-600">
            CampusHire AI helps students close skill gaps and practice
            role-based interviews while placement teams monitor batch readiness.
          </p>

          <div className="mt-8 flex gap-3">
            <Link
              to="/register"
              className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700"
            >
              Get started
            </Link>

            <Link
              to="/login"
              className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Sign in
            </Link>
          </div>
        </div>

        {/* Feature Cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          {features.map((feature) => (
            <Link
              key={feature.title}
              to={feature.path}
              className="group rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <div
                className={`mb-4 flex h-11 w-11 items-center justify-center rounded-lg text-xl ${feature.color}`}
              >
                {feature.icon}
              </div>

              <h2 className="font-semibold text-slate-900 group-hover:text-indigo-600">
                {feature.title}
              </h2>

              <p className="mt-2 text-sm text-slate-500">
                {feature.description}
              </p>

              <span className="mt-4 inline-block text-sm font-semibold text-indigo-600">
                Explore feature →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* ATS Tools Section */}
      <section className="mt-24">
        <div className="text-center">
          <span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">
            100% Free Tools
          </span>

          <h2 className="mt-5 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            5 Free ATS Resume Tools
          </h2>

          <p className="mx-auto mt-4 max-w-2xl text-slate-600">
            Improve your resume, identify missing keywords and check your
            job compatibility with our free resume tools.
          </p>
        </div>

        {/* Tool Cards */}
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {atsTools.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => selectTool(tool.id)}
              className={`rounded-2xl border p-6 text-left transition duration-200 hover:-translate-y-1 hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                selectedTool === tool.id
                  ? 'border-indigo-500 bg-indigo-50 shadow-md'
                  : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-3xl">{tool.icon}</span>
                <span className="text-xs font-semibold text-emerald-600">
                  FREE
                </span>
              </div>

              <h3 className="mt-5 font-bold text-slate-900">
                {tool.title}
              </h3>

              <p className="mt-2 text-sm leading-6 text-slate-600">
                {tool.description}
              </p>

              <span className="mt-5 inline-block text-sm font-semibold text-indigo-600">
                Use this tool →
              </span>
            </button>
          ))}
        </div>

        {/* Calculator Workspace */}
        {activeTool && (
          <div className="mt-10 rounded-2xl border border-indigo-100 bg-white p-6 shadow-lg sm:p-8">

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <span className="text-3xl">{activeTool.icon}</span>

                <h3 className="mt-3 text-2xl font-bold text-slate-900">
                  {activeTool.title}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Upload your file or paste your text below.
                </p>
              </div>

              <button
                type="button"
                onClick={resetWorkspace}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Close ✕
              </button>
            </div>

            <div className="mt-7 grid gap-5 lg:grid-cols-2">

              {/* Resume Input */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Your Resume *
                </label>

                {renderUpload('resume')}

                {uploading === 'resume' && (
                  <p className="mb-2 text-sm text-indigo-600">
                    Reading resume file...
                  </p>
                )}

                <textarea
                  value={resumeText}
                  onChange={(event) => {
                    setResumeText(event.target.value);
                    setResumeFileName('');
                    setResult(null);
                  }}
                  rows={12}
                  placeholder="Paste your complete resume text here..."
                  className="w-full rounded-xl border border-slate-300 p-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />

                <p className="mt-2 text-xs text-slate-500">
                  {resumeText.length} characters
                </p>
              </div>

              {/* Job Description Input */}
              {(selectedTool === 'ats' || selectedTool === 'keywords' || selectedTool === 'job') && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    {selectedTool === 'ats'
                      ? 'Job Description (Optional — recommended for accurate matching)'
                      : 'Job Description *'}
                  </label>

                  {renderUpload('jd')}

                  {uploading === 'jd' && (
                    <p className="mb-2 text-sm text-purple-600">
                      Reading job description...
                    </p>
                  )}

                  <textarea
                    value={jobDescription}
                    onChange={(event) => {
                      setJobDescription(event.target.value);
                      setJdFileName('');
                      setResult(null);
                    }}
                    rows={12}
                    placeholder={selectedTool === 'ats'
                      ? 'Optional: paste the target job description to score keyword relevance...'
                      : 'Paste the job description here...'}
                    className="w-full rounded-xl border border-slate-300 p-4 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    {jobDescription.length} characters
                  </p>
                </div>
              )}
            </div>

            {uploadError && (
              <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {uploadError}
              </div>
            )}

            <button
              type="button"
              onClick={runCalculator}
              disabled={Boolean(uploading)}
              className="mt-6 rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploading ? 'Please wait...' : 'Calculate Result →'}
            </button>

            {/* Results */}
            {result && (
              <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-5 sm:p-6">

                {result.error ? (
                  <p className="font-medium text-red-600">
                    {result.error}
                  </p>
                ) : (
                  <>
                    <h4 className="text-xl font-bold text-slate-900">
                      {result.title}
                    </h4>

                    <div className="mt-5 flex flex-wrap items-center gap-5">
                      <div
                        className={`flex h-24 w-24 items-center justify-center rounded-full border-8 bg-white ${
                          result.score >= 80
                            ? 'border-emerald-300'
                            : result.score >= 60
                              ? 'border-indigo-300'
                              : result.score >= 40
                                ? 'border-amber-300'
                                : 'border-red-300'
                        }`}
                      >
                        <span
                          className={`text-2xl font-bold ${
                            result.score >= 80
                              ? 'text-emerald-700'
                              : result.score >= 60
                                ? 'text-indigo-700'
                                : result.score >= 40
                                  ? 'text-amber-700'
                                  : 'text-red-600'
                          }`}
                        >
                          {result.score}%
                        </span>
                      </div>

                      <div>
                        <p className="font-semibold text-slate-800">
                          {result.score >= 85
                            ? 'Strong ATS match!'
                            : result.score >= 70
                              ? 'Good resume — minor polish recommended'
                              : result.score >= 50
                                ? 'Average — targeted improvements needed'
                                : 'Weak ATS readiness — major improvements needed'}
                        </p>

                        <p className="mt-1 max-w-md text-sm text-slate-500">
                          {result.type === 'ats' && !result.hasJd
                            ? 'General ATS readiness score. Paste a Job Description above for an exact role-specific match.'
                            : 'Weighted heuristic estimate based on your resume text, not a guaranteed employer ATS score.'}
                        </p>
                      </div>
                    </div>

                    {/* ATS Weighted Category Breakdown */}
                    {result.type === 'ats' && result.checks && (
                      <div className="mt-6 space-y-3">
                        {result.checks.map((item) => {
                          const pct = item.maxScore
                            ? Math.round((item.score / item.maxScore) * 100)
                            : 0;
                          const barColor =
                            pct >= 75
                              ? 'bg-emerald-500'
                              : pct >= 45
                                ? 'bg-amber-500'
                                : 'bg-red-500';
                          const textColor =
                            pct >= 75
                              ? 'text-emerald-700'
                              : pct >= 45
                                ? 'text-amber-700'
                                : 'text-red-600';

                          return (
                            <div
                              key={item.name}
                              className="rounded-lg bg-white p-4"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-sm font-semibold text-slate-800">
                                  {item.name}
                                </span>
                                <span className={`text-sm font-bold ${textColor}`}>
                                  {item.score} / {item.maxScore} pts
                                </span>
                              </div>
                              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full transition-all ${barColor}`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              {item.detail && (
                                <p className="mt-2 text-xs text-slate-500">
                                  {item.detail}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* ATS Actionable Suggestions */}
                    {result.type === 'ats' && result.suggestions?.length > 0 && (
                      <div className="mt-6 rounded-xl bg-white p-4">
                        <h5 className="font-semibold text-slate-800">
                          How to Improve Your Score
                        </h5>
                        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-slate-600">
                          {result.suggestions.map((tip) => (
                            <li key={tip}>{tip}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Checklist (for format & completeness tools) */}
                    {result.type !== 'ats' && result.checks && (
                      <div className="mt-6 space-y-3">
                        {result.checks.map((item) => (
                          <div
                            key={item.name}
                            className="flex items-center justify-between gap-3 rounded-lg bg-white p-3"
                          >
                            <span className="text-sm text-slate-700">
                              {item.name}
                            </span>

                            <span
                              className={`text-sm font-semibold ${
                                item.pass
                                  ? 'text-emerald-600'
                                  : 'text-red-500'
                              }`}
                            >
                              {item.pass
                                ? '\u2713 Passed'
                                : '\u2717 Needs attention'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Keyword Results */}
                    {(result.type === 'keywords' || (result.type === 'ats' && result.hasJd)) && (
                      <div className="mt-6 grid gap-5 sm:grid-cols-2">

                        <div className="rounded-xl bg-white p-4">
                          <h5 className="font-semibold text-emerald-700">
                            Matched Keywords ({result.matched.length})
                          </h5>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {result.matched.length ? (
                              result.matched.map((word) => (
                                <span
                                  key={word}
                                  className="rounded-full bg-emerald-50 px-3 py-1 text-xs text-emerald-700"
                                >
                                  {word}
                                </span>
                              ))
                            ) : (
                              <span className="text-sm text-slate-500">
                                No matching keywords found.
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="rounded-xl bg-white p-4">
                          <h5 className="font-semibold text-red-600">
                            Missing Keywords ({result.missing.length})
                          </h5>

                          <div className="mt-3 flex flex-wrap gap-2">
                            {result.missing.length ? (
                              result.missing.map((word) => (
                                <span
                                  key={word}
                                  className="rounded-full bg-red-50 px-3 py-1 text-xs text-red-600"
                                >
                                  {word}
                                </span>
                              ))
                            ) : (
                              <span className="text-sm text-slate-500">
                                No missing keywords detected.
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    <p className="mt-5 text-xs text-slate-500">
                      Tip: Only add skills and keywords that genuinely
                      represent your knowledge and experience.
                    </p>
                  </>
                )}
              </div>
            )}

          </div>
        )}
      </section>
    </main>
  );
}
