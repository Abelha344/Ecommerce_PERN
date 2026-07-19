import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import { toggleCart, selectCartItemCount } from '../../features/cart/cartSlice';
import { selectUser, logout } from '../../features/userAuth/userAuthSlice';
import { clearWishlist } from '../../features/wishlist/wishlistSlice';
import type { RootState } from '../../app/store';

export default function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);
  const cartCount = useAppSelector(selectCartItemCount);
  const wishlistCount = useAppSelector((s: RootState) => s.wishlist.productIds.length);
  const [q, setQ] = useState('');

  function onSearch(e: FormEvent) {
    e.preventDefault();
    navigate(q.trim() ? `/?search=${encodeURIComponent(q.trim())}` : '/');
  }

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white shadow-sm">
      <div className="bg-market-600 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5 text-xs">
          <span>Free shipping on orders over $50 · Flash deals live now</span>
          <span className="hidden sm:inline">ShopHub Marketplace</span>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3">
        <Link to="/" className="text-xl font-bold tracking-tight text-market-600">
          ShopHub
        </Link>

        <form onSubmit={onSearch} className="order-3 flex w-full flex-1 gap-2 md:order-none md:max-w-xl">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products, brands, sellers..."
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none ring-market-500 focus:ring-2"
          />
          <button
            type="submit"
            className="rounded-lg bg-market-600 px-4 py-2 text-sm font-semibold text-white hover:bg-market-700"
          >
            Search
          </button>
        </form>

        <nav className="ml-auto flex items-center gap-3 text-sm font-medium text-stone-700">
          {user?.role === 'admin' && (
            <NavLink to="/admin" className="font-semibold text-amber-700 hover:text-amber-800">
              Admin
            </NavLink>
          )}
          <NavLink to="/wishlist" className="hover:text-market-600">
            Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
          </NavLink>
          <NavLink to="/orders" className="hover:text-market-600">
            Orders
          </NavLink>
          {user ? (
            <>
              <span className="hidden text-stone-500 sm:inline">Hi, {user.firstName}</span>
              <button
                type="button"
                onClick={() => {
                  dispatch(logout());
                  dispatch(clearWishlist());
                }}
                className="hover:text-market-600"
              >
                Logout
              </button>
            </>
          ) : (
            <NavLink to="/login" className="hover:text-market-600">
              Sign in
            </NavLink>
          )}
          <button
            type="button"
            onClick={() => dispatch(toggleCart())}
            className="relative rounded-lg bg-market-600 px-3 py-1.5 font-semibold text-white hover:bg-market-700"
          >
            Cart
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-stone-900 px-1 text-xs text-white">
                {cartCount}
              </span>
            )}
          </button>
        </nav>
      </div>
    </header>
  );
}
