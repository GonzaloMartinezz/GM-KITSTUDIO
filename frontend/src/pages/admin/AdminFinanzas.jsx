import React, { useState } from 'react';
import {
  DollarSign,
  Clock,
  Truck,
  CheckCircle2,
  TrendingUp,
  Calendar,
  ChevronDown,
  Sparkles,
  PieChart as PieIcon,
  BarChart3,
  MoreHorizontal,
  Search,
  Filter,
  ArrowUpRight,
  ShieldCheck,
  Edit3
} from 'lucide-react';
import { useAdminData } from '../../context/AdminDataContext';

const AdminFinanzas = () => {
  const {
    timeframe,
    setTimeframe,
    stats,
    transactions,
    paymentMethods,
    salesTrend,
    financialReports,
    buyers,
  } = useAdminData();

  const [activeTab, setActiveTab] = useState('Todos'); // 'Todos' | 'Completado' | 'Enviado' | 'En Preparación'
  const [searchQuery, setSearchQuery] = useState('');
  // Período del registro de cobranzas. Por defecto "Todo el historial" para que las
  // compras anteriores de un doctor se sumen con las de hoy.
  const [period, setPeriod] = useState('Todo el historial'); // 'Todo el historial' | 'Esta semana' | 'Este mes' | 'Este año'

  // Financial summary metrics based on actual transactions
  const totalRevenue = stats[0]?.value || '$0';
  const totalChange = stats[0]?.change || '0%';

  const pendingCount = transactions.filter((t) => t.status === 'En Preparación').length;
  const inDeliveryCount = transactions.filter((t) => t.status === 'Enviado').length;
  const completedCount = transactions.filter((t) => t.status === 'Completado').length;

  // Método de pago con más cobros reales (o null si todavía no hay operaciones)
  const leadingPaymentMethod = (paymentMethods || [])
    .filter((pm) => pm.numericAmount > 0)
    .sort((a, b) => b.numericAmount - a.numericAmount)[0] || null;

  // Retención de clínicas: % de compradores con más de una compra registrada
  const retentionRate = (buyers && buyers.length > 0)
    ? Math.round((buyers.filter((b) => (b.totalOrders || 0) > 1).length / buyers.length) * 100)
    : 0;

  const money = (n) => `$${Math.round(Number(n) || 0).toLocaleString('es-AR')}`;

  // Inicio del período elegido (null = todo el historial)
  const periodStart = (() => {
    const now = new Date();
    if (period === 'Esta semana') {
      const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
      return monday;
    }
    if (period === 'Este mes') return new Date(now.getFullYear(), now.getMonth(), 1);
    if (period === 'Este año') return new Date(now.getFullYear(), 0, 1);
    return null;
  })();
  const inPeriod = (t) => !periodStart || (t.createdAt && new Date(t.createdAt) >= periodStart);

  // Filtered transactions for the finance table
  const filteredList = transactions.filter((t) => {
    const matchesTab =
      activeTab === 'Todos' ||
      (activeTab === 'Completados' && t.status === 'Completado') ||
      (activeTab === 'En Entrega' && t.status === 'Enviado') ||
      (activeTab === 'Pendientes' && t.status === 'En Preparación');

    const matchesSearch =
      t.customer?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.clinic?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.paymentMethod && t.paymentMethod.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesTab && matchesSearch && inPeriod(t);
  });

  // Un solo renglón por doctor: se suman todas sus compras (kits y montos).
  const clientGroups = new Map();
  filteredList.forEach((t) => {
    const key = t.customerKey || String(t.customer || 'cliente').toLowerCase();
    const ts = t.createdAt ? new Date(t.createdAt).getTime() : 0;
    let group = clientGroups.get(key);
    if (!group) {
      group = { key, customer: t.customer, clinic: t.clinic, img: t.img, qty: 0, total: 0, orders: [], lastTs: -1 };
      clientGroups.set(key, group);
    }
    group.qty += t.qty || 0;
    group.total += t.numericTotal || 0;
    group.orders.push(t);
    if (ts >= group.lastTs) {
      // El dato de la compra más reciente es el que se muestra.
      group.lastTs = ts;
      group.customer = t.customer;
      group.img = t.img;
      if (t.clinic) group.clinic = t.clinic;
    } else if (!group.clinic && t.clinic) {
      group.clinic = t.clinic;
    }
  });
  const ranking = [...clientGroups.values()]
    .map((g) => ({
      ...g,
      orders: [...g.orders].sort((a, b) => (new Date(b.createdAt || 0)) - (new Date(a.createdAt || 0))),
      lastDate: g.lastTs > 0 ? new Date(g.lastTs).toLocaleDateString('es-AR') : 'Reciente',
    }))
    .sort((a, b) => b.total - a.total || b.qty - a.qty);
  const periodOrders = ranking.reduce((sum, g) => sum + g.orders.length, 0);
  const periodKits = ranking.reduce((sum, g) => sum + g.qty, 0);
  const periodTotal = ranking.reduce((sum, g) => sum + g.total, 0);



  return (
    <div className="w-full min-h-full font-geist flex flex-col relative pb-12">

      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
              Reportes Financieros
            </h1>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#1E5A9C]/10 text-[#1E5A9C]">
              Finanzas & Cobranzas
            </span>
          </div>
          <p className="text-[#64748B] text-xs sm:text-sm mt-0.5">
            Control de ingresos, estados de cobro y efectividad de métodos de pago del Kit Odontológico
          </p>
        </div>

        {/* Timeframe Selector */}
        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto mt-2 sm:mt-0">
          <div className="relative inline-block">
            <select
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value)}
              className="appearance-none bg-white border border-[#E2E8F0] text-[#0F172A] pl-3 pr-8 py-2 rounded-xl text-xs font-semibold shadow-xs hover:border-[#1E5A9C] transition-all cursor-pointer outline-none"
            >
              <option value="Semanal">Esta Semana</option>
              <option value="Mensual">Este Mes</option>
              <option value="Anual">Este Año</option>
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#64748B] pointer-events-none" />
          </div>

          <div className="flex items-center gap-1.5 bg-white border border-[#E2E8F0] text-[#0F172A] px-3 py-2 rounded-xl text-xs font-semibold shadow-xs">
            <Calendar size={13} className="text-[#1E5A9C]" />
            <span>{new Date().toLocaleString('es-AR', { month: 'short' }).charAt(0).toUpperCase() + new Date().toLocaleString('es-AR', { month: 'short' }).slice(1)} {new Date().getFullYear()}</span>
          </div>
        </div>
      </div>

      {/* 4 Financial KPI Cards (matching reference image 2) */}
      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5 mb-6">
        
        {/* Card 1: Facturado / Earned (Dark sleek card from reference) */}
        <div
          onClick={() => handleOpenEdit('stat', stats[0])}
          className="bg-[#0F172A] text-white rounded-2xl p-4 sm:p-5 shadow-lg flex flex-col justify-between relative overflow-hidden group cursor-pointer hover:scale-[1.02] transition-transform"
          title="Toca para modificar"
        >
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs font-medium text-slate-300">Total Facturado</span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-white/10 flex items-center justify-center text-white">
              <DollarSign size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="flex items-baseline gap-2 mb-1 sm:mb-2">
              <span className="text-xl sm:text-3xl font-extrabold tracking-tight truncate">{totalRevenue}</span>
            </div>
            {/* Sparkline curve visual */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-0.5 sm:gap-1.5 text-[9px] sm:text-xs text-emerald-400 font-semibold">
              <ArrowUpRight size={12} className="sm:w-3.5 sm:h-3.5" />
              <span className="truncate">{totalChange} vs mes ant.</span>
            </div>
          </div>
        </div>

        {/* Card 2: Pedidos Pendientes */}
        <div
          className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-[0_4px_16px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs font-semibold text-[#64748B]">Pendientes</span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-[#FFFBEB] text-[#F59E0B] flex items-center justify-center">
              <Clock size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight mb-1 sm:mb-2 truncate">
              {pendingCount}
            </div>
            <div className="flex items-center gap-1.5 text-[9px] sm:text-xs">
              <span className="text-[#64748B] truncate">En preparación</span>
            </div>
          </div>
        </div>

        {/* Card 3: Pedidos en Entrega */}
        <div
          className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-[0_4px_16px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs font-semibold text-[#64748B]">En Envío</span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-[#F5F3FF] text-[#8B5CF6] flex items-center justify-center">
              <Truck size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight mb-1 sm:mb-2 truncate">
              {inDeliveryCount}
            </div>
            <div className="flex items-center gap-1.5 text-[9px] sm:text-xs">
              <span className="text-[#64748B] truncate">En camino</span>
            </div>
          </div>
        </div>

        {/* Card 4: Pedidos Completados */}
        <div
          className="bg-white rounded-2xl p-4 sm:p-5 border border-[#E5E7EB] shadow-[0_4px_16px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:shadow-md transition-all group"
        >
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <span className="text-[10px] sm:text-xs font-semibold text-[#64748B]">Cobrados</span>
            <div className="w-6 h-6 sm:w-8 sm:h-8 rounded-lg bg-[#ECFDF5] text-[#10B981] flex items-center justify-center">
              <CheckCircle2 size={14} className="sm:w-4 sm:h-4" />
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight mb-1 sm:mb-2 truncate">
              {completedCount}
            </div>
            <div className="flex items-center gap-1.5 text-[9px] sm:text-xs">
              <span className="text-[#64748B] truncate">Entregados y cobrados</span>
            </div>
          </div>
        </div>

      </div>

      {/* Middle Financial Analytics Grid (matching reference image 3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        
        {/* Left: Métodos de Pago Effectiveness (Donut Circular meters) */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 md:p-6 border border-[#E5E7EB] shadow-[0_4px_16px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Efectividad por Medios de Pago</h3>
              <p className="text-xs text-[#64748B]">Porcentaje de cobro sobre el Kit Odontológico Completo</p>
            </div>
          </div>

          {/* Three Circular meters matching reference image 3 */}
          <div className="grid grid-cols-3 gap-3 py-6 text-center">
            {paymentMethods.map((pm) => (
              <div
                key={pm.id}
                className="flex flex-col items-center p-3 rounded-xl hover:bg-[#F8FAFC] transition-colors"
              >
                {/* SVG circular meter */}
                <div className="relative w-20 h-20 mb-2 flex items-center justify-center">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-[#F1F5F9]"
                      strokeWidth="3.8"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      stroke={pm.color}
                      strokeDasharray={`${pm.percentage}, 100`}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <span className="absolute font-bold text-sm text-[#0F172A]">{pm.percentage}%</span>
                </div>
                <span className="font-semibold text-xs text-[#0F172A] line-clamp-1">{pm.name.split(' ')[0]}</span>
                <span className="text-[11px] text-[#64748B] font-bold">{pm.amount}</span>
              </div>
            ))}
          </div>

          <div className="p-3 bg-[#F8FAFC] rounded-xl border border-[#E2E8F0] text-xs flex items-center justify-between">
            <span className="text-[#64748B]">Cobranza líder:</span>
            <span className="font-bold text-[#059669] bg-[#10B981]/10 px-2 py-0.5 rounded-full">
              {leadingPaymentMethod ? `${leadingPaymentMethod.name} (${leadingPaymentMethod.percentage}%)` : 'Sin operaciones (0%)'}
            </span>
          </div>
        </div>

        {/* Right: Operational Efficiency & Margins */}
        <div className="lg:col-span-6 bg-white rounded-2xl p-5 md:p-6 border border-[#E5E7EB] shadow-[0_4px_16px_rgba(0,0,0,0.02)] flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-[#F1F5F9]">
            <div>
              <h3 className="text-base font-bold text-[#0F172A]">Eficiencia y Rendimiento</h3>
              <p className="text-xs text-[#64748B]">Indicadores clave del modelo de distribución</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full">
              Inicial (En 0)
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 py-4">
            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <span className="text-xs font-semibold text-[#64748B]">Margen Operativo</span>
              <div className="text-2xl font-extrabold text-[#0F172A] mt-1">{financialReports?.operatingMargin || '0%'}</div>
              <span className="text-[11px] font-medium text-[#64748B]">Ingresos - gastos del mes</span>
            </div>

            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <span className="text-xs font-semibold text-[#64748B]">Ticket Promedio</span>
              <div className="text-2xl font-extrabold text-[#0F172A] mt-1">{stats.find(s => s.id === 'average_ticket')?.value || '$0'}</div>
              <span className="text-[11px] font-medium text-[#64748B]">Kit Odontológico c/u</span>
            </div>

            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <span className="text-xs font-semibold text-[#64748B]">Retención Clínicas</span>
              <div className="text-2xl font-extrabold text-[#0F172A] mt-1">{retentionRate}%</div>
              <span className="text-[11px] font-medium text-[#64748B]">{buyers?.length ? `${buyers.length} clínicas con compras` : 'A iniciar registro'}</span>
            </div>

            <div className="p-4 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl">
              <span className="text-xs font-semibold text-[#64748B]">Tiempo de Cobro</span>
              <div className="text-2xl font-extrabold text-[#0F172A] mt-1">A convenir</div>
              <span className="text-[11px] font-medium text-[#64748B]">Transferencia / Efectivo</span>
            </div>
          </div>

          <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between text-xs text-[#64748B]">
            <span>Monitoreo automatizado</span>
            <span className="font-semibold text-[#0F172A]">GM KIT STUDIO Tucumán</span>
          </div>
        </div>

      </div>

      {/* Financial Transactions Table with Filter Tabs (matching reference image 2) */}
      <div className="bg-white rounded-2xl p-5 md:p-6 border border-[#E5E7EB] shadow-[0_4px_16px_rgba(0,0,0,0.02)]">
        
        {/* Header with Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#F1F5F9]">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">Registro de Cobranzas por Clínica</h2>
            <p className="text-xs text-[#64748B]">Cada profesional aparece una sola vez, con todas sus compras sumadas</p>
          </div>

          {/* Filter Pills Tabs (from reference image 2) */}
          <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-xl text-xs font-semibold">
            {['Todos', 'Completados', 'En Entrega', 'Pendientes'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                  activeTab === tab
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {/* Search bar + período */}
        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full max-w-sm">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94A3B8]" />
            <input
              type="text"
              placeholder="Buscar por doctor, clínica o método..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl text-xs text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#0F172A]"
            />
          </div>

          <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-xl text-[11px] font-semibold overflow-x-auto">
            {['Todo el historial', 'Esta semana', 'Este mes', 'Este año'].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-2.5 py-1.5 rounded-lg whitespace-nowrap transition-all cursor-pointer ${
                  period === p
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Resumen del período + ranking: un renglón por doctor con todas sus compras sumadas */}
        {ranking.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1 px-3 py-2.5 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-[11px] text-[#475569]">
            <span><strong className="text-[#0F172A]">{ranking.length}</strong> {ranking.length === 1 ? 'profesional' : 'profesionales'}</span>
            <span><strong className="text-[#0F172A]">{periodOrders}</strong> {periodOrders === 1 ? 'compra' : 'compras'}</span>
            <span><strong className="text-[#0F172A]">{periodKits}</strong> {periodKits === 1 ? 'kit' : 'kits'}</span>
            <span>Cobrado: <strong className="text-[#0F172A]">{money(periodTotal)}</strong></span>
            <span className="text-[#94A3B8]">• Ordenado de mayor a menor monto comprado</span>
          </div>
        )}

        <div className="divide-y divide-[#F1F5F9]">
          {ranking.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#64748B]">
              <p className="font-bold text-sm text-[#0F172A] mb-1">No hay cobros registrados en este período</p>
              <p className="text-xs text-[#94A3B8]">Los cobros y entregas de kits odontológicos aparecerán listados aquí, un renglón por profesional.</p>
            </div>
          ) : (
            ranking.map((client, index) => (
              <details key={client.key} className="group/det rounded-xl hover:bg-[#F8FAFC] transition-colors">
                <summary className="py-3.5 px-2 flex items-center justify-between gap-4 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                  {/* Posición + Doctor / Clínica */}
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-6 h-6 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${
                      index === 0 ? 'bg-amber-100 text-amber-700' : index === 1 ? 'bg-slate-200 text-slate-600' : index === 2 ? 'bg-orange-100 text-orange-700' : 'bg-[#F1F5F9] text-[#94A3B8]'
                    }`}>
                      {index + 1}
                    </span>
                    <img
                      src={client.img}
                      alt={client.customer}
                      className="w-9 h-9 rounded-full object-cover border border-[#E2E8F0] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-bold text-xs text-[#0F172A] truncate">
                        {client.customer}
                      </div>
                      <div className="text-[11px] text-[#64748B] truncate">
                        {client.clinic || 'Sin clínica cargada'}
                        {client.orders.length > 1 && ` • ${client.orders.length} compras`}
                      </div>
                    </div>
                  </div>

                  {/* Kits sumados */}
                  <div className="text-center shrink-0">
                    <span className="text-xs font-semibold text-[#475569]">
                      {client.qty} {client.qty === 1 ? 'Kit' : 'Kits'}
                    </span>
                    <div className="text-[10px] text-[#94A3B8]">
                      {client.orders.length === 1 ? (client.orders[0].paymentMethod || 'Transferencia') : `Última: ${client.lastDate}`}
                    </div>
                  </div>

                  {/* Monto sumado */}
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-extrabold text-[#0F172A]">
                      {money(client.total)}{' '}
                      <span className="text-[10px] font-normal text-[#64748B]">Cobrado</span>
                    </span>
                    <ChevronDown size={14} className="text-[#94A3B8] transition-transform group-open/det:rotate-180" />
                  </div>
                </summary>

                {/* Detalle: cada compra por separado */}
                <div className="mx-2 mb-3 rounded-xl border border-[#E2E8F0] bg-white overflow-hidden">
                  {client.orders.map((order) => (
                    <div key={order.id} className="px-3 py-2 flex items-center justify-between gap-3 text-[11px] border-b last:border-b-0 border-[#F1F5F9]">
                      <span className="text-[#64748B] w-20 shrink-0">{order.date}</span>
                      <span className="text-[#475569] flex-1 truncate">
                        {order.qty} {order.qty === 1 ? 'kit' : 'kits'} • {order.paymentMethod || 'Transferencia'}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F1F5F9] text-[#475569] shrink-0">{order.status}</span>
                      <span className="font-bold text-[#0F172A] w-24 text-right shrink-0">{order.total}</span>
                    </div>
                  ))}
                </div>
              </details>
            ))
          )}
        </div>

      </div>


    </div>
  );
};

export default AdminFinanzas;
