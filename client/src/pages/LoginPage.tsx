import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import { login, selectIsAuthenticated } from '../features/userAuth/userAuthSlice';
import { fetchWishlistIds } from '../features/wishlist/wishlistSlice';

export default function LoginPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isAuth = useAppSelector(selectIsAuthenticated);
  const status = useAppSelector((s) => s.userAuth.status);
  const error = useAppSelector((s) => s.userAuth.error);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  if (isAuth) return <Navigate to="/" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const result = await dispatch(login({ email, password }));
    if (login.fulfilled.match(result)) {
      dispatch(fetchWishlistIds());
      navigate('/');
    }
  }

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
      <h1 className="text-2xl font-bold">Sign in to ShopHub</h1>
      <p className="mt-1 text-sm text-stone-500">
        Demo: register a new account, or use any email after signing up.
      </p>
      <form onSubmit={onSubmit} className="mt-6 space-y-4 rounded-2xl border bg-white p-6 shadow-sm">
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <label className="block text-sm">
          Email
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <label className="block text-sm">
          Password
          <input
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={status === 'loading'}
          className="w-full rounded-lg bg-market-600 py-2.5 font-semibold text-white hover:bg-market-700 disabled:opacity-60"
        >
          {status === 'loading' ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-stone-600">
        New here?{' '}
        <Link to="/register" className="font-semibold text-market-600">
          Create an account
        </Link>
      </p>
    </div>
  );
}
