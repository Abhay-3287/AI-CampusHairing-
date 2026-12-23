import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import GoogleSignInButton from '../components/ui/GoogleSignInButton.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, loading, login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const next = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Enter a valid email address.';
    if (form.password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    setServerError('');
    if (Object.keys(next).length) return;

    setIsSubmitting(true);
    try {
      const data = await login({ email: form.email, password: form.password });
      navigate(data.user.role === 'admin' ? '/admin' : '/student');
    } catch (error) {
      setServerError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogle = async (credentialResponse) => {
    if (isSubmitting) return;
    setServerError('');
    setIsSubmitting(true);
    try {
      const data = await loginWithGoogle(credentialResponse.credential);
      navigate(data.user.role === 'admin' ? '/admin' : '/student');
    } catch (error) {
      setServerError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!loading && user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/student'} replace />;
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold text-slate-950">Welcome back</h1>
      {serverError && <p role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{serverError}</p>}
      <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm" noValidate>
        <div><label htmlFor="email" className="block text-sm font-medium text-slate-700">Email</label><input id="email" type="email" aria-required="true" aria-describedby={errors.email ? 'email-error' : undefined} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />{errors.email && <p id="email-error" className="mt-1 text-sm text-red-600">{errors.email}</p>}</div>
        <div><label htmlFor="password" className="block text-sm font-medium text-slate-700">Password</label><input id="password" type="password" aria-required="true" aria-describedby={errors.password ? 'password-error' : undefined} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />{errors.password && <p id="password-error" className="mt-1 text-sm text-red-600">{errors.password}</p>}</div>
        <button type="submit" disabled={isSubmitting} className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">{isSubmitting ? 'Logging in…' : 'Log in'}</button>
      </form>
      {import.meta.env.VITE_GOOGLE_CLIENT_ID && (
        <div className="mt-5 space-y-3">
          <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-slate-400">
            <span className="h-px flex-1 bg-slate-200" />
            <span>or</span>
            <span className="h-px flex-1 bg-slate-200" />
          </div>
          <div className="flex justify-center">
            <GoogleSignInButton onSuccess={handleGoogle} onError={() => setServerError('Google sign-in was cancelled or failed.')} />
          </div>
        </div>
      )}
      <p className="mt-6 text-center text-sm text-slate-600">
        Don&apos;t have an account? <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-800">Register</Link>
      </p>
      {import.meta.env.DEV && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Demo Accounts (Local Dev)</p>
          <p className="mt-1">Student: <code className="rounded bg-white px-1 py-0.5 text-slate-900">student@campushire.ai</code> / <code className="rounded bg-white px-1 py-0.5 text-slate-900">Student@123</code></p>
          <p className="mt-1">Admin: <code className="rounded bg-white px-1 py-0.5 text-slate-900">admin@campushire.ai</code> / <code className="rounded bg-white px-1 py-0.5 text-slate-900">Admin@123</code></p>
        </div>
      )}
    </main>
  );
}
