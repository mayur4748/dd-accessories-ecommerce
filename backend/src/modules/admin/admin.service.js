'use strict';

const db = require('../../db/knex');

async function dashboard() {
  const [{ count: userCount }] = await db('users').where({ role: 'customer' }).count({ count: '*' });
  const [{ count: productCount }] = await db('products').count({ count: '*' });
  const [{ count: orderCount }] = await db('orders').count({ count: '*' });
  const revenueRow = await db('orders')
    .whereIn('status', ['paid', 'processing', 'shipped', 'delivered'])
    .sum({ revenue: 'total' })
    .first();

  const recentOrders = await db('orders')
    .select('id', 'order_number', 'status', 'total', 'created_at')
    .orderBy('created_at', 'desc')
    .limit(8);

  const lowStock = await db('products')
    .select('id', 'name', 'stock')
    .where('stock', '<', 10)
    .orderBy('stock', 'asc')
    .limit(8);

  const ordersByStatus = await db('orders').select('status').count({ count: '*' }).groupBy('status');

  return {
    metrics: {
      customers: parseInt(userCount, 10),
      products: parseInt(productCount, 10),
      orders: parseInt(orderCount, 10),
      revenue: Number(revenueRow.revenue || 0),
    },
    ordersByStatus,
    recentOrders,
    lowStock,
  };
}

async function listUsers({ page = 1, limit = 20 }) {
  const countRow = await db('users').count({ count: '*' }).first();
  const items = await db('users')
    .select('id', 'name', 'email', 'phone', 'role', 'is_active', 'created_at')
    .orderBy('created_at', 'desc')
    .limit(limit)
    .offset((page - 1) * limit);
  return { items, meta: { total: parseInt(countRow.count, 10), page, limit } };
}

async function setUserActive(userId, isActive) {
  const [user] = await db('users')
    .where({ id: userId })
    .update({ is_active: isActive, updated_at: db.fn.now() })
    .returning(['id', 'name', 'email', 'role', 'is_active']);
  return user;
}

module.exports = { dashboard, listUsers, setUserActive };
