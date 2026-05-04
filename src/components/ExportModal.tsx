import React, { useState } from 'react';
import { Order } from '../types';
import { X, MessageCircle, FileSpreadsheet, Copy, CheckCircle2 } from 'lucide-react';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
}

export default function ExportModal({ isOpen, onClose, orders }: ExportModalProps) {
  const [filter, setFilter] = useState<'active' | 'all'>('active');
  const [copiedText, setCopiedText] = useState(false);

  if (!isOpen) return null;

  const getFilteredOrders = () => {
    if (filter === 'active') {
      return orders.filter(o => o.is_active === 1 && o.status !== 'Готов' && o.status !== 'Оплачен');
    }
    return orders;
  };

  const calcOrderTotal = (o: Order) => {
    const legacyTotal = (Number(o.monument_price) || 0) + (Number(o.monument_installation_price) || 0) + 
                        ((Number(o.tile_quantity) || 0) * (Number(o.tile_price) || 0)) + 
                        ((Number(o.foundation_area) || 0) * (Number(o.foundation_price) || 0)) + 
                        (Number(o.delivery_price) || 0);
    const itemsTotal = (o.items || []).reduce((acc, it) => acc + ((Number(it.price) || 0) * (Number(it.quantity) || 1)), 0);
    return legacyTotal + itemsTotal;
  };

  const handleExportText = () => {
    const exportOrders = getFilteredOrders();
    const dateStr = new Date().toLocaleDateString('ru-RU');
    
    let text = `📋 СПИСОК ЗАКАЗОВ (${dateStr})\n\n`;

    const grouped = exportOrders.reduce((acc, o) => {
      if (!acc[o.status]) acc[o.status] = [];
      acc[o.status].push(o);
      return acc;
    }, {} as Record<string, Order[]>);

    const statuses = ['В ожидании', 'Согласовано', 'В работе', 'Готов', 'Оплачен'];

    for (const status of statuses) {
      if (!grouped[status] || grouped[status].length === 0) continue;
      
      text += `\n🔸 ${status.toUpperCase()} (${grouped[status].length})\n`;
      text += `➖➖➖➖➖➖➖➖\n`;

      grouped[status].forEach(o => {
        text += `👤 ${o.customer_name || 'Без имени'} `;
        if (o.phone) text += `(📞 ${o.phone})`;
        text += `\n`;

        if (o.deceased_name) text += `🪦 Усопший: ${o.deceased_name}\n`;
        if (o.location_name || o.coordinates) {
          text += `📍 ${(o.location_name || '')} ${(o.coordinates || '')}`.trim() + `\n`;
        }

        const itemsDesc = [];
        if (o.monument_name) itemsDesc.push(`Памятник: ${o.monument_name}`);
        if (o.items && o.items.length > 0) {
          o.items.forEach(it => {
             itemsDesc.push(`[${it.is_completed ? 'x' : ' '}] ${it.name} (x${it.quantity})`);
          });
        }
        
        if (itemsDesc.length > 0) {
          text += `📝 ЗАДАЧИ:\n`;
          itemsDesc.forEach(desc => text += `  ${desc}\n`);
        }

        const total = calcOrderTotal(o);
        const remaining = total - (Number(o.advance_payment) || 0);
        if (remaining > 0) {
          text += `💰 Остаток собрать: ${remaining.toLocaleString('ru-RU')} ₽\n`;
        }

        text += `\n`;
      });
    }

    navigator.clipboard.writeText(text).then(() => {
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 3000);
    });
  };

  const handleExportCSV = () => {
    const exportOrders = getFilteredOrders();
    const headers = ['ID', 'Статус', 'Заказчик', 'Телефон', 'Усопший', 'Координаты/Место', 'Остаток к оплате', 'Задачи'];
    
    let csv = headers.join(';') + '\n';
    
    exportOrders.forEach(o => {
      const total = calcOrderTotal(o);
      const remaining = total - (Number(o.advance_payment) || 0);

      const itemsDesc = [];
      if (o.monument_name) itemsDesc.push(`Памятник: ${o.monument_name}`);
      if (o.items) {
         o.items.forEach(it => itemsDesc.push(`${it.is_completed ? '[x]' : '[ ]'} ${it.name}`));
      }

      const row = [
        o.id,
        o.status,
        o.customer_name,
        o.phone,
        o.deceased_name,
        `${o.location_name || ''} ${o.coordinates || ''}`.trim(),
        remaining,
        itemsDesc.join(', ')
      ].map(field => `"${String(field || '').replace(/"/g, '""')}"`);
      
      csv += row.join(';') + '\n';
    });

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }); // BOM for Excel encoding
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `zakazy_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <div className="bg-bg-surface/90 backdrop-blur-3xl border border-white/10 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div className="p-5 border-b border-white/5 flex justify-between items-center bg-transparent">
          <h2 className="text-xl font-bold text-white flex items-center">
            Выгрузка заказов (Офлайн)
          </h2>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-white bg-black/20 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <div className="space-y-3">
            <label className="text-sm font-semibold text-text-muted block">Какие заказы выгрузить?</label>
            <div className="bg-black/20 p-1 flex rounded-lg border border-white/5">
              <button 
                onClick={() => setFilter('active')}
                className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${filter === 'active' ? 'bg-primary text-white shadow-md' : 'text-text-muted hover:text-white'}`}
              >
                Только в работе
              </button>
              <button 
                onClick={() => setFilter('all')}
                className={`flex-1 py-2 text-sm font-semibold rounded-md transition-all ${filter === 'all' ? 'bg-primary text-white shadow-md' : 'text-text-muted hover:text-white'}`}
              >
                Вообще все
              </button>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <button 
              onClick={handleExportText}
              className="w-full bg-[#2AABEE]/20 hover:bg-[#2AABEE]/30 border border-[#2AABEE]/30 text-white rounded-xl p-4 flex items-center transition-all group relative overflow-hidden"
            >
              <div className="bg-[#2AABEE] text-white p-3 rounded-lg mr-4 shrink-0 shadow-lg shadow-[#2AABEE]/30">
                <MessageCircle size={24} />
              </div>
              <div className="text-left flex-1 text-sm">
                <div className="font-bold text-base mb-0.5">Для Telegram (Текст)</div>
                <div className="text-white/60">Идеально для отправки в Избранное. Сохраняется в кэше мессенджера офлайн.</div>
              </div>
              
              {copiedText && (
                 <div className="absolute inset-0 bg-[#2AABEE] flex items-center justify-center animate-in fade-in zoom-in-95">
                    <CheckCircle2 size={24} className="mr-2" />
                    <span className="font-bold">Успешно скопировано!</span>
                 </div>
              )}
            </button>

            <button 
              onClick={handleExportCSV}
              className="w-full bg-[#107C41]/20 hover:bg-[#107C41]/30 border border-[#107C41]/30 text-white rounded-xl p-4 flex items-center transition-all group"
            >
              <div className="bg-[#107C41] text-white p-3 rounded-lg mr-4 shrink-0 shadow-lg shadow-[#107C41]/30">
                <FileSpreadsheet size={24} />
              </div>
              <div className="text-left flex-1 text-sm">
                <div className="font-bold text-base mb-0.5">Таблица (Excel / CSV)</div>
                <div className="text-white/60">Скачать файл для открытия в Excel. Удобно для учета.</div>
              </div>
            </button>
          </div>
        </div>

        <div className="p-4 bg-bg-base/50 text-xs text-text-muted text-center border-t border-white/5">
          На кладбище без связи рекомендуем скопировать текст в "Избранное" Telegram или заметки до выезда.
        </div>
      </div>
    </div>
  );
}
