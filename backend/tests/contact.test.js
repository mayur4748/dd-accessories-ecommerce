'use strict';

const { api, db, adminToken } = require('./helpers');

describe('Contact messages', () => {
  let token;
  const auth = () => `Bearer ${token}`;
  const unique = `test+${Date.now()}@example.com`;
  let createdId;

  beforeAll(async () => {
    token = await adminToken();
  });

  afterAll(async () => {
    await db('contact_messages').where('email', 'like', 'test+%@example.com').del();
    await db.destroy();
  });

  describe('public submission', () => {
    it('stores a valid submission', async () => {
      const res = await api('post', '/contact').send({
        name: 'Test User',
        email: unique,
        subject: 'Need help',
        message: 'This is a test enquiry about an order.',
      });
      expect(res.status).toBe(201);
      expect(res.body.data.id).toBeTruthy();
      createdId = res.body.data.id;

      const row = await db('contact_messages').where({ id: createdId }).first();
      expect(row).toBeTruthy();
      expect(row.status).toBe('new');
      expect(row.email).toBe(unique);
    });

    it('rejects an invalid submission (bad email)', async () => {
      const res = await api('post', '/contact').send({
        name: 'X',
        email: 'not-an-email',
        message: 'short',
      });
      expect(res.status).toBe(400);
    });
  });

  describe('admin management', () => {
    it('requires auth to list', async () => {
      const res = await api('get', '/contact');
      expect(res.status).toBe(401);
    });

    it('lists submissions with pagination meta', async () => {
      const res = await api('get', '/contact?limit=50').set('Authorization', auth());
      expect(res.status).toBe(200);
      expect(res.body.meta).toHaveProperty('total');
      expect(res.body.data.messages.find((m) => m.id === createdId)).toBeTruthy();
    });

    it('filters by search query', async () => {
      const res = await api('get', `/contact?q=${encodeURIComponent(unique)}`).set('Authorization', auth());
      expect(res.status).toBe(200);
      expect(res.body.data.messages.every((m) => m.email === unique)).toBe(true);
      expect(res.body.data.messages.length).toBeGreaterThanOrEqual(1);
    });

    it('updates status', async () => {
      const res = await api('patch', `/contact/${createdId}/status`)
        .set('Authorization', auth())
        .send({ status: 'read' });
      expect(res.status).toBe(200);
      expect(res.body.data.message.status).toBe('read');
    });

    it('rejects an invalid status', async () => {
      const res = await api('patch', `/contact/${createdId}/status`)
        .set('Authorization', auth())
        .send({ status: 'bogus' });
      expect(res.status).toBe(400);
    });

    it('returns stats counts', async () => {
      const res = await api('get', '/contact/stats').set('Authorization', auth());
      expect(res.status).toBe(200);
      expect(res.body.data.stats).toHaveProperty('total');
      expect(res.body.data.stats.total).toBeGreaterThanOrEqual(1);
    });

    it('deletes a message', async () => {
      const del = await api('delete', `/contact/${createdId}`).set('Authorization', auth());
      expect(del.status).toBe(200);

      const res = await api('get', `/contact/${createdId}`).set('Authorization', auth());
      expect(res.status).toBe(404);
    });
  });
});
