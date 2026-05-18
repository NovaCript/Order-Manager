import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { WorkOrder, WorkOrderDetail } from '../types';
import { createWorkOrder, updateWorkOrder, fetchWorkOrderDetails, uploadWorkOrderPhoto, deleteWorkOrderPhoto, deleteWorkOrder } from '../api';
import { X, Save, Trash2, Camera, Image as ImageIcon, Info } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

interface WorkOrderModalProps {
  isOpen: boolean;
  workOrderId: number | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function WorkOrderModal({ isOpen, workOrderId, onClose, onSaved }: WorkOrderModalProps) {
  const [activeTab, setActiveTab] = useState<'info' | 'photos'>('info');
  const [details, setDetails] = useState<WorkOrderDetail | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const { register, handleSubmit, reset, watch } = useForm<Partial<WorkOrder>>({
    defaultValues: { is_ready: 0, is_paid: 0, amount: 0 }
  });

  const isReady = watch('is_ready');
  const isPaid = watch('is_paid');

  useEffect(() => {
    if (isOpen) {
      if (workOrderId) {
        loadData(workOrderId);
      } else {
        setDetails(null);
        reset({ 
          entry_date: format(new Date(), 'yyyy-MM-dd'),
          is_ready: 0,
          is_paid: 0,
          amount: 0
        });
        setActiveTab('info');
      }
    }
  }, [isOpen, workOrderId]);

  const loadData = async (id: number) => {
    try {
      const data = await fetchWorkOrderDetails(id);
      setDetails(data);
      reset({
        ...data,
        entry_date: data.entry_date ? format(new Date(data.entry_date), 'yyyy-MM-dd') : ''
      });
    } catch (e) {
      console.error(e);
      alert("Ошибка при загрузке наряда");
    }
  };

  const onSubmit = async (data: Partial<WorkOrder>) => {
    setIsSaving(true);
    try {
      const payload = {
         ...data,
         is_ready: Number(data.is_ready) ? 1 : 0,
         is_paid: Number(data.is_paid) ? 1 : 0
      };

      if (workOrderId) {
        await updateWorkOrder(workOrderId, payload);
      } else {
        await createWorkOrder(payload);
      }
      onSaved();
      onClose();
    } catch (e) {
      console.error(e);
      alert("Ошибка при сохранении");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!workOrderId) return;
    if (!confirm("Вы уверены, что хотите удалить наряд?")) return;
    
    try {
      await deleteWorkOrder(workOrderId);
      onSaved();
      onClose();
    } catch (e) {
      console.error(e);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'BEFORE' | 'AFTER') => {
    if (!workOrderId) return alert("Сначала сохраните наряд");
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await uploadWorkOrderPhoto(workOrderId, file, type);
      loadData(workOrderId);
    } catch(err) {
      console.error(err);
      alert("Ошибка загрузки фото");
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    if (!confirm("Удалить фото?")) return;
    try {
      await deleteWorkOrderPhoto(photoId);
      if (workOrderId) loadData(workOrderId);
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  const isArchived = details?.is_active === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <div className="bg-bg-surface/50 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-white/5 flex justify-between items-center bg-transparent">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-white flex items-center">
              {workOrderId ? `Наряд #${details?.work_order_number || workOrderId}` : 'Новый наряд'}
            </h2>
            {isArchived && <span className="bg-red-500/20 text-red-500 text-xs px-2 py-1 rounded font-bold">УДАЛЕН</span>}
          </div>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-white bg-black/20 hover:bg-white/10 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {workOrderId && (
          <div className="flex px-5 pt-3 gap-6 border-b border-white/5 bg-transparent">
            <TabBtn active={activeTab === 'info'} onClick={() => setActiveTab('info')} icon={<Info size={16}/>} label="Информация" />
            <TabBtn active={activeTab === 'photos'} onClick={() => setActiveTab('photos')} icon={<ImageIcon size={16}/>} label="Фото" badge={details?.photos?.length} />
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5 scrollbar-thin scrollbar-thumb-white/10 space-y-6">
          
          {activeTab === 'info' && (
            <form id="work-order-form" onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Номер наряда" {...register('work_order_number')} placeholder="Например: 124-А" />
                <Input label="Номер заказа (если есть)" {...register('order_number')} placeholder="Привязка к заказу..." />
              </div>

              <Input label="ФИО умершего" {...register('deceased_name')} />
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Дата (внесения)" type="date" {...register('entry_date')} />
                <Input label="Сумма наряда (₽)" type="number" {...register('amount')} />
              </div>

              <div className="flex items-center gap-6 p-4 bg-black/20 rounded-xl border border-white/5">
                <label className="flex items-center cursor-pointer gap-3">
                   <input type="checkbox" {...register('is_ready')} className="w-6 h-6 rounded border-white/20 bg-black/50 text-status-ready focus:ring-status-ready/50" />
                   <span className="font-semibold text-white">Статус Готов</span>
                </label>
                <label className="flex items-center cursor-pointer gap-3">
                   <input type="checkbox" {...register('is_paid')} className="w-6 h-6 rounded border-white/20 bg-black/50 text-status-paid focus:ring-status-paid/50" />
                   <span className="font-semibold text-white">Статус Оплачен</span>
                </label>
              </div>

            </form>
          )}

          {activeTab === 'photos' && details && (
            <div className="space-y-6">
               <div className="bg-bg-surface/30 p-5 rounded-xl border border-white/10">
                  <h3 className="text-secondary-light font-bold mb-4">Фотографии Производства</h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* BEFORE */}
                    <div>
                      <h4 className="text-center font-bold text-text-muted mb-3 border-b border-white/10 pb-2">ФОТО ДО</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {details.photos.filter(p => p.type === 'BEFORE').map(photo => (
                          <div key={photo.id} className="relative aspect-square rounded-lg overflow-hidden group border border-white/10">
                            <img src={photo.filepath} alt="Before" className="w-full h-full object-cover" />
                            <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-between items-center">
                              <span className="text-[10px] text-white/50">{format(new Date(photo.created_at), 'dd.MM')}</span>
                              <button onClick={() => handleDeletePhoto(photo.id)} className="text-red-400 hover:text-red-300 p-1"><Trash2 size={14}/></button>
                            </div>
                          </div>
                        ))}
                        <label className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-white/10 hover:border-primary/50 text-white/50 hover:text-primary transition-all rounded-lg cursor-pointer bg-black/20 hover:bg-black/40">
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, 'BEFORE')} />
                          <Camera size={24} className="mb-2" />
                          <span className="text-xs font-semibold">Добавить ДО</span>
                        </label>
                      </div>
                    </div>

                    {/* AFTER */}
                    <div>
                      <h4 className="text-center font-bold text-text-muted mb-3 border-b border-white/10 pb-2">ФОТО ПОСЛЕ</h4>
                      <div className="grid grid-cols-2 gap-2">
                        {details.photos.filter(p => p.type === 'AFTER').map(photo => (
                          <div key={photo.id} className="relative aspect-square rounded-lg overflow-hidden group border border-white/10">
                            <img src={photo.filepath} alt="After" className="w-full h-full object-cover" />
                            <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-between items-center">
                              <span className="text-[10px] text-white/50">{format(new Date(photo.created_at), 'dd.MM')}</span>
                              <button onClick={() => handleDeletePhoto(photo.id)} className="text-red-400 hover:text-red-300 p-1"><Trash2 size={14}/></button>
                            </div>
                          </div>
                        ))}
                        <label className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-white/10 hover:border-status-ready/50 text-white/50 hover:text-status-ready transition-all rounded-lg cursor-pointer bg-black/20 hover:bg-black/40">
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, 'AFTER')} />
                          <Camera size={24} className="mb-2" />
                          <span className="text-xs font-semibold">Добавить ПОСЛЕ</span>
                        </label>
                      </div>
                    </div>
                  </div>
                  
                  {/* DOCUMENT */}
                  <div className="mt-8 pt-4 border-t border-white/10">
                      <h4 className="font-bold text-text-muted mb-3">ДОКУМЕНТЫ (Скан/Фото Наряда)</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {details.photos.filter(p => p.type === 'DOCUMENT').map(photo => (
                          <div key={photo.id} className="relative aspect-square rounded-lg overflow-hidden group border border-white/10">
                            <img src={photo.filepath} alt="Document" className="w-full h-full object-cover" />
                            <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex justify-between items-center">
                              <span className="text-[10px] text-white/50">{format(new Date(photo.created_at), 'dd.MM')}</span>
                              <button onClick={() => handleDeletePhoto(photo.id)} className="text-red-400 hover:text-red-300 p-1"><Trash2 size={14}/></button>
                            </div>
                          </div>
                        ))}
                        <label className="aspect-square flex flex-col items-center justify-center border-2 border-dashed border-white/10 hover:border-status-paid/50 text-white/50 hover:text-status-paid transition-all rounded-lg cursor-pointer bg-black/20 hover:bg-black/40">
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e, 'DOCUMENT')} />
                          <Camera size={24} className="mb-2" />
                          <span className="text-xs font-semibold text-center leading-tight">Добавить<br/>ДОКУМЕНТ</span>
                        </label>
                      </div>
                  </div>

               </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/5 bg-transparent flex justify-between items-center">
          <div>
            {workOrderId && !isArchived && (
               <button onClick={handleDelete} className="text-red-400 hover:bg-red-400/10 px-4 py-2 rounded-lg transition-colors flex items-center text-sm font-semibold">
                 <Trash2 size={16} className="mr-2" /> Удалить наряд
               </button>
            )}
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="px-5 py-2 text-text-muted hover:text-white font-semibold transition-colors">
              Отмена
            </button>
            {activeTab === 'info' && (!isArchived) && (
              <button 
                type="submit" 
                form="work-order-form"
                disabled={isSaving}
                className="bg-primary hover:bg-primary-light text-white px-6 py-2 rounded-lg font-bold shadow-lg shadow-primary/20 flex items-center transition-all disabled:opacity-50"
              >
                {isSaving ? 'Сохранение...' : <><Save size={18} className="mr-2" /> Сохранить</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Subcomponents

const Input = React.forwardRef<HTMLInputElement, any>(({ label, className, ...props }, ref) => (
  <div className={className}>
    <label className="block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wider">{label}</label>
    <input 
      ref={ref}
      {...props}
      className={cn(
        "w-full bg-bg-base border border-white/10 rounded-lg p-3 text-white outline-none focus:border-primary focus:ring-1 focus:ring-primary/50 transition-all text-sm",
        props.readOnly && "opacity-50 cursor-not-allowed",
        props.type === "number" && "font-mono font-bold"
      )}
    />
  </div>
));
Input.displayName = 'Input';

const TabBtn = ({ active, onClick, icon, label, badge }: any) => (
  <button 
    onClick={onClick}
    className={cn(
      "pb-3 text-sm font-bold flex items-center border-b-2 transition-colors relative",
      active ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-white"
    )}
  >
    <span className="mr-2">{icon}</span>
    {label}
    {badge > 0 && <span className="ml-2 bg-primary/20 text-primary text-[10px] px-1.5 py-0.5 rounded-full">{badge}</span>}
  </button>
);
