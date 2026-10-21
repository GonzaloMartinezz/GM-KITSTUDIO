import React from 'react';
import { Plus, TrendingUp, TrendingDown, Wallet, Package, Truck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminData } from '../../context/AdminDataContext';
import SalesTrendChart from '../../components/admin/SalesTrendChart';
import TopBuyers from '../../components/admin/TopBuyers';
import RecentTransactionsTable from '../../components/admin/RecentTransactionsTable';

const fmtMoney = (n) => {
  const num = Number(n) || 0;
  const sign = num < 0 ? '-' : '';
  return `${sign}$${Math.round(Math.abs(num)).toLocaleString('es-AR')}`;
};

const TIMEFRAME_LABEL = {
  Semanal: 'esta semana',
  Mensual: 'este mes',
  Anual: 'este año',
  Personalizado: 'en el período',
};

// Reemplaza por completo la vieja pantalla de "Gestion de Ventas" (que solo
// tenia un texto informativo + ranking de clientes + la tabla de
// transacciones) por una vista real de ventas: ingresos, costos (egresos),
// ganancia neta y la tendencia de facturacion, ademas de lo que ya habia.
const AdminVentas = () => {
  const { timeframe, dashboard, kitProduct, supplierOrders } = useAdminData();
  const navigate = useNavigate();

  const revenue = dashboard?.revenue || 0;
  const kitsSold = dashboard?.kitsSold || 0;
  const ordersCount = dashboard?.orders || 0;
  const avgOrderValue = dashboard?.avgOrderValue || 0;

  // Egresos = costo de mercaderia vendida: lo que costaron (al proveedor)
  // los kits efectivamente vendidos en el periodo. Usa el costo actual del
  // kit como aproximacion, igual que ya hace "Ingreso Extra" en el
  // Dashboard (buildStatCards) — mismo criterio en toda la app.
  const unitCost = Number(kitProduct?.cost) || 0;
  const costOfGoodsSold = kitsSold * unitCost;
  const netProfit = revenue - costOfGoodsSold;
  const marginPercent = revenue > 0 ? Math.round((netProfit / revenue) * 100) : 0;

  // Egreso distinto: plata puesta en reponer stock (compras a proveedor),
  // historico total — no esta atado al mismo periodo que arriba porque no
  // hay un corte por fecha confiable para los pedidos a proveedor, asi que
  // se muestra aparte y aclarado como "historico".
  const totalInvestedInStock = (supplierOrders || []).reduce((sum, o) => sum + (o.total || 0), 0);

  const timeframeLabel = TIMEFRAME_LABEL[timeframe] || 'en el período';

  return (
    <div className="w-full min-h-full font-geist flex flex-col relative pb-12">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Ventas
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Ingresos, costos y ganancia real del negocio — no solo el historial de pedidos.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('.', { state: { openNewTransactionModal: true } })}
            className="flex items-center gap-2 bg-[#10B981] hover:bg-[#059669] text-white px-5 py-3 rounded-xl text-sm font-bold shadow-sm transition-colors cursor-pointer"
          >
            <Plus size={18} strokeWidth={2.5} />
            Nueva Venta
          </button>
        </div>
      </div>

      {/* KPI Row: Ingresos / Egresos / Ganancia Neta / Kits Vendidos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5 mb-6">

        {/* Ingresos */}
        <div className="bg-[#0F172A] text-white rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col justify-between relative overflow-hidden">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs font-medium text-slate-300">INGRESOS</span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-white/10 flex items-center justify-center text-white">
              <TrendingUp size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-3xl font-extrabold tracking-tight truncate">{fmtMoney(revenue)}</div>
            <span className="text-[9px] sm:text-xs text-slate-400">{ordersCount} ventas {timeframeLabel}</span>
          </div>
        </div>

        {/* Egresos */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs font-semibold text-[#64748B]">EGRESOS (Costo)</span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-red-50 text-red-600 flex items-center justify-center">
              <TrendingDown size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight truncate">{fmtMoney(costOfGoodsSold)}</div>
            <span className="text-[9px] sm:text-xs text-[#64748B]">costo de {kitsSold} kits vendidos</span>
          </div>
        </div>

        {/* Ganancia Neta */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs font-semibold text-[#64748B]">GANANCIA NETA</span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-[#ECFDF5] text-[#10B981] flex items-center justify-center">
              <Wallet size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className={`text-xl sm:text-3xl font-extrabold tracking-tight truncate ${netProfit >= 0 ? 'text-[#059669]' : 'text-red-600'}`}>
              {fmtMoney(netProfit)}
            </div>
            <span className="text-[9px] sm:text-xs text-[#64748B]">{marginPercent}% de margen</span>
          </div>
        </div>

        {/* Kits Vendidos */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs font-semibold text-[#64748B]">KITS VENDIDOS</span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-[#1E5A9C]/10 text-[#1E5A9C] flex items-center justify-center">
              <Package size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight truncate">{kitsSold}</div>
            <span className="text-[9px] sm:text-xs text-[#64748B]">ticket promedio {fmtMoney(avgOrderValue)}</span>
          </div>
        </div>

      </div>

      {/* Tendencia de ventas + columna derecha (mejores clientes + inversion en stock) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 lg:gap-8 items-start mb-6">
        <div className="xl:col-span-8">
          <SalesTrendChart />
        </div>

        <div className="xl:col-span-4 flex flex-col gap-6">
          <TopBuyers />

          <div className="bg-white rounded-2xl p-5 border border-[#E2E8F0] shadow-xs">
            <div className="flex items-center gap-2 mb-1">
              <Truck size={15} className="text-[#1E5A9C] shrink-0" />
              <h3 className="text-sm font-bold text-[#0F172A]">Invertido en Stock (Histórico)</h3>
            </div>
            <p className="text-[11px] text-[#64748B] mb-3 leading-relaxed">
              Total pagado/comprometido al proveedor en todos los pedidos de reposición registrados — no está acotado al período elegido arriba.
            </p>
            <div className="text-2xl font-extrabold text-[#0F172A]">{fmtMoney(totalInvestedInStock)}</div>
          </div>
        </div>
      </div>

      {/* Tabla de transacciones (alta/edicion/baja de ventas) */}
      <RecentTransactionsTable />

    </div>
  );
};

export default AdminVentas;
