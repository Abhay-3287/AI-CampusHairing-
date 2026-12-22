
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
    icon: '📄',
    path: '/resume-scanner',
    color: 'bg-blue-100',
  },
  {
    title: 'Job role matching',
    description: 'Explore job opportunities matching your skills and profile.',
    icon: '🎯',
    path: '/jobs',
    color: 'bg-purple-100',
  },
  {
    title: 'AI mock interviews',
    description: 'Practice role-based interviews and improve your confidence.',
    icon: '🤖',
    path: '/mock-interview',
    color: 'bg-emerald-100',
  },
  {
    title: 'Batch readiness analytics',
    description: 'Monitor placement readiness and student performance.',
    icon: '📊',
    path: '/admin',
    color: 'bg-orange-100',
  },
];

const atsTools = [
  {
    id: 'ats',
    icon: '📊',
    title: 'ATS Score Calculator',
    description: 'Check your resume ATS compatibility score.',
  },
  {
    id: 'keywords',
    icon: '🔑',
    title: 'Keyword Match Checker',
    description: 'Find important job description keywords missing in your resume.',
  },
  {
    id: 'format',
    icon: '📝',
    title: 'Resume Format Checker',
    description: 'Check basic formatting and readability indicators.',
  },
  {
    id: 'job',
    icon: '🎯',
    title: 'Job Match Calculator',
    description: 'Estimate how closely your resume matches a job description.',
  },
  {
    id: 'complete',
    icon: '✅',
    title: 'Resume Completeness Checker',
    description: 'Check whether your resume includes important sections.',
  },
];

const stopWords = new Set([
  'about', 'above', 'after', 'again', 'against', 'also',
  'among', 'and', 'any', 'are', 'because', 'been',
  'before', 'being', 'below', 'between', 'both', 'but',
  'can', 'could', 'did', 'does', 'doing', 'down',
  'during', 'each', 'few', 'for', 'from', 'further',
  'had', 'has', 'have', 'having', 'here', 'him', 'his',
  'how', 'into', 'its', 'itself', 'just', 'more',
  'most', 'must', 'not', 'now', 'only', 'other',
  'our', 'out', 'over', 'own', 'same', 'should',
  'some', 'such', 'than', 'that', 'the', 'their',
  'them', 'then', 'there', 'these', 'they', 'this',
  'those', 'through', 'under', 'until', 'very', 'was',
  'were', 'what', 'when', 'where', 'which', 'while',
  'who', 'will', 'with', 'would', 'you', 'your',
  'using', 'work', 'working', 'experience', 'years',
  'year', 'ability', 'required', 'requirements',
  'responsibilities', 'candidate', 'role',
]);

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
  const words = text.toLowerCase().match(/[a-z][a-z0-9+#.-]{1,}/g) || [];

  return [
    ...new Set(
      words.filter(
        (word) => word.length > 2 && !stopWords.has(word)
      )
    ),
  ].slice(0, 50);
}

function getKeywordAnalysis(resume, jobDescription) {
  const keywords = getKeywords(jobDescription);

  const matched = keywords.filter((word) =>
    resume.toLowerCase().includes(word)
  );

  const missing = keywords.filter(
    (word) => !matched.includes(word)
  );

  const score = keywords.length
    ? Math.round((matched.length / keywords.length) * 100)
    : 0;

  return { matched, missing, score };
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
    const checks = [
      {
        name: 'Contact details',
        points: 15,
        pass: /@/.test(text) && /\d{10}/.test(text),
      },
      {
        name: 'Education section',
        points: 15,
        pass: /education|university|college|degree/i.test(text),
      },
      {
        name: 'Skills section',
        points: 20,
        pass: /skills|technologies/i.test(text),
      },
      {
        name: 'Experience or projects',
        points: 20,
        pass: /experience|projects|internship/i.test(text),
      },
      {
        name: 'Readable resume length',
        points: 15,
        pass: text.length >= 500 && text.length <= 12000,
      },
      {
        name: 'Professional headings',
        points: 15,
        pass: /summary|objective|education|skills|projects|experience/i.test(text),
      },
    ];

    const score = checks.reduce(
      (total, item) => total + (item.pass ? item.points : 0),
      0
    );

    return {
      type: 'score',
      title: 'Estimated ATS Compatibility',
      score,
      checks,
    };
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
        pass: /[•●▪◦]/.test(text) || /^\s*[-*]\s/m.test(text),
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
        <span className="text-2xl">📤</span>

        <span className="min-w-0 flex-1">
          <span
            className={`block text-sm font-semibold ${
              isResume ? 'text-indigo-700' : 'text-purple-700'
            }`}
          >
            {isResume ? 'Upload Resume' : 'Upload Job Description'}
          </span>

          <span className="block truncate text-xs text-slate-500">
            {fileName || 'PDF, DOCX or TXT · Maximum 10 MB'}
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
              {(selectedTool === 'keywords' || selectedTool === 'job') && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Job Description *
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
                    placeholder="Paste the job description here..."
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
                      <div className="flex h-24 w-24 items-center justify-center rounded-full border-8 border-indigo-200 bg-white">
                        <span className="text-2xl font-bold text-indigo-700">
                          {result.score}%
                        </span>
                      </div>

                      <div>
                        <p className="font-semibold text-slate-800">
                          {result.score >= 75
                            ? 'Good progress!'
                            : result.score >= 45
                              ? 'Some improvements needed'
                              : 'More improvements recommended'}
                        </p>

                        <p className="mt-1 max-w-md text-sm text-slate-500">
                          This is an indicative result based on the text
                          you provided, not a guaranteed ATS evaluation.
                        </p>
                      </div>
                    </div>

                    {/* Checklist */}
                    {result.checks && (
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
                                ? '✓ Passed'
                                : '✕ Needs attention'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Keyword Results */}
                    {result.type === 'keywords' && (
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
