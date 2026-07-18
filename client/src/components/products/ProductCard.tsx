import { Link } from 'react-router-dom';
import type { Product } from '../../types';
import { formatMoney, formatSold, stars } from '../../utils/format';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import { addToCart } from '../../features/cart/cartSlice';
import { toggleWishlist } from '../../features/wishlist/wishlistSlice';
import { selectIsAuthenticated } from '../../features/userAuth/userAuthSlice';

export default function ProductCard({ product }: { product: Product }) {
  const dispatch = useAppDispatch();
  const isAuth = useAppSelector(selectIsAuthenticated);
  const saved = useAppSelector((s) => s.wishlist.productIds.includes(product.id));

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-white transition hover:shadow-lg">
      <Link to={`/product/${product.slug}`} className="relative aspect-square overflow-hidden bg-stone-100">
        <img
          src={product.imageUrl || ''}
          alt={product.name}
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          loading="lazy"
        />
        {product.discountPercent > 0 && (
          <span className="absolute left-2 top-2 rounded bg-market-600 px-2 py-0.5 text-xs font-bold text-white">
            -{product.discountPercent}%
          </span>
        )}
        {product.isFlashDeal && (
          <span className="absolute right-2 top-2 rounded bg-amber-500 px-2 py-0.5 text-xs font-bold text-white">
            FLASH
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3">
        <Link
          to={`/product/${product.slug}`}
          className="line-clamp-2 text-sm font-medium text-stone-800 hover:text-market-600"
        >
          {product.name}
        </Link>
        <p className="mt-1 text-xs text-stone-500">{product.sellerName}</p>

        <div className="mt-1 flex items-center gap-1 text-xs text-amber-500">
          <span>{stars(product.ratingAvg)}</span>
          <span className="text-stone-400">({product.ratingCount})</span>
        </div>

        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-lg font-bold text-market-600">
            {formatMoney(product.priceCents)}
          </span>
          {product.compareAtCents && (
            <span className="text-sm text-stone-400 line-through">
              {formatMoney(product.compareAtCents)}
            </span>
          )}
        </div>

        <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-stone-500">
          <span>{formatSold(product.soldCount)}</span>
          {product.freeShipping && (
            <span className="rounded bg-emerald-50 px-1.5 text-emerald-700">Free ship</span>
          )}
        </div>

        <div className="mt-auto flex gap-2 pt-3">
          <button
            type="button"
            onClick={() => dispatch(addToCart({ product }))}
            className="flex-1 rounded-lg bg-market-600 py-2 text-xs font-semibold text-white hover:bg-market-700"
          >
            Add to Cart
          </button>
          <button
            type="button"
            title="Wishlist"
            onClick={() => {
              if (!isAuth) {
                window.location.href = '/login';
                return;
              }
              dispatch(toggleWishlist({ productId: product.id, isSaved: saved }));
            }}
            className={`rounded-lg border px-3 text-sm ${
              saved ? 'border-market-500 text-market-600' : 'border-stone-200 text-stone-500'
            }`}
          >
            {saved ? '♥' : '♡'}
          </button>
        </div>
      </div>
    </article>
  );
}
