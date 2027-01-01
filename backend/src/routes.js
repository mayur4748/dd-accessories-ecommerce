'use strict';

const express = require('express');

const authRoutes = require('./modules/auth/auth.routes');
const userRoutes = require('./modules/users/users.routes');
const categoryRoutes = require('./modules/categories/categories.routes');
const productRoutes = require('./modules/products/products.routes');
const cartRoutes = require('./modules/cart/cart.routes');
const wishlistRoutes = require('./modules/wishlist/wishlist.routes');
const orderRoutes = require('./modules/orders/orders.routes');
const paymentRoutes = require('./modules/payments/payments.routes');
const reviewRoutes = require('./modules/reviews/reviews.routes');
const mediaRoutes = require('./modules/media/media.routes');
const imageUrlRoutes = require('./modules/image-urls/image-urls.routes');
const settingsRoutes = require('./modules/settings/settings.routes');
const contactRoutes = require('./modules/contact/contact.routes');
const telegramRoutes = require('./modules/telegram/telegram.routes');
const pageRoutes = require('./modules/pages/pages.routes');
const adminRoutes = require('./modules/admin/admin.routes');

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/categories', categoryRoutes);
router.use('/products', productRoutes);
router.use('/cart', cartRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/orders', orderRoutes);
router.use('/payments', paymentRoutes);
router.use('/reviews', reviewRoutes);
router.use('/media', mediaRoutes);
router.use('/image-urls', imageUrlRoutes);
router.use('/settings', settingsRoutes);
router.use('/contact', contactRoutes);
router.use('/telegram', telegramRoutes);
router.use('/pages', pageRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
