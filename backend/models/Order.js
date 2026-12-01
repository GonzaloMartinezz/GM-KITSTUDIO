const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  // Datos de venta manual cargada por el admin (cliente sin cuenta registrada)
  customerName: {
    type: String,
    default: '',
    trim: true,
  },
  customerClinic: {
    type: String,
    default: '',
    trim: true,
  },
  customerPhone: {
    type: String,
    default: '',
    trim: true,
  },
  customerEmail: {
    type: String,
    default: '',
    trim: true,
    lowercase: true,
  },
  createdByAdmin: {
    type: Boolean,
    default: false,
  },
  // Token aleatorio para que un cliente SIN cuenta pueda ver el estado de su
  // pedido (/pedido/:id?token=...) sin exponer pedidos ajenos. Se genera en el
  // checkout público y nunca se devuelve en listados.
  publicToken: {
    type: String,
    index: true,
    select: false,
  },
  items: [{
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
    },
    productName: {
      type: String,
      default: '',
    },
    quantity: {
      type: Number,
      required: true,
      min: [1, 'La cantidad mínima es 1'],
    },
    priceAtPurchase: {
      type: Number,
      required: true,
    },
  }],
  totalAmount: {
    type: Number,
    required: [true, 'El monto total es obligatorio'],
    min: 0,
  },
  discount: {
    type: Number,
    default: 0,
    min: 0,
  },
  paymentMethod: {
    type: String,
    enum: ['efectivo', 'transferencia', 'tarjeta', 'mercadopago'],
    required: [true, 'El método de pago es obligatorio'],
  },
  shippingMethod: {
    type: String,
    enum: ['domicilio', 'sucursal', 'acordar'],
    default: 'acordar',
  },
  shippingAddress: {
    type: String,
    default: '',
  },
  // Día y horario de retiro elegidos en el wizard cuando shippingMethod es
  // 'sucursal'. Antes esta info solo viajaba en el texto del WhatsApp y
  // nunca quedaba guardada — ahora queda en la orden real.
  pickupDate: {
    type: String,
    default: '',
  },
  pickupTime: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['pendiente', 'confirmado', 'pagado', 'enviado', 'entregado', 'cancelado'],
    default: 'pendiente',
  },
  notes: {
    type: String,
    default: '',
  },
  // Datos de la pasarela de pago (Mercado Pago). Se completan al crear la
  // preferencia y se actualizan cuando llega la notificación (webhook).
  payment: {
    provider: {
      type: String,
      enum: ['mercadopago'],
    },
    preferenceId: {
      type: String,
      default: '',
    },
    paymentId: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      default: '', // approved | rejected | in_process | cancelled | refunded | charged_back
    },
    statusDetail: {
      type: String,
      default: '',
    },
  },
}, {
  timestamps: true,
});

// Pre-save: generar orderNumber automático único
orderSchema.pre('save', async function () {
  if (!this.orderNumber) {
    const lastOrder = await this.constructor.findOne({
      orderNumber: { $regex: /^#GM-\d+$/ }
    }).sort({ orderNumber: -1 });

    let nextNumber = 1;
    if (lastOrder && lastOrder.orderNumber) {
      const match = lastOrder.orderNumber.match(/^#GM-(\d+)$/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      }
    }

    let candidate = `#GM-${String(nextNumber).padStart(5, '0')}`;
    while (await this.constructor.exists({ orderNumber: candidate })) {
      nextNumber++;
      candidate = `#GM-${String(nextNumber).padStart(5, '0')}`;
    }

    this.orderNumber = candidate;
  }
});

module.exports = mongoose.model('Order', orderSchema);
