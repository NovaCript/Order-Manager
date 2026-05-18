import React, { useState, useMemo } from 'react';
import { WorkOrder } from '../types';
import { Calendar, Clock, CheckCircle, ArrowDownUp, Filter } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

interface WorkOrderListProps {
  workOrders: WorkOrder[];
  onOrderClick: (id: number) => void;
  searchQuery: string;
}

export default function WorkOrderList({ workOrders, onOrderClick, searchQuery }: WorkOrderListProps) {
  const [filterReady, setFilterReady] = useState<'all' | 'yes' | 'no'>('all');
  const [filterPaid, setFilterPaid] = useState<'all' | 'yes' | 'no'>('all');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc'); // desc = newest first

  const filteredAndSorted = useMemo(() => {
    let result = workOrders.filter(wo => {
      // 1. Search filter: includes order_number, work_order_number, and deceased_name
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchSearch = 
          (wo.work_order_number || '').toLowerCase().includes(q) ||
          (wo.order_number || '').toLowerCase().includes(q) ||
          (wo.deceased_name || '').toLowerCase().includes(q);
        if (!matchSearch) return false;
      }
      
      // 2. Ready filter
      if (filterReady === 'yes' && wo.is_ready !== 1) return false;
      if (filterReady === 'no' && wo.is_ready === 1) return false;

      // 3. Paid filter
      if (filterPaid === 'yes' && wo.is_paid !== 1) return false;
      if (filterPaid === 'no' && wo.is_paid === 1) return false;

      return true;
    });

    // 4. Sort
    result.sort((a, b) => {
       const dateA = a.entry_date ? new Date(a.entry_date).getTime() : 0;
       const dateB = b.entry_date ? new Date(b.entry_date).getTime() : 0;
       if (sortOrder === 'asc') return dateA - dateB;
       return dateB - dateA;
    });

    return result;
  }, [workOrders, searchQuery, filterReady, filterPaid, sortOrder]);

  return (
    <div className="flex flex-col gap-4 max-w-5xl mx-auto w-full pb-20 md:pb-6">
      
      {/* View Options Panel */}
      <div className="bg-bg-surface/50 p-4 rounded-xl border border-white/10 shadow-sm flex flex-col md:flex-row gap-4 items-start md:items-center justify-between mb-2">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
             <Filter size={16} className="text-text-muted" />
             <span className="text-sm font-semibold text-text-muted">Статус Реди:</span>
             <select 
               value={filterReady} 
               onChange={(e) => setFilterReady(e.target.value as any)}
               className="bg-black/20 text-white text-sm rounded border border-white/10 px-2 py-1 outline-none focus:border-secondary-light"
             >
               <option value="all">Все</option>
               <option value="yes">Только готовые</option>
               <option value="no">Только в процессе</option>
             </select>
          </div>
          <div className="flex items-center gap-2">
             <span className="text-sm font-semibold text-text-muted">Статус Оплаты:</span>
             <select 
               value={filterPaid} 
               onChange={(e) => setFilterPaid(e.target.value as any)}
               className="bg-black/20 text-white text-sm rounded border border-white/10 px-2 py-1 outline-none focus:border-secondary-light"
             >
               <option value="all">Все</option>
               <option value="yes">Оплачены</option>
               <option value="no">Ожидают оплаты</option>
             </select>
          </div>
        </div>
        <div className="flex items-center gap-2">
           <ArrowDownUp size={16} className="text-text-muted" />
           <span className="text-sm font-semibold text-text-muted">Сортировка:</span>
           <select 
             value={sortOrder} 
             onChange={(e) => setSortOrder(e.target.value as any)}
             className="bg-black/20 text-white text-sm rounded border border-white/10 px-2 py-1 outline-none focus:border-secondary-light"
           >
             <option value="desc">Сначала новые</option>
             <option value="asc">Сначала старые</option>
           </select>
        </div>
      </div>

      {filteredAndSorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-text-muted">
          <Clock size={48} className="mb-4 opacity-50" />
          <p>Список нарядов пуст или ничего не найдено</p>
        </div>
      ) : (
        filteredAndSorted.map((wo, index) => {
        return (
          <div 
            key={wo.id}
            onClick={() => onOrderClick(wo.id)}
            className="bg-bg-surface/80 backdrop-blur-md border border-white/5 rounded-xl shadow-md hover:border-primary/50 transition-all cursor-pointer overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300"
            style={{ animationDelay: `${index * 30}ms` }}
          >
            {/* Header Row */}
            <div className="p-4 md:px-6 border-b border-white/5 flex flex-wrap gap-4 items-center justify-between bg-white/5">
              <div className="flex items-center gap-3">
                <span className="text-secondary-light font-bold text-sm bg-secondary-light/10 px-2 py-1 rounded border border-secondary-light/20 shadow">
                  Наряд № {wo.work_order_number || 'б/н'}
                </span>
                {wo.order_number && (
                  <span className="text-text-muted text-xs border border-white/10 px-2 py-1 rounded">
                    Номер заказа: {wo.order_number}
                  </span>
                )}
                {!wo.is_active && (
                   <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                     УДАЛЕН
                   </span>
                )}
              </div>
              <div className="text-text-muted text-sm flex items-center">
                <Calendar size={14} className="mr-1.5" />
                {wo.entry_date ? format(new Date(wo.entry_date), 'dd.MM.yyyy') : 'Нет даты'}
              </div>
            </div>

            {/* Content Row */}
            <div className="p-4 md:px-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              
              {/* Deceased Info */}
              <div className="col-span-1 md:col-span-6 space-y-2">
                <div className="text-sm text-text-muted">ФИО умершего:</div>
                <div className="font-bold text-white text-lg line-clamp-2">
                  {wo.deceased_name || 'Не указано'}
                </div>
              </div>

              {/* Status / Checkboxes */}
              <div className="col-span-1 md:col-span-3 flex flex-col gap-2">
                 <div className={cn("px-3 py-1.5 rounded-md text-sm flex items-center justify-center font-bold border", wo.is_ready ? "bg-status-ready/10 text-status-ready border-status-ready/20" : "bg-black/30 text-text-muted border-white/5")}>
                    {wo.is_ready ? <CheckCircle size={14} className="mr-2" /> : <Clock size={14} className="mr-2 opacity-50" />} 
                    {wo.is_ready ? 'РАБОТА ГОТОВА' : 'В ПРОЦЕССЕ'}
                 </div>
                 <div className={cn("px-3 py-1.5 rounded-md text-sm flex items-center justify-center font-bold border", wo.is_paid ? "bg-status-paid/10 text-status-paid border-status-paid/20" : "bg-status-pending/20 text-status-pending border-status-pending/30")}>
                    {wo.is_paid ? 'ОПЛАЧЕН' : 'ОЖИДАЕТ ОПЛАТЫ'}
                 </div>
              </div>

              {/* Amount */}
              <div className="col-span-1 md:col-span-3 flex flex-col md:items-end justify-center bg-black/20 p-4 rounded-lg border border-white/5 h-full">
                <span className="text-sm text-text-muted mb-1">Сумма наряда:</span>
                <span className="font-mono text-2xl text-white font-bold">
                  {(Number(wo.amount) || 0).toLocaleString('ru-RU')} ₽
                </span>
              </div>

            </div>
          </div>
        );
      })
      )}
    </div>
  );
}
