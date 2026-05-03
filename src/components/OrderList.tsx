import React from 'react';
import { Order, OrderStatus } from '../types';
import { Phone, MapPin, User, Banknote, Calendar, MessageSquare, Image as ImageIcon, CheckCircle, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '../lib/utils';

interface OrderListProps {
  orders: Order[];
  onOrderClick: (id: number) => void;
}

export default function OrderList({ orders, onOrderClick }: OrderListProps) {
  if (orders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-text-muted">
        <Clock size={48} className="mb-4 opacity-50" />
        <p>Список заказов пуст</p>
      </div>
    );
  }

  const getStatusColor = (status: OrderStatus) => {
    switch (status) {
      case 'В ожидании': return 'bg-status-pending text-bg-base';
      case 'Согласовано': return 'bg-status-agreed text-bg-base';
      case 'В работе': return 'bg-status-inprogress text-white';
      case 'Готов': return 'bg-status-ready text-bg-base';
      case 'Оплачен': return 'bg-status-paid text-bg-base';
      default: return 'bg-gray-500 text-white';
    }
  };

  return (
    <div className="flex flex-col gap-4 max-w-5xl mx-auto w-full pb-20 md:pb-6">
      {orders.map((order, index) => {
        // Cost calc
        const legacyTotal = (order.monument_price || 0) + (order.monument_installation_price || 0) + 
                            ((order.tile_quantity || 0) * (order.tile_price || 0)) + 
                            ((order.foundation_area || 0) * (order.foundation_price || 0)) + 
                            (order.delivery_price || 0);
        const itemsTotal = (order.items || []).reduce((acc, it) => acc + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
        const total = legacyTotal + itemsTotal;
        const remaining = total - (order.advance_payment || 0);

        return (
          <div 
            key={order.id}
            onClick={() => onOrderClick(order.id)}
            className="bg-bg-surface/80 backdrop-blur-md border border-white/5 rounded-xl shadow-md hover:border-primary/50 transition-all cursor-pointer overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300"
            style={{ animationDelay: `${index * 50}ms` }}
          >
            {/* Header Row */}
            <div className="p-4 md:px-6 border-b border-white/5 flex flex-wrap gap-4 items-center justify-between bg-white/5">
              <div className="flex items-center gap-3">
                <span className="text-secondary-light font-mono text-sm">#{order.id.toString().padStart(4, '0')}</span>
                <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full", getStatusColor(order.status))}>
                  {order.status}
                </span>
                {!order.is_active && (
                  <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
                    УДЕЛЕН/АРХИВ
                  </span>
                )}
              </div>
              <div className="text-text-muted text-sm flex items-center">
                <Calendar size={14} className="mr-1.5" />
                {format(new Date(order.created_at), 'dd.MM.yyyy HH:mm')}
              </div>
            </div>

            {/* Content Row */}
            <div className="p-4 md:px-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              
              {/* Client Info */}
              <div className="col-span-1 md:col-span-4 space-y-2">
                <div className="font-bold text-white text-lg truncate">
                  {order.customer_name || 'Без имени'}
                </div>
                {order.phone && (
                  <div className="flex items-center text-sm text-text-muted">
                    <Phone size={14} className="mr-2 text-primary-light shrink-0" />
                    {order.phone}
                  </div>
                )}
                {order.deceased_name && (
                  <div className="flex items-center text-sm text-text-muted">
                    <User size={14} className="mr-2 text-primary-light shrink-0" />
                    {order.deceased_name}
                  </div>
                )}
              </div>

              {/* Items & Location Info */}
              <div className="col-span-1 md:col-span-4 space-y-3">
                {(order.location_name || order.coordinates) && (
                  <div className="flex items-start text-sm text-text-muted">
                    <MapPin size={14} className="mr-2 mt-0.5 text-primary-light shrink-0" />
                    <span className="line-clamp-2">{order.location_name} {order.coordinates}</span>
                  </div>
                )}
                
                {/* Visual Tags for items */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {order.monument_name && (
                    <span className="text-xs text-text-muted bg-black/30 px-2 py-1 flex items-center rounded-md border border-white/5">
                      Памятник: <span className="text-white ml-1 truncate max-w-[100px]">{order.monument_name}</span>
                    </span>
                  )}
                  {order.items?.map((item) => (
                    <span 
                      key={item.id} 
                      className={cn(
                        "text-xs px-2 py-1 flex items-center rounded-md border",
                        item.is_completed 
                          ? "bg-status-ready/10 text-status-ready border-status-ready/20" 
                          : "bg-black/30 text-text-muted border-white/5"
                      )}
                    >
                      {item.is_completed && <CheckCircle size={10} className="mr-1" />}
                      <span className="truncate max-w-[120px]">{item.name}</span>
                      {item.quantity > 1 && <span className="ml-1 opacity-50">x{item.quantity}</span>}
                    </span>
                  ))}
                </div>
              </div>

              {/* Financials */}
              <div className="col-span-1 md:col-span-4 flex flex-col md:items-end space-y-1 bg-black/20 p-3 rounded-lg border border-white/5">
                <div className="flex items-center justify-between w-full text-sm text-text-muted">
                   <span>Итого:</span>
                   <span className="font-mono text-white">{total.toLocaleString('ru-RU')} ₽</span>
                </div>
                <div className="flex items-center justify-between w-full text-sm text-text-muted">
                   <span>Аванс:</span>
                   <span className="font-mono text-white">{(order.advance_payment || 0).toLocaleString('ru-RU')} ₽</span>
                </div>
                <div className="flex items-center justify-between w-full font-bold pt-1 border-t border-white/10">
                   <span className="text-primary-light">Остаток:</span>
                   <span className="font-mono text-primary-light">{remaining.toLocaleString('ru-RU')} ₽</span>
                </div>
              </div>

            </div>
          </div>
        );
      })}
    </div>
  );
}
