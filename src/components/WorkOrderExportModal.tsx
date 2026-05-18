import React, { useState } from 'react';
import { X, Download, FileSpreadsheet } from 'lucide-react';
import { WorkOrder } from '../types';
import { format } from 'date-fns';

interface WorkOrderExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  workOrders: WorkOrder[];
}

export default function WorkOrderExportModal({ isOpen, onClose, workOrders }: WorkOrderExportModalProps) {
  const [includeArchived, setIncludeArchived] = useState(false);

  if (!isOpen) return null;

  const handleExport = () => {
    const listToExport = includeArchived ? workOrders : workOrders.filter(wo => wo.is_active === 1);
    
    // Create CSV content (Excel reads CSV with BOM well or we can use basic CSV)
    const headers = [
       "ID наряда", "Номер заказа", "ФИО умершего", "Дата", 
       "Сумма (₽)", "Готов", "Оплачен", "Статус Активности"
    ];
    
    const rows = listToExport.map(wo => {
       return [
          wo.work_order_number || 'б/н',
          wo.order_number || '',
          wo.deceased_name || '',
          wo.entry_date ? format(new Date(wo.entry_date), 'dd.MM.yyyy') : '',
          wo.amount || 0,
          wo.is_ready ? 'Да' : 'Нет',
          wo.is_paid ? 'Да' : 'Нет',
          wo.is_active ? 'Активен' : 'Удален'
       ].map(value => `"${String(value).replace(/"/g, '""')}"`).join(';');
    });

    const csvContent = '\uFEFF' + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Наряды_выгрузка_${format(new Date(), 'yyyy-MM-dd')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-bg-surface border border-white/10 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-5 border-b border-white/5 flex justify-between items-center bg-transparent">
          <h2 className="text-xl font-bold text-white flex items-center">
            <FileSpreadsheet size={20} className="mr-2 text-primary" />
            Выгрузка нарядов
          </h2>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-white bg-black/20 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-sm text-text-muted">
            Выгрузить список нарядов в формате CSV, который можно открыть в Microsoft Excel.
          </p>
          <label className="flex items-center gap-3 cursor-pointer p-3 bg-black/20 rounded-lg border border-white/5">
             <input 
               type="checkbox" 
               checked={includeArchived} 
               onChange={(e) => setIncludeArchived(e.target.checked)} 
               className="w-5 h-5 rounded border-white/20 bg-black/50 text-primary focus:ring-primary/50" 
             />
             <span className="font-semibold text-white">Включить удаленные (архив)</span>
          </label>
        </div>
        <div className="p-4 border-t border-white/5 bg-transparent flex justify-end gap-3">
          <button type="button" onClick={onClose} className="px-4 py-2 text-text-muted hover:text-white font-semibold transition-colors">
            Отмена
          </button>
          <button 
            type="button" 
            onClick={handleExport}
            className="bg-primary hover:bg-primary-light text-white px-5 py-2 rounded-lg font-bold shadow-lg shadow-primary/20 flex items-center transition-all"
          >
            <Download size={16} className="mr-2" /> Скачать
          </button>
        </div>
      </div>
    </div>
  );
}
