import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn about DD Accessories — our story, our mission, and why thousands trust us for premium lifestyle accessories.',
};

const VALUES = [
  { icon: '✨', title: 'Curated quality', text: 'Every product is hand-picked and quality-checked before it reaches you.' },
  { icon: '💛', title: 'Customer first', text: 'Friendly support, easy returns, and a shopping experience built around you.' },
  { icon: '🌿', title: 'Honest pricing', text: 'Premium accessories at fair prices — no inflated markups, ever.' },
  { icon: '🚚', title: 'Fast delivery', text: 'Quick, reliable shipping with free delivery on orders over ₹999.' },
];

export default function AboutPage() {
  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-brand-700 to-brand-500 text-white">
        <div className="container-page py-16 text-center">
          <h1 className="text-4xl font-extrabold sm:text-5xl">About DD Accessories</h1>
          <p className="mx-auto mt-4 max-w-2xl text-brand-100">
            We believe the right accessory completes your style. Since day one, our mission has been to
            bring you premium watches, bags, sunglasses, and jewellery — curated for everyday life.
          </p>
        </div>
      </section>

      {/* Story */}
      <section className="container-page grid gap-10 py-14 lg:grid-cols-2 lg:items-center">
        <div>
          <h2 className="text-2xl font-bold">Our story</h2>
          <p className="mt-4 text-ink-soft">
            DD Accessories started with a simple idea: great accessories shouldn&apos;t cost a fortune or
            compromise on quality. What began as a small collection has grown into a trusted destination
            for thousands of customers who care about craftsmanship and style.
          </p>
          <p className="mt-4 text-ink-soft">
            Today we offer a carefully curated catalog across watches, bags &amp; wallets, sunglasses,
            jewellery, belts, and phone accessories — each chosen to blend durability with timeless design.
          </p>
          <Link href="/products" className="btn-primary mt-6 inline-flex">
            Explore the collection
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          {[
            ['10k+', 'Happy customers'],
            ['6', 'Categories'],
            ['4.8★', 'Average rating'],
            ['7-day', 'Easy returns'],
            ['100%', 'Secure checkout'],
            ['₹999+', 'Free shipping'],
          ].map(([stat, label]) => (
            <div key={label} className="card p-5">
              <p className="text-2xl font-extrabold text-brand-700">{stat}</p>
              <p className="mt-1 text-xs text-ink-soft">{label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Values */}
      <section className="bg-white">
        <div className="container-page py-14">
          <h2 className="text-center text-2xl font-bold">What we stand for</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {VALUES.map((v) => (
              <div key={v.title} className="card p-6">
                <p className="text-3xl">{v.icon}</p>
                <h3 className="mt-3 font-semibold">{v.title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{v.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container-page py-14 text-center">
        <h2 className="text-2xl font-bold">Have a question?</h2>
        <p className="mt-2 text-ink-soft">We&apos;d love to hear from you.</p>
        <Link href="/contact" className="btn-outline mt-6 inline-flex">
          Contact us
        </Link>
      </section>
    </div>
  );
}
