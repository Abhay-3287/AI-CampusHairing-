
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { getJobs } from '../services/jobService.js';
import { analyzeResume, getStudentScans } from '../services/scanService.js';
import { applicationService } from '../services/applicationService.js';

const applicationStatusStyles = {
  Applied: 'bg-blue-100 text-blue-700',
  Shortlisted: 'bg-purple-100 text-purple-700',
  Interview: 'bg-amber-100 text-amber-700',
  Selected: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
};

export default function StudentDashboard() {
  const [jobs, setJobs] = useState([]);
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [analysisError, setAnalysisError] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [selectedJob, setSelectedJob] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [analysis, setAnalysis] = useState(null);

  // Application Tracker state
  const [applications, setApplications] = useState([]);
  const [applicationsLoading, setApplicationsLoading] = useState(true);
  const [applicationsError, setApplicationsError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');

    try {
      const [jobData, scanData] = await Promise.all([
        getJobs({ page, search, sortBy }),
        getStudentScans(),
      ]);

      setJobs(jobData.jobs);
      setPages(Math.max(1, jobData.pages));
      setScans(scanData);

      setSelectedJob((current) => {
        if (
          current &&
          jobData.jobs.some((job) => (job._id || job.id) === current)
        ) {
          return current;
        }

        return jobData.jobs[0]?._id || jobData.jobs[0]?.id || '';
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Load applications separately so tracker errors
  // do not interrupt the existing dashboard.
  const loadApplications = async () => {
    setApplicationsLoading(true);
    setApplicationsError('');

    try {
      const data = await applicationService.getAll();
      setApplications(
        Array.isArray(data?.applications) ? data.applications : []
      );
    } catch (err) {
      setApplicationsError(
        err.message || 'Unable to load applications.'
      );
    } finally {
      setApplicationsLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [page, search, sortBy]);

  useEffect(() => {
    loadApplications();
  }, []);

  const runAnalysis = async (event) => {
    event.preventDefault();
    setAnalysisError('');

    if (!selectedJob) {
      setAnalysisError('Select an active job role first.');
      return;
    }

    if (resumeText.trim().length < 20) {
      setAnalysisError('Paste at least 20 characters of resume text.');
      return;
    }

    setAnalyzing(true);

    try {
      const scan = await analyzeResume({
        jobRoleId: selectedJob,
        resumeText,
      });

      setAnalysis(scan);
      setScans((previous) => [scan, ...previous]);
    } catch (err) {
      setAnalysisError(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const average = scans.length
    ? Math.round(
        scans.reduce((sum, scan) => sum + scan.heuristicScore, 0) /
          scans.length
      )
    : 0;

  const applicationStats = {
    total: applications.length,
    Applied: applications.filter((app) => app.status === 'Applied').length,
    Shortlisted: applications.filter(
      (app) => app.status === 'Shortlisted'
    ).length,
    Interview: applications.filter(
      (app) => app.status === 'Interview'
    ).length,
    Selected: applications.filter(
      (app) => app.status === 'Selected'
    ).length,
    Rejected: applications.filter(
      (app) => app.status === 'Rejected'
    ).length,
  };

  const recentApplications = [...applications]
    .sort(
      (a, b) =>
        new Date(b.createdAt || b.appliedDate || 0) -
        new Date(a.createdAt || a.appliedDate || 0)
    )
    .slice(0, 3);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-950">
            Student Dashboard
          </h1>
          <p className="mt-1 text-slate-600">
            Track your readiness, explore roles, and analyze skill gaps.
          </p>
        </div>

        <div className="flex gap-2">
          <Link
            to="/resume-scanner"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Upload PDF Resume
          </Link>

          <Link
            to="/mock-interview"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Mock Interview
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} onRetry={load} />
        </div>
      )}

      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Resume scans</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">
            {scans.length}
          </p>
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">
            Average heuristic score
          </p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">
            {average}%
          </p>
        </article>
      </section>

      {/* Application Tracker Dashboard Section */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Career Management
            </p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">
              Application Tracker
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Monitor your job applications and placement progress.
            </p>
          </div>

          <div className="flex gap-2">
            <Link
              to="/applications"
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              View All
            </Link>

            <Link
              to="/applications"
              className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              + Add Application
            </Link>
          </div>
        </div>

        {applicationsLoading ? (
          <div className="mt-5">
            <Loader label="Loading application progress..." />
          </div>
        ) : applicationsError ? (
          <div className="mt-5">
            <ErrorBanner
              message={applicationsError}
              onRetry={loadApplications}
            />
          </div>
        ) : (
          <>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  label: 'Total',
                  value: applicationStats.total,
                  color: 'text-indigo-600',
                },
                {
                  label: 'Applied',
                  value: applicationStats.Applied,
                  color: 'text-blue-600',
                },
                {
                  label: 'Shortlisted',
                  value: applicationStats.Shortlisted,
                  color: 'text-purple-600',
                },
                {
                  label: 'Interviews',
                  value: applicationStats.Interview,
                  color: 'text-amber-600',
                },
                {
                  label: 'Selected',
                  value: applicationStats.Selected,
                  color: 'text-green-600',
                },
                {
                  label: 'Rejected',
                  value: applicationStats.Rejected,
                  color: 'text-red-600',
                },
              ].map((stat) => (
                <article
                  key={stat.label}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                >
                  <p className="text-xs font-medium text-slate-500">
                    {stat.label}
                  </p>
                  <p className={`mt-2 text-2xl font-bold ${stat.color}`}>
                    {stat.value}
                  </p>
                </article>
              ))}
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <h3 className="font-semibold text-slate-900">
                Recent Applications
              </h3>

              {recentApplications.length === 0 ? (
                <div className="mt-3">
                  <EmptyState
                    title="No applications yet"
                    subtitle="Start tracking your job applications here."
                  />
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  {recentApplications.map((application) => (
                    <div
                      key={application._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">
                          {application.jobRole}
                        </p>
                        <p className="text-sm text-slate-500">
                          {application.company}
                          {application.location
                            ? ` • ${application.location}`
                            : ''}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          applicationStatusStyles[application.status] ||
                          'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {application.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-bold">Available Job Roles</h2>

          <div className="flex gap-2">
            <input
              aria-label="Search job roles"
              placeholder="Search roles..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />

            <select
              aria-label="Sort jobs"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="title">Title</option>
              <option value="company">Company</option>
              <option value="createdAt">Newest</option>
            </select>
          </div>
        </div>

        {loading ? (
          <Loader label="Loading jobs and scans" />
        ) : jobs.length ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b text-slate-500">
                <tr>
                  <th className="py-3">Role</th>
                  <th>Company</th>
                  <th>Skills</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>

              <tbody>
                {jobs.map((job) => {
                  const jobId = job._id || job.id;

                  return (
                    <tr key={jobId} className="border-b last:border-0">
                      <td className="py-3 font-semibold text-slate-900">
                        {job.title}
                      </td>
                      <td>{job.company}</td>
                      <td className="py-3 text-slate-600">
                        {(job.requiredSkills || []).join(', ')}
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/resume-scanner?jobRoleId=${encodeURIComponent(jobId)}`}
                          className="font-semibold text-indigo-600 hover:text-indigo-800"
                        >
                          Scan PDF
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No matching roles"
              subtitle="Try a broader search or change the sort option."
            />
          </div>
        )}

        <div className="mt-4 flex items-center justify-between text-sm">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((value) => value - 1)}
            className="rounded-md border px-3 py-1.5 disabled:opacity-40"
          >
            Previous
          </button>

          <span>Page {page} of {pages}</span>

          <button
            type="button"
            disabled={page >= pages}
            onClick={() => setPage((value) => value + 1)}
            className="rounded-md border px-3 py-1.5 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={runAnalysis}
          className="rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-xl font-bold">
            Resume-to-JD Heuristic Analyzer
          </h2>

          {analysisError && (
            <div className="mt-3">
              <ErrorBanner message={analysisError} />
            </div>
          )}

          <label
            htmlFor="job-role"
            className="mt-4 block text-sm font-medium"
          >
            Target job role
          </label>

          <select
            id="job-role"
            value={selectedJob}
            onChange={(e) => setSelectedJob(e.target.value)}
            disabled={!jobs.length}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
          >
            {jobs.length ? (
              jobs.map((job) => {
                const jobId = job._id || job.id;

                return (
                  <option key={jobId} value={jobId}>
                    {job.title} — {job.company}
                  </option>
                );
              })
            ) : (
              <option value="">No active job roles</option>
            )}
          </select>

          <label
            htmlFor="resume-text"
            className="mt-4 block text-sm font-medium"
          >
            Resume text
          </label>

          <textarea
            id="resume-text"
            aria-required="true"
            rows="7"
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
            placeholder="Paste resume content..."
          />

          <p className="mt-2 text-xs text-slate-500">
            AI-generated heuristic assessment, saved to your scan history.
          </p>

          <button
            type="submit"
            disabled={analyzing || !jobs.length}
            className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {analyzing ? 'Analyzing...' : 'Analyze'}
          </button>
        </form>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-xl font-bold">Heuristic Result</h2>

          {analysis ? (
            <div className="mt-4 space-y-4">
              <p className="text-4xl font-bold text-indigo-600">
                {analysis.heuristicScore}%
              </p>

              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all"
                  style={{
                    width: `${analysis.heuristicScore}%`,
                  }}
                />
              </div>

              <p className="text-sm font-semibold text-emerald-700">
                Matched:{' '}
                {analysis.matchedSkills?.length
                  ? analysis.matchedSkills.join(', ')
                  : 'None'}
              </p>

              <p className="text-sm font-semibold text-red-700">
                Missing:{' '}
                {analysis.missingSkills?.length
                  ? analysis.missingSkills.join(', ')
                  : 'None'}
              </p>

              {analysis.feedback && (
                <p className="rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-700">
                  {analysis.feedback}
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="No analysis yet"
                subtitle="Select a role and paste resume text to generate and save an assessment."
              />
            </div>
          )}
        </article>
      </section>
    </main>
  );
}
