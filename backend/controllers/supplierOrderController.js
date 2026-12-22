const mongoose = require('mongoose');
const SupplierOrder = require('../models/SupplierOrder');
const Product = require('../models/Product');
const Transaction = require('../models/Transaction');
const { getMainProduct } = require('../utils/mainProduct');

const LOGISTIC_STATUSES = ['Pendiente', 'En Tránsito', 'Recibido'];
const PAYMENT_STATUSES = ['Pendiente', 'Parcial 50%', 'Completado'];

// Solo estos campos se aceptan del navegador (nada de pisar _id, total, receivedAt, etc.).
const CREATE_FIELDS = ['supplier', 'product', 'kits', 'costPerKit', 'paymentDate', 'paymentMethod', 'paymentStatus', 'invoiceNumber', 'dueDate', 'pendingAmount'];
const UPDATE_FIELDS = ['paymentStatus', 'pendingAmount', 'paymentDate', 'paymentMethod', 'invoiceNumber', 'dueDate'];

const pick = (source, keys) => {
  const out = {};
  for (const key of keys) {
    if (source && source[key] !== undefined && source[key] !== null) out[key] = source[key];
  }
  return out;
};

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

/**
 * Recepción de una compra: suma los kits al stock Y al total histórico comprado
 * (así el inventario y el "retorno de inversión" cuentan los kits nuevos) y
 * registra el gasto. Es atómica: si dos pedidos llegan a la vez (doble clic), solo
 * uno logra pasar la orden a "Recibido" y el stock se suma una sola vez.
 */
const receiveOrder = async (orderId) => {
  const claimed = await SupplierOrder.findOneAndUpdate(
    { _id: orderId, status: { $ne: 'Recibido' } },
    { $set: { status: 'Recibido', receivedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!claimed) return false;

  // Compras viejas pudieron guardarse sin producto: usamos el kit principal.
  let productId = claimed.product;
  if (!productId) {
    const main = await getMainProduct();
    if (main) {
      productId = main._id;
      await SupplierOrder.updateOne({ _id: claimed._id }, { $set: { product: productId } });
    }
  }

  if (productId) {
    await Product.updateOne({ _id: productId }, { $inc: { stock: claimed.kits, totalPurchased: claimed.kits } });
  }

  await Transaction.create({
    type: 'expense',
    amount: claimed.total,
    description: `Compra a proveedor - Orden ${claimed._id} - ${claimed.kits} kits`,
    category: 'proveedor',
  });

  return true;
};

/**
 * @desc    Listar órdenes de compra a proveedores
 * @route   GET /api/supplier-orders
 * @access  Admin
 */
const getSupplierOrders = async (req, res, next) => {
  try {
    const orders = await SupplierOrder.find().populate('supplier', 'company').sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Crear una orden de compra a proveedor (siempre arranca "Pendiente":
 *          el stock recién suma cuando se la marca como recibida).
 * @route   POST /api/supplier-orders
 * @access  Admin
 */
const createSupplierOrder = async (req, res, next) => {
  try {
    const data = pick(req.body, CREATE_FIELDS);

    const kits = Number(data.kits);
    if (!Number.isInteger(kits) || kits < 1) {
      res.status(400);
      throw new Error('La cantidad de kits debe ser un número entero mayor a 0.');
    }
    const costPerKit = Number(data.costPerKit);
    if (!Number.isFinite(costPerKit) || costPerKit < 0) {
      res.status(400);
      throw new Error('El costo por kit no es válido.');
    }
    const paymentStatus = data.paymentStatus || 'Pendiente';
    if (!PAYMENT_STATUSES.includes(paymentStatus)) {
      res.status(400);
      throw new Error(`Estado de pago inválido. Opciones: ${PAYMENT_STATUSES.join(', ')}`);
    }

    // Si no indican producto, es el kit principal (así al recibirla suma stock).
    if (!data.product || !isValidId(data.product)) {
      const main = await getMainProduct();
      data.product = main ? main._id : undefined;
    }
    if (data.supplier && !isValidId(data.supplier)) delete data.supplier;

    // Saldo pendiente de pago: lo que todavía falta pagarle al proveedor.
    const total = kits * costPerKit;
    const provided = Number(data.pendingAmount);
    let pendingAmount;
    if (paymentStatus === 'Completado') pendingAmount = 0;
    else if (Number.isFinite(provided) && provided > 0) pendingAmount = Math.min(provided, total);
    else pendingAmount = paymentStatus === 'Parcial 50%' ? Math.round(total / 2) : total;

    const order = await SupplierOrder.create({
      ...data,
      kits,
      costPerKit,
      paymentStatus,
      pendingAmount,
      status: 'Pendiente',
    });
    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Actualizar una orden de compra: pagos (marcar pagado) o estado
 *          logístico. Si pasa a 'Recibido', suma stock al kit y registra el gasto.
 * @route   PUT /api/supplier-orders/:id
 * @access  Admin
 */
const updateSupplierOrder = async (req, res, next) => {
  try {
    const order = isValidId(req.params.id) ? await SupplierOrder.findById(req.params.id) : null;
    if (!order) {
      res.status(404);
      throw new Error('Orden de compra no encontrada.');
    }

    const updates = pick(req.body, UPDATE_FIELDS);
    const newStatus = req.body?.status;

    if (newStatus !== undefined) {
      if (!LOGISTIC_STATUSES.includes(newStatus)) {
        res.status(400);
        throw new Error(`Estado inválido. Opciones: ${LOGISTIC_STATUSES.join(', ')}`);
      }
      if (order.status === 'Recibido' && newStatus !== 'Recibido') {
        res.status(400);
        throw new Error('Una compra ya recibida no puede volver atrás: ya sumó los kits al stock. Si fue un error, eliminala (se revierte el stock).');
      }
    }

    if (updates.paymentStatus !== undefined && !PAYMENT_STATUSES.includes(updates.paymentStatus)) {
      res.status(400);
      throw new Error(`Estado de pago inválido. Opciones: ${PAYMENT_STATUSES.join(', ')}`);
    }
    if (updates.pendingAmount !== undefined) {
      const pending = Number(updates.pendingAmount);
      if (!Number.isFinite(pending) || pending < 0) {
        res.status(400);
        throw new Error('El saldo pendiente no es válido.');
      }
      updates.pendingAmount = Math.min(pending, order.total || pending);
    }
    // Pago completo = ya no queda saldo.
    if (updates.paymentStatus === 'Completado') updates.pendingAmount = 0;

    const receiving = newStatus === 'Recibido' && order.status !== 'Recibido';

    Object.assign(order, updates);
    // El estado "Recibido" se aplica aparte, de forma atómica (ver receiveOrder).
    if (newStatus !== undefined && !receiving) order.status = newStatus;
    await order.save();

    if (receiving) await receiveOrder(order._id);

    const fresh = await SupplierOrder.findById(order._id).populate('supplier', 'company');
    res.json(fresh);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Eliminar una orden de compra. Si ya estaba recibida, se revierte lo que
 *          había sumado (kits del stock y del total comprado) y se anula su gasto,
 *          para que inventario y finanzas queden consistentes.
 * @route   DELETE /api/supplier-orders/:id
 * @access  Admin
 */
const deleteSupplierOrder = async (req, res, next) => {
  try {
    const order = isValidId(req.params.id) ? await SupplierOrder.findByIdAndDelete(req.params.id) : null;
    if (!order) {
      res.status(404);
      throw new Error('Orden de compra no encontrada.');
    }

    let revertedKits = 0;
    if (order.status === 'Recibido') {
      if (order.product) {
        // Nunca dejamos el stock en negativo (si ya se vendieron, queda en 0).
        await Product.updateOne({ _id: order.product }, [
          {
            $set: {
              stock: { $max: [0, { $subtract: ['$stock', order.kits] }] },
              totalPurchased: { $max: [0, { $subtract: [{ $ifNull: ['$totalPurchased', 0] }, order.kits] }] },
            },
          },
        ], { updatePipeline: true });
        revertedKits = order.kits;
      }
      await Transaction.deleteMany({
        type: 'expense',
        category: 'proveedor',
        description: new RegExp(`Orden ${order._id}( |$)`),
      });
    }

    res.json({
      message: revertedKits
        ? `Orden de compra eliminada. Se descontaron ${revertedKits} kits del stock y se anuló el gasto.`
        : 'Orden de compra eliminada.',
      revertedKits,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSupplierOrders, createSupplierOrder, updateSupplierOrder, deleteSupplierOrder };
