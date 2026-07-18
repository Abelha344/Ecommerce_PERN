import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import {
  fetchProductBySlug,
  fetchReviews,
  submitReview,
  clearSelectedProduct,
} from '../features/products/productsSlice';
import { addToCart } from '../features/cart/cartSlice';
import { toggleWishlist } from '../features/wishlist/wishlistSlice';
import { selectIsAuthenticated } from '../features/userAuth/userAuthSlice';
import { formatMoney, formatSold, stars } from '../utils/format';

export default function ProductDetailPage() {
  const { slug = '' } = useParams();
  const dispatch = useAppDispatch();
  const product = useAppSelector((s) => s.products.selectedProduct);
  const reviews = useAppSelector((s) => s.products.reviews);
  const status = useAppSelector((s) => s.products.status);
  const isAuth = useAppSelector(selectIsAuthenticated);
  const saved = useAppSelector((s) =>
    product ? s.wishlist.productIds.includes(product.id) : false
  );
  const [qty, setQty] = useState(1);
  const [activeImg, setActiveImg] = useState(0);
  const [rating, setRating] = useState(5);
  const [reviewBody, setReviewBody] = useState('');

  useEffect(() => {
    dispatch(fetchProductBySlug(slug));
    dispatch(fetchReviews(slug));
    return () => {
      dispatch(clearSelectedProduct());
    };
  }, [dispatch, slug]);

  useEffect(() => {
    setActiveImg(0);
  }, [product?.id]);

  if (status === 'loading' && !product) {
    return <div className="mx-auto max-w-7xl px-4 py-16 text-center text-stone-500">Loading…</div>;
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center">
        <p>Product not found.</p>
        <Link to="/" className="mt-4 inline-block text-market-600">
          Back to catalog
        </Link>
      </div>
    );
  }

  const images =
    product.images?.length > 0
      ? product.images
      : product.imageUrl
        ? [product.imageUrl]
        : [];

  function onReview(e: FormEvent) {
    e.preventDefault();
    if (!isAuth) {
      window.location.href = '/login';
      return;
    }
    dispatch(submitReview({ slug, rating, body: reviewBody }));
    setReviewBody('');
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="aspect-square overflow-hidden rounded-2xl border border-stone-200 bg-white">
            <img
              src={images[activeImg] || product.imageUrl || ''}
              alt={product.name}
              className="h-full w-full object-cover"
            />
          </div>
          {images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {images.map((img, i) => (
                <button
                  key={img}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  className={`h-16 w-16 overflow-hidden rounded-lg border-2 ${
                    i === activeImg ? 'border-market-500' : 'border-transparent'
                  }`}
                >
                  <img src={img} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          <p className="text-sm text-stone-500">{product.sellerName}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight md:text-3xl">{product.name}</h1>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-amber-500">{stars(product.ratingAvg)}</span>
            <span className="text-stone-500">
              {product.ratingAvg} ({product.ratingCount} reviews)
            </span>
            <span className="text-stone-400">·</span>
            <span className="text-stone-500">{formatSold(product.soldCount)}</span>
          </div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-market-600">
              {formatMoney(product.priceCents)}
            </span>
            {product.compareAtCents && (
              <>
                <span className="text-lg text-stone-400 line-through">
                  {formatMoney(product.compareAtCents)}
                </span>
                <span className="rounded bg-market-100 px-2 py-0.5 text-sm font-semibold text-market-700">
                  -{product.discountPercent}%
                </span>
              </>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {product.freeShipping && (
              <span className="rounded-full bg-emerald-50 px-3 py-1 text-emerald-700">
                Free shipping
              </span>
            )}
            {product.isFlashDeal && (
              <span className="rounded-full bg-amber-50 px-3 py-1 text-amber-700">Flash deal</span>
            )}
            <span className="rounded-full bg-stone-100 px-3 py-1 text-stone-600">
              {product.stockQuantity > 0 ? `${product.stockQuantity} in stock` : 'Out of stock'}
            </span>
          </div>

          <p className="mt-6 text-stone-600 leading-relaxed">{product.description}</p>

          <div className="mt-6 flex items-center gap-3">
            <div className="flex items-center rounded-lg border">
              <button
                type="button"
                className="px-3 py-2"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <span className="w-10 text-center">{qty}</span>
              <button
                type="button"
                className="px-3 py-2"
                onClick={() => setQty((q) => Math.min(product.stockQuantity, q + 1))}
              >
                +
              </button>
            </div>
            <button
              type="button"
              disabled={product.stockQuantity < 1}
              onClick={() => dispatch(addToCart({ product, quantity: qty }))}
              className="flex-1 rounded-lg bg-market-600 py-3 font-semibold text-white hover:bg-market-700 disabled:bg-stone-300"
            >
              Add to Cart
            </button>
            <button
              type="button"
              onClick={() => {
                if (!isAuth) {
                  window.location.href = '/login';
                  return;
                }
                dispatch(toggleWishlist({ productId: product.id, isSaved: saved }));
              }}
              className="rounded-lg border px-4 py-3"
            >
              {saved ? '♥ Saved' : '♡ Wishlist'}
            </button>
          </div>
        </div>
      </div>

      {/* Reviews */}
      <section className="mt-12 border-t pt-8">
        <h2 className="text-xl font-semibold">Customer reviews</h2>

        <form onSubmit={onReview} className="mt-4 max-w-xl space-y-3 rounded-xl border bg-white p-4">
          <p className="text-sm font-medium">Write a review</p>
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value))}
            className="rounded-lg border px-3 py-2 text-sm"
          >
            {[5, 4, 3, 2, 1].map((n) => (
              <option key={n} value={n}>
                {n} stars
              </option>
            ))}
          </select>
          <textarea
            value={reviewBody}
            onChange={(e) => setReviewBody(e.target.value)}
            rows={3}
            placeholder="Share your experience…"
            className="w-full rounded-lg border px-3 py-2 text-sm"
            required
          />
          <button
            type="submit"
            className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white"
          >
            Submit review
          </button>
        </form>

        <ul className="mt-6 space-y-4">
          {reviews.length === 0 && (
            <li className="text-stone-500">No reviews yet — be the first!</li>
          )}
          {reviews.map((r) => (
            <li key={r.id} className="rounded-xl border bg-white p-4">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">{r.userName}</span>
                <span className="text-amber-500">{stars(r.rating)}</span>
              </div>
              {r.title && <p className="mt-1 font-medium">{r.title}</p>}
              <p className="mt-1 text-sm text-stone-600">{r.body}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
