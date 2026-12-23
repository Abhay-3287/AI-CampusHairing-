
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

const navLinkClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive
      ? 'bg-indigo-50 text-indigo-700'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('campushire-theme') === 'dark';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('campushire-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  return (
    <header className="campus-navbar border-b border-slate-200 bg-white">
      <nav
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3"
        aria-label="Main navigation"
      >
        <Link to="/" className="text-lg font-bold text-slate-950">
          CampusHire <span className="text-indigo-600">AI</span>
        </Link>

        <div className="flex flex-wrap items-center gap-1">
          <NavLink to="/" className={navLinkClass}>
            Home
          </NavLink>

          {!user && (
            <>
              <NavLink to="/login" className={navLinkClass}>
                Login
              </NavLink>
              <NavLink to="/register" className={navLinkClass}>
                Register
              </NavLink>
            </>
          )}

          {user?.role === 'student' && (
            <>
              <NavLink to="/student" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/jobs" className={navLinkClass}>
                Jobs
              </NavLink>
              <NavLink to="/applications" className={navLinkClass}>
                Application Tracker
              </NavLink>
            </>
          )}

          {user && (
            <>
              <NavLink to="/resume-scanner" className={navLinkClass}>
                Resume Scanner
              </NavLink>
              <NavLink to="/mock-interview" className={navLinkClass}>
                Mock Interview
              </NavLink>
            </>
          )}

          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin Dashboard
            </NavLink>
          )}

          {user && (
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
              user.role === 'admin'
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-slate-100 text-slate-600'
            }`}>
              {user.role === 'admin' ? 'Admin' : 'Student'}
            </span>
          )}

          <button
            type="button"
            onClick={() => setDarkMode((previous) => !previous)}
            className="theme-toggle rounded-md px-3 py-2 text-sm font-medium transition-colors"
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            title={darkMode ? 'Light Mode' : 'Dark Mode'}
          >
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </button>

          {user && (
            <button
              type="button"
              onClick={logout}
              className="rounded-md px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
            >
              Logout
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}
