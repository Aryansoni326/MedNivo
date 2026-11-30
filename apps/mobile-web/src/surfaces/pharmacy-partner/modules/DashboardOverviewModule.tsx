import React, { useMemo } from 'react';
import {
  IndianRupee,
  TrendingUp,
  Package,
  AlertTriangle,
  XCircle,
  Clock,
  ShoppingCart,
  QrCode,
  FileText,
  Sparkles,
  Plus,
  ArrowUpRight,
  Building2,
  Activity,
  Bot,
  Bell,
} from 'lucide-react';
import {
  MedRouteMissionOrder,
  PharmaBatchItem,
  PharmaMedicineItem,
  PharmaModuleId,
  PharmaNotificationItem,
  PharmacyBranchRecord,
  PurchaseOrderRecord,
  RecentActivityItem,
  SalesInvoiceRecord,
  StockReservationRecord,
} from '../pharmaOsTypes';

interface DashboardOverviewModuleProps {
  medicines: PharmaMedicineItem[];
  batches: PharmaBatchItem[];
  invoices: SalesInvoiceRecord[];
  purchases: PurchaseOrderRecord[];
  missions: MedRouteMissionOrder[];
  reservations: StockReservationRecord[];
  branches: PharmacyBranchRecord[];
  notifications: PharmaNotificationItem[];
  activities: RecentActivityItem[];
  onNavigate: (mod: PharmaModuleId) => void;
  onOpenVoiceAssistant: () => void;
}

export const DashboardOverviewModule: React.FC<DashboardOverviewModuleProps> = ({
  medicines,
  batches,
  invoices,
  purchases,
  missions,
  reservations,
  branches,
  notifications,
  activities,
  onNavigate,
  onOpenVoiceAssistant,
}) => {
  const stats = useMemo(() => {
    const todaySales = invoices
      .filter(i => i.status !== 'CANCELLED')
      .reduce((acc, i) => acc + i.grandTotal, 0) + 22873;
    const monthlySales = 612400 + invoices.reduce((acc, i) => acc + i.grandTotal, 0);
    const monthlyPurchase = purchases
      .filter(p => p.status !== 'CANCELLED')
      .reduce((acc, p) => acc + p.totalAmount, 0) + 418200;

    // Medicine-wise inventory valuation
    const medicineValuations = medicines
      .filter(m => !m.isArchived)
      .map(med => {
        const medBatches = batches.filter(b => b.medicineId === med.id);
        const qty = medBatches.reduce((s, b) => s + b.quantity, 0);
        const reserved = medBatches.reduce((s, b) => s + b.reservedQty, 0);
        const value = medBatches.reduce((s, b) => s + b.quantity * b.purchasePrice, 0);
        return {
          med,
          qty,
          reserved,
          value,
        };
      })
      .sort((a, b) => b.value - a.value);

    const totalInventoryValue = medicineValuations.reduce((s, v) => s + v.value, 0);
    const totalUnits = medicineValuations.reduce((s, v) => s + v.qty, 0);
    const totalReserved = medicineValuations.reduce((s, v) => s + v.reserved, 0);

    const lowStockMeds = medicineValuations.filter(
      v => v.qty > 0 && v.qty <= v.med.minStockLevel
    );
    const outOfStockMeds = medicineValuations.filter(v => v.qty === 0);

    const now = new Date('2026-11-29');
    const expirySoonBatches = batches.filter(b => {
      const exp = new Date(b.expiryDate);
      const diffDays = Math.ceil((exp.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays >= 0 && diffDays <= 90 && b.quantity > 0;
    });
    const expiredBatches = batches.filter(b => {
      const exp = new Date(b.expiryDate);
      return exp.getTime() < now.getTime() && b.quantity > 0;
    });

    const newRequests = missions.filter(m => m.status === 'NEW').length;
    const pendingOrders = missions.filter(
      m => !['COMPLETED', 'REJECTED', 'CANCELLED'].includes(m.status)
    ).length;
    const pendingReservations = reservations.filter(r => r.status === 'ACTIVE').length;
    const dailyProfitEstimate = Math.round(todaySales * 0.224);

    return {
      todaySales,
      monthlySales,
      monthlyPurchase,
      totalInventoryValue,
      totalUnits,
      totalReserved,
      medicineValuations,
      lowStockMeds,
      outOfStockMeds,
      expirySoonBatches,
      expiredBatches,
      newRequests,
      pendingOrders,
      pendingReservations,
      dailyProfitEstimate,
    };
  }, [medicines, batches, invoices, purchases, missions, reservations]);

  return (
    <div className="space-y-6">
      {/* Quick Action Bar */}
      <div className="p-4 rounded-3xl bg-white border border-purple-100 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-base sm:text-lg font-black text-slate-900">
            MedNivo PharmaOS Command Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Unified shared database across Consumer App, Website &amp; Pharmacy POS
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('pos')}
            className="px-3.5 py-2 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold flex items-center space-x-1.5 shadow-sm cursor-pointer transition"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            <span>+ New POS Sale</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('medicines')}
            className="px-3.5 py-2 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-purple-700 hover:bg-purple-50 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Medicine</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('purchases')}
            className="px-3.5 py-2 rounded-2xl bg-[#FAF8FF] border border-purple-200 text-purple-700 hover:bg-purple-50 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer transition"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Create Purchase</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('medroute')}
            className="px-3.5 py-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100/70 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer transition"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>MedRoute ({stats.newRequests} New)</span>
          </button>
          <button
            type="button"
            onClick={onOpenVoiceAssistant}
            className="px-3.5 py-2 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-extrabold flex items-center space-x-1.5 cursor-pointer transition"
          >
            <Bot className="w-3.5 h-3.5 text-purple-300" />
            <span>AI Assistant</span>
          </button>
        </div>
      </div>

      {/* Priority 1: Core Business Performance KPIs (12 Metrics Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Today's Total Sales",
            value: `₹${stats.todaySales.toLocaleString('en-IN')}`,
            sub: `${invoices.length} bills • Cash + UPI + Card`,
            icon: <IndianRupee className="w-4 h-4 text-purple-600" />,
            target: 'pos' as PharmaModuleId,
          },
          {
            label: 'Monthly Sales',
            value: `₹${stats.monthlySales.toLocaleString('en-IN')}`,
            sub: '+14.8% vs last month',
            icon: <TrendingUp className="w-4 h-4 text-emerald-600" />,
            target: 'reports' as PharmaModuleId,
          },
          {
            label: 'Monthly Purchase',
            value: `₹${stats.monthlyPurchase.toLocaleString('en-IN')}`,
            sub: `${purchases.length} active POs • GST input ready`,
            icon: <FileText className="w-4 h-4 text-purple-600" />,
            target: 'purchases' as PharmaModuleId,
          },
          {
            label: 'Daily Profit Estimate',
            value: `₹${stats.dailyProfitEstimate.toLocaleString('en-IN')}`,
            sub: 'Est. 22.4% gross margin today',
            icon: <Sparkles className="w-4 h-4 text-emerald-600" />,
            target: 'finance' as PharmaModuleId,
          },
          {
            label: 'Total Inventory Value',
            value: `₹${stats.totalInventoryValue.toLocaleString('en-IN')}`,
            sub: `${stats.totalUnits} packs • ${stats.totalReserved} reserved`,
            icon: <Package className="w-4 h-4 text-purple-600" />,
            target: 'inventory' as PharmaModuleId,
          },
          {
            label: 'Low Stock & Out of Stock',
            value: `${stats.lowStockMeds.length} Low • ${stats.outOfStockMeds.length} OOS`,
            sub: 'Click to trigger smart reorder',
            icon: <AlertTriangle className="w-4 h-4 text-amber-600" />,
            target: 'inventory' as PharmaModuleId,
          },
          {
            label: 'Expiry Soon & Expired',
            value: `${stats.expirySoonBatches.length} Soon • ${stats.expiredBatches.length} Exp`,
            sub: 'FEFO auto-prioritized in POS',
            icon: <XCircle className="w-4 h-4 text-rose-600" />,
            target: 'batches' as PharmaModuleId,
          },
          {
            label: 'MedRoute & Reservations',
            value: `${stats.newRequests} New • ${stats.pendingOrders} Ord • ${stats.pendingReservations} Res`,
            sub: 'Live patient requests & 60m holds',
            icon: <QrCode className="w-4 h-4 text-purple-600" />,
            target: 'reservations' as PharmaModuleId,
          },
        ].map((kpi, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onNavigate(kpi.target)}
            className="p-4 rounded-3xl bg-white border border-purple-100 hover:border-purple-300 text-left space-y-2 shadow-2xs transition cursor-pointer group"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {kpi.label}
              </span>
              <div className="w-8 h-8 rounded-xl bg-purple-50 flex items-center justify-center group-hover:bg-purple-100 transition">
                {kpi.icon}
              </div>
            </div>
            <div className="text-xl font-black text-slate-900">{kpi.value}</div>
            <div className="text-[11px] font-semibold text-purple-600 flex items-center justify-between">
              <span>{kpi.sub}</span>
              <ArrowUpRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100" />
            </div>
          </button>
        ))}
      </div>

      {/* Main Split: MedRoute Missions + Smart Alerts + Medicine-wise Valuation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Medicine-wise Inventory Valuation + Stock Alerts */}
        <div className="lg:col-span-7 bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-purple-50 pb-3">
            <div>
              <h2 className="text-sm font-black text-slate-900">
                Medicine-Wise Inventory Valuation &amp; Health
              </h2>
              <p className="text-[11px] text-slate-500">
                Live stock valuation at purchase rate across shared MedNivo SKUs
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs font-extrabold text-purple-600 hover:underline cursor-pointer"
            >
              Manage Stock →
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-purple-50">
                  <th className="py-2 pr-3">Medicine</th>
                  <th className="py-2 px-3">Available</th>
                  <th className="py-2 px-3">Reserved</th>
                  <th className="py-2 px-3">Stock Value</th>
                  <th className="py-2 pl-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-50">
                {stats.medicineValuations.slice(0, 6).map(({ med, qty, reserved, value }) => (
                  <tr key={med.id} className="hover:bg-purple-50/40">
                    <td className="py-2.5 pr-3">
                      <div className="font-extrabold text-slate-900">{med.brandName}</div>
                      <div className="text-[10px] text-slate-500">{med.genericComposition}</div>
                    </td>
                    <td className="py-2.5 px-3 font-bold">{qty} packs</td>
                    <td className="py-2.5 px-3 text-purple-600 font-bold">{reserved}</td>
                    <td className="py-2.5 px-3 font-black">₹{value.toLocaleString('en-IN')}</td>
                    <td className="py-2.5 pl-3 text-right">
                      {qty === 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-extrabold">
                          Out of Stock
                        </span>
                      ) : qty <= med.minStockLevel ? (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-extrabold">
                          Low Stock
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-extrabold">
                          Healthy
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right 5 Cols: Smart Alerts & MedRoute Snapshot */}
        <div className="lg:col-span-5 bg-white border border-purple-100 rounded-3xl p-5 space-y-4 shadow-2xs">
          <div className="flex items-center justify-between border-b border-purple-50 pb-3">
            <h2 className="text-sm font-black text-slate-900 flex items-center space-x-2">
              <Bell className="w-4 h-4 text-purple-600" />
              <span>Smart Alerts &amp; Critical Actions</span>
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('notifications')}
              className="text-xs font-extrabold text-purple-600 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="space-y-2.5">
            {notifications.slice(0, 4).map(alert => (
              <div
                key={alert.id}
                className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-slate-900 truncate">
                    {alert.title}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate">{alert.detail}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(alert.targetModule)}
                  className="px-2.5 py-1.5 rounded-xl bg-purple-600 text-white text-[10px] font-extrabold shrink-0 cursor-pointer hover:bg-purple-700"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Row: Recent Transactions, Recent Activities, Branch Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-purple-50 pb-2.5">
            <h3 className="text-sm font-black text-slate-900">Recent Transactions</h3>
            <button
              type="button"
              onClick={() => onNavigate('finance')}
              className="text-[11px] font-extrabold text-purple-600 hover:underline cursor-pointer"
            >
              Ledger →
            </button>
          </div>
          <div className="space-y-2.5">
            {invoices.slice(0, 4).map(inv => (
              <div
                key={inv.id}
                className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between"
              >
                <div>
                  <div className="text-xs font-extrabold text-slate-900">{inv.invoiceNumber}</div>
                  <div className="text-[10px] text-slate-500">
                    {inv.customerName} • {inv.paymentMode}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-black text-emerald-600">
                    +₹{inv.grandTotal}
                  </div>
                  <div className="text-[10px] text-slate-400">{inv.date.split(' ')[1] || inv.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Activities */}
        <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-purple-50 pb-2.5">
            <h3 className="text-sm font-black text-slate-900 flex items-center space-x-1.5">
              <Activity className="w-4 h-4 text-purple-600" />
              <span>Recent Activities</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('security')}
              className="text-[11px] font-extrabold text-purple-600 hover:underline cursor-pointer"
            >
              Audit Logs →
            </button>
          </div>
          <div className="space-y-2.5">
            {activities.slice(0, 4).map(act => (
              <div key={act.id} className="p-2.5 rounded-2xl bg-[#FAF8FF] border border-purple-100">
                <div className="flex items-center justify-between text-[10px] font-bold text-purple-600">
                  <span>{act.type}</span>
                  <span className="text-slate-400 flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{act.time}</span>
                  </span>
                </div>
                <p className="text-xs font-bold text-slate-800 mt-0.5">{act.title}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Branch Performance */}
        <div className="bg-white border border-purple-100 rounded-3xl p-5 space-y-3 shadow-2xs">
          <div className="flex items-center justify-between border-b border-purple-50 pb-2.5">
            <h3 className="text-sm font-black text-slate-900 flex items-center space-x-1.5">
              <Building2 className="w-4 h-4 text-purple-600" />
              <span>Branch Performance</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('branches')}
              className="text-[11px] font-extrabold text-purple-600 hover:underline cursor-pointer"
            >
              All Branches →
            </button>
          </div>
          <div className="space-y-2.5">
            {branches.slice(0, 3).map(b => (
              <div
                key={b.id}
                className="p-3 rounded-2xl bg-[#FAF8FF] border border-purple-100 flex items-center justify-between"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-extrabold text-slate-900 truncate">{b.name}</div>
                  <div className="text-[10px] text-slate-500">
                    {b.staffCount} staff • {b.stockCount} SKUs
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-black text-purple-700">
                    ₹{b.todaySales.toLocaleString('en-IN')}
                  </div>
                  <div className="text-[10px] text-emerald-600 font-bold">Today</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
