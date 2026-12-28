import { FileText, LogOut, Package, Plus } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

const PAGES = [
  { to: '/', label: 'Items', Icon: Package },
  { to: '/items/new', label: 'Add item', Icon: Plus },
  { to: '/report', label: 'Report', Icon: FileText },
];

const navClass = ({ isActive }) =>
  `flex flex-1 flex-col items-center gap-1 rounded-lg px-3 py-2 text-xs font-medium sm:flex-none sm:flex-row sm:gap-2 sm:text-sm ${
    isActive ? 'bg-teal-50 text-teal-900' : 'text-slate-700 hover:bg-slate-100'
  }`;

/**
 * Header and navigation shared by all pages. The links and the Log out button appear only after login.
 * On phones the links move to a bar at the bottom of the screen, where the thumb reaches them.
 * Header and links are hidden on paper (print:hidden).
 */
const Layout = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 print:min-h-0 print:bg-white">
      <header className="border-b border-slate-200 bg-white print:hidden">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link to="/" className="flex shrink-0 items-center gap-2 font-semibold tracking-tight">
            <span className="flex size-9 items-center justify-center rounded-lg bg-teal-800 text-white">
              <Package className="size-5" />
            </span>
            Inventory Tracking
          </Link>
          {user && (
            <nav
              aria-label="Main"
              className="fixed inset-x-0 bottom-0 z-10 flex gap-1 border-t border-slate-200 bg-white px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] sm:static sm:border-0 sm:p-0"
            >
              {PAGES.map(({ to, label, Icon }) => (
                <NavLink key={to} to={to} end={to === '/'} className={navClass}>
                  <Icon className="size-5 sm:size-4" />
                  {label}
                </NavLink>
              ))}
            </nav>
          )}
          {user && (
            <div className="flex min-w-0 items-center gap-3 text-sm">
              <span className="hidden truncate text-slate-600 lg:block">{user.email}</span>
              <button type="button" onClick={logout} className="btn shrink-0">
                <LogOut className="size-4" />
                Log out
              </button>
            </div>
          )}
        </div>
      </header>
      {/* pb-24 leaves room for the bar at the bottom of a phone screen */}
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:py-8 print:max-w-none print:p-0">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
