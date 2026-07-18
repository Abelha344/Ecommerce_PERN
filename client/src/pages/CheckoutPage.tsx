import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Elements } from '@stripe/react-stripe-js';
import { useAppDispatch, useAppSelector } from '../hooks/useAppDispatch';
import {
  selectCartItems,
  selectCartSubtotalCents,
  clearCart,
} from '../features/cart/cartSlice';
import { selectIsAuthenticated } from '../features/userAuth/userAuthSlice';
import {
  createCheckout,
  confirmDemoPayment,
  confirmStripePayment,
  clearCheckout,
} from '../features/orders/ordersSlice';
import { formatMoney } from '../utils/format';
import { isStripePublishableConfigured, stripePromise } from '../services/stripe';
import StripePaymentForm from '../components/StripePaymentForm';

export default function CheckoutPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const isAuth = useAppSelector(selectIsAuthenticated);
  const items = useAppSelector(selectCartItems);
  const subtotal = useAppSelector(selectCartSubtotalCents);
  const { status, error, checkout } = useAppSelector((s) => s.orders);
  const [done, setDone] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [address, setAddress] = useState({
    fullName: '',
    line1: '',
    city: '',
    country: 'US',
    postalCode: '',
  });

  useEffect(() => {
    return () => {
      dispatch(clearCheckout());
    };
  }, [dispatch]);

  if (!isAuth) return <Navigate to="/login" replace />;

  if (items.length === 0 && !done) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <p>Your cart is empty.</p>
        <Link to="/" className="mt-4 inline-block text-market-600">
          Continue shopping
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border bg-white p-8 shadow-sm">
          <p className="text-4xl">✓</p>
          <h1 className="mt-3 text-2xl font-bold text-emerald-700">Order placed!</h1>
          <p className="mt-2 text-stone-600">
            Thanks for shopping on ShopHub. Track your order anytime.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to="/orders"
              className="rounded-lg bg-market-600 px-4 py-2 font-semibold text-white"
            >
              View orders
            </Link>
            <Link to="/" className="rounded-lg border px-4 py-2 font-semibold">
              Keep shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const shippingEstimate = items.every((i) => i.product.freeShipping) || subtotal >= 5000 ? 0 : 499;
  const taxEstimate = Math.round(subtotal * 0.08);
  const totalEstimate = subtotal + shippingEstimate + taxEstimate;
  const awaitingStripePayment = Boolean(checkout && !checkout.demoMode && checkout.clientSecret);

  async function placeOrder(e: FormEvent) {
    e.preventDefault();
    setPayError(null);
    const result = await dispatch(
      createCheckout({
        items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })),
        shippingAddress: address,
      })
    );

    if (!createCheckout.fulfilled.match(result)) return;

    const data = result.payload;
    if (data.demoMode) {
      const confirm = await dispatch(confirmDemoPayment(data.orderId));
      if (confirmDemoPayment.fulfilled.match(confirm)) {
        dispatch(clearCart());
        setDone(true);
      }
    }
    // Stripe mode: Payment Element is shown below after checkout payload is stored
  }

  async function finalizeStripeOrder() {
    if (!checkout) return;
    const confirm = await dispatch(confirmStripePayment(checkout.orderId));
    if (!confirmStripePayment.fulfilled.match(confirm)) {
      throw new Error((confirm.payload as string) || 'Could not confirm payment');
    }
    dispatch(clearCart());
    setDone(true);
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="text-2xl font-bold">Checkout</h1>
      <div className="mt-6 grid gap-8 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-3">
          <form onSubmit={placeOrder} className="space-y-4">
            <div className="rounded-2xl border bg-white p-5">
              <h2 className="font-semibold">Shipping address</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ['fullName', 'Full name'],
                    ['line1', 'Address'],
                    ['city', 'City'],
                    ['postalCode', 'Postal code'],
                    ['country', 'Country'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className={`block text-sm ${key === 'line1' ? 'sm:col-span-2' : ''}`}
                  >
                    {label}
                    <input
                      required
                      disabled={awaitingStripePayment}
                      value={address[key]}
                      onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
                      className="mt-1 w-full rounded-lg border px-3 py-2 disabled:bg-stone-50"
                    />
                  </label>
                ))}
              </div>
            </div>

            {!awaitingStripePayment && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                {isStripePublishableConfigured() ? (
                  <>
                    <strong>Stripe test mode:</strong> Continue to create your order, then pay with
                    the card form. Use test card <code>4242 4242 4242 4242</code>.
                  </>
                ) : (
                  <>
                    <strong>Demo payments:</strong> Without Stripe keys, checkout confirms instantly.
                    Add <code>VITE_STRIPE_PUBLISHABLE_KEY</code> (client) and{' '}
                    <code>STRIPE_SECRET_KEY</code> (server) for real PaymentIntents.
                  </>
                )}
              </div>
            )}

            {(error || payError) && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error || payError}</p>
            )}

            {!awaitingStripePayment && (
              <button
                type="submit"
                disabled={status === 'loading'}
                className="w-full rounded-lg bg-market-600 py-3 font-semibold text-white hover:bg-market-700 disabled:opacity-60"
              >
                {status === 'loading'
                  ? 'Processing…'
                  : isStripePublishableConfigured()
                    ? 'Continue to payment'
                    : `Pay ${formatMoney(totalEstimate)}`}
              </button>
            )}
          </form>

          {awaitingStripePayment && stripePromise && checkout?.clientSecret && (
            <Elements
              stripe={stripePromise}
              options={{
                clientSecret: checkout.clientSecret,
                appearance: { theme: 'stripe' },
              }}
            >
              <StripePaymentForm
                amountLabel={formatMoney(checkout.amounts.totalCents)}
                onError={(message) => setPayError(message || null)}
                onSuccess={finalizeStripeOrder}
              />
            </Elements>
          )}

          {awaitingStripePayment && !stripePromise && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              Missing <code>VITE_STRIPE_PUBLISHABLE_KEY</code>. Add it in Vercel and redeploy.
            </p>
          )}
        </div>

        <aside className="lg:col-span-2">
          <div className="rounded-2xl border bg-white p-5">
            <h2 className="font-semibold">Order summary</h2>
            <ul className="mt-4 space-y-3">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-3 text-sm">
                  <img
                    src={product.imageUrl || ''}
                    alt=""
                    className="h-14 w-14 rounded object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 font-medium">{product.name}</p>
                    <p className="text-stone-500">
                      Qty {quantity} · {formatMoney(product.priceCents * quantity)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatMoney(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Shipping</dt>
                <dd>{shippingEstimate === 0 ? 'Free' : formatMoney(shippingEstimate)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Tax (est.)</dt>
                <dd>{formatMoney(taxEstimate)}</dd>
              </div>
              <div className="flex justify-between text-base font-bold">
                <dt>Total</dt>
                <dd className="text-market-600">{formatMoney(totalEstimate)}</dd>
              </div>
            </dl>
          </div>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-3 text-sm text-stone-500 hover:text-market-600"
          >
            ← Continue shopping
          </button>
        </aside>
      </div>
    </div>
  );
}
