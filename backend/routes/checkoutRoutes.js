const express = require('express');
const router = express.Router();
const { getStoreProduct, createCheckout, getPublicOrder } = require('../controllers/checkoutController');
const { checkoutLimiter } = require('../middleware/rateLimiter');

// Todo público: la compra NO requiere cuenta.
router.get('/product', getStoreProduct);
router.post('/', checkoutLimiter, createCheckout);
router.get('/orders/:id', getPublicOrder);

module.exports = router;
