import { useEffect, useState } from 'react';
import {
  fetchAdminOverview,
  fetchAdminSales,
  type AdminOverview,
  type SalesPoint,
} from '../../services/adminApi';
import { formatMoney } from '../../utils/format';
import SalesChart from './SalesChart';

function toInputDate(d: Date) {
  return d.toISOString().slice(0, 10);
}

function defaultRange() {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 29);
  return { from: toInputDate(from), to: toInputDate(to) };
}

export default function AdminDashboardPage() {
  const [range, setRange] = useState(defaultRange);
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [series, setSeries] = useState<SalesPoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [ov, sales] = await Promise.all([
          fetchAdminOverview(range.from, range.to),
          fetchAdminSales(range.from, range.to),
        ]);
        if (!cancelled) {
          setOverview(ov);
          setSeries(sales);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
              'Failed to load analytics'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [range.from, range.to]);

  function applyPreset(days: number) {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - (days - 1));
    setRange({ from: toInputDate(from), to: toInputDate(to) });
  }

  const kpis = overview?.kpis;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-stone-900">Performance overview</h2>
          <p className="mt-1 text-sm text-stone-500">
            Marketplace KPIs and paid sales for a custom date range.
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-stone-200 bg-white p-3 shadow-sm">
          <label className="text-xs font-medium text-stone-600">
            From
            <input
              type="date"
              value={range.from}
              onChange={(e) => setRange((r) => ({ ...r, from: e.target.value }))}
              className="mt-1 block rounded-md border border-stone-300 px-2 py-1.5 text-sm"
            />
          </label>
          <label className="text-xs font-medium text-stone-600">
            To
            <input
              type="date"
              value={range.to}
              onChange={(e) => setRange((r) => ({ ...r, to: e.target.value }))}
              className="mt-1 block rounded-md border border-stone-300 px-2 py-1.5 text-sm"
            />
          </label>
          <div className="flex gap-1 pb-0.5">
            {[7, 30, 90].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => applyPreset(d)}
                className="rounded-md border border-stone-300 px-2 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                {d}d
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading && <p className="text-sm text-stone-500">Loading dashboard…</p>}

      {kpis && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Gross merchandise', value: formatMoney(kpis.revenueCents), hint: 'Paid orders' },
              { label: 'Paid orders', value: String(kpis.paidOrders), hint: 'In selected range' },
              {
                label: 'Average order value',
                value: formatMoney(kpis.averageOrderValueCents),
                hint: 'Revenue / orders',
              },
              { label: 'New customers', value: String(kpis.newCustomers), hint: 'Registrations' },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
                  {card.label}
                </p>
                <p className="mt-2 text-2xl font-bold text-stone-900">{card.value}</p>
                <p className="mt-1 text-xs text-stone-400">{card.hint}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Pending checkout', value: kpis.pendingOrders },
              { label: 'Cancelled / refunded', value: kpis.cancelledOrders },
              { label: 'Catalog SKUs', value: kpis.totalProducts },
              { label: 'Out of stock', value: kpis.outOfStock },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-lg border border-dashed border-stone-300 bg-white/70 px-4 py-3"
              >
                <p className="text-xs text-stone-500">{card.label}</p>
                <p className="text-lg font-semibold text-stone-800">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-3">
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold text-stone-900">Sales trend</h3>
                <span className="text-xs text-stone-400">Daily paid revenue</span>
              </div>
              <SalesChart series={series} />
            </section>

            <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm lg:col-span-2">
              <h3 className="font-semibold text-stone-900">Top movers</h3>
              <ul className="mt-4 space-y-3">
                {overview.topProducts.length === 0 && (
                  <li className="text-sm text-stone-500">No paid sales in this range.</li>
                )}
                {overview.topProducts.map((p, idx) => (
                  <li key={`${p.productName}-${idx}`} className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-stone-800">{p.productName}</p>
                      <p className="text-xs text-stone-500">{p.unitsSold} units</p>
                    </div>
                    <p className="shrink-0 text-sm font-semibold text-amber-700">
                      {formatMoney(p.revenueCents)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <h3 className="font-semibold text-stone-900">Recent orders</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="border-b text-xs uppercase text-stone-500">
                  <tr>
                    <th className="py-2 pr-4">Order</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Payment</th>
                    <th className="py-2 pr-4">Total</th>
                    <th className="py-2">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.recentOrders.map((o) => (
                    <tr key={o.id} className="border-b border-stone-100">
                      <td className="py-2.5 pr-4 font-mono text-xs">{o.id.slice(0, 8)}…</td>
                      <td className="py-2.5 pr-4 capitalize">{o.status}</td>
                      <td className="py-2.5 pr-4 capitalize">{o.paymentStatus.replace('_', ' ')}</td>
                      <td className="py-2.5 pr-4 font-medium">{formatMoney(o.totalCents)}</td>
                      <td className="py-2.5 text-stone-500">
                        {new Date(o.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
