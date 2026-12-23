
import { useCallback, useEffect, useState } from 'react';
import { applicationService } from '../services/applicationService.js';

const STATUSES = [
  'Applied',
  'Shortlisted',
  'Interview',
  'Selected',
  'Rejected',
];

const JOB_TYPES = [
  'Full-time',
  'Internship',
  'Part-time',
  'Contract',
  'Other',
];

const emptyForm = {
  company: '',
  jobRole: '',
  location: '',
  jobType: 'Full-time',
  jobUrl: '',
  appliedDate: new Date().toLocaleDateString('en-CA'),
  status: 'Applied',
  notes: '',
};

const statusStyles = {
  Applied: 'bg-blue-100 text-blue-700',
  Shortlisted: 'bg-purple-100 text-purple-700',
  Interview: 'bg-amber-100 text-amber-700',
  Selected: 'bg-green-100 text-green-700',
  Rejected: 'bg-red-100 text-red-700',
};

function formatDate(date) {
  if (!date) return '—';

  return new Date(date).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function ApplicationTrackerPage() {
  const [applications, setApplications] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    Applied: 0,
    Shortlisted: 0,
    Interview: 0,
    Selected: 0,
    Rejected: 0,
  });

  const [form, setForm] = useState(emptyForm);
  const [resumeFile, setResumeFile] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadApplications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const data = await applicationService.getAll({
        search,
        status: filter,
      });

      setApplications(data.applications || []);
      setStats(data.stats || {});
    } catch (err) {
      setError(err.message || 'Unable to load applications.');
    } finally {
      setLoading(false);
    }
  }, [search, filter]);

  useEffect(() => {
    const timer = setTimeout(loadApplications, 300);
    return () => clearTimeout(timer);
  }, [loadApplications]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setResumeFile(null);
    setError('');
    setSuccess('');
    setShowForm(true);
  }

  function openEditForm(application) {
    setEditingId(application._id);
    setResumeFile(null);

    setForm({
      company: application.company || '',
      jobRole: application.jobRole || '',
      location: application.location || '',
      jobType: application.jobType || 'Other',
      jobUrl: application.jobUrl || '',
      appliedDate: application.appliedDate
        ? new Date(application.appliedDate).toLocaleDateString('en-CA')
        : new Date().toLocaleDateString('en-CA'),
      status: application.status || 'Applied',
      notes: application.notes || '',
    });

    setError('');
    setSuccess('');
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      if (editingId) {
        await applicationService.update(editingId, {
          ...form,
          resumeFile,
        });
        setSuccess('Application updated successfully.');
      } else {
        await applicationService.create({
          ...form,
          resumeFile,
        });
        setSuccess('Application added successfully.');
      }

      setShowForm(false);
      setEditingId(null);
      setForm({ ...emptyForm });
      setResumeFile(null);

      await loadApplications();
    } catch (err) {
      setError(err.message || 'Unable to save application.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDownloadResume(application) {
    try {
      setError('');

      const blob = await applicationService.downloadResume(application._id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = application.resumeFileName || 'resume.pdf';

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || 'Unable to download resume. Please try again.');
    }
  }

  async function handlePreviewResume(application) {
    try {
      setError('');

      const blob = await applicationService.previewResume(application._id);
      const pdfBlob = new Blob([blob], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(pdfBlob);

      const previewWindow = window.open(url, '_blank');

      if (!previewWindow) {
        window.URL.revokeObjectURL(url);
        setError('Allow pop-ups to preview your resume.');
        return;
      }

      setTimeout(() => window.URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setError(err.message || 'Unable to preview resume. Please try again.');
    }
  }

  async function handleDelete(id) {
    const confirmed = window.confirm(
      'Are you sure you want to delete this application?',
    );

    if (!confirmed) return;

    try {
      setError('');
      setSuccess('');

      await applicationService.remove(id);
      setSuccess('Application deleted successfully.');

      await loadApplications();
    } catch (err) {
      setError(err.message || 'Unable to delete application.');
    }
  }

  async function handleStatusChange(id, status) {
    try {
      setError('');
      await applicationService.update(id, { status });
      setSuccess('Application status updated.');
      await loadApplications();
    } catch (err) {
      setError(err.message || 'Unable to update status.');
    }
  }

  const statCards = [
    { label: 'Total Applications', value: stats.total || 0, color: 'text-indigo-600' },
    { label: 'Applied', value: stats.Applied || 0, color: 'text-blue-600' },
    { label: 'Shortlisted', value: stats.Shortlisted || 0, color: 'text-purple-600' },
    { label: 'Interviews', value: stats.Interview || 0, color: 'text-amber-600' },
    { label: 'Selected', value: stats.Selected || 0, color: 'text-green-600' },
    { label: 'Rejected', value: stats.Rejected || 0, color: 'text-red-600' },
  ];

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Career Management
          </p>
          <h1 className="text-3xl font-bold text-slate-900">
            Application Tracker
          </h1>
          <p className="mt-2 text-slate-600">
            Track your job applications and placement progress in one place.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          + Add Application
        </button>
      </div>

      {error && (
        <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      {/* Statistics */}
      <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm font-medium text-slate-500">{item.label}</p>
            <p className={`mt-2 text-3xl font-bold ${item.color}`}>
              {item.value}
            </p>
          </div>
        ))}
      </section>

      {/* Add / Edit Form */}
      {showForm && (
        <section className="mb-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900">
              {editingId ? 'Edit Application' : 'Add New Application'}
            </h2>

            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingId(null);
                setResumeFile(null);
                setError('');
              }}
              className="rounded-md px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Company Name *
                </label>
                <input
                  name="company"
                  value={form.company}
                  onChange={updateField}
                  required
                  maxLength={120}
                  placeholder="e.g. Google"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Job Role *
                </label>
                <input
                  name="jobRole"
                  value={form.jobRole}
                  onChange={updateField}
                  required
                  maxLength={120}
                  placeholder="e.g. Software Engineer"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Location
                </label>
                <input
                  name="location"
                  value={form.location}
                  onChange={updateField}
                  maxLength={120}
                  placeholder="e.g. Bangalore / Remote"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Job Type
                </label>
                <select
                  name="jobType"
                  value={form.jobType}
                  onChange={updateField}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {JOB_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Application Date *
                </label>
                <input
                  type="date"
                  name="appliedDate"
                  value={form.appliedDate}
                  onChange={updateField}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Application Status
                </label>
                <select
                  name="status"
                  value={form.status}
                  onChange={updateField}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Job Posting URL
                </label>
                <input
                  type="url"
                  name="jobUrl"
                  value={form.jobUrl}
                  onChange={updateField}
                  maxLength={500}
                  placeholder="https://company.com/careers/job"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="md:col-span-2">
  <label className="mb-1 block text-sm font-medium text-slate-700">
    Resume PDF
  </label>

  <input
    type="file"
    accept=".pdf,application/pdf"
    onChange={(event) => {
      const file = event.target.files?.[0];

      if (!file) {
        setResumeFile(null);
        return;
      }

      const isPdf =
        file.type === 'application/pdf' ||
        file.name.toLowerCase().endsWith('.pdf');

      if (!isPdf) {
        setError('Only PDF files are allowed.');
        setResumeFile(null);
        event.target.value = '';
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError('Resume PDF must be 5 MB or smaller.');
        setResumeFile(null);
        event.target.value = '';
        return;
      }

      setError('');
      setResumeFile(file);
    }}
    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
  />

  <p className="mt-1 text-xs text-slate-500">
    {resumeFile
      ? `Selected: ${resumeFile.name}`
      : editingId
        ? 'Choose a new PDF to replace the existing resume (optional).'
        : 'Upload your resume in PDF format. Maximum size: 5 MB.'}
  </p>
</div>
<div className="md:col-span-2">
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Notes
                </label>
                <textarea
                  name="notes"
                  value={form.notes}
                  onChange={updateField}
                  maxLength={2000}
                  rows={3}
                  placeholder="Add interview details, follow-up reminders, etc."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Application'
                    : 'Save Application'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setResumeFile(null);
                }}
                className="rounded-lg border border-slate-300 px-5 py-2.5 font-semibold text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Search and Filter */}
      <section className="mb-5 flex flex-col gap-3 sm:flex-row">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search company, role or location..."
          className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3"
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-4 py-3"
        >
          <option value="All">All Statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>{status}</option>
          ))}
        </select>
      </section>

      {/* Applications List */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-bold text-slate-900">
            Your Applications ({applications.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-10 text-center text-slate-500">
            Loading applications...
          </div>
        ) : applications.length === 0 ? (
          <div className="p-10 text-center">
            <div className="mb-3 text-4xl">{'\u{1F4CB}'}</div>
            <h3 className="font-semibold text-slate-800">
              No applications found
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Add your first job application to start tracking your progress.
            </p>
            <button
              type="button"
              onClick={openAddForm}
              className="mt-4 rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
            >
              Add Your First Application
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {applications.map((application) => (
              <article key={application._id} className="p-5">
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-slate-900">
                        {application.jobRole}
                      </h3>
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[application.status] || 'bg-slate-100 text-slate-700'}`}>
                        {application.status}
                      </span>
                    </div>

                    <p className="mt-1 font-medium text-indigo-600">
                      {application.company}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
                      <span>{'\u{1F4CD}'} {application.location || 'Location not specified'}</span>
                      <span>{'\u{1F4BC}'} {application.jobType}</span>
                      <span>{'\u{1F4C5}'} {formatDate(application.appliedDate)}</span>
                    </div>

                    {application.notes && (
                      <p className="mt-3 whitespace-pre-wrap text-sm text-slate-600">
                        {application.notes}
                      </p>
                    )}

                    {(application.resumeFileName || application.jobUrl) && (
                      <div className="mt-3 flex flex-wrap items-center gap-4">
                        {application.resumeFileName && (
                          <button
                            type="button"
                            onClick={() => handlePreviewResume(application)}
                            className="text-sm font-semibold text-emerald-600 hover:underline"
                          >
                            View Resume PDF
                          </button>
                        )}
                        {application.resumeFileName && (
                          <button
                            type="button"
                            onClick={() => handleDownloadResume(application)}
                            className="text-sm font-semibold text-indigo-600 hover:underline"
                          >
                            Download Resume PDF
                          </button>
                        )}
                        {application.jobUrl && (
                          <a
                            href={application.jobUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm font-medium text-indigo-600 hover:underline"
                          >
                            View Job Posting ↗
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Update status for ${application.company}`}
                      value={application.status}
                      onChange={(event) =>
                        handleStatusChange(application._id, event.target.value)
                      }
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>{status}</option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => openEditForm(application)}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(application._id)}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
