import { Link } from 'react-router-dom';

export default function UnauthorizedPage() {
  return (
    <main className="mx-auto max-w-lg px-4 py-20 text-center">
      <p className="text-sm font-bold uppercase tracking-widest text-red-600">403 Forbidden</p>
      <h1 className="mt-3 text-3xl font-bold text-slate-950">You don't have access to this page</h1>
      <p className="mt-3 text-slate-600">Your current role is not authorized to view this section.</p>
      <Link to="/" className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white">Back to home</Link>
    </main>
  );
}
