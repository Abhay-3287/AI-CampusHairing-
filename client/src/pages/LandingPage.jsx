import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api.js';

export default function LandingPage() {
  const [health, setHealth] = useState({ status: 'loading' });

  useEffect(() => {
    api.get('/health')
      .then(({ data }) => setHealth(data))
      .catch(() => setHealth({ status: 'offline' }));
  }, []);

  const isHealthy = health.status === 'ok';

  return (
    <main className="mx-auto max-w-7xl px-4 py-14">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <div className={`mb-5 inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm font-medium ${isHealthy ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700'}`}>
            <span className={`h-2 w-2 rounded-full ${isHealthy ? 'bg-emerald-500' : 'bg-amber-500'}`} />
            Backend: {isHealthy ? 'Healthy' : health.status === 'loading' ? 'Checking...' : 'Offline'}
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">Prepare smarter. Interview confidently.</h1>
          <p className="mt-5 max-w-xl text-lg text-slate-600">CampusHire AI helps students close skill gaps and practice role-based interviews while placement teams monitor batch readiness.</p>
          <div className="mt-8 flex gap-3">
            <Link to="/register" className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700">Get started</Link>
            <Link to="/login" className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50">Sign in</Link>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {['Resume skill-gap analysis', 'Job role matching', 'AI mock interviews', 'Batch readiness analytics'].map((feature) => (
            <article key={feature} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 h-10 w-10 rounded-lg bg-indigo-100" />
              <h2 className="font-semibold text-slate-900">{feature}</h2>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
