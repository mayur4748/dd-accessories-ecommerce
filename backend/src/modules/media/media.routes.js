'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const { authenticate, authorize } = require('../../middleware/auth');
const { upload, UPLOAD_DIR } = require('../../middleware/upload');
const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/response');
const service = require('./media.service');

const router = express.Router();

// All media management is admin-only.
router.use(authenticate, authorize('admin'));

// List media library (paginated).
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { items, meta } = await service.list({
      page: parseInt(req.query.page || '1', 10),
      limit: parseInt(req.query.limit || '24', 10),
    });
    return ok(res, { media: items }, meta);
  })
);

// Upload one or more images (multipart field name: "files").
router.post(
  '/upload',
  upload.array('files', 10),
  asyncHandler(async (req, res) => {
    const media = await service.saveUploaded(req.files, req.user.id);
    return created(res, { media });
  })
);

// Add one or more external image URLs to the media library.
// Body: { url: string } or { urls: string[] }
router.post(
  '/from-url',
  asyncHandler(async (req, res) => {
    const urls = req.body.urls !== undefined ? req.body.urls : req.body.url;
    const media = await service.saveFromUrl(urls, req.user.id);
    return created(res, { media });
  })
);

// Force-download a media file as an attachment.
router.get(
  '/:id/download',
  asyncHandler(async (req, res) => {
    const media = await service.getById(req.params.id);
    const filePath = path.join(UPLOAD_DIR, media.filename);
    if (fs.existsSync(filePath)) {
      return res.download(filePath, media.original_name || media.filename);
    }
    // File is stored in Supabase Storage - redirect to its public URL.
    return res.redirect(media.url);
  })
);

// Delete media (removes DB row + file on disk).
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await service.remove(req.params.id);
    return ok(res, { message: 'Media deleted' });
  })
);

module.exports = router;
