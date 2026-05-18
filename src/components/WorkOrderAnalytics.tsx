import React from 'react';
import { WorkOrder } from '../types';
import { TrendIcon } from './Analytics'; // We might need to copy/export it or just create a local icon
import { TrendingUp, Banknote, Package, CheckCircle, Clock } from 'lucide-react';
import { cn } from '../lib/utils';

interface WorkOrderAnalyticsProps {
  workOrders: WorkOrder[];
}

export default function WorkOrderAnalytics({ workOrders }: WorkOrderAnalyticsProps) {
  const activeOrders = workOrders.filter(wo => wo.is_active === 1);
  const totalCount = activeOrders.length;
  
  const readyOrders = activeOrders.filter(wo => wo.is_ready);
  const paidOrders = activeOrders.filter(wo => wo.is_paid);
  const unpaidReadyOrders = activeOrders.filter(wo => wo.is_ready && !wo.is_paid);

  const totalAmount = activeOrders.reduce((acc, wo) => acc + (Number(wo.amount) || 0), 0);
  const paidAmount = paidOrders.reduce((acc, wo) => acc + (Number(wo.amount) || 0), 0);
  const unpaidAmount = activeOrders.reduce((acc, wo) => acc + (!wo.is_paid ? (Number(wo.amount) || 0) : 0), 0);
  
  const completedAmount = readyOrders.reduce((acc, wo) => acc + (Number(wo.amount) || 0), 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-white relative pl-4">
          <span className="absolute left-0 top-1 bottom-1 w-1 bg-secondary-light rounded-full"></span>
          Бухгалтерия по нарядам
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Сумма всех нарядов" 
          value={`${totalAmount.toLocaleString('ru-RU')} ₽`}
          subtitle={`Всего активных: ${totalCount} шт`}
          icon={<Banknote size={24} className="text-white" />}
          bg="bg-white/10"
          border="border-white/20"
        />

        <StatCard 
          title="Выполнено работ (Сумма)" 
          value={`${completedAmount.toLocaleString('ru-RU')} ₽`}
          subtitle={`Готовых нарядов: ${readyOrders.length} шт`}
          icon={<CheckCircle size={24} className="text-status-ready" />}
          bg="bg-status-ready/10"
          border="border-status-ready/20"
        />

        <StatCard 
          title="Оплачено" 
          value={`${paidAmount.toLocaleString('ru-RU')} ₽`}
          subtitle={`Оплаченных: ${paidOrders.length} шт`}
          icon={<Banknote size={24} className="text-status-paid" />}
          bg="bg-status-paid/10"
          border="border-status-paid/20"
        />

        <StatCard 
          title="К получению (Долг)" 
          value={`${unpaidAmount.toLocaleString('ru-RU')} ₽`}
          subtitle={`Неоплаченных: ${activeOrders.length - paidOrders.length} шт`}
          icon={<TrendingUp size={24} className="text-secondary-light" />}
          bg="bg-secondary-light/10"
          border="border-secondary-light/20"
        />
      </div>

      <div className="bg-bg-surface border border-white/5 rounded-xl p-6 mt-6">
        <h3 className="text-lg font-bold mb-4">Детализация невыплаченного</h3>
        <p className="text-sm text-text-muted mb-4">
          Сумма невыплаченных денег за <strong className="text-white">уже выполненную работу</strong> (наряды со статусом Готов, но не Оплачен):
        </p>
        <div className="text-3xl font-mono font-bold text-status-pending">
          {unpaidReadyOrders.reduce((acc, wo) => acc + (Number(wo.amount) || 0), 0).toLocaleString('ru-RU')} ₽
        </div>
        <div className="text-xs text-text-muted mt-2">Количество таких нарядов: {unpaidReadyOrders.length} шт</div>
      </div>
    </div>
  );
}

function StatCard({ title, value, subtitle, icon, bg, border }: any) {
  return (
    <div className={cn("p-5 rounded-xl border relative overflow-hidden flex flex-col", bg, border)}>
      <div className="flex justify-between items-start mb-4 relative z-10">
        <h3 className="text-sm font-semibold opacity-80">{title}</h3>
        <div className="p-2 bg-black/20 rounded-lg backdrop-blur-sm">
          {icon}
        </div>
      </div>
      <div className="relative z-10 flex-1 flex flex-col justify-end">
        <div className="text-2xl lg:text-3xl font-bold font-mono tracking-tight">{value}</div>
        <div className="text-xs mt-2 opacity-60 font-semibold">{subtitle}</div>
      </div>
    </div>
  );
}
