import { Navigate, NavLink, Outlet } from 'react-router-dom';
import { useAppSelector } from '../../hooks/useAppDispatch';
import { selectUser, selectAuthStatus } from '../../features/userAuth/userAuthSlice';

const links = [
  { to: '/admin', end: true, label: 'Dashboard' },
  { to: '/admin/products', end: false, label: 'Products' },
  { to: '/admin/users', end: false, label: 'Users' },
];

export default function AdminLayout() {
  const user = useAppSelector(selectUser);
  const status = useAppSelector(selectAuthStatus);

  if (status === 'loading' && !user) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-stone-500">
        Loading…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen bg-[#f3f4f6]">
      <div className="border-b border-stone-200 bg-[#1a1a2e] text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-4 px-4 py-3">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-amber-400">ShopHub</p>
            <h1 className="text-lg font-semibold">Seller Command Center</h1>
          </div>
          <nav className="ml-auto flex flex-wrap gap-1">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  `rounded-md px-3 py-1.5 text-sm font-medium transition ${
                    isActive
                      ? 'bg-amber-500 text-stone-900'
                      : 'text-stone-200 hover:bg-white/10'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
            <NavLink
              to="/"
              className="rounded-md px-3 py-1.5 text-sm font-medium text-stone-300 hover:bg-white/10"
            >
              ← Storefront
            </NavLink>
          </nav>
        </div>
      </div>
      <div className="mx-auto max-w-7xl px-4 py-6">
        <Outlet />
      </div>
    </div>
  );
}
