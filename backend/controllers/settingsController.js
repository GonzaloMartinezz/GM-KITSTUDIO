const Settings = require('../models/Settings');

/**
 * @desc    Obtener configuración global
 * @route   GET /api/settings
 * @access  Public (porque el frontend la usa para mostrar textos)
 */
const getSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      // Si no existe, crear los valores por defecto
      settings = await Settings.create({});
    }
    res.json(settings);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Actualizar configuración global
 * @route   PUT /api/settings
 * @access  Admin
 */
const updateSettings = async (req, res, next) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }

    const {
      whatsappNumber,
      contactEmail,
      instagramUrl,
      freeShippingMinKits,
      shippingDiscountAmount,
      bankAlias,
      bankHolder,
      bankCbu,
    } = req.body;

    if (whatsappNumber !== undefined) settings.whatsappNumber = whatsappNumber;
    if (contactEmail !== undefined) settings.contactEmail = contactEmail;
    if (instagramUrl !== undefined) settings.instagramUrl = instagramUrl;
    if (bankAlias !== undefined) settings.bankAlias = String(bankAlias).trim();
    if (bankHolder !== undefined) settings.bankHolder = String(bankHolder).trim();
    if (bankCbu !== undefined) settings.bankCbu = String(bankCbu).trim();
    if (freeShippingMinKits !== undefined) settings.freeShippingMinKits = Number(freeShippingMinKits);
    if (shippingDiscountAmount !== undefined) settings.shippingDiscountAmount = Number(shippingDiscountAmount);

    await settings.save();
    res.json(settings);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  updateSettings,
};
