'use strict';

const bcrypt = require('bcryptjs');
const slugify = require('slugify');
const env = require('../../config/env');

const slug = (s) => slugify(s, { lower: true, strict: true });

exports.seed = async function seed(knex) {
  // SAFETY GUARD: this seed WIPES every table and re-inserts demo data. It must
  // never run on a live/populated database (e.g. accidentally from a deploy
  // command). Bail out if there is already data, or in production, unless
  // explicitly forced with SEED_FORCE=true.
  if (process.env.SEED_FORCE !== 'true') {
    if (process.env.NODE_ENV === 'production') {
      // eslint-disable-next-line no-console
      console.warn('[seed] NODE_ENV=production - skipping destructive seed. Set SEED_FORCE=true to override.');
      return;
    }
    const existing = await knex('products').count('* as count').first().catch(() => null);
    if (existing && Number(existing.count) > 0) {
      // eslint-disable-next-line no-console
      console.warn('[seed] Existing data detected - skipping destructive seed. Set SEED_FORCE=true to override.');
      return;
    }
  }

  // Clean (respect FK order)
  await knex('order_items').del();
  await knex('payments').del();
  await knex('orders').del();
  await knex('cart_items').del();
  await knex('carts').del();
  await knex('wishlists').del();
  await knex('reviews').del();
  await knex('product_images').del();
  await knex('products').del();
  await knex('categories').del();
  await knex('refresh_tokens').del();
  await knex('addresses').del();
  await knex('users').del();

  // Admin + demo customer
  const adminHash = await bcrypt.hash('Admin@12345', env.bcryptRounds);
  const custHash = await bcrypt.hash('Customer@123', env.bcryptRounds);
  await knex('users').insert([
    { name: 'DD Admin', email: 'admin@ddaccessories.com', password_hash: adminHash, role: 'admin' },
    { name: 'Demo Customer', email: 'customer@ddaccessories.com', password_hash: custHash, role: 'customer' },
  ]);

  // Categories
  const categoryNames = [
    { name: 'Watches', description: 'Analog, digital, and smart watches.' },
    { name: 'Bags & Wallets', description: 'Backpacks, handbags, and wallets.' },
    { name: 'Sunglasses', description: 'UV-protection eyewear for every style.' },
    { name: 'Jewellery', description: 'Rings, necklaces, bracelets, and earrings.' },
    { name: 'Belts', description: 'Leather and casual belts.' },
    { name: 'Phone Accessories', description: 'Cases, chargers, and more.' },
  ];
  const categories = categoryNames.map((c, i) => ({
    name: c.name,
    slug: slug(c.name),
    description: c.description,
    sort_order: i,
    image_url: `https://picsum.photos/seed/${slug(c.name)}/600/400`,
  }));
  const insertedCats = await knex('categories').insert(categories).returning(['id', 'name']);
  const catByName = Object.fromEntries(insertedCats.map((c) => [c.name, c.id]));

  // Products
  const productsSeed = [
    { name: 'Classic Leather Strap Watch', cat: 'Watches', price: 2499, compare: 3499, featured: true, stock: 40, attributes: { color: 'Brown', dial: 'White', movement: 'Quartz' } },
    { name: 'Minimalist Steel Watch', cat: 'Watches', price: 3299, compare: 3999, featured: true, stock: 25, attributes: { color: 'Silver', dial: 'Black' } },
    { name: 'Sport Digital Watch', cat: 'Watches', price: 1799, stock: 60, attributes: { color: 'Black', waterResistant: true } },
    { name: 'Everyday Canvas Backpack', cat: 'Bags & Wallets', price: 1999, compare: 2599, featured: true, stock: 35, attributes: { color: 'Olive', capacity: '22L' } },
    { name: 'Slim Leather Wallet', cat: 'Bags & Wallets', price: 899, stock: 80, attributes: { color: 'Tan', material: 'Genuine Leather' } },
    { name: 'Tote Handbag', cat: 'Bags & Wallets', price: 2299, stock: 20, attributes: { color: 'Beige' } },
    { name: 'Aviator Sunglasses', cat: 'Sunglasses', price: 1299, compare: 1799, featured: true, stock: 50, attributes: { color: 'Gold/Green', uv: 'UV400' } },
    { name: 'Wayfarer Sunglasses', cat: 'Sunglasses', price: 1099, stock: 45, attributes: { color: 'Matte Black' } },
    { name: 'Sterling Silver Necklace', cat: 'Jewellery', price: 1599, featured: true, stock: 30, attributes: { material: '925 Silver' } },
    { name: 'Gold-Plated Hoop Earrings', cat: 'Jewellery', price: 799, stock: 70, attributes: { color: 'Gold' } },
    { name: 'Reversible Leather Belt', cat: 'Belts', price: 1199, stock: 55, attributes: { color: 'Black/Brown', size: 'Adjustable' } },
    { name: 'Woven Casual Belt', cat: 'Belts', price: 699, stock: 65, attributes: { color: 'Navy' } },
    { name: 'Shockproof Phone Case', cat: 'Phone Accessories', price: 499, stock: 120, attributes: { color: 'Clear' } },
    { name: 'Fast Charging Cable', cat: 'Phone Accessories', price: 349, stock: 200, attributes: { length: '1.5m', type: 'USB-C' } },
  ];

  for (const [i, p] of productsSeed.entries()) {
    const [product] = await knex('products')
      .insert({
        category_id: catByName[p.cat],
        name: p.name,
        slug: slug(p.name),
        description: `${p.name} - a premium accessory from DD Accessories. Crafted for everyday style and durability.`,
        sku: `DD-${String(i + 1).padStart(4, '0')}`,
        price: p.price,
        compare_at_price: p.compare || null,
        stock: p.stock,
        is_featured: !!p.featured,
        rating_avg: 4 + (i % 2) * 0.5,
        rating_count: 10 + i,
        attributes: JSON.stringify(p.attributes || {}),
      })
      .returning('id');

    await knex('product_images').insert([
      { product_id: product.id, url: `https://picsum.photos/seed/${slug(p.name)}-1/800/800`, alt: p.name, is_primary: true, sort_order: 0 },
      { product_id: product.id, url: `https://picsum.photos/seed/${slug(p.name)}-2/800/800`, alt: `${p.name} alternate`, is_primary: false, sort_order: 1 },
    ]);
  }

  // eslint-disable-next-line no-console
  console.log('Seed complete: 2 users, 6 categories, 14 products.');
};
