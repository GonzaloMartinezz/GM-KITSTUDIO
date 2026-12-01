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
  { name: 'Batas con puños', qty: 'x2', per: 2, desc: 'Batas quirúrgicas con puños elastizados.', use: 'Protegen al profesional y a su asistente.', img: '/store/batas.webp' },
  { name: 'Compresas impermeables', qty: '1 c/u', per: 2, desc: 'De 1x1 m y de 50x50 cm, estériles e impermeables.', use: 'Arman una superficie estéril para el instrumental.', img: '/store/compresas.webp' },
  { name: 'Campo fenestrado', qty: 'x1', per: 1, desc: 'Campo fenestrado estéril por paciente.', use: 'Aísla al paciente y deja libre solo la zona de trabajo.', img: '/store/campo-fenestrado.webp' },
  { name: 'Cubre suctores', qty: 'x2', per: 2, desc: 'Fundas descartables protectoras para suctor.', use: 'Evitan la contaminación cruzada en el equipo.', img: '/store/cubre-suctores.webp' },
  { name: 'Gorros clásicos', qty: 'x2', per: 2, desc: 'Gorros descartables con elástico.', use: 'Mantienen el cabello recogido y fuera del campo.', img: '/store/gorros.webp' },
  { name: 'Barbijos', qty: 'x2', per: 2, desc: 'Descartables con filtro bacteriano.', use: 'Barrera de protección para vías respiratorias.', img: '/store/barbijos.webp' },
  { name: 'Cubre calzados', qty: 'x2', per: 2, desc: 'Elastizados, con ajuste anatómico.', use: 'Evitan llevar suciedad del exterior al quirófano.', img: '/store/cubrecalzados.webp' },
];

// Piezas por kit (suma de lo que trae cada insumo) y cantidad de insumos distintos
// (las compresas cuentan como 2: 1x1 m y 50x50 cm).
export const KIT_PIECES = KIT_ITEMS.reduce((sum, item) => sum + item.per, 0);
export const KIT_SUPPLIES = 8;

export const FEATURES = [
  { icon: 'layers', title: 'Tela SMS 45 g tricapa', text: 'Material de grado médico con barrera bacteriológica.' },
  { icon: 'flask', title: 'Esterilizado por óxido de etileno', text: 'Envasado para llegar listo para usar en el quirófano.' },
  { icon: 'badge', title: 'Cumple normas ANMAT', text: 'Un kit por procedimiento, con todo lo necesario.' },
];

// Video de YouTube (Short vertical) que se muestra en la galería del producto.
export const VIDEO = { id: 'P83Y_BXiT0w', title: 'Video del kit quirúrgico GM Kit Studio' };

export const TRUST_POINTS = [
  { icon: 'truck', text: 'Entrega en Tucumán y NOA' },
  { icon: 'shield', text: 'Esterilizado por óxido de etileno' },
  { icon: 'card', text: 'Mercado Pago, transferencia o efectivo' },
  { icon: 'refresh', text: 'Garantía de recambio' },
];

export const FAQ_GROUPS = [
  {
    id: 'compra',
    title: 'Compra y pago',
    items: [
      { q: '¿Necesito crear una cuenta para comprar?', a: 'No. Elegís la cantidad, completás tus datos, elegís cómo pagar y listo. No hace falta registrarte.' },
      { q: '¿Cómo hago mi pedido?', a: 'Elegí la cantidad y tocá "Comprar ahora". En una sola pantalla completás tus datos, elegís cómo recibirlo y cómo pagar, y confirmás.' },
      { q: '¿Qué medios de pago aceptan?', a: 'Mercado Pago (tarjetas de débito y crédito, dinero en cuenta y las cuotas que ofrezca tu tarjeta), transferencia bancaria y efectivo al recibir o retirar en Tucumán.' },
      { q: '¿Cómo pago por transferencia?', a: 'Al confirmar el pedido te mostramos el alias, el CBU y el titular. Hacés la transferencia y nos mandás el comprobante por WhatsApp con tu número de pedido.' },
      { q: '¿Cómo sigo mi pedido?', a: 'Al terminar te mostramos una página con tu número de pedido y su estado. Guardá ese enlace para volver a verlo cuando quieras.' },
      { q: '¿Puedo pedir factura?', a: 'Sí. Indicalo en las notas del pedido o escribinos por WhatsApp.' },
    ],
  },
  {
    id: 'envios',
    title: 'Envíos y retiro',
    items: [
      { q: '¿Hacen envíos?', a: 'Sí, a domicilio o al consultorio en Tucumán y NOA. El costo del envío se coordina con vos al confirmar el pedido. También podés acordar la entrega en persona.' },
      { q: '¿Cuánto tarda la entrega?', a: 'La coordinamos con vos apenas confirmamos tu pedido; en Tucumán suele ser en el día o al siguiente día hábil.' },
      { q: '¿Puedo retirar mi pedido?', a: 'Sí. Elegís retiro en sucursal, indicás día y horario, y te enviamos la ubicación exacta por WhatsApp.' },
      { q: '¿Envían a otras provincias?', a: 'Consultanos por WhatsApp y te decimos cómo hacerlo llegar a tu zona.' },
    ],
  },
  {
    id: 'kit',
    title: 'El kit',
    items: [
      { q: '¿Qué trae cada kit?', a: '8 insumos (13 piezas): 2 batas con puños, compresas impermeables de 1x1 m y de 50x50 cm, 1 campo fenestrado, 2 cubre suctores, 2 gorros, 2 barbijos y 2 cubre calzados.' },
      { q: '¿Vienen estériles?', a: 'Sí. Se esterilizan por óxido de etileno y se envasan para llegar listos para usar.' },
      { q: '¿De qué material están hechos?', a: 'Tela SMS 45 g tricapa de grado médico, con barrera bacteriológica.' },
      { q: '¿Qué pasa si un kit llega con algún problema?', a: 'Tenés garantía de recambio: escribinos por WhatsApp con tu número de pedido y lo resolvemos.' },
    ],
  },
  {
    id: 'mayor',
    title: 'Compras por mayor',
    items: [
      { q: '¿Puedo comprar varios kits?', a: 'Sí. Elegí 10, 20 o más kits desde esta misma página, hasta el stock disponible.' },
      { q: 'Soy una clínica o grupo, ¿arman propuestas para pedidos grandes?', a: 'Escribinos por WhatsApp con la cantidad que necesitás y armamos una propuesta para tu consultorio o clínica.' },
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
