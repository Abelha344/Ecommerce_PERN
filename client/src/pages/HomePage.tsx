import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import {
  fetchProducts,
  fetchCategories,
  setFilters,
} from '../features/products/productsSlice';
import ProductCard from '../components/products/ProductCard';

export default function HomePage() {
  const dispatch = useAppDispatch();
  const [params] = useSearchParams();
  const { items, categories, status, error, total, page, totalPages, filters } = useAppSelector(
    (s) => s.products
  );

  const search = params.get('search') || '';
  const category = params.get('category') || filters.category || '';

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  useEffect(() => {
    const next = {
      ...filters,
      search: search || undefined,
      category: category || undefined,
      page: Number(params.get('page')) || 1,
    };
    dispatch(setFilters(next));
    dispatch(fetchProducts(next));
  }, [
    dispatch,
    search,
    category,
    params.get('page'),
    filters.sort,
    filters.minPrice,
    filters.maxPrice,
    filters.freeShipping,
    filters.flashDeal,
    filters.minRating,
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      {/* Hero banner */}
      <section className="relative mb-8 overflow-hidden rounded-2xl bg-gradient-to-br from-market-600 via-market-500 to-amber-400 px-6 py-10 text-white md:px-10 md:py-14">
        <div className="relative z-10 max-w-lg">
          <p className="text-sm font-semibold uppercase tracking-wider text-white/80">
            Marketplace deals
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
            Shop smarter. Save bigger.
          </h1>
          <p className="mt-3 text-white/90">
            Millions of finds from trusted sellers — flash deals, free shipping, and verified
            reviews.
          </p>
          <button
            type="button"
            onClick={() => {
              dispatch(setFilters({ flashDeal: true, page: 1 }));
              dispatch(fetchProducts({ ...filters, flashDeal: true, page: 1 }));
            }}
            className="mt-5 rounded-lg bg-white px-5 py-2.5 text-sm font-bold text-market-700"
          >
            Shop Flash Deals
          </button>
        </div>
        <div className="pointer-events-none absolute -right-10 -top-10 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
      </section>

      {/* Categories */}
      <section className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">Shop by category</h2>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {categories.map((c) => (
            <Link
              key={c.id}
              to={`/?category=${c.slug}`}
              className={`flex flex-col items-center rounded-xl border bg-white p-3 text-center text-xs transition hover:border-market-500 hover:shadow ${
                category === c.slug ? 'border-market-500 ring-1 ring-market-500' : 'border-stone-200'
              }`}
            >
              <span className="text-2xl">{c.icon}</span>
              <span className="mt-1 line-clamp-1 font-medium">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <div className="flex flex-col gap-6 lg:flex-row">
        {/* Filters */}
        <aside className="w-full shrink-0 space-y-4 rounded-xl border border-stone-200 bg-white p-4 lg:w-56">
          <h3 className="font-semibold">Filters</h3>

          <label className="block text-sm">
            <span className="text-stone-600">Sort by</span>
            <select
              className="mt-1 w-full rounded-lg border border-stone-300 px-2 py-1.5 text-sm"
              value={filters.sort || 'popular'}
              onChange={(e) => dispatch(setFilters({ sort: e.target.value, page: 1 }))}
            >
              <option value="popular">Best selling</option>
              <option value="rating">Top rated</option>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </label>

          <div className="grid grid-cols-2 gap-2 text-sm">
            <label>
              Min $
              <input
                type="number"
                min={0}
                className="mt-1 w-full rounded-lg border px-2 py-1.5"
                value={filters.minPrice ?? ''}
                onChange={(e) =>
                  dispatch(
                    setFilters({
                      minPrice: e.target.value ? Number(e.target.value) : undefined,
                      page: 1,
                    })
                  )
                }
              />
            </label>
            <label>
              Max $
              <input
                type="number"
                min={0}
                className="mt-1 w-full rounded-lg border px-2 py-1.5"
                value={filters.maxPrice ?? ''}
                onChange={(e) =>
                  dispatch(
                    setFilters({
                      maxPrice: e.target.value ? Number(e.target.value) : undefined,
                      page: 1,
                    })
                  )
                }
              />
            </label>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(filters.freeShipping)}
              onChange={(e) =>
                dispatch(setFilters({ freeShipping: e.target.checked || undefined, page: 1 }))
              }
            />
            Free shipping
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={Boolean(filters.flashDeal)}
              onChange={(e) =>
                dispatch(setFilters({ flashDeal: e.target.checked || undefined, page: 1 }))
              }
            />
            Flash deals only
          </label>
          <label className="block text-sm">
            Min rating
            <select
              className="mt-1 w-full rounded-lg border px-2 py-1.5"
              value={filters.minRating ?? ''}
              onChange={(e) =>
                dispatch(
                  setFilters({
                    minRating: e.target.value ? Number(e.target.value) : undefined,
                    page: 1,
                  })
                )
              }
            >
              <option value="">Any</option>
              <option value="4">4★ & up</option>
              <option value="4.5">4.5★ & up</option>
            </select>
          </label>

          {(category || search) && (
            <Link to="/" className="block text-sm text-market-600 hover:underline">
              Clear category / search
            </Link>
          )}
        </aside>

        {/* Grid */}
        <div className="flex-1">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              {search ? `Results for “${search}”` : category ? `Category: ${category}` : 'All products'}
              <span className="ml-2 text-sm font-normal text-stone-500">({total})</span>
            </h2>
          </div>

          {status === 'loading' && (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="aspect-[3/4] animate-pulse rounded-xl bg-stone-200" />
              ))}
            </div>
          )}

          {error && <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}

          {status === 'succeeded' && items.length === 0 && (
            <p className="py-16 text-center text-stone-500">No products match your filters.</p>
          )}

          {items.length > 0 && (
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-8 flex justify-center gap-2">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <Link
                  key={p}
                  to={`/?${new URLSearchParams({
                    ...(search ? { search } : {}),
                    ...(category ? { category } : {}),
                    page: String(p),
                  }).toString()}`}
                  className={`rounded-lg px-3 py-1.5 text-sm ${
                    p === page
                      ? 'bg-market-600 text-white'
                      : 'border border-stone-200 bg-white hover:border-market-500'
                  }`}
                >
                  {p}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
