import { Outlet } from 'react-router-dom';
import Header from '../components/layout/Header';
import CartSidebar from '../components/cart/CartSidebar';

export default function StorefrontLayout() {
  return (
    <>
      <Header />
      <CartSidebar />
      <main>
        <Outlet />
      </main>
      <footer className="mt-16 border-t bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} ShopHub Marketplace</p>
          <p>Secure checkout · Buyer protection · Global shipping</p>
        </div>
      </footer>
    </>
  );
}
