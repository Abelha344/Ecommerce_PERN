import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../hooks/useAppDispatch';
import {
  closeCart,
  removeFromCart,
  updateQuantity,
  selectCartItems,
  selectCartIsOpen,
  selectCartSubtotalCents,
} from '../../features/cart/cartSlice';
import { formatMoney } from '../../utils/format';

export default function CartSidebar() {
  const dispatch = useAppDispatch();
  const isOpen = useAppSelector(selectCartIsOpen);
  const items = useAppSelector(selectCartItems);
  const subtotal = useAppSelector(selectCartSubtotalCents);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex justify-end">
      <button
        type="button"
        className="absolute inset-0 bg-black/40"
        aria-label="Close cart"
        onClick={() => dispatch(closeCart())}
      />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b px-4 py-4">
          <h2 className="text-lg font-semibold">Shopping Cart ({items.length})</h2>
          <button
            type="button"
            onClick={() => dispatch(closeCart())}
            className="text-stone-500 hover:text-stone-800"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3">
          {items.length === 0 ? (
            <p className="py-12 text-center text-stone-500">Your cart is empty</p>
          ) : (
            <ul className="space-y-4">
              {items.map(({ product, quantity }) => (
                <li key={product.id} className="flex gap-3 border-b border-stone-100 pb-4">
                  <img
                    src={product.imageUrl || ''}
                    alt={product.name}
                    className="h-20 w-20 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/product/${product.slug}`}
                      onClick={() => dispatch(closeCart())}
                      className="line-clamp-2 text-sm font-medium hover:text-market-600"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 font-semibold text-market-600">
                      {formatMoney(product.priceCents)}
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        className="h-7 w-7 rounded border"
                        onClick={() =>
                          dispatch(
                            updateQuantity({ productId: product.id, quantity: quantity - 1 })
                          )
                        }
                      >
                        −
                      </button>
                      <span className="w-6 text-center text-sm">{quantity}</span>
                      <button
                        type="button"
                        className="h-7 w-7 rounded border"
                        onClick={() =>
                          dispatch(
                            updateQuantity({ productId: product.id, quantity: quantity + 1 })
                          )
                        }
                      >
                        +
                      </button>
                      <button
                        type="button"
                        className="ml-auto text-xs text-stone-500 hover:text-red-600"
                        onClick={() => dispatch(removeFromCart(product.id))}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t px-4 py-4">
          <div className="mb-3 flex justify-between text-sm">
            <span>Subtotal</span>
            <span className="font-semibold">{formatMoney(subtotal)}</span>
          </div>
          <Link
            to="/checkout"
            onClick={() => dispatch(closeCart())}
            className={`block rounded-lg py-3 text-center font-semibold text-white ${
              items.length
                ? 'bg-market-600 hover:bg-market-700'
                : 'pointer-events-none bg-stone-300'
            }`}
          >
            Proceed to Checkout
          </Link>
        </div>
      </aside>
    </div>
  );
}
