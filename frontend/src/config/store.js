/**
 * Datos fijos de la tienda (textos, imágenes y valores de respaldo).
 * El PRECIO y el STOCK reales siempre vienen del backend; estos valores solo
 * se usan para pintar la página al instante mientras llega la respuesta.
 */

export const WHATSAPP_FALLBACK = '5493816242482';
export const CONTACT_EMAIL = 'gonzalomartinezzz04@gmail.com';
export const CITY = 'San Miguel de Tucumán, Tucumán';

// Producto de respaldo (coincide con el producto cargado en la base).
export const FALLBACK_PRODUCT = {
  _id: null,
  name: 'Kit Odontológico Completo',
  description:
    'Kit esterilizado y descartable de bioseguridad para cirugía odontológica. Incluye batas, compresas, campo fenestrado, cubre suctores, gorros, barbijos y cubrecalzados.',
  price: 9500,
  stock: null,
  inStock: true,
  lowStock: false,
};

export const GALLERY = [
  {
    id: 'contenido',
    label: 'Contenido del kit',
    alt: 'Contenido completo del kit quirúrgico odontológico: batas, compresas, campo fenestrado, cubre suctores, gorros, barbijos y cubrecalzados',
    src640: '/store/kit-contenido-640.webp',
    src960: '/store/kit-contenido-960.webp',
  },
  {
    id: 'bandeja',
    label: 'Kit en consultorio',
    alt: 'Kit quirúrgico descartable de GM Kit Studio sobre una bandeja en un consultorio odontológico',
    src640: '/store/kit-bandeja-640.webp',
    src960: '/store/kit-bandeja-960.webp',
  },
  {
    id: 'sobre',
    label: 'Kit sellado',
    alt: 'Kit quirúrgico odontológico sellado en su envase estéril',
    src640: '/store/kit-sobre-640.webp',
    src960: '/store/kit-sobre-960.webp',
  },
  {
    id: 'envase',
    label: 'Envase',
    alt: 'Envase estéril del kit de procedimiento quirúrgico odontológico',
    src640: '/store/kit-envase-640.webp',
    src960: '/store/kit-envase-960.webp',
  },
];

export const KIT_ITEMS = [
  { name: 'Batas con puños', qty: 'x2', desc: 'Batas quirúrgicas con puños elastizados.', img: '/store/batas.webp' },
  { name: 'Compresas impermeables', qty: '1 c/u', desc: 'De 1x1 m y de 50x50 cm, estériles e impermeables.', img: '/store/compresas.webp' },
  { name: 'Campo fenestrado', qty: 'x1', desc: 'Campo fenestrado estéril por paciente.', img: '/store/campo-fenestrado.webp' },
  { name: 'Cubre suctores', qty: 'x2', desc: 'Fundas descartables protectoras para suctor.', img: '/store/cubre-suctores.webp' },
  { name: 'Gorros clásicos', qty: 'x2', desc: 'Gorros descartables con elástico.', img: '/store/gorros.webp' },
  { name: 'Barbijos', qty: 'x2', desc: 'Descartables con filtro bacteriano.', img: '/store/barbijos.webp' },
  { name: 'Cubre calzados', qty: 'x2', desc: 'Elastizados, con ajuste anatómico.', img: '/store/cubrecalzados.webp' },
];

export const TRUST_POINTS = [
  { icon: 'truck', text: 'Entrega en Tucumán y NOA' },
  { icon: 'shield', text: 'Esterilizado por óxido de etileno' },
  { icon: 'card', text: 'Mercado Pago, transferencia o efectivo' },
  { icon: 'refresh', text: 'Garantía de recambio' },
];

export const INFO_BLOCKS = [
  {
    id: 'calidad',
    title: 'Características y bioseguridad',
    body: [
      'Material de grado médico: tela SMS 45 g tricapa, con barrera bacteriológica.',
      'Esterilizado por óxido de etileno y envasado para llegar listo para usar en el quirófano.',
      'Cumple las normas ANMAT. Cada kit trae todo lo necesario para un procedimiento.',
    ],
  },
  {
    id: 'envios',
    title: 'Envíos y retiro',
    body: [
      'Envío a domicilio o al consultorio en Tucumán y NOA.',
      'Retiro en sucursal: elegís día y horario y te enviamos la ubicación exacta por WhatsApp.',
      'También podés acordar la entrega en persona con el vendedor. Para otras provincias, consultanos.',
    ],
  },
  {
    id: 'pagos',
    title: 'Medios de pago',
    body: [
      'Mercado Pago: tarjetas de débito y crédito, cuotas y dinero en cuenta. Pago online seguro.',
      'Transferencia (CBU/CVU o alias): al confirmar el pedido te mostramos los datos.',
      'Efectivo: abonás al recibir o retirar tu pedido en Tucumán.',
    ],
  },
  {
    id: 'mayor',
    title: 'Compras por mayor (clínicas y grupos)',
    body: [
      'Podés comprar 10, 20 o más kits desde esta misma página: elegí la cantidad y listo.',
      'Para pedidos grandes o abastecimiento recurrente, escribinos por WhatsApp y armamos una propuesta.',
    ],
  },
  {
    id: 'faq',
    title: 'Preguntas frecuentes',
    body: [
      '¿Necesito crear una cuenta? No. Completás tus datos, elegís cómo pagar y listo.',
      '¿Cuánto tarda la entrega? La coordinamos con vos apenas confirmamos tu pedido; en Tucumán suele ser en el día o al siguiente día hábil.',
      '¿Qué pasa si un kit llega con algún problema? Tenés garantía de recambio: escribinos por WhatsApp y lo resolvemos.',
      '¿Puedo pedir factura? Sí, indicalo en las notas del pedido o por WhatsApp.',
    ],
  },
];

export const ABOUT = {
  title: 'Sobre GM Kit Studio',
  text:
    'Simplificamos la compra de kits quirúrgicos descartables para consultorios odontológicos: un kit completo, estéril y listo para usar, entregado rápido en Tucumán y el NOA. Sabemos que en el quirófano no hay margen de error, por eso cuidamos la calidad y la bioseguridad de cada kit.',
  facts: [
    { label: 'Ubicación', value: 'Tucumán, Argentina' },
    { label: 'Especialidad', value: 'Odontología' },
    { label: 'Entregas', value: 'Tucumán y NOA' },
  ],
};

export const PICKUP_TIMES = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
