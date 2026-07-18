import { useEffect } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import { selectIsAuthenticated } from '../features/userAuth/userAuthSlice';
import { fetchOrders } from '../features/orders/ordersSlice';
import { formatMoney } from '../utils/format';

const statusColor: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-800',
  paid: 'bg-emerald-50 text-emerald-800',
  processing: 'bg-blue-50 text-blue-800',
  shipped: 'bg-indigo-50 text-indigo-800',
  delivered: 'bg-green-50 text-green-800',
  cancelled: 'bg-stone-100 text-stone-600',
};

export default function OrdersPage() {
  const dispatch = useAppDispatch();
  const isAuth = useAppSelector(selectIsAuthenticated);
  const orders = useAppSelector((s) => s.orders.orders);

  useEffect(() => {
    if (isAuth) dispatch(fetchOrders());
  }, [dispatch, isAuth]);

  if (!isAuth) return <Navigate to="/login" replace />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-2xl font-bold">My orders</h1>
      {orders.length === 0 ? (
        <p className="mt-8 text-center text-stone-500">
          No orders yet.{' '}
          <Link to="/" className="text-market-600">
            Start shopping
          </Link>
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm text-stone-500">
                    Order · {new Date(order.createdAt).toLocaleString()}
                  </p>
                  <p className="font-mono text-xs text-stone-400">{order.id}</p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                    statusColor[order.status] || 'bg-stone-100'
                  }`}
                >
                  {order.status}
                </span>
              </div>
              <ul className="mt-4 space-y-2">
                {order.items.map((item) => (
                  <li key={item.id} className="flex items-center gap-3 text-sm">
                    {item.productImage && (
                      <img
                        src={item.productImage}
                        alt=""
                        className="h-12 w-12 rounded object-cover"
                      />
                    )}
                    <span className="flex-1">{item.productName}</span>
                    <span className="text-stone-500">×{item.quantity}</span>
                    <span className="font-medium">{formatMoney(item.lineTotalCents)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t pt-3 text-sm">
                <span>Payment: {order.paymentStatus}</span>
                <span className="font-bold text-market-600">
                  {formatMoney(order.totalCents)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
