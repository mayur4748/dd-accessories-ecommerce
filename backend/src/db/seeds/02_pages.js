'use strict';

// Seeds default CMS content pages. Idempotent: existing slugs are left untouched.

const PAGES = [
  {
    slug: 'about',
    title: 'About DD Accessories',
    meta_title: 'About Us - DD Accessories',
    meta_description:
      'Learn about DD Accessories - our story, our mission, and why thousands trust us for premium lifestyle accessories.',
    sort_order: 0,
    content: `<p>DD Accessories started with a simple idea: great accessories shouldn't cost a fortune or compromise on quality. What began as a small collection has grown into a trusted destination for thousands of customers who care about craftsmanship and style.</p>
<p>Today we offer a carefully curated catalog across watches, bags &amp; wallets, sunglasses, jewellery, belts, and phone accessories - each chosen to blend durability with timeless design.</p>
<h2>What we stand for</h2>
<ul>
<li><strong>Curated quality</strong> - every product is hand-picked and quality-checked before it reaches you.</li>
<li><strong>Customer first</strong> - friendly support, easy returns, and a shopping experience built around you.</li>
<li><strong>Honest pricing</strong> - premium accessories at fair prices, with no inflated markups.</li>
<li><strong>Fast delivery</strong> - quick, reliable shipping with free delivery on orders over ₹999.</li>
</ul>
<h2>By the numbers</h2>
<ul>
<li>10k+ happy customers</li>
<li>6 curated categories</li>
<li>4.8★ average rating</li>
<li>7-day easy returns</li>
</ul>
<h2>Have a question?</h2>
<p>We'd love to hear from you. Visit our <a href="/contact">Contact page</a> and our team will get back to you shortly.</p>`,
  },
  {
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    meta_title: 'Privacy Policy - DD Accessories',
    meta_description: 'How DD Accessories collects, uses and protects your personal information.',
    sort_order: 1,
    content: `<p>At DD Accessories, your privacy matters to us. This policy explains what information we collect and how we use it.</p>
<h2>Information we collect</h2>
<p>We collect the details you provide when you create an account or place an order - your name, email, phone number and shipping address - along with basic usage data to improve our store.</p>
<h2>How we use it</h2>
<p>Your information is used to process orders, provide support, and send order updates. We never sell your personal data.</p>
<h2>Contact</h2>
<p>Questions about this policy? Reach us through our Contact page.</p>`,
  },
  {
    slug: 'terms-of-service',
    title: 'Terms of Service',
    meta_title: 'Terms of Service - DD Accessories',
    meta_description: 'The terms and conditions for using DD Accessories and purchasing our products.',
    sort_order: 2,
    content: `<p>By using DD Accessories and placing an order, you agree to the following terms.</p>
<h2>Orders</h2>
<p>All orders are subject to availability and confirmation of the order price. We reserve the right to refuse or cancel any order.</p>
<h2>Pricing</h2>
<p>Prices are listed in INR and include applicable taxes unless stated otherwise.</p>
<h2>Liability</h2>
<p>Our products are sold as described. We are not liable for indirect damages arising from the use of our products.</p>`,
  },
  {
    slug: 'shipping-policy',
    title: 'Shipping Policy',
    meta_title: 'Shipping Policy - DD Accessories',
    meta_description: 'Delivery timelines, charges and free-shipping details for DD Accessories orders.',
    sort_order: 3,
    content: `<p>We ship across India with trusted courier partners.</p>
<h2>Delivery time</h2>
<p>Orders are dispatched within 1–2 business days and typically delivered in 3–7 business days.</p>
<h2>Charges</h2>
<p>A flat shipping fee of ₹49 applies to orders below ₹999. Orders of ₹999 and above ship free.</p>`,
  },
  {
    slug: 'returns-refunds',
    title: 'Returns & Refunds',
    meta_title: 'Returns & Refunds - DD Accessories',
    meta_description: 'Our 7-day return policy and how refunds are processed at DD Accessories.',
    sort_order: 4,
    content: `<p>Not happy with your purchase? We offer easy returns.</p>
<h2>7-day returns</h2>
<p>You can request a return within 7 days of delivery, provided the item is unused and in its original packaging.</p>
<h2>Refunds</h2>
<p>Once your return is received and inspected, refunds are processed to your original payment method within 5–7 business days.</p>`,
  },
  {
    slug: 'faq',
    title: 'Frequently Asked Questions',
    meta_title: 'FAQ - DD Accessories',
    meta_description: 'Answers to common questions about orders, shipping, returns and payments.',
    sort_order: 5,
    content: `<h2>How do I track my order?</h2>
<p>Sign in and open your dashboard to see the status of every order.</p>
<h2>What payment methods do you accept?</h2>
<p>We accept online payments via Razorpay (UPI, cards, netbanking) and, where enabled, Cash on Delivery.</p>
<h2>Can I change my shipping address after ordering?</h2>
<p>Contact us as soon as possible and we will try to update it before dispatch.</p>`,
  },
];

exports.seed = async function seed(knex) {
  for (const page of PAGES) {
    await knex('pages').insert(page).onConflict('slug').ignore();
  }
};
