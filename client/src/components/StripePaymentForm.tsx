import { useState, type FormEvent } from 'react';
import {
  PaymentElement,
  useElements,
  useStripe,
} from '@stripe/react-stripe-js';

type Props = {
  amountLabel: string;
  onSuccess: () => Promise<void> | void;
  onError: (message: string) => void;
};

export default function StripePaymentForm({ amountLabel, onSuccess, onError }: Props) {
  const stripe = useStripe();
  const elements = useElements();
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!stripe || !elements) return;

    setSubmitting(true);
    onError('');

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
      confirmParams: {
        return_url: `${window.location.origin}/checkout`,
      },
    });

    if (error) {
      onError(error.message || 'Payment failed');
      setSubmitting(false);
      return;
    }

    if (paymentIntent?.status === 'succeeded') {
      try {
        await onSuccess();
      } catch (err) {
        onError(err instanceof Error ? err.message : 'Could not finalize order');
        setSubmitting(false);
      }
      return;
    }

    onError(`Payment status: ${paymentIntent?.status || 'unknown'}`);
    setSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border bg-white p-5">
      <h2 className="font-semibold">Payment</h2>
      <PaymentElement />
      <button
        type="submit"
        disabled={!stripe || !elements || submitting}
        className="w-full rounded-lg bg-market-600 py-3 font-semibold text-white hover:bg-market-700 disabled:opacity-60"
      >
        {submitting ? 'Processing…' : `Pay ${amountLabel}`}
      </button>
    </form>
  );
}
