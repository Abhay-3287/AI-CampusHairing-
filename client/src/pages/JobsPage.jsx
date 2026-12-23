import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import Loader from '../components/ui/Loader.jsx';
import { getJobs } from '../services/jobService.js';

export default function JobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadJobs = async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getJobs({ limit: 100 });
      setJobs(result.jobs);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadJobs(); }, []);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Explore opportunities</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Available Job Roles</h1>
        <p className="mt-2 text-slate-600">Choose a role and compare your resume with its required skills.</p>
      </div>
      {error && <div className="mt-6"><ErrorBanner message={error} onRetry={loadJobs} /></div>}
      {loading ? <Loader label="Loading job roles" /> : jobs.length ? (
        <section className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-label="Job roles">
          {jobs.map((job) => {
            const jobId = job._id || job.id;
            return (
              <article key={jobId} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-indigo-600">{job.company}</p>
                  {job.jobType && (
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                      {job.jobType}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-bold text-slate-950">{job.title}</h2>
                {(job.location || job.salaryPackage || job.deadline) && (
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    {job.location && <span>{job.location}</span>}
                    {job.salaryPackage && <span>Package: <strong className="text-slate-700">{job.salaryPackage}</strong></span>}
                    {job.deadline && (
                      <span>
                        Deadline: <strong className="text-slate-700">{new Date(job.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
                      </span>
                    )}
                  </div>
                )}
                {job.eligibility && (
                  <p className="mt-2 text-xs text-slate-600">
                    <strong>Eligibility:</strong> {job.eligibility}
                  </p>
                )}
                <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-slate-600">{job.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(job.requiredSkills || []).map((skill) => (
                    <span key={skill} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{skill}</span>
                  ))}
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  <Link
                    to={`/resume-scanner?jobRoleId=${encodeURIComponent(jobId)}`}
                    className="inline-flex flex-1 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Scan Resume
                  </Link>
                  {job.applyUrl && (
                    <a
                      href={job.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Apply ↗
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </section>
      ) : !error ? (
        <div className="mt-6"><EmptyState title="No job roles available" subtitle="Check back later for new opportunities." /></div>
      ) : null}
    </main>
  );
}