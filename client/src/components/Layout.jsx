import { Link, NavLink, Outlet } from 'react-router-dom';

const navClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium ${isActive ? 'bg-teal-950 text-white' : 'text-teal-50 hover:bg-teal-900'}`;

/** Header and navigation shared by all pages. The header is hidden on paper (print:hidden). */
const Layout = () => (
  <div className="min-h-screen bg-slate-50 text-slate-900 print:min-h-0 print:bg-white">
    <header className="bg-teal-800 print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="text-lg font-semibold text-white">
          Inventory Tracking
        </Link>
        <nav aria-label="Main" className="flex gap-1">
          <NavLink to="/" end className={navClass}>
            Items
          </NavLink>
          <NavLink to="/items/new" className={navClass}>
            Add item
          </NavLink>
          <NavLink to="/report" className={navClass}>
            Report
          </NavLink>
        </nav>
      </div>
    </header>
    <main className="mx-auto max-w-6xl px-4 py-6 print:max-w-none print:p-0">
      <Outlet />
    </main>
  </div>
);

export default Layout;
