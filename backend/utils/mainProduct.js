const Product = require('../models/Product');

/**
 * El kit principal es el producto estrella del negocio (seedBusinessData).
 * Lo usamos como "producto por defecto" cuando una compra a proveedor o una
 * reserva no indican a qué producto corresponden, para que el stock siempre
 * se mueva sobre el kit.
 */
const getMainProduct = async () => {
  const bySku = await Product.findOne({ sku: 'GM-KIT-001', isActive: true });
  if (bySku) return bySku;
  return Product.findOne({ category: 'Kits Quirúrgicos', isActive: true });
};

module.exports = { getMainProduct };
