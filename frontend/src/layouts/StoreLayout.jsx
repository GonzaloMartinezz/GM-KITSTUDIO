import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import StoreHeader from '../components/store/StoreHeader';
import StoreFooter from '../components/store/StoreFooter';

const StoreLayout = () => (
  <div className="flex min-h-screen flex-col bg-[#F4F2EC] font-sans text-[#364B5D]">
    <a
      href="#contenido"
      className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold focus:text-[#0C3B45] focus:shadow-lg"
    >
      Saltar al contenido
    </a>
    <StoreHeader />
    <main id="contenido" className="flex-1 pb-24 md:pb-6">
      <Suspense fallback={<div className="min-h-[60vh]" aria-hidden="true" />}>
        <Outlet />
      </Suspense>
    </main>
    <StoreFooter />
  </div>
);

export default StoreLayout;
