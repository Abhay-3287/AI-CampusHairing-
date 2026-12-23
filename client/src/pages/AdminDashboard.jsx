import { useEffect, useMemo, useState } from 'react';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import {
  createJob,
  deactivateJob,
  getAdminJobs,
  updateJob,
} from '../services/jobService.js';
import { getBatchAnalytics } from '../services/scanService.js';

const JOB_TYPES = ['Full-time', 'Internship', 'Part-time', 'Contract', 'Other'];

const EMPTY_FORM = {
  title: '',
  company: '',
  location: '',
  jobType: 'Full-time',
  salaryPackage: '',
  eligibility: '',
  deadline: '',
  applyUrl: '',
  description: '',
  requiredSkills: '',
};

function toDateInputValue(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

function formatDeadline(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyJobId, setBusyJobId] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [batch, jobData] = await Promise.all([
        getBatchAnalytics(),
        getAdminJobs({ limit: 100, status: 'all', sortBy: 'createdAt' }),
      ]);
      setAnalytics(batch);
      setJobs(jobData.jobs || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (statusFilter === 'active' && !job.isActive) return false;
      if (statusFilter === 'inactive' && job.isActive) return false;
      if (!query) return true;
      return (
        job.title?.toLowerCase().includes(query)
        || job.company?.toLowerCase().includes(query)
        || job.location?.toLowerCase().includes(query)
        || (job.requiredSkills || []).some((skill) => skill.toLowerCase().includes(query))
      );
    });
  }, [jobs, statusFilter, search]);

  const activeCount = useMemo(
    () => jobs.filter((job) => job.isActive).length,
    [jobs],
  );
  const inactiveCount = jobs.length - activeCount;

  const openCreateModal = () => {
    setEditingJobId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setSuccess('');
    setShowModal(true);
  };

  const openEditModal = (job) => {
    setEditingJobId(job._id || job.id);
    setForm({
      title: job.title || '',
      company: job.company || '',
      location: job.location || '',
      jobType: job.jobType || 'Full-time',
      salaryPackage: job.salaryPackage || '',
      eligibility: job.eligibility || '',
      deadline: toDateInputValue(job.deadline),
      applyUrl: job.applyUrl || '',
      description: job.description || '',
      requiredSkills: (job.requiredSkills || []).join(', '),
    });
    setFormError('');
    setSuccess('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingJobId(null);
    setFormError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    setSuccess('');

    const requiredSkills = form.requiredSkills
      .split(',')
      .map((skill) => skill.trim())
      .filter(Boolean);

    if (!requiredSkills.length) {
      setFormError('Add at least one comma-separated required skill.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      company: form.company.trim(),
      location: form.location.trim(),
      jobType: form.jobType,
      salaryPackage: form.salaryPackage.trim(),
      eligibility: form.eligibility.trim(),
      deadline: form.deadline ? form.deadline : null,
      applyUrl: form.applyUrl.trim(),
      description: form.description.trim(),
      requiredSkills,
    };

    setSubmitting(true);
    try {
      if (editingJobId) {
        const updated = await updateJob(editingJobId, payload);
        setJobs((current) =>
          current.map((job) => ((job._id || job.id) === editingJobId ? updated : job)),
        );
        setSuccess(`Updated "${updated.title}" successfully.`);
      } else {
        const created = await createJob(payload);
        setJobs((current) => [created, ...current]);
        setAnalytics((current) =>
          current ? { ...current, activeRoles: (current.activeRoles || 0) + 1 } : current,
        );
        setSuccess(`Published "${created.title}" for students.`);
      }
      closeModal();
      setForm(EMPTY_FORM);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (job) => {
    const jobId = job._id || job.id;
    setError('');
    setSuccess('');
    setBusyJobId(jobId);

    try {
      if (job.isActive) {
        await deactivateJob(jobId);
        setJobs((current) =>
          current.map((item) => ((item._id || item.id) === jobId ? { ...item, isActive: false } : item)),
        );
        setSuccess(`Deactivated "${job.title}".`);
      } else {
        const updated = await updateJob(jobId, { isActive: true });
        setJobs((current) =>
          current.map((item) => ((item._id || item.id) === jobId ? updated : item)),
        );
        setSuccess(`Reactivated "${job.title}".`);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyJobId('');
    }
  };

  if (loading) return <Loader label="Loading admin analytics" />;

  const safeAnalytics = analytics || {
    totalStudents: 0,
    totalScans: 0,
    totalInterviews: 0,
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
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
            Admin Console
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-950">
            Placement Admin Dashboard
          </h1>
          <p className="mt-1 text-slate-600">
            Publish and manage job openings, eligibility criteria, deadlines, and batch readiness.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white shadow-sm hover:bg-indigo-700"
        >
          + Add Job Role
        </button>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorBanner message={error} onRetry={load} />
        </div>
      )}

      {success && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {success}
        </div>
      )}

      {/* Analytics KPIs */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total students</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{safeAnalytics.totalStudents}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Resume scans</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{safeAnalytics.totalScans}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Mock interviews</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{safeAnalytics.totalInterviews || 0}</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Average score</p>
          <p className="mt-2 text-3xl font-bold text-indigo-600">{safeAnalytics.averageHeuristicScore}%</p>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Active roles</p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{activeCount}</p>
        </article>
      </section>

      {/* Job Management Section */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-950">Manage Job Roles</h2>
            <p className="mt-1 text-sm text-slate-500">
              {activeCount} active · {inactiveCount} inactive · {jobs.length} total
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, company, skill..."
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
              {[
                { id: 'all', label: `All (${jobs.length})` },
                { id: 'active', label: `Active (${activeCount})` },
                { id: 'inactive', label: `Inactive (${inactiveCount})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-md px-3 py-1.5 transition ${
                    statusFilter === tab.id
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredJobs.length ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {filteredJobs.map((job) => {
              const jobId = job._id || job.id;
              const isBusy = busyJobId === jobId;

              return (
                <article
                  key={jobId}
                  className={`flex flex-col rounded-xl border p-5 transition ${
                    job.isActive
                      ? 'border-slate-200 bg-white'
                      : 'border-slate-200 bg-slate-50 opacity-85'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg font-bold text-slate-900">{job.title}</h3>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            job.isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {job.isActive ? 'Active' : 'Inactive'}
                        </span>
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                          {job.jobType || 'Full-time'}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-semibold text-indigo-600">{job.company}</p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
                    {job.location && <span>Location: <strong>{job.location}</strong></span>}
                    {job.salaryPackage && <span>Package: <strong>{job.salaryPackage}</strong></span>}
                    {job.deadline && <span>Deadline: <strong>{formatDeadline(job.deadline)}</strong></span>}
                  </div>

                  {job.eligibility && (
                    <p className="mt-2 text-xs text-slate-600">
                      <strong>Eligibility:</strong> {job.eligibility}
                    </p>
                  )}

                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">{job.description}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {(job.requiredSkills || []).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditModal(job)}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Edit Details
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleActive(job)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${
                        job.isActive
                          ? 'border-red-200 text-red-700 hover:bg-red-50'
                          : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                      }`}
                    >
                      {isBusy ? 'Updating…' : job.isActive ? 'Deactivate' : 'Reactivate'}
                    </button>

                    {job.applyUrl && (
                      <a
                        href={job.applyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-auto text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        Apply Link ↗
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-5">
            <EmptyState
              title="No matching job roles"
              subtitle="Add a new job role or adjust your search and status filter."
            />
          </div>
        )}
      </section>

      {/* Top Missing Skills */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-xl font-bold text-slate-950">Top Missing Skills Across Batch</h2>
        {safeAnalytics.topMissingSkills?.length ? (
          <div className="mt-5 space-y-4">
            {safeAnalytics.topMissingSkills.map((item) => (
              <div key={item.skill}>
                <div className="mb-1 flex justify-between text-sm">
                  <span className="font-medium text-slate-800">{item.skill}</span>
                  <span className="text-slate-500">
                    {item.count} {item.count === 1 ? 'scan' : 'scans'}
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-500"
                    style={{ width: `${(item.count / maxMissingCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4">
            <EmptyState
              title="No skill-gap data yet"
              subtitle="Missing skills will appear once students complete resume scans."
            />
          </div>
        )}
      </section>

      {/* Create / Edit Job Modal */}
      {showModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="job-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4"
        >
          <form
            onSubmit={submit}
            className="my-8 w-full max-w-2xl rounded-xl bg-white p-6 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 id="job-modal-title" className="text-xl font-bold text-slate-950">
                {editingJobId ? 'Edit Job Role' : 'Create Job Role'}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-md px-2 py-1 text-2xl leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                ×
              </button>
            </div>

            {formError && (
              <div className="mt-4">
                <ErrorBanner message={formError} />
              </div>
            )}

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Job Title *
                <input
                  required
                  maxLength={120}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Full Stack Developer"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Company Name *
                <input
                  required
                  maxLength={120}
                  value={form.company}
                  onChange={(e) => setForm({ ...form, company: e.target.value })}
                  placeholder="e.g. NovaTech"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Location
                <input
                  maxLength={120}
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Bangalore / Remote"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Job Type
                <select
                  value={form.jobType}
                  onChange={(e) => setForm({ ...form, jobType: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {JOB_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Salary / Stipend Package
                <input
                  maxLength={100}
                  value={form.salaryPackage}
                  onChange={(e) => setForm({ ...form, salaryPackage: e.target.value })}
                  placeholder="e.g. 8–12 LPA or ₹25,000/month"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Application Deadline
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                Eligibility Criteria
                <input
                  maxLength={300}
                  value={form.eligibility}
                  onChange={(e) => setForm({ ...form, eligibility: e.target.value })}
                  placeholder="e.g. B.Tech / MCA, 2026 batch, 60%+ aggregate"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                Required Skills (comma separated) *
                <input
                  required
                  value={form.requiredSkills}
                  onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
                  placeholder="e.g. React, Node.js, MongoDB, REST APIs"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                External Application URL (optional)
                <input
                  type="url"
                  maxLength={500}
                  value={form.applyUrl}
                  onChange={(e) => setForm({ ...form, applyUrl: e.target.value })}
                  placeholder="https://company.com/careers/role"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                Job Description *
                <textarea
                  required
                  rows={4}
                  maxLength={3000}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Role responsibilities, expectations, and team details..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
            </div>

            <div className="mt-6 flex flex-wrap justify-end gap-3">
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting
                  ? editingJobId ? 'Saving…' : 'Publishing…'
                  : editingJobId ? 'Save Changes' : 'Publish Job Role'}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
