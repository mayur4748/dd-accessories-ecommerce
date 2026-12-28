import Link from 'next/link';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-gray-100 bg-white">
      <div className="container-page grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 text-lg font-extrabold">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">DD</span>
            Accessories
          </div>
          <p className="mt-3 text-sm text-ink-soft">
            Premium lifestyle accessories, curated for everyday style.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Shop</h4>
          <ul className="space-y-2 text-sm text-ink-soft">
            <li><Link href="/products" className="hover:text-brand-700">All Products</Link></li>
            <li><Link href="/products?featured=true" className="hover:text-brand-700">Featured</Link></li>
            <li><Link href="/products?sort=price_asc" className="hover:text-brand-700">Best Value</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Account</h4>
          <ul className="space-y-2 text-sm text-ink-soft">
            <li><Link href="/login" className="hover:text-brand-700">Sign in</Link></li>
            <li><Link href="/register" className="hover:text-brand-700">Create account</Link></li>
            <li><Link href="/dashboard/orders" className="hover:text-brand-700">Track orders</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold">Company</h4>
          <ul className="space-y-2 text-sm text-ink-soft">
            <li><Link href="/about" className="hover:text-brand-700">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-brand-700">Contact Us</Link></li>
            <li><span>Secure checkout via Razorpay</span></li>
            <li><span>support@ddaccessories.com</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-100 py-6 text-center text-xs text-ink-soft">
        © {new Date().getFullYear()} DD Accessories. All rights reserved.
      </div>
    </footer>
  );
}
