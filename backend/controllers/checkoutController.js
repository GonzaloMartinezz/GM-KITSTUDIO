const crypto = require('crypto');
const { Preference } = require('mercadopago');
const mpClient = require('../config/mercadopago');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { notifyOrder } = require('../utils/notifyOrder');

/**
 * Checkout público (sin cuenta): el cliente compra dejando solo sus datos de
 * contacto. El precio SIEMPRE se calcula acá en el servidor a partir del
 * producto — nunca se confía en el precio/total que mande el navegador.
 */

const MAX_QTY_PER_ORDER = 500;
const SHIPPING_METHODS = ['domicilio', 'sucursal', 'acordar'];
const PAYMENT_METHODS = ['mercadopago', 'transferencia', 'efectivo'];

const getClientUrl = () => {
  const urls = (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
  return (urls[0] || 'http://localhost:5173').replace(/\/+$/, '');
};

// El kit principal es el producto estrella del negocio (seedBusinessData).
const getMainProduct = async () => {
  const bySku = await Product.findOne({ sku: 'GM-KIT-001', isActive: true });
  if (bySku) return bySku;
  return Product.findOne({ category: 'Kits Quirúrgicos', isActive: true });
};

// Solo campos seguros para mostrar al público (sin costo, proveedor ni márgenes).
const serializeProduct = (p) => ({
  _id: p._id,
  name: p.name,
  description: p.description,
  price: p.price,
  stock: p.stock,
  inStock: p.stock > 0,
  lowStock: p.stock > 0 && p.stock <= (p.minStock || 10),
  image: p.image || '',
  components: (p.components || []).map((c) => ({ name: c.name, qty: c.qty })),
});

const clean = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

const safeEqual = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
};

/**
 * @desc    Producto principal para mostrar en la tienda (datos públicos)
 * @route   GET /api/checkout/product
 * @access  Public
 */
const getStoreProduct = async (req, res, next) => {
  try {
    const product = await getMainProduct();
    if (!product) {
      res.status(404);
      throw new Error('El producto todavía no está disponible.');
    }
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
    res.json(serializeProduct(product));
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Crea un pedido sin necesidad de cuenta. Si el pago es con Mercado
 *          Pago, además crea la preferencia y devuelve el link de pago.
 * @route   POST /api/checkout
 * @access  Public (rate limited)
 */
const createCheckout = async (req, res, next) => {
  let reserved = null; // { productId, quantity } — para revertir stock si algo falla
  let order = null;

  try {
    const body = req.body || {};

    // Honeypot anti-bots: un campo oculto que una persona nunca completa.
    if (body.website) {
      res.status(400);
      throw new Error('No pudimos procesar el pedido.');
    }

    const quantity = Number(body.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QTY_PER_ORDER) {
      res.status(400);
      throw new Error(`La cantidad debe ser entre 1 y ${MAX_QTY_PER_ORDER} kits.`);
    }

    const customer = body.customer || {};
    const name = clean(customer.name, 80);
    const phone = clean(customer.phone, 30);
    const email = clean(customer.email, 120).toLowerCase();
    const clinic = clean(customer.clinic, 100);

    if (name.length < 2) {
      res.status(400);
      throw new Error('Ingresá tu nombre.');
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 15) {
      res.status(400);
      throw new Error('Ingresá un teléfono válido para coordinar la entrega (con característica).');
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      res.status(400);
      throw new Error('El email no parece válido.');
    }

    const shippingMethod = body.shippingMethod;
    if (!SHIPPING_METHODS.includes(shippingMethod)) {
      res.status(400);
      throw new Error('Elegí cómo querés recibir tu pedido.');
    }
    const shippingAddress = clean(body.shippingAddress, 200);
    if (shippingMethod === 'domicilio' && shippingAddress.length < 5) {
      res.status(400);
      throw new Error('Ingresá la dirección de entrega.');
    }

    let pickupDate = '';
    let pickupTime = '';
    if (shippingMethod === 'sucursal') {
      pickupDate = clean(body.pickupDate, 10);
      pickupTime = clean(body.pickupTime, 5);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(pickupDate) || !/^\d{2}:\d{2}$/.test(pickupTime)) {
        res.status(400);
        throw new Error('Elegí el día y horario de retiro.');
      }
    }

    const paymentMethod = body.paymentMethod;
    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      res.status(400);
      throw new Error('Elegí un método de pago.');
    }

    const product = await getMainProduct();
    if (!product) {
      res.status(503);
      throw new Error('El producto no está disponible en este momento.');
    }

    // Reserva de stock ATÓMICA: descuenta solo si hay stock suficiente, evitando
    // que dos compras simultáneas vendan los mismos kits.
    const updated = await Product.findOneAndUpdate(
      { _id: product._id, isActive: true, stock: { $gte: quantity } },
      { $inc: { stock: -quantity } },
      { new: true }
    );
    if (!updated) {
      res.status(409);
      throw new Error(
        product.stock > 0
          ? `Solo quedan ${product.stock} kits disponibles. Ajustá la cantidad e intentá de nuevo.`
          : 'Por ahora no tenemos stock disponible. Escribinos por WhatsApp y te avisamos cuando reingrese.'
      );
    }
    reserved = { productId: product._id, quantity };

    const publicToken = crypto.randomBytes(24).toString('hex');
    const totalAmount = product.price * quantity;

    order = await Order.create({
      customerName: name,
      customerClinic: clinic,
      customerPhone: phone,
      customerEmail: email,
      items: [{
        product: product._id,
        productName: product.name,
        quantity,
        priceAtPurchase: product.price,
      }],
      totalAmount,
      paymentMethod,
      shippingMethod,
      shippingAddress: shippingMethod === 'domicilio' ? shippingAddress : '',
      pickupDate,
      pickupTime,
      notes: clean(body.notes, 500),
      status: 'pendiente',
      publicToken,
      ...(paymentMethod === 'mercadopago' ? { payment: { provider: 'mercadopago' } } : {}),
    });

    const result = {
      orderId: order._id,
      orderNumber: order.orderNumber,
      token: publicToken,
      paymentMethod,
      totalAmount,
    };

    // Efectivo / transferencia: el pedido ya quedó registrado en el panel y te
    // llega el aviso por email con todos los datos (en segundo plano).
    if (paymentMethod !== 'mercadopago') {
      notifyOrder(order, { event: 'created' });
      return res.status(201).json(result);
    }

    // Mercado Pago: creamos la preferencia (Checkout Pro).
    const clientUrl = getClientUrl();
    const backendUrl = `${req.protocol}://${req.get('host')}`;
    const q = `order=${order._id}&token=${publicToken}`;

    try {
      const preference = new Preference(mpClient);
      const mpResult = await preference.create({
        body: {
          items: [{
            title: product.name,
            quantity,
            unit_price: Number(product.price),
            currency_id: 'ARS',
          }],
          external_reference: order._id.toString(),
          payer: {
            name,
            ...(email ? { email } : {}),
            phone: { number: phoneDigits },
          },
          back_urls: {
            success: `${clientUrl}/pago/exito?${q}`,
            pending: `${clientUrl}/pago/pendiente?${q}`,
            failure: `${clientUrl}/pago/error?${q}`,
          },
          auto_return: 'approved',
          notification_url: `${backendUrl}/api/payments/webhook`,
          statement_descriptor: 'GM KIT STUDIO',
          metadata: { orderId: order._id.toString(), guest: true },
        },
      });

      order.payment.preferenceId = mpResult.id;
      await order.save();

      // Aviso de pedido nuevo (queda "pendiente de pago" hasta que MP lo acredite).
      notifyOrder(order, { event: 'created' });

      return res.status(201).json({
        ...result,
        init_point: mpResult.init_point,
      });
    } catch (mpError) {
      // Mercado Pago no pudo crear el pago: liberamos el stock y cancelamos la
      // orden para no dejar kits reservados ni pedidos colgados.
      await Product.findByIdAndUpdate(reserved.productId, { $inc: { stock: reserved.quantity } });
      order.status = 'cancelado';
      order.notes = `${order.notes ? order.notes + ' ' : ''}[Cancelada automáticamente: error al crear la preferencia de Mercado Pago]`.trim();
      await order.save();
      reserved = null;

      console.error('❌ Error creando preferencia de Mercado Pago (checkout público):', mpError?.message || mpError);
      res.status(502);
      throw new Error('No pudimos iniciar el pago con Mercado Pago. Probá de nuevo en un momento o elegí transferencia / efectivo.');
    }
  } catch (error) {
    // Si falló antes de crear la orden, devolvemos el stock reservado.
    if (reserved && !order) {
      try {
        await Product.findByIdAndUpdate(reserved.productId, { $inc: { stock: reserved.quantity } });
      } catch (rollbackError) {
        console.error('❌ No se pudo revertir el stock reservado:', rollbackError?.message || rollbackError);
      }
    }
    next(error);
  }
};

/**
 * @desc    Estado de un pedido para su dueño (sin cuenta), validado con token.
 * @route   GET /api/checkout/orders/:id?token=...
 * @access  Public (requiere token del pedido)
 */
const getPublicOrder = async (req, res, next) => {
  try {
    const token = String(req.query.token || '');
    const notFound = () => {
      res.status(404);
      return new Error('No encontramos ese pedido.');
    };

    if (!token || !/^[a-f0-9]{48}$/.test(token) || !/^[a-f0-9]{24}$/.test(req.params.id)) {
      throw notFound();
    }

    const order = await Order.findById(req.params.id).select('+publicToken');
    if (!order || !order.publicToken || !safeEqual(order.publicToken, token)) {
      throw notFound();
    }

    res.set('Cache-Control', 'no-store');
    res.json({
      orderId: order._id,
      orderNumber: order.orderNumber,
      status: order.status,
      totalAmount: order.totalAmount,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.payment?.status || '',
      shippingMethod: order.shippingMethod,
      pickupDate: order.pickupDate,
      pickupTime: order.pickupTime,
      customerName: order.customerName,
      createdAt: order.createdAt,
      items: order.items.map((i) => ({
        productName: i.productName,
        quantity: i.quantity,
        priceAtPurchase: i.priceAtPurchase,
      })),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getStoreProduct, createCheckout, getPublicOrder };
