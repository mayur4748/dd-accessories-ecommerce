'use strict';

const { api, db, adminToken } = require('./helpers');

describe('CMS Pages', () => {
  let token;
  const auth = () => `Bearer ${token}`;

  beforeAll(async () => {
    token = await adminToken();
  });

  afterAll(async () => {
    await db('pages').where('slug', 'like', 'test-%').del();
    await db.destroy();
  });

  describe('public endpoints', () => {
    it('lists only published pages', async () => {
      const res = await api('get', '/pages');
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data.pages)).toBe(true);
      // Seeded pages are published.
      expect(res.body.data.pages.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.pages.find((p) => p.slug === 'privacy-policy')).toBeTruthy();
    });

    it('returns a page by slug', async () => {
      const res = await api('get', '/pages/privacy-policy');
      expect(res.status).toBe(200);
      expect(res.body.data.page.slug).toBe('privacy-policy');
      expect(res.body.data.page.content).toContain('privacy');
    });

    it('404s for an unknown slug', async () => {
      const res = await api('get', '/pages/does-not-exist');
      expect(res.status).toBe(404);
    });
  });

  describe('admin CRUD', () => {
    let createdId;

    it('rejects create without a token', async () => {
      const res = await api('post', '/pages').send({ title: 'Nope' });
      expect(res.status).toBe(401);
    });

    it('creates a page (admin)', async () => {
      const res = await api('post', '/pages')
        .set('Authorization', auth())
        .send({ title: 'Test About', slug: 'test-about', content: '<p>Hi there</p>' });
      expect(res.status).toBe(201);
      expect(res.body.data.page.slug).toBe('test-about');
      createdId = res.body.data.page.id;
    });

    it('rejects a duplicate slug', async () => {
      const res = await api('post', '/pages')
        .set('Authorization', auth())
        .send({ title: 'Dup', slug: 'test-about', content: '' });
      expect(res.status).toBe(409);
    });

    it('exposes the created page publicly', async () => {
      const res = await api('get', '/pages/test-about');
      expect(res.status).toBe(200);
      expect(res.body.data.page.content).toContain('Hi there');
    });

    it('hides the page when unpublished', async () => {
      const upd = await api('patch', `/pages/${createdId}`)
        .set('Authorization', auth())
        .send({ is_published: false });
      expect(upd.status).toBe(200);

      const res = await api('get', '/pages/test-about');
      expect(res.status).toBe(404);
    });

    it('still returns the unpublished page in the admin list', async () => {
      const res = await api('get', '/pages/admin/all').set('Authorization', auth());
      expect(res.status).toBe(200);
      expect(res.body.data.pages.find((p) => p.id === createdId)).toBeTruthy();
    });

    it('deletes the page', async () => {
      const del = await api('delete', `/pages/${createdId}`).set('Authorization', auth());
      expect(del.status).toBe(200);

      const res = await api('get', `/pages/admin/${createdId}`).set('Authorization', auth());
      expect(res.status).toBe(404);
    });
  });
});
