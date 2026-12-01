import React, { useEffect, useRef, useState } from 'react';
import Gallery from '../components/store/Gallery';
import BuyBox from '../components/store/BuyBox';
import KitContents from '../components/store/KitContents';
import FaqSection from '../components/store/FaqSection';
import AboutStrip from '../components/store/AboutStrip';
import StickyBuyBar from '../components/store/StickyBuyBar';
import { useStoreProduct } from '../hooks/useStoreProduct';
import { useWhatsApp } from '../hooks/useWhatsApp';
import { track } from '../lib/analytics';
import { FAQ_GROUPS } from '../config/store';

/**
 * Inicio = la tienda. El producto está en la primera pantalla, con precio,
 * cantidad y botón de compra; debajo, qué incluye, información y "sobre nosotros".
 */
const Store = () => {
  const { product } = useStoreProduct();
  const { link } = useWhatsApp();
  const [qty, setQty] = useState(1);
  const ctaRef = useRef(null);

  const known = typeof product.stock === 'number';
  const outOfStock = known ? product.stock <= 0 : product.inStock === false;

  // Si baja el stock, no dejamos una cantidad mayor a la disponible.
  useEffect(() => {
    if (known && product.stock > 0 && qty > product.stock) setQty(product.stock);
  }, [known, product.stock, qty]);

  useEffect(() => {
    track('view_item', { value: product.price, quantity: 1 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: [`${window.location.origin}/store/kit-contenido-960.webp`],
    sku: 'GM-KIT-001',
    brand: { '@type': 'Brand', name: 'GM Kit Studio' },
    offers: {
      '@type': 'Offer',
      url: `${window.location.origin}/`,
      priceCurrency: 'ARS',
      price: product.price,
      availability: outOfStock ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
    },
  };

  // Preguntas frecuentes como datos estructurados (idénticas al texto visible).
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ_GROUPS.flatMap((group) => group.items).map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <section id="comprar" aria-label="Producto" className="mx-auto grid max-w-6xl scroll-mt-20 gap-6 px-4 pb-2 pt-5 sm:px-6 sm:pt-8 lg:grid-cols-[minmax(0,540px)_1fr] lg:gap-12">
        <Gallery />
        <BuyBox product={product} qty={qty} setQty={setQty} whatsappLink={link} ctaRef={ctaRef} />
      </section>

      <KitContents qty={qty} />
      <FaqSection whatsappLink={link} />
      <AboutStrip />

      <StickyBuyBar targetRef={ctaRef} qty={qty} setQty={setQty} max={known ? product.stock : undefined} total={product.price * qty} disabled={outOfStock} />
    </>
  );
};

export default Store;
