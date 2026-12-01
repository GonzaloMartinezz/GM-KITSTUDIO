import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

// La tienda (inicio) va en el bundle principal: es lo primero que ve el cliente
// y no debe esperar una descarga extra. Todo lo demás se carga bajo demanda.
import StoreLayout from './layouts/StoreLayout';
import Store from './pages/Store';
import ProtectedRoute from './components/ProtectedRoute';
import SiteNotice from './components/SiteNotice';

const Checkout = lazy(() => import('./pages/Checkout'));
const OrderStatus = lazy(() => import('./pages/OrderStatus'));
const Login = lazy(() => import('./pages/Login'));
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminPedidos = lazy(() => import('./pages/admin/AdminPedidos'));
const AdminVentas = lazy(() => import('./pages/admin/AdminVentas'));
const AdminInventario = lazy(() => import('./pages/admin/AdminInventario'));
const AdminFinanzas = lazy(() => import('./pages/admin/AdminFinanzas'));
const AdminProveedores = lazy(() => import('./pages/admin/AdminProveedores'));
const AdminLeads = lazy(() => import('./pages/admin/AdminLeads'));
const AdminConfiguracion = lazy(() => import('./pages/admin/AdminConfiguracion'));

const LoadingSpinner = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#F4F2EC]">
    <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#0C3B45] border-t-transparent" />
  </div>
);

// El aviso de cookies solo hace falta donde hay sesión (login y panel).
const NoticeGate = () => {
  const { pathname } = useLocation();
  return /^\/(login|admin)/.test(pathname) ? <SiteNotice /> : null;
};

function App() {
  return (
    <Router>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          {/* === TIENDA (pública, sin cuenta) === */}
          <Route element={<StoreLayout />}>
            <Route path="/" element={<Store />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/pedido/:id" element={<OrderStatus />} />
            {/* Vuelta de Mercado Pago: /pago/exito | /pago/pendiente | /pago/error */}
            <Route path="/pago/:result" element={<OrderStatus />} />
          </Route>

          {/* Links viejos: todo apunta a la tienda o al checkout */}
          <Route path="/productos" element={<Navigate to="/" replace />} />
          <Route path="/product/:id" element={<Navigate to="/" replace />} />
          <Route path="/nosotros" element={<Navigate to="/" replace />} />
          <Route path="/contacto" element={<Navigate to="/" replace />} />
          <Route path="/cargarproductos" element={<Navigate to="/checkout" replace />} />
          <Route path="/comprarproducto" element={<Navigate to="/checkout" replace />} />
          <Route path="/comprarproductos" element={<Navigate to="/checkout" replace />} />

          {/* === ACCESO ADMIN === */}
          <Route path="/login" element={<Login />} />

          {/* === PANEL ADMIN (requiere rol admin) === */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<AdminDashboard />} />
            <Route path="inventario" element={<AdminInventario />} />
            <Route path="pedidos" element={<AdminPedidos />} />
            <Route path="ventas" element={<AdminVentas />} />
            <Route path="finanzas" element={<AdminFinanzas />} />
            <Route path="proveedores" element={<AdminProveedores />} />
            <Route path="clientes" element={<AdminLeads />} />
            <Route path="configuracion" element={<AdminConfiguracion />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
      <NoticeGate />
    </Router>
  );
}

export default App;
