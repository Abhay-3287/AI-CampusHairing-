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
                <p className="text-sm font-medium text-indigo-600">{job.company}</p>
                <h2 className="mt-2 text-xl font-bold text-slate-950">{job.title}</h2>
                <p className="mt-3 line-clamp-3 flex-1 text-sm leading-6 text-slate-600">{job.description}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(job.requiredSkills || []).map((skill) => (
                    <span key={skill} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{skill}</span>
                  ))}
                </div>
                <Link
                  to={`/resume-scanner?jobRoleId=${encodeURIComponent(jobId)}`}
                  className="mt-6 inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Scan Resume
                </Link>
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