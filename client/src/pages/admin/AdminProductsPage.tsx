import { useEffect, useState, type FormEvent } from 'react';
import type { Product } from '../../types';
import {
  createAdminProduct,
  deleteAdminProduct,
  fetchAdminProducts,
  updateAdminProduct,
  type ProductInput,
} from '../../services/adminApi';
import { formatMoney } from '../../utils/format';

const emptyForm: ProductInput = {
  name: '',
  slug: '',
  description: '',
  price: 0,
  compareAtPrice: null,
  sku: '',
  stockQuantity: 0,
  category: '',
  sellerName: 'ShopHub Official',
  imageUrl: '',
  freeShipping: false,
  isFlashDeal: false,
  isActive: true,
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductInput>(emptyForm);
  const [saving, setSaving] = useState(false);

  async function load(q = search) {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAdminProducts({ page: 1, search: q || undefined, includeInactive: true });
      setProducts(data.products);
    } catch (err) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to load products'
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
  }

  function openEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      price: product.priceCents / 100,
      compareAtPrice: product.compareAtCents != null ? product.compareAtCents / 100 : null,
      sku: product.sku || '',
      stockQuantity: product.stockQuantity,
      category: product.category || '',
      sellerName: product.sellerName,
      imageUrl: product.imageUrl || '',
      freeShipping: product.freeShipping,
      isFlashDeal: product.isFlashDeal,
      isActive: product.isActive,
    });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload: ProductInput = {
        ...form,
        compareAtPrice:
          form.compareAtPrice === null || form.compareAtPrice === undefined || Number(form.compareAtPrice) <= 0
            ? null
            : Number(form.compareAtPrice),
        price: Number(form.price),
        stockQuantity: Number(form.stockQuantity),
      };
      if (editing) {
        await updateAdminProduct(editing.id, payload);
      } else {
        await createAdminProduct(payload);
      }
      setForm(emptyForm);
      setEditing(null);
      await load();
    } catch (err) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Save failed'
      );
    } finally {
      setSaving(false);
    }
  }

  async function onDeactivate(id: string) {
    if (!confirm('Deactivate this product (soft delete)?')) return;
    await deleteAdminProduct(id, false);
    await load();
  }

  async function onHardDelete(id: string) {
    if (!confirm('Permanently delete this product? This cannot be undone.')) return;
    await deleteAdminProduct(id, true);
    await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-stone-900">Catalog</h2>
          <p className="text-sm text-stone-500">Create, price, discount, and manage inventory.</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-stone-900 hover:bg-amber-400"
        >
          + New product
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          load(search);
        }}
        className="flex gap-2"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, SKU, category…"
          className="w-full max-w-md rounded-lg border border-stone-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium">
          Search
        </button>
      </form>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-5">
        <form
          onSubmit={onSubmit}
          className="space-y-3 rounded-xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-2"
        >
          <h3 className="font-semibold">{editing ? 'Edit product' : 'Add product'}</h3>
          {(
            [
              ['name', 'Name', 'text'],
              ['slug', 'Slug (optional)', 'text'],
              ['price', 'Sale price ($)', 'number'],
              ['compareAtPrice', 'Compare-at / list price ($) — for discount badge', 'number'],
              ['stockQuantity', 'Stock', 'number'],
              ['sku', 'SKU', 'text'],
              ['category', 'Category', 'text'],
              ['sellerName', 'Seller', 'text'],
              ['imageUrl', 'Image URL', 'url'],
            ] as const
          ).map(([key, label, type]) => (
            <label key={key} className="block text-sm">
              {label}
              <input
                type={type}
                step={type === 'number' ? '0.01' : undefined}
                value={
                  form[key] === null || form[key] === undefined ? '' : String(form[key] as string | number)
                }
                onChange={(e) => {
                  const raw = e.target.value;
                  setForm((f) => ({
                    ...f,
                    [key]:
                      type === 'number'
                        ? raw === ''
                          ? key === 'compareAtPrice'
                            ? null
                            : 0
                          : Number(raw)
                        : raw,
                  }));
                }}
                required={key === 'name' || key === 'price'}
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
              />
            </label>
          ))}
          <label className="block text-sm">
            Description
            <textarea
              value={form.description || ''}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              rows={3}
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2"
            />
          </label>
          <div className="flex flex-wrap gap-4 text-sm">
            {(
              [
                ['freeShipping', 'Free shipping'],
                ['isFlashDeal', 'Flash deal'],
                ['isActive', 'Active'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(form[key])}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.checked }))}
                />
                {label}
              </label>
            ))}
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {saving ? 'Saving…' : editing ? 'Update' : 'Create'}
            </button>
            {editing && (
              <button
                type="button"
                onClick={openCreate}
                className="rounded-lg border border-stone-300 px-4 py-2 text-sm"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white shadow-sm lg:col-span-3">
          {loading ? (
            <p className="p-5 text-sm text-stone-500">Loading…</p>
          ) : (
            <table className="min-w-full text-left text-sm">
              <thead className="border-b bg-stone-50 text-xs uppercase text-stone-500">
                <tr>
                  <th className="px-3 py-2">Product</th>
                  <th className="px-3 py-2">Price</th>
                  <th className="px-3 py-2">Stock</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p.id} className="border-b border-stone-100 align-top">
                    <td className="px-3 py-3">
                      <div className="flex gap-2">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt="" className="h-12 w-12 rounded object-cover" />
                        ) : (
                          <div className="h-12 w-12 rounded bg-stone-100" />
                        )}
                        <div>
                          <p className="font-medium text-stone-900">{p.name}</p>
                          <p className="text-xs text-stone-500">
                            {p.category || 'Uncategorized'}
                            {p.discountPercent > 0 ? ` · -${p.discountPercent}%` : ''}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold">{formatMoney(p.priceCents)}</p>
                      {p.compareAtCents != null && p.compareAtCents > p.priceCents && (
                        <p className="text-xs text-stone-400 line-through">
                          {formatMoney(p.compareAtCents)}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3">{p.stockQuantity}</td>
                    <td className="px-3 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                          p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {p.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="text-left text-xs font-semibold text-amber-700 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeactivate(p.id)}
                          className="text-left text-xs text-stone-600 hover:underline"
                        >
                          Deactivate
                        </button>
                        <button
                          type="button"
                          onClick={() => onHardDelete(p.id)}
                          className="text-left text-xs text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
