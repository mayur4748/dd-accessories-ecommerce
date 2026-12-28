'use strict';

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

// Force-download a media file as an attachment.
router.get(
  '/:id/download',
  asyncHandler(async (req, res) => {
    const media = await service.getById(req.params.id);
    return res.download(path.join(UPLOAD_DIR, media.filename), media.original_name || media.filename);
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
