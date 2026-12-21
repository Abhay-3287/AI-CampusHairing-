import { useEffect, useState } from 'react';
import Loader from '../components/ui/Loader.jsx';
import ErrorBanner from '../components/ui/ErrorBanner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { getJobs } from '../services/jobService.js';
import {
  getInterviewById,
  getMyInterviews,
  startInterview,
  submitAnswer,
} from '../services/interviewService.js';

const MAX_ANSWER_LENGTH = 3000;

function scoreBadgeClass(score) {
  if (score >= 8) return 'bg-emerald-100 text-emerald-800';
  if (score >= 6) return 'bg-indigo-100 text-indigo-800';
  return 'bg-amber-100 text-amber-900';
}

export default function MockInterviewPage() {
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(true);
  const [jobsError, setJobsError] = useState('');
  const [selectedJobId, setSelectedJobId] = useState('');

  const [sessions, setSessions] = useState([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState('');

  const [totalQuestions, setTotalQuestions] = useState(5);
  const [activeSession, setActiveSession] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [answer, setAnswer] = useState('');
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');

  const loadJobs = async () => {
    setJobsLoading(true);
    setJobsError('');
    try {
      const data = await getJobs({ limit: 100 });
      setJobs(data.jobs);
      setSelectedJobId((current) => {
        if (current && data.jobs.some((job) => (job._id || job.id) === current)) return current;
        return data.jobs[0]?._id || data.jobs[0]?.id || '';
      });
    } catch (err) {
      setJobsError(err.message);
    } finally {
      setJobsLoading(false);
    }
  };

  const loadSessions = async () => {
    setSessionsLoading(true);
    setSessionsError('');
    try {
      const data = await getMyInterviews();
      setSessions(data.sessions || []);
      setTotalQuestions(data.totalQuestions || 5);
    } catch (err) {
      setSessionsError(err.message);
    } finally {
      setSessionsLoading(false);
    }
  };

  useEffect(() => {
    loadJobs();
    loadSessions();
  }, []);

  const handleStartInterview = async () => {
    if (!selectedJobId) {
      setActionError('Select a job role before starting.');
      return;
    }
    setStarting(true);
    setActionError('');
    setAnswer('');
    try {
      const data = await startInterview(selectedJobId);
      setActiveSession(data.session);
      setTotalQuestions(data.totalQuestions || 5);
      setSessions((prev) => [data.session, ...prev]);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setStarting(false);
    }
  };

  const handleSubmitAnswer = async (event) => {
    event.preventDefault();
    if (!activeSession) return;
    const trimmed = answer.trim();
    if (trimmed.length < 5) {
      setActionError('Write at least 5 characters for your answer.');
      return;
    }
    if (trimmed.length > MAX_ANSWER_LENGTH) {
      setActionError(`Answer must be ${MAX_ANSWER_LENGTH} characters or fewer.`);
      return;
    }

    setSubmitting(true);
    setActionError('');
    try {
      const data = await submitAnswer(activeSession._id, trimmed);
      setActiveSession(data.session);
      setTotalQuestions(data.totalQuestions || 5);
      setAnswer('');
      setSessions((prev) =>
        prev.map((item) => (item._id === data.session._id ? data.session : item)),
      );
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenSession = async (sessionId) => {
    setSessionLoading(true);
    setActionError('');
    setAnswer('');
    try {
      const data = await getInterviewById(sessionId);
      setActiveSession(data.session);
      setTotalQuestions(data.totalQuestions || 5);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setActionError(err.message);
    } finally {
      setSessionLoading(false);
    }
  };

  const resetToStart = () => {
    setActiveSession(null);
    setAnswer('');
    setActionError('');
  };

  const turns = activeSession?.turns || [];
  const answeredTurns = turns.filter((turn) => Boolean(turn.answer));
  const currentTurn = turns.find((turn) => !turn.answer);
  const currentQuestionNumber = Math.min(totalQuestions, answeredTurns.length + 1);
  const isCompleted = activeSession?.status === 'completed';

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">AI Interview Prep</p>
          <h1 className="mt-1 text-3xl font-bold text-slate-950">Mock Interview</h1>
          <p className="mt-1 text-slate-600">
            {activeSession
              ? `${activeSession.jobRoleId?.title || 'Role'}${activeSession.jobRoleId?.company ? ` · ${activeSession.jobRoleId.company}` : ''}`
              : 'Practice a 5-question tailored technical and behavioral interview.'}
          </p>
        </div>
        {activeSession && !isCompleted && (
          <button
            type="button"
            onClick={resetToStart}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Exit to Start
          </button>
        )}
      </div>

      {actionError && <div className="mt-5"><ErrorBanner message={actionError} /></div>}

      {sessionLoading ? (
        <Loader label="Loading interview session" />
      ) : !activeSession ? (
        /* Start View */
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-labelledby="start-interview-heading">
          <h2 id="start-interview-heading" className="text-xl font-bold text-slate-950">Start a new session</h2>
          <p className="mt-1 text-sm text-slate-600">Choose an active job role to generate tailored interview questions and instant feedback.</p>
          {jobsError && <div className="mt-4"><ErrorBanner message={jobsError} onRetry={loadJobs} /></div>}
          {jobsLoading ? (
            <Loader label="Loading job roles" />
          ) : (
            <>
              <label htmlFor="interview-job-role" className="mt-5 block text-sm font-medium text-slate-700">Target job role</label>
              <select
                id="interview-job-role"
                value={selectedJobId}
                onChange={(e) => setSelectedJobId(e.target.value)}
                disabled={!jobs.length}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2.5"
              >
                {jobs.length ? jobs.map((job) => {
                  const jobId = job._id || job.id;
                  return <option key={jobId} value={jobId}>{job.title} — {job.company}</option>;
                }) : <option value="">No active job roles available</option>}
              </select>
              <button
                type="button"
                onClick={handleStartInterview}
                disabled={starting || !jobs.length}
                className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {starting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-white" aria-hidden="true" />}
                {starting ? 'Starting Interview…' : 'Start Mock Interview'}
              </button>
            </>
          )}
        </section>
      ) : isCompleted ? (
        /* Completed Summary View */
        <section className="mt-6 space-y-6" aria-labelledby="completed-heading">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">Interview completed</p>
                <h2 id="completed-heading" className="mt-2 text-2xl font-bold text-slate-950">
                  {activeSession.jobRoleId?.title || 'Job role'}
                </h2>
                <p className="mt-1 text-sm text-emerald-900">
                  You completed all {totalQuestions} questions. Review your turn-by-turn breakdown below.
                </p>
              </div>
              <div className="text-center">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Overall Score</p>
                <p className="text-4xl font-bold text-emerald-800">{activeSession.overallScore}<span className="text-lg font-medium">/100</span></p>
              </div>
            </div>
            <div className="mt-4" role="progressbar" aria-label="Overall interview score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={activeSession.overallScore}>
              <div className="h-3 overflow-hidden rounded-full bg-emerald-200/70">
                <div className="h-full rounded-full bg-emerald-600 transition-all" style={{ width: `${activeSession.overallScore}%` }} />
              </div>
            </div>
            <button
              type="button"
              onClick={resetToStart}
              className="mt-5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Start New Interview
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-lg font-bold text-slate-950">Q&amp;A Turn-by-Turn Breakdown</h3>
            <ol className="mt-4 space-y-4">
              {answeredTurns.map((turn, idx) => (
                <li key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="font-semibold text-slate-900">Q{idx + 1}: {turn.question}</p>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${scoreBadgeClass(turn.score)}`}>
                      {turn.score}/10
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-slate-700"><strong>Your answer:</strong> {turn.answer}</p>
                  <p className="mt-2 rounded-lg bg-white p-3 text-sm leading-6 text-slate-700"><strong>Feedback:</strong> {turn.feedback}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : (
        /* Active Session View */
        <section className="mt-6 space-y-6" aria-label="Active mock interview session">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-indigo-700">Question {currentQuestionNumber} of {totalQuestions}</span>
              <span className="text-slate-500">{answeredTurns.length} completed</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-label="Interview progress" aria-valuemin={0} aria-valuemax={totalQuestions} aria-valuenow={currentQuestionNumber}>
              <div className="h-full rounded-full bg-indigo-600 transition-all" style={{ width: `${(currentQuestionNumber / totalQuestions) * 100}%` }} />
            </div>

            {currentTurn && (
              <>
                <div className="mt-5 rounded-xl bg-slate-950 p-5 text-white">
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-300">Interviewer</p>
                  <p className="mt-2 text-lg leading-7">{currentTurn.question}</p>
                </div>

                <form onSubmit={handleSubmitAnswer} className="mt-5">
                  <label htmlFor="answer" className="block text-sm font-semibold text-slate-700">Your answer</label>
                  <textarea
                    id="answer"
                    rows="6"
                    aria-required="true"
                    maxLength={MAX_ANSWER_LENGTH}
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    disabled={submitting}
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 disabled:bg-slate-50"
                    placeholder="Explain your approach, trade-offs, and a concrete example..."
                  />
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">{answer.length} / {MAX_ANSWER_LENGTH} characters</span>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {submitting && <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-white" aria-hidden="true" />}
                      {submitting ? 'Evaluating Answer…' : 'Submit Answer'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>

          {answeredTurns.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-bold text-slate-950">Previous Turns</h2>
              <ol className="mt-4 space-y-4">
                {answeredTurns.map((turn, idx) => (
                  <li key={idx} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-slate-900">Q{idx + 1}: {turn.question}</p>
                      <span className={`shrink-0 rounded-full px-3 py-0.5 text-xs font-bold ${scoreBadgeClass(turn.score)}`}>
                        {turn.score}/10
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-slate-700"><strong>Your answer:</strong> {turn.answer}</p>
                    <p className="mt-2 text-sm text-emerald-800"><strong>Feedback:</strong> {turn.feedback}</p>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      )}

      {/* Past Sessions */}
      <section className="mt-10" aria-labelledby="past-sessions-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="past-sessions-heading" className="text-2xl font-bold text-slate-950">Past Sessions</h2>
            <p className="mt-1 text-sm text-slate-600">Inspect completed feedback or resume an interview in progress.</p>
          </div>
          <button
            type="button"
            onClick={loadSessions}
            disabled={sessionsLoading}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>

        {sessionsLoading ? (
          <Loader label="Loading past sessions" />
        ) : sessionsError ? (
          <div className="mt-4"><ErrorBanner message={sessionsError} onRetry={loadSessions} /></div>
        ) : sessions.length ? (
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {sessions.map((session) => (
              <li key={session._id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-slate-900">{session.jobRoleId?.title || 'Job role unavailable'}</h3>
                    <p className="mt-1 text-sm text-slate-500">{session.jobRoleId?.company || 'Company unavailable'}</p>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${session.status === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                    {session.status === 'completed' ? 'Completed' : 'In progress'}
                  </span>
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  {session.createdAt ? new Date(session.createdAt).toLocaleString() : 'Recently started'}
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  Score: <strong>{session.overallScore}/100</strong> · {session.turns?.filter((t) => t.answer).length || 0}/{totalQuestions} answered
                </p>
                <button
                  type="button"
                  onClick={() => handleOpenSession(session._id)}
                  className="mt-4 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
                >
                  {session.status === 'completed' ? 'Inspect session' : 'Resume session'}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState title="No past sessions yet" subtitle="Start your first mock interview above to save your questions, scores, and feedback." />
          </div>
        )}
      </section>
    </main>
  );
}
