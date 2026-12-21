import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import Loader from '../components/ui/Loader.jsx';
import { getJobs } from '../services/jobService.js';
import { getMyScans, uploadResumeScan } from '../services/scanService.js';

const MAX_FILE_SIZE = 5 * 1024 * 1024;

function ScanResult({ scan, title = 'Latest Result' }) {
  if (!scan) {
    return <EmptyState title="No scan yet" subtitle="Choose a job role and PDF resume to see your match assessment." />;
  }

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-950">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {scan.jobRoleId?.title || 'Job role'}{scan.jobRoleId?.company ? ` · ${scan.jobRoleId.company}` : ''}
          </p>
        </div>
        <span className="text-3xl font-bold text-indigo-600">{scan.heuristicScore}%</span>
      </div>
      <div className="mt-4" role="progressbar" aria-label="Resume match score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={scan.heuristicScore}>
        <div className="h-3 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${scan.heuristicScore}%` }} />
        </div>
      </div>
      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <section>
          <h3 className="text-sm font-semibold text-emerald-800">Matched skills</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {scan.matchedSkills?.length ? scan.matchedSkills.map((skill) => (
              <span key={skill} className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">{skill}</span>
            )) : <p className="text-sm text-slate-500">No matched skills found.</p>}
          </div>
        </section>
        <section>
          <h3 className="text-sm font-semibold text-amber-800">Skills to strengthen</h3>
          <div className="mt-2 flex flex-wrap gap-2">
            {scan.missingSkills?.length ? scan.missingSkills.map((skill) => (
              <span key={skill} className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">{skill}</span>
            )) : <p className="text-sm text-slate-500">No missing required skills.</p>}
          </div>
        </section>
      </div>
      <p className="mt-6 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-700">{scan.feedback}</p>
    </article>
  );
}

export default function ResumeScannerPage() {
  const [searchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState(searchParams.get('jobRoleId') || '');
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState('');
  const [scanError, setScanError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState(null);

  const loadJobs = async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const response = await getJobs({ limit: 100 });
      const availableJobs = response.jobs;
      setJobs(availableJobs);
      setSelectedJobId((current) => {
        if (current && availableJobs.some((job) => (job._id || job.id) === current)) return current;
        const queryJobId = searchParams.get('jobRoleId');
        if (queryJobId && availableJobs.some((job) => (job._id || job.id) === queryJobId)) return queryJobId;
        return availableJobs[0]?._id || availableJobs[0]?.id || '';
      });
    } catch (error) {
      setJobsError(error.message);
    } finally {
      setJobsLoading(false);
    }
  };

  const loadHistory = async () => {
    setHistoryLoading(true);
    setHistoryError('');
    try {
      const scans = await getMyScans();
      setHistory(scans);
      setResult((current) => current || scans[0] || null);
    } catch (error) {
      setHistoryError(error.message);
    } finally {
      setHistoryLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
    loadHistory();
  }, []);

  const sortedHistory = useMemo(
    () => [...history].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [history],
  );

  const selectFile = (event) => {
    const selectedFile = event.target.files?.[0] || null;
    setFileError('');
    setScanError('');
    if (!selectedFile) {
      setFile(null);
      return;
    }
    if (selectedFile.type !== 'application/pdf') {
      setFile(null);
      setFileError('Choose a PDF file.');
      event.target.value = '';
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      setFile(null);
      setFileError('The PDF must be 5 MB or smaller.');
      event.target.value = '';
      return;
    }
    setFile(selectedFile);
  };

  const submitScan = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    setScanError('');
    if (!selectedJobId) {
      setScanError('Select a job role before scanning.');
      return;
    }
    if (!file) {
      setFileError('Choose a PDF resume to scan.');
      return;
    }

    setScanning(true);
    try {
      const scan = await uploadResumeScan(file, selectedJobId);
      setResult(scan);
      setHistory((previous) => [scan, ...previous]);
      setFile(null);
      formElement.reset();
    } catch (error) {
      setScanError(error.message);
    } finally {
      setScanning(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <div className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">Resume tools</p>
        <h1 className="mt-2 text-3xl font-bold text-slate-950">Resume Scanner</h1>
        <p className="mt-2 leading-6 text-slate-600">Get a skills-based match assessment against an active job role. Your PDF is processed in memory and is not saved.</p>
      </div>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
        <form onSubmit={submitScan} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-xl font-bold text-slate-950">Start a scan</h2>
          {jobsError && <div className="mt-4"><ErrorBanner message={jobsError} onRetry={loadJobs} /></div>}
          {jobsLoading ? <Loader label="Loading job roles" /> : (
            <>
              <label htmlFor="jobRole" className="mt-5 block text-sm font-medium text-slate-700">Job role</label>
              <select id="jobRole" value={selectedJobId} onChange={(event) => setSelectedJobId(event.target.value)} disabled={!jobs.length} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5">
                {jobs.length ? jobs.map((job) => {
                  const jobId = job._id || job.id;
                  return <option key={jobId} value={jobId}>{job.title} — {job.company}</option>;
                }) : <option value="">No active job roles available</option>}
              </select>
            </>
          )}

          <label htmlFor="resume" className="mt-5 block text-sm font-medium text-slate-700">Resume PDF</label>
          <input id="resume" type="file" accept="application/pdf" onChange={selectFile} aria-describedby="resume-help resume-error" className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700" />
          <p id="resume-help" className="mt-2 text-xs text-slate-500">PDF only · Maximum size 5 MB{file ? ` · Selected: ${file.name}` : ''}</p>
          {fileError && <p id="resume-error" role="alert" className="mt-2 text-sm text-red-700">{fileError}</p>}
          {scanError && <div className="mt-4"><ErrorBanner message={scanError} /></div>}
          <button type="submit" disabled={scanning || jobsLoading || !jobs.length} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
            {scanning && <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-white" aria-hidden="true" />}
            {scanning ? 'Scanning resume…' : 'Scan Resume'}
          </button>
          {scanning && <span className="sr-only" role="status">Scanning resume</span>}
          {!jobsLoading && !jobs.length && !jobsError && <p className="mt-3 text-sm text-amber-800">There are no active job roles to scan against yet.</p>}
        </form>

        <ScanResult scan={result} />
      </div>

      <section className="mt-10" aria-labelledby="scan-history-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="scan-history-heading" className="text-2xl font-bold text-slate-950">My Scan History</h2>
            <p className="mt-1 text-sm text-slate-600">Your latest resume assessments, newest first.</p>
          </div>
          <button type="button" onClick={loadHistory} disabled={historyLoading} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Refresh history</button>
        </div>
        {historyLoading ? <Loader label="Loading scan history" /> : historyError ? (
          <div className="mt-4"><ErrorBanner message={historyError} onRetry={loadHistory} /></div>
        ) : sortedHistory.length ? (
          <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sortedHistory.map((scan) => (
              <li key={scan._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">{scan.jobRoleId?.title || 'Job role unavailable'}</h3>
                    <p className="mt-1 text-sm text-slate-500">{scan.jobRoleId?.company || 'Company unavailable'}</p>
                  </div>
                  <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-bold text-indigo-700">{scan.heuristicScore}%</span>
                </div>
                <p className="mt-3 text-xs text-slate-500">{scan.createdAt ? new Date(scan.createdAt).toLocaleString() : 'Recently scanned'}</p>
                <p className="mt-3 text-sm text-slate-600">{scan.matchedSkills?.length || 0} matched · {scan.missingSkills?.length || 0} to strengthen</p>
                <button type="button" onClick={() => setResult(scan)} className="mt-4 text-sm font-semibold text-indigo-700 hover:text-indigo-900">View result</button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4"><EmptyState title="No scans yet" subtitle="Your completed resume scans will appear here." /></div>
        )}
      </section>
    </main>
  );
}