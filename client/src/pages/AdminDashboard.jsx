import { useEffect, useState } from 'react';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { createJob, deactivateJob, getJobs } from '../services/jobService.js';
import { getBatchAnalytics } from '../services/scanService.js';

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({ title: '', company: '', description: '', requiredSkills: '' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [batch, jobData] = await Promise.all([
        getBatchAnalytics(),
        getJobs({ limit: 100 }),
      ]);
      setAnalytics(batch);
      setJobs(jobData.jobs);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    const requiredSkills = form.requiredSkills
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (!requiredSkills.length) {
      setFormError('Add at least one comma-separated required skill.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createJob({ ...form, requiredSkills });
      setJobs((current) => [created, ...current]);
      setAnalytics((current) => (current ? { ...current, activeRoles: (current.activeRoles || 0) + 1 } : current));
      setShowModal(false);
      setForm({ title: '', company: '', description: '', requiredSkills: '' });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeactivate = async (jobId) => {
    setError('');
    try {
      await deactivateJob(jobId);
      setJobs((current) => current.filter((job) => (job._id || job.id) !== jobId));
      setAnalytics((current) => (current ? { ...current, activeRoles: Math.max(0, (current.activeRoles || 1) - 1) } : current));
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <Loader label="Loading admin analytics" />;

  const safeAnalytics = analytics || {
    totalStudents: 0,
    totalScans: 0,
    averageHeuristicScore: 0,
    topMissingSkills: [],
  };
  const maxMissingCount = Math.max(
    1,
    ...(safeAnalytics.topMissingSkills || []).map((item) => item.count),
  );

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-950">Placement Admin</h1>
          <p className="mt-1 text-slate-600">Batch readiness and job role management</p>
        </div>
        <button type="button" onClick={() => setShowModal(true)} className="rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700">
          Create Job Role
        </button>
      </div>

      {error && <div className="mt-4"><ErrorBanner message={error} onRetry={load} /></div>}

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Total students</p><p className="mt-2 text-3xl font-bold">{safeAnalytics.totalStudents}</p></article>
        <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Resume scans</p><p className="mt-2 text-3xl font-bold">{safeAnalytics.totalScans}</p></article>
        <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Average score</p><p className="mt-2 text-3xl font-bold text-indigo-600">{safeAnalytics.averageHeuristicScore}%</p></article>
        <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Active roles</p><p className="mt-2 text-3xl font-bold">{jobs.length}</p></article>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-xl font-bold">Top Missing Skills</h2>
          {safeAnalytics.topMissingSkills?.length ? (
            <div className="mt-5 space-y-4">
              {safeAnalytics.topMissingSkills.map((item) => (
                <div key={item.skill}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-medium">{item.skill}</span>
                    <span className="text-slate-500">{item.count} {item.count === 1 ? 'scan' : 'scans'}</span>
                  </div>
                  <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${(item.count / maxMissingCount) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState title="No skill-gap data yet" subtitle="Missing skills will appear once students complete resume scans." />
            </div>
          )}
        </article>

        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-xl font-bold">Active Job Roles</h2>
          {jobs.length ? (
            <ul className="mt-4 divide-y">
              {jobs.map((job) => {
                const jobId = job._id || job.id;
                return (
                  <li key={jobId} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="font-semibold text-slate-900">{job.title}</p>
                      <p className="text-sm text-slate-500">{job.company}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeactivate(jobId)}
                      className="rounded-md border border-red-200 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-50"
                    >
                      Deactivate
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="mt-4">
              <EmptyState title="No active roles" subtitle="Create a job role to let students scan resumes." />
            </div>
          )}
        </article>
      </section>

      {showModal && (
        <div role="dialog" aria-modal="true" aria-labelledby="create-job-title" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form onSubmit={submit} className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 id="create-job-title" className="text-xl font-bold">Create Job Role</h2>
              <button type="button" onClick={() => { setShowModal(false); setFormError(''); }} aria-label="Close modal" className="text-2xl text-slate-400">×</button>
            </div>
            {formError && <div className="mt-3"><ErrorBanner message={formError} /></div>}
            <div className="mt-4 space-y-3">
              <label className="block text-sm font-medium">Title<input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
              <label className="block text-sm font-medium">Company<input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
              <label className="block text-sm font-medium">Description<textarea required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
              <label className="block text-sm font-medium">Required skills (comma separated)<input required value={form.requiredSkills} onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
            </div>
            <button type="submit" disabled={submitting} className="mt-5 w-full rounded-lg bg-indigo-600 px-4 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              {submitting ? 'Publishing…' : 'Publish role'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
