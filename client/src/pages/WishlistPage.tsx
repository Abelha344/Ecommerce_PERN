import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import { selectIsAuthenticated } from '../features/userAuth/userAuthSlice';
import { fetchWishlist } from '../features/wishlist/wishlistSlice';
import ProductCard from '../components/products/ProductCard';

export default function WishlistPage() {
  const dispatch = useAppDispatch();
  const isAuth = useAppSelector(selectIsAuthenticated);
  const products = useAppSelector((s) => s.wishlist.products);

  useEffect(() => {
    if (isAuth) dispatch(fetchWishlist());
  }, [dispatch, isAuth]);

  if (!isAuth) return <Navigate to="/login" replace />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="text-2xl font-bold">Wishlist</h1>
      {products.length === 0 ? (
        <p className="mt-8 text-center text-stone-500">
          No saved items.{' '}
          <Link to="/" className="text-market-600">
            Browse products
          </Link>
        </p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
