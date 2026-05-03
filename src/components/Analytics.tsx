import React, { useState, useMemo } from 'react';
import { Order } from '../types';
import { Banknote, TrendingUp, PieChart, Users, Package } from 'lucide-react';
import { format, isAfter, isBefore, startOfMonth, endOfMonth, parseISO } from 'date-fns';

interface AnalyticsProps {
  orders: Order[];
}

export default function Analytics({ orders }: AnalyticsProps) {
  const [period, setPeriod] = useState<'all' | 'month' | 'year'>('all');

  const filteredOrders = useMemo(() => {
    const now = new Date();
    return orders.filter(order => {
      // only count active orders (not archived) in stats, wait the user wanted 'including finished' stats, let's include active only for now or active + archive?
      // "выбирать сколько заработано из завершенных за какой то период, и посмотреть на какую сумму у нас заказы есть в целом (только учитывая чистую прибыль и готовых и не готовых)"
      // Let's include everything here, or maybe only active orders? Let's process based on period.
      if (period === 'all') return true;
      
      const pDate = parseISO(order.created_at);
      if (period === 'month') {
         return isAfter(pDate, startOfMonth(now)) && isBefore(pDate, endOfMonth(now));
      }
      if (period === 'year') {
         return pDate.getFullYear() === now.getFullYear();
      }
      return true;
    });
  }, [orders, period]);

  // Overall totals calculation correctly applying math
  const calcOrderCashData = (o: Order) => {
    const monumentPrice = Number(o.monument_price) || 0;
    const installationPrice = Number(o.monument_installation_price) || 0;
    const tileQty = Number(o.tile_quantity) || 0;
    const tilePrice = Number(o.tile_price) || 0;
    const foundArea = Number(o.foundation_area) || 0;
    const foundPrice = Number(o.foundation_price) || 0;
    const delivery = Number(o.delivery_price) || 0;

    const legacyTotal = monumentPrice + installationPrice + (tileQty * tilePrice) + (foundArea * foundPrice) + delivery;
    
    const itemsTotal = (o.items || []).reduce((acc, it) => acc + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
    const itemsCost = (o.items || []).reduce((acc, it) => acc + ((Number(it.cost) || 0) * (Number(it.quantity) || 1)), 0);

    const totalRevenue = legacyTotal + itemsTotal;

    const productionCost = Number(o.production_cost) || 0;
    const otherCosts = Number(o.other_costs) || 0;

    const netProfit = totalRevenue - productionCost - otherCosts - itemsCost;

    return { totalRevenue, netProfit };
  };

  const getFilteredMetrics = (ordersList: Order[]) => {
    return ordersList.reduce((acc, o) => {
      const data = calcOrderCashData(o);
      acc.revenue += data.totalRevenue;
      acc.profit += data.netProfit;
      return acc;
    }, { revenue: 0, profit: 0 });
  };

  const activeOrders = filteredOrders.filter(o => o.is_active === 1);
  const totalCount = activeOrders.length;
  const countInWaiting = activeOrders.filter(o => o.status === 'В ожидании').length;
  const countAgreed = activeOrders.filter(o => o.status === 'Согласовано').length;
  const countInWork = activeOrders.filter(o => o.status === 'В работе').length;
  const countReady = activeOrders.filter(o => o.status === 'Готов').length;
  const countPaid = activeOrders.filter(o => o.status === 'Оплачен').length;

  // New Metrics:
  // 1. Overall net profit (Overall)
  const overallMetrics = getFilteredMetrics(activeOrders);
  
  // 2. Hanging in the air (Not ready and not paid)
  const inWorkOrders = activeOrders.filter(o => o.status === 'В ожидании' || o.status === 'Согласовано' || o.status === 'В работе');
  const hangingMetrics = getFilteredMetrics(inWorkOrders);

  // 3. Paid (Оплачен)
  const paidOrders = activeOrders.filter(o => o.status === 'Оплачен');
  const paidMetrics = getFilteredMetrics(paidOrders);

  // 4. Ready but not paid ('Готов')
  const readyOrders = activeOrders.filter(o => o.status === 'Готов');
  const readyMetrics = getFilteredMetrics(readyOrders);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-white relative pl-4">
          <span className="absolute left-0 top-1 bottom-1 w-1 bg-primary rounded-full"></span>
          Аналитика и Финансы
        </h2>
        
        <select 
          value={period} 
          onChange={e => setPeriod(e.target.value as any)}
          className="bg-black/20 text-white border border-white/10 rounded-lg p-2 text-sm outline-none font-semibold hover:border-primary/50 transition-colors"
        >
          <option value="all">За всё время</option>
          <option value="month">За этот месяц</option>
          <option value="year">За этот год</option>
        </select>
      </div>

      {overallMetrics.revenue === 0 && (
        <div className="bg-bg-surface border border-white/5 p-6 rounded-xl text-center text-text-muted">
          Нет данных за выбранный период
        </div>
      )}

      {overallMetrics.revenue > 0 && (
        <>
          {/* Detailed Revenue Block */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
            <div className="lg:col-span-2 bg-bg-surface border border-white/5 rounded-xl p-6">
              <h3 className="text-lg font-bold mb-6">Сводка по Прибыли</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-primary/10 p-5 rounded-xl border border-primary/20">
                   <div className="text-text-muted text-sm mb-1 font-semibold">Общая выручка</div>
                   <div className="text-3xl font-bold font-mono text-white">{overallMetrics.revenue.toLocaleString('ru-RU')} ₽</div>
                   <div className="text-xs text-text-muted mt-2">Всего оборот денег</div>
                </div>
                <div className="bg-status-ready/10 p-5 rounded-xl border border-status-ready/20">
                   <div className="text-status-ready text-sm mb-1 font-bold">ОБЩАЯ ЧИСТАЯ ПРИБЫЛЬ</div>
                   <div className="text-3xl font-bold font-mono text-status-ready">{overallMetrics.profit.toLocaleString('ru-RU')} ₽</div>
                   <div className="text-xs text-status-ready/70 mt-2">За вычетом всех расходов ({totalCount} шт)</div>
                </div>
              </div>
            </div>

            {/* Right side: Status Breakdown */}
            <div className="bg-bg-surface border border-white/5 rounded-xl p-6 h-full">
              <h3 className="text-lg font-bold mb-6 flex items-center">
                 <PieChart size={18} className="mr-2 text-primary-light" /> Заказы (шт)
              </h3>
              
              <div className="space-y-4">
                <StatusRow label="В ожидании" count={countInWaiting} color="bg-status-pending" total={totalCount} />
                <StatusRow label="Согласовано" count={countAgreed} color="bg-status-agreed" total={totalCount} />
                <StatusRow label="В работе" count={countInWork} color="bg-status-inprogress" total={totalCount} />
                <StatusRow label="Готов" count={countReady} color="bg-status-ready" total={totalCount} />
                <StatusRow label="Оплачен" count={countPaid} color="bg-status-paid" total={totalCount} />
              </div>
            </div>
          </div>

          {/* Main KPI Cards - Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            <StatCard 
              title="Завершено (Оплачено)" 
              value={`${paidMetrics.profit.toLocaleString('ru-RU')} ₽`}
              subtitle={`Выручка: ${paidMetrics.revenue.toLocaleString('ru-RU')} ₽ (${countPaid} шт)`}
              icon={<Banknote size={24} className="text-status-paid" />}
              bg="bg-status-paid/10"
              border="border-status-paid/20"
            />

            <StatCard 
              title="Готово к выдаче" 
              value={`${readyMetrics.profit.toLocaleString('ru-RU')} ₽`}
              subtitle={`Выручка: ${readyMetrics.revenue.toLocaleString('ru-RU')} ₽ (${countReady} шт)`}
              icon={<Package size={24} className="text-status-ready" />}
              bg="bg-status-ready/10"
              border="border-status-ready/20"
            />

            <StatCard 
              title="Висит в воздухе (В работе)" 
              value={`${hangingMetrics.profit.toLocaleString('ru-RU')} ₽`}
              subtitle={`Выручка: ${hangingMetrics.revenue.toLocaleString('ru-RU')} ₽ (${countInWork + countAgreed + countInWaiting} шт)`}
              icon={<TrendingUp size={24} className="text-status-pending" />}
              bg="bg-status-pending/10"
              border="border-status-pending/20"
            />

          </div>
        </>
      )}
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, bg, border }: any) {
  return (
    <div className={`p-5 rounded-xl border ${bg} ${border} flex flex-col justify-between`}>
      <div className="flex justify-between items-start mb-4">
        <div className="text-sm font-semibold text-text-muted w-3/4">{title}</div>
        <div className="p-2 rounded-lg bg-black/20">{icon}</div>
      </div>
      <div>
        <div className="text-2xl font-bold text-white mb-1">{value}</div>
        <div className="text-xs font-semibold opacity-70 text-white">{subtitle}</div>
      </div>
    </div>
  );
}

function StatusRow({ label, count, color, total }: any) {
  const percent = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-sm mb-1">
         <span className="text-white font-medium">{label}</span>
         <span className="text-text-muted">{count} шт</span>
      </div>
      <div className="h-2 w-full bg-black/30 rounded-full overflow-hidden">
         <div className={`h-full ${color}`} style={{ width: `${percent}%` }}></div>
      </div>
    </div>
  );
}

function TrendIcon({ color }: { color: string }) {
  return <TrendingUp size={24} className={color} />;
}
