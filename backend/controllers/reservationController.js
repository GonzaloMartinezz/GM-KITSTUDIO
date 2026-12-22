const mongoose = require('mongoose');
const Reservation = require('../models/Reservation');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const Order = require('../models/Order');
const { getMainProduct } = require('../utils/mainProduct');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * @desc    Listar reservas de kits (cirugías programadas)
 * @route   GET /api/reservations
 * @access  Admin
 */
const getReservations = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const reservations = await Reservation.find(filter).sort({ createdAt: -1 });
    res.json(reservations);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Crear una reserva. Compromete kits del stock del producto (el stock
 *          físico recién se descuenta al despachar).
 * @route   POST /api/reservations
 * @access  Admin
 */
const createReservation = async (req, res, next) => {
  try {
    const { productId, doctor, clinic, total, surgeryDate, surgeryType, paymentStatus, contact } = req.body;
    const kits = Number(req.body.kits);
    const doctorName = String(doctor || '').trim();

    if (!doctorName || !req.body.kits) {
      res.status(400);
      throw new Error('Profesional y cantidad de kits son obligatorios.');
    }
    if (!Number.isInteger(kits) || kits < 1) {
      res.status(400);
      throw new Error('La cantidad de kits debe ser un número entero mayor a 0.');
    }

    // Si no indican producto (o no existe), se reserva sobre el kit principal.
    let product = null;
    if (productId && isValidId(productId)) product = await Product.findById(productId);
    if (!product) product = await getMainProduct();

    if (product) {
      // El stock del producto no se descuenta al reservar (recién se descuenta al
      // despachar/cumplir), así que hay que restar también lo que ya está
      // comprometido en otras reservas activas — si no, se podían aceptar más
      // reservas que kits realmente disponibles.
      const alreadyReserved = await Reservation.aggregate([
        { $match: { status: 'reservado', product: product._id } },
        { $group: { _id: null, total: { $sum: '$kits' } } },
      ]);
      const reservedElsewhere = alreadyReserved[0]?.total || 0;
      const trulyAvailable = product.stock - reservedElsewhere;
      if (trulyAvailable < kits) {
        res.status(400);
        throw new Error(
          `Stock insuficiente. Disponible para reservar: ${Math.max(trulyAvailable, 0)} (${product.stock} en depósito, ${reservedElsewhere} ya reservados). ` +
          'Si compraste kits nuevos, marcá la compra como "Recibida" en Proveedores para que sumen al stock.'
        );
      }
    }

    const reservation = await Reservation.create({
      product: product?._id,
      doctor: doctorName,
      clinic,
      kits,
      total: Number(total) || 0,
      surgeryDate,
      surgeryType,
      paymentStatus,
      contact,
      status: 'reservado',
    });

    res.status(201).json(reservation);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Marcar reserva como cumplida (venta concretada): descuenta stock definitivo.
 *          Es atómica: un doble clic no descuenta ni factura dos veces.
 * @route   PATCH /api/reservations/:id/fulfill
 * @access  Admin
 */
const fulfillReservation = async (req, res, next) => {
  let claimed = null;
  let stockTaken = false;

  try {
    const reservation = isValidId(req.params.id)
      ? await Reservation.findOneAndUpdate(
        { _id: req.params.id, status: 'reservado' },
        { $set: { status: 'cumplido' } },
        { returnDocument: 'after' }
      )
      : null;

    if (!reservation) {
      const existing = isValidId(req.params.id) ? await Reservation.findById(req.params.id) : null;
      if (!existing) {
        res.status(404);
        throw new Error('Reserva no encontrada.');
      }
      res.status(409);
      throw new Error(existing.status === 'cumplido' ? 'Esta reserva ya fue despachada.' : 'Esta reserva está cancelada.');
    }
    claimed = reservation;

    if (reservation.product) {
      const updated = await Product.findOneAndUpdate(
        { _id: reservation.product, stock: { $gte: reservation.kits } },
        { $inc: { stock: -reservation.kits } },
        { returnDocument: 'after' }
      );
      if (!updated) {
        res.status(409);
        throw new Error('No hay stock suficiente en depósito para despachar esta reserva. Marcá como recibida tu compra al proveedor o ajustá el stock.');
      }
      stockTaken = true;
    }

    // Crear la orden correspondiente para que impacte en el dashboard de ventas y métricas
    const order = await Order.create({
      customerName: reservation.doctor,
      customerClinic: reservation.clinic,
      customerPhone: reservation.contact || '',
      createdByAdmin: true,
      items: [{
        product: reservation.product,
        productName: 'Kit Quirúrgico',
        quantity: reservation.kits,
        priceAtPurchase: (reservation.total / reservation.kits) || 9500,
      }],
      totalAmount: reservation.total,
      paymentMethod: 'efectivo',
      status: 'entregado',
      notes: `Generada automáticamente al despachar la reserva de ${reservation.doctor}`,
    });

    await Transaction.create({
      order: order._id,
      type: 'income',
      amount: reservation.total,
      description: `Reserva cumplida - ${reservation.doctor} (${reservation.kits} kits)`,
      category: 'venta',
    });

    res.json(reservation);
  } catch (error) {
    // Si algo falló a mitad de camino, dejamos la reserva y el stock como estaban.
    if (claimed) {
      try {
        if (stockTaken) await Product.updateOne({ _id: claimed.product }, { $inc: { stock: claimed.kits } });
        await Reservation.updateOne({ _id: claimed._id }, { $set: { status: 'reservado' } });
      } catch (rollbackError) {
        console.error('❌ No se pudo deshacer el despacho de la reserva:', rollbackError?.message || rollbackError);
      }
    }
    next(error);
  }
};

/**
 * @desc    Cancelar una reserva (no afecta stock, ya que no se había descontado en firme).
 * @route   PATCH /api/reservations/:id/cancel
 * @access  Admin
 */
const cancelReservation = async (req, res, next) => {
  try {
    const existing = isValidId(req.params.id) ? await Reservation.findById(req.params.id) : null;
    if (!existing) {
      res.status(404);
      throw new Error('Reserva no encontrada.');
    }
    if (existing.status === 'cumplido') {
      res.status(409);
      throw new Error('Esta reserva ya fue despachada y no se puede liberar.');
    }
    if (existing.status === 'cancelado') {
      return res.json(existing);
    }

    existing.status = 'cancelado';
    await existing.save();
    res.json(existing);
  } catch (error) {
    next(error);
  }
};

module.exports = { getReservations, createReservation, fulfillReservation, cancelReservation };
