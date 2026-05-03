import React, { useState, useEffect } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { Order, OrderDetail, STATUSES, OrderStatus } from '../types';
import { createOrder, updateOrder, fetchOrderDetails, addComment, uploadPhoto, deletePhoto, deleteOrder, restoreOrder } from '../api';
import { X, Save, Trash2, Camera, MessageSquare, Info, Image as ImageIcon, ArchiveRestore, PlusCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

interface OrderModalProps {
  orderId: number | null; // null for new
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export default function OrderModal({ orderId, isOpen, onClose, onSaved }: OrderModalProps) {
  const [activeTab, setActiveTab] = useState<'info'|'photos'|'comments'>('info');
  const [details, setDetails] = useState<OrderDetail | null>(null);
  const [commentText, setCommentText] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const { register, handleSubmit, reset, watch, setValue, control } = useForm<Partial<Order>>({
    defaultValues: { status: 'В ожидании', items: [] }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items"
  });

  const itemsArray = watch('items') || [];

  // Watch for auto-calc
  const monumentPrice = watch('monument_price') || 0;
  const installationPrice = watch('monument_installation_price') || 0;
  const tileQty = watch('tile_quantity') || 0;
  const tilePrice = watch('tile_price') || 0;
  const foundArea = watch('foundation_area') || 0;
  const foundPrice = watch('foundation_price') || 0;
  const delivery = watch('delivery_price') || 0;

  const legacyTotal = Number(monumentPrice) + Number(installationPrice) + 
                (Number(tileQty) * Number(tilePrice)) + 
                (Number(foundArea) * Number(foundPrice)) + 
                Number(delivery);

  const itemsTotal = itemsArray.reduce((acc, it) => acc + (Number(it.price || 0) * Number(it.quantity || 1)), 0);
  const itemsCostTotal = itemsArray.reduce((acc, it) => acc + (Number(it.cost || 0) * Number(it.quantity || 1)), 0);
  
  const total = legacyTotal + itemsTotal;
  
  const advance = watch('advance_payment') || 0;
  const prodCost = watch('production_cost') || 0;
  const otherCosts = watch('other_costs') || 0;

  const remaining = total - Number(advance);
  const netProfit = total - Number(prodCost) - Number(otherCosts) - itemsCostTotal;

  useEffect(() => {
    if (isOpen) {
      if (orderId) {
        loadDetails();
      } else {
        setDetails(null);
        reset({ status: 'В ожидании' });
        setActiveTab('info');
      }
    }
  }, [isOpen, orderId]);

  const loadDetails = async () => {
    try {
      const data = await fetchOrderDetails(orderId!);
      setDetails(data);
      reset(data);
    } catch (e) {
      console.error(e);
    }
  };

  const onSubmit = async (data: Partial<Order>) => {
    setIsSaving(true);
    try {
      if (orderId) {
        await updateOrder(orderId, data);
      } else {
        await createOrder(data);
      }
      onSaved();
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !orderId) return;
    try {
      await addComment(orderId, commentText);
      setCommentText('');
      loadDetails();
    } catch (e) {
      console.error(e);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    if (!e.target.files || e.target.files.length === 0 || !orderId) return;
    try {
      await uploadPhoto(orderId, e.target.files[0], type);
      loadDetails();
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePhoto = async (photoId: number) => {
    if (!confirm('Удалить фото?')) return;
    try {
      await deletePhoto(photoId);
      loadDetails();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteOrder = async () => {
    if (!orderId || !confirm('Переместить этот заказ в архив?')) return;
    try {
      await deleteOrder(orderId);
      onSaved();
      onClose();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRestoreOrder = async () => {
    if (!orderId || !confirm('Восстановить этот заказ из архива?')) return;
    try {
      await restoreOrder(orderId);
      onSaved();
      onClose();
    } catch (e) {
      console.error(e);
    }
  };

  if (!isOpen) return null;

  const isArchived = details?.is_active === 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md">
      <div className="bg-bg-surface/50 backdrop-blur-2xl border border-white/10 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-5 border-b border-white/5 flex justify-between items-center bg-transparent">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-white flex items-center">
              {orderId ? `Заказ #${orderId.toString().padStart(4, '0')}` : 'Новый заказ'}
            </h2>
            {isArchived && (
              <span className="bg-red-500/20 text-red-400 border border-red-500/30 px-3 py-1 rounded-full text-xs font-bold uppercase">
                В Архиве
              </span>
            )}
          </div>
          <button onClick={onClose} className="p-2 text-text-muted hover:text-white hover:bg-white/10 rounded-full transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        {orderId && (
          <div className="flex px-5 pt-3 gap-6 border-b border-white/5 bg-transparent">
            <TabBtn active={activeTab === 'info'} onClick={() => setActiveTab('info')} icon={<Info size={16}/>} label="Информация" />
            <TabBtn active={activeTab === 'photos'} onClick={() => setActiveTab('photos')} icon={<ImageIcon size={16}/>} label="Фото и Эскизы" badge={details?.photos?.length} />
            <TabBtn active={activeTab === 'comments'} onClick={() => setActiveTab('comments')} icon={<MessageSquare size={16}/>} label="Комментарии" badge={details?.comments?.length} />
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-white/10">
          
          {activeTab === 'info' && (
            <form id="order-form" onSubmit={handleSubmit(onSubmit)} className="space-y-8">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Section title="Клиент">
                  <Input label="Заказчик" {...register('customer_name')} />
                  <Input label="Телефон" {...register('phone')} />
                  <Input label="Умерший" {...register('deceased_name')} />
                </Section>

                <Section title="Местоположение">
                  <Input label="Название кладбища (напр. Улыбышево)" {...register('location_name')} />
                  <Input label="Координаты / Участок" {...register('coordinates')} />
                  <div className="mt-4">
                    <label className="block text-sm font-medium text-text-muted mb-1">Статус заказа</label>
                    <select {...register('status')} className="w-full bg-bg-surface border border-white/10 rounded-lg p-2.5 text-white outline-none focus:ring-2 focus:ring-primary focus:border-transparent">
                      {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </Section>
              </div>

              {/* Dynamic Items Array */}
              <Section title="Исполнение и товары" className="bg-bg-surface/50 border-primary/20">
                <div className="space-y-3">
                  <div className="hidden md:grid grid-cols-12 gap-4 text-xs font-bold text-text-muted px-4">
                    <div className="col-span-1 text-center">Готово</div>
                    <div className="col-span-4">Наименование</div>
                    <div className="col-span-2">Кол-во</div>
                    <div className="col-span-2">Цена (Продажа)</div>
                    <div className="col-span-2">Расход (Себест)</div>
                    <div className="col-span-1"></div>
                  </div>
                  
                  {fields.map((field, index) => (
                    <div key={field.id} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center bg-black/20 p-3 rounded-lg border border-white/5 relative">
                      <div className="col-span-1 flex justify-center">
                        <input 
                          type="checkbox" 
                          {...register(`items.${index}.is_completed` as const)}
                          className="w-5 h-5 rounded border-white/10 bg-black/50 text-status-ready focus:ring-status-ready/50" 
                        />
                      </div>
                      <div className="col-span-4 max-md:mt-2">
                        <input {...register(`items.${index}.name` as const)} placeholder="Название (Памятник, Ограда и т.д.)" className="w-full bg-bg-base border border-white/10 rounded-lg p-2 text-white outline-none focus:border-primary text-sm"/>
                      </div>
                      <div className="col-span-2">
                        <input type="number" {...register(`items.${index}.quantity` as const)} placeholder="Кол-во" min="1" className="w-full bg-bg-base border border-white/10 rounded-lg p-2 text-white outline-none focus:border-primary text-sm"/>
                      </div>
                      <div className="col-span-2">
                        <input type="number" {...register(`items.${index}.price` as const)} placeholder="Цена 1 шт." className="w-full bg-bg-base border border-white/10 rounded-lg p-2 text-white outline-none focus:border-primary text-sm"/>
                      </div>
                      <div className="col-span-2">
                        <input type="number" {...register(`items.${index}.cost` as const)} placeholder="Себестоимость" className="w-full bg-bg-base border border-white/10 rounded-lg p-2 text-white outline-none focus:border-primary text-sm"/>
                      </div>
                      <div className="col-span-1 flex justify-end md:justify-center max-md:absolute max-md:top-3 max-md:right-3">
                        <button type="button" onClick={() => remove(index)} className="p-1.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 rounded-md transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button 
                    type="button" 
                    onClick={() => append({ id: Math.random().toString(36).substr(2, 9), name: '', quantity: 1, price: 0, cost: 0, is_completed: false })}
                    className="w-full border border-dashed border-white/20 text-white/70 hover:text-white hover:border-primary/50 hover:bg-primary/5 rounded-lg p-3 py-4 transition-all flex items-center justify-center text-sm font-semibold mt-4"
                  >
                    <PlusCircle size={18} className="mr-2" /> Добавить новую деталь / товар
                  </button>
                </div>
              </Section>

              {/* Legacy Block */}
              {(details?.monument_name || details?.tile_quantity || details?.foundation_area || details?.delivery_price || details?.production_cost || details?.other_costs) ? (
                <Section title="Устаревшие поля (Для поддержки старых заказов)" className="opacity-50 hover:opacity-100 transition-opacity">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Input label="Название/Модель памятника" {...register('monument_name')} />
                    <Input label="Цена памятника" type="number" {...register('monument_price')} />
                    <Input label="Цена за установку" type="number" {...register('monument_installation_price')} />
                    <Input label="Количество плитки" type="number" {...register('tile_quantity')} />
                    <Input label="Цена плитки за штуку" type="number" {...register('tile_price')} />
                    <Input label="Количество фундамента м²" type="number" step="0.1" {...register('foundation_area')} />
                    <Input label="Цена фундамента за м²" type="number" {...register('foundation_price')} />
                    <Input label="Стоимость доставки" type="number" {...register('delivery_price')} />
                    <Input label="Себестоимость памятника" type="number" {...register('production_cost')} />
                    <Input label="Прочие расходы" type="number" {...register('other_costs')} />
                  </div>
                </Section>
              ) : null}

              <div className="flex justify-center mt-6">
                <Section title="Оплата" className="bg-primary-dark/10 border-primary-dark/30 w-full max-w-2xl">
                  <div className="flex flex-col h-full justify-center">
                     <Input label="Аванс" type="number" {...register('advance_payment')} className="mb-4" />
                     <div className="p-4 bg-black/30 rounded-lg border border-white/5 space-y-3">
                       <div className="flex justify-between text-sm text-text-muted">
                         <span>Итого продажа:</span>
                         <span className="font-mono text-white text-base">{total} ₽</span>
                       </div>
                       <div className="flex justify-between font-bold border-b border-white/10 pb-3 mb-3">
                         <span className="text-primary-light">Остаток получить:</span>
                         <span className="font-mono text-primary-light text-lg">{remaining} ₽</span>
                       </div>
                       <div className="flex justify-between font-bold text-status-ready">
                         <span>Прибыль (после расходов):</span>
                         <span className="font-mono text-lg">{netProfit} ₽</span>
                       </div>
                     </div>
                  </div>
                </Section>
              </div>
            </form>
          )}

          {activeTab === 'photos' && details && (
            <div className="space-y-6">
               <div className="flex gap-4">
                 <PhotoUploadBtn orderId={orderId} type="BEFORE" label="Загрузить До" onChange={handlePhotoUpload} />
                 <PhotoUploadBtn orderId={orderId} type="AFTER" label="Загрузить После" onChange={handlePhotoUpload} />
                 <PhotoUploadBtn orderId={orderId} type="DOCUMENT" label="Загрузить Документ/Эскиз" onChange={handlePhotoUpload} />
               </div>

               <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">
                 {details.photos.map(p => (
                   <div key={p.id} className="relative group rounded-xl overflow-hidden bg-bg-surface border border-white/10 aspect-square">
                     <img src={'http://localhost:3000' + p.filepath} alt={p.type} className="w-full h-full object-cover" />
                     <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                       <div className="text-xs font-bold text-white mb-1">{p.type === 'BEFORE' ? 'ДО' : p.type === 'AFTER' ? 'ПОСЛЕ' : 'ДОКУМЕНТ'}</div>
                       <button onClick={() => handleDeletePhoto(p.id)} className="text-red-400 hover:text-red-300 flex items-center text-xs">
                         <Trash2 size={12} className="mr-1"/> Удалить
                       </button>
                     </div>
                   </div>
                 ))}
                 {details.photos.length === 0 && <div className="col-span-full py-12 text-center text-text-muted">Нет загруженных фотографий</div>}
               </div>
            </div>
          )}

          {activeTab === 'comments' && details && (
            <div className="flex flex-col h-full space-y-4">
              <div className="flex-1 space-y-4 overflow-y-auto pb-4">
                {details.comments.map(c => (
                  <div key={c.id} className="bg-bg-surface p-4 rounded-xl border border-white/5 relative">
                    <p className="text-sm text-white whitespace-pre-wrap">{c.text}</p>
                    <span className="text-[10px] text-text-muted absolute top-2 right-3">{format(new Date(c.created_at), 'dd MMM yyyy, HH:mm')}</span>
                  </div>
                ))}
                {details.comments.length === 0 && <div className="py-8 text-center text-text-muted">Нет комментариев. Напишите первый!</div>}
              </div>
              <div className="flex gap-2">
                <textarea
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                  placeholder="Добавить комментарий..."
                  className="flex-1 bg-black/20 border border-white/10 rounded-lg p-3 text-white outline-none focus:ring-2 focus:ring-primary focus:border-transparent resize-none h-20"
                />
                <button onClick={handleAddComment} className="bg-secondary text-white px-4 rounded-lg hover:bg-secondary-light transition-colors flex items-center justify-center font-bold">
                  Отправить
                </button>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/5 bg-transparent flex justify-between items-center">
          <div>
            {orderId && !isArchived && (
              <button onClick={handleDeleteOrder} className="text-red-400 hover:bg-red-400/10 px-4 py-2 rounded-lg transition-colors flex items-center text-sm font-semibold">
                <Trash2 size={16} className="mr-2" /> В архив (Удалить)
              </button>
            )}
            {orderId && isArchived && (
              <button onClick={handleRestoreOrder} className="text-status-ready hover:bg-status-ready/10 px-4 py-2 rounded-lg transition-colors flex items-center text-sm font-semibold">
                <ArchiveRestore size={16} className="mr-2" /> Восстановить
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="px-5 py-2.5 rounded-lg text-text-muted font-semibold hover:bg-white/5 hover:text-white transition-colors">
              Отмена
            </button>
            {activeTab === 'info' && (
              <button form="order-form" disabled={isSaving || isArchived} className="bg-primary hover:bg-primary-light text-white px-6 py-2.5 rounded-lg font-bold transition-colors flex items-center shadow-lg shadow-primary/20 disabled:opacity-50">
                <Save size={18} className="mr-2" /> {isSaving ? 'Сохранение...' : 'Сохранить'}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

// Subcomponents
const TabBtn = ({ active, onClick, icon, label, badge }: any) => (
  <button onClick={onClick} className={cn(
    "flex items-center pb-3 px-2 border-b-2 transition-colors relative font-semibold text-sm",
    active ? "border-primary text-primary" : "border-transparent text-text-muted hover:text-white hover:border-white/20"
  )}>
    <span className="mr-2">{icon}</span> {label}
    {badge !== undefined && <span className="ml-2 bg-white/10 text-white text-[10px] px-1.5 py-0.5 rounded-full">{badge}</span>}
  </button>
);

const Section = ({ title, children, className }: any) => (
  <div className={cn("p-5 rounded-xl border border-white/10 bg-bg-surface/30 backdrop-blur-md", className)}>
    <h3 className="text-secondary-light font-bold mb-4 flex items-center text-sm uppercase tracking-wider">{title}</h3>
    <div className="space-y-4">{children}</div>
  </div>
);

const Input = React.forwardRef(({ label, type = 'text', className, ...props }: any, ref) => (
  <div className={className}>
    <label className="block text-sm font-medium text-text-muted mb-1">{label}</label>
    <input 
      type={type} 
      ref={ref} 
      {...props} 
      className="w-full bg-black/20 border border-white/10 rounded-lg p-2.5 text-white outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
    />
  </div>
));

const PhotoUploadBtn = ({ orderId, type, label, onChange }: any) => (
  <label className="flex-1 border border-dashed border-white/20 bg-bg-surface hover:bg-white/5 hover:border-primary cursor-pointer transition-all rounded-xl p-4 flex flex-col items-center justify-center text-center group">
    <Camera size={24} className="text-text-muted mb-2 group-hover:text-primary transition-colors" />
    <span className="text-sm font-semibold text-white">{label}</span>
    <input type="file" className="hidden" accept="image/*" onChange={(e) => onChange(e, type)} />
  </label>
);
