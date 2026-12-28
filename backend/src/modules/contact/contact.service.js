'use strict';

const db = require('../../db/knex');
const ApiError = require('../../utils/ApiError');

const STATUSES = ['new', 'read', 'archived'];

async function create(data) {
  const [message] = await db('contact_messages').insert(data).returning('*');
  return message;
}

// Paginated admin list with optional status filter and search.
async function list({ status, q, page = 1, limit = 20 } = {}) {
  const base = db('contact_messages');
  if (status && STATUSES.includes(status)) base.where({ status });
  if (q) {
    const like = `%${q}%`;
    base.where((b) =>
      b.where('name', 'ilike', like).orWhere('email', 'ilike', like).orWhere('subject', 'ilike', like)
    );
  }

  const countQuery = base.clone().count('* as count').first();
  const safeLimit = Math.min(Math.max(parseInt(limit, 10) || 20, 1), 100);
  const safePage = Math.max(parseInt(page, 10) || 1, 1);

  const [rows, totalRow] = await Promise.all([
    base
      .clone()
      .select('*')
      .orderBy('created_at', 'desc')
      .limit(safeLimit)
      .offset((safePage - 1) * safeLimit),
    countQuery,
  ]);

  const total = Number(totalRow ? totalRow.count : 0);
  return {
    messages: rows,
    meta: { total, page: safePage, limit: safeLimit, totalPages: Math.max(Math.ceil(total / safeLimit), 1) },
  };
}

// Count of messages grouped by status (for badges / dashboards).
async function stats() {
  const rows = await db('contact_messages').select('status').count('* as count').groupBy('status');
  const byStatus = { new: 0, read: 0, archived: 0 };
  for (const r of rows) byStatus[r.status] = Number(r.count);
  return { ...byStatus, total: byStatus.new + byStatus.read + byStatus.archived };
}

async function get(id) {
  const message = await db('contact_messages').where({ id }).first();
  if (!message) throw ApiError.notFound('Message not found');
  return message;
}

async function updateStatus(id, status) {
  if (!STATUSES.includes(status)) throw ApiError.badRequest('Invalid status');
  const [message] = await db('contact_messages')
    .where({ id })
    .update({ status, updated_at: db.fn.now() })
    .returning('*');
  if (!message) throw ApiError.notFound('Message not found');
  return message;
}

async function remove(id) {
  const count = await db('contact_messages').where({ id }).del();
  if (!count) throw ApiError.notFound('Message not found');
}

module.exports = { STATUSES, create, list, stats, get, updateStatus, remove };
