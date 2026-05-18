import React, { useState, useEffect } from 'react';
import { fetchOrders, fetchWorkOrders } from './api';
import { Order, WorkOrder } from './types';
import OrderList from './components/OrderList';
import OrderModal from './components/OrderModal';
import WorkOrderList from './components/WorkOrderList';
import WorkOrderModal from './components/WorkOrderModal';
import WorkOrderAnalytics from './components/WorkOrderAnalytics';
import WorkOrderExportModal from './components/WorkOrderExportModal';
import { PlusCircle, Archive, LayoutList, Menu, X, BarChart3, Download, Search } from 'lucide-react';
import { cn } from './lib/utils';
import Analytics from './components/Analytics';
import ExportModal from './components/ExportModal';

export default function App() {
  const [appMode, setAppMode] = useState<'orders' | 'work_orders'>('orders');

  const [orders, setOrders] = useState<Order[]>([]);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);

  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const [workOrderModalOpen, setWorkOrderModalOpen] = useState(false);
  const [selectedWorkOrderId, setSelectedWorkOrderId] = useState<number | null>(null);
  
  // Navigation
  const [currentView, setCurrentView] = useState<'active' | 'archive' | 'stats'>('active');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportWorkOrderModalOpen, setExportWorkOrderModalOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadOrders();
    loadWorkOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const data = await fetchOrders();
      setOrders(data);
    } catch (e) {
      console.error(e);
    }
  };

  const loadWorkOrders = async () => {
    try {
      const data = await fetchWorkOrders();
      setWorkOrders(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenNew = () => {
    if (appMode === 'orders') {
      setSelectedOrderId(null);
      setModalOpen(true);
    } else {
      setSelectedWorkOrderId(null);
      setWorkOrderModalOpen(true);
    }
    setMobileMenuOpen(false);
  };

  const handleOpenOrder = (id: number) => {
    if (appMode === 'orders') {
      setSelectedOrderId(id);
      setModalOpen(true);
    } else {
      setSelectedWorkOrderId(id);
      setWorkOrderModalOpen(true);
    }
  };

  const activeOrders = orders.filter(o => o.is_active === 1);
  const archivedOrders = orders.filter(o => o.is_active === 0);
  const displayedOrders = currentView === 'active' ? activeOrders : archivedOrders;

  const activeWorkOrders = workOrders.filter(wo => wo.is_active === 1);
  const archivedWorkOrders = workOrders.filter(wo => wo.is_active === 0);
  const displayedWorkOrders = currentView === 'active' ? activeWorkOrders : archivedWorkOrders;

  const getRecordCount = (view: 'active' | 'archive' | 'stats'): number => {
     if (view === 'stats') return 0;
     if (appMode === 'orders') {
        return view === 'active' ? activeOrders.length : archivedOrders.length;
     } else {
        return view === 'active' ? activeWorkOrders.length : archivedWorkOrders.length;
     }
  };

  const NavContent = () => (
    <div className="flex flex-col gap-2 h-full">
      <div className="bg-black/20 p-1 flex rounded-lg border border-white/5 mb-4">
        <button 
          onClick={() => setAppMode('orders')}
          className={cn(
            "flex-1 flex justify-center py-2 text-sm font-semibold rounded-md transition-all",
            appMode === 'orders' ? "bg-primary text-white shadow" : "text-text-muted hover:text-white"
          )}
        >
          Заказы
        </button>
        <button 
          onClick={() => setAppMode('work_orders')}
          className={cn(
            "flex-1 flex justify-center py-2 text-sm font-semibold rounded-md transition-all",
            appMode === 'work_orders' ? "bg-secondary-light text-bg-surface shadow" : "text-text-muted hover:text-white"
          )}
        >
          Наряды
        </button>
      </div>

      <button 
        onClick={handleOpenNew}
        className={cn(
           "text-white px-4 py-3 rounded-xl font-bold transition-all shadow-lg flex items-center justify-center mb-6 hover:scale-105 active:scale-95",
           appMode === 'orders' ? "bg-primary hover:bg-primary-light shadow-primary/20" : "bg-secondary-light hover:bg-white text-bg-surface shadow-secondary-light/20"
        )}
      >
        <PlusCircle size={20} className="mr-2" />
        {appMode === 'orders' ? 'Новый заказ' : 'Новый наряд'}
      </button>

      <div className="flex flex-col gap-1 flex-1">
        <NavButton 
          icon={<LayoutList size={20} />} 
          label="Все активные" 
          count={getRecordCount('active')}
          active={currentView === 'active'}
          onClick={() => { setCurrentView('active'); setMobileMenuOpen(false); }}
        />
        <NavButton 
          icon={<Archive size={20} />} 
          label="Архив (Удаленные)" 
          count={getRecordCount('archive')}
          active={currentView === 'archive'}
          onClick={() => { setCurrentView('archive'); setMobileMenuOpen(false); }}
        />
        <NavButton 
          icon={<BarChart3 size={20} />} 
          label="Статистика" 
          count={0}
          active={currentView === 'stats'}
          onClick={() => { setCurrentView('stats'); setMobileMenuOpen(false); }}
        />
        {appMode === 'orders' ? (
           <>
             <div className="my-2 border-t border-white/5"></div>
             <NavButton 
               icon={<Download size={20} />} 
               label="Выгрузка заказов (Офлайн)" 
               count={0}
               active={false}
               onClick={() => { setExportModalOpen(true); setMobileMenuOpen(false); }}
             />
           </>
        ) : (
           <>
             <div className="my-2 border-t border-white/5"></div>
             <NavButton 
               icon={<Download size={20} />} 
               label="Выгрузка нарядов (Офлайн)" 
               count={0}
               active={false}
               onClick={() => { setExportWorkOrderModalOpen(true); setMobileMenuOpen(false); }}
             />
           </>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-bg-base flex font-sans text-text-main h-screen overflow-hidden">
      
      {/* Desktop Sidebar */}
      <aside className="w-72 bg-bg-surface/60 backdrop-blur-3xl border-r border-white/5 flex-col hidden md:flex h-full p-6 z-10 shrink-0">
        <div className="mb-10">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-primary-light to-primary bg-clip-text text-transparent">
            Ритуал
          </h1>
          <p className="text-xs mt-1 text-text-muted uppercase tracking-widest font-semibold flex items-center">
            <span className="w-2 h-2 rounded-full bg-status-paid mr-2"></span> Учет заказов
          </p>
        </div>
        <NavContent />
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full bg-bg-base relative overflow-hidden">
        
        {/* Mobile Header */}
        <header className="md:hidden bg-bg-surface/60 backdrop-blur-xl border-b border-white/5 p-4 flex items-center justify-between sticky top-0 z-20">
          <h1 className="text-xl font-bold text-primary-light">Ритуал Учет</h1>
          <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-white bg-white/5 rounded-lg">
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </header>

        {/* Mobile Sidebar Overlay */}
        {mobileMenuOpen && (
          <div className="absolute inset-x-0 top-[73px] bottom-0 bg-bg-surface/95 backdrop-blur-3xl z-30 p-6 animate-in slide-in-from-top-2 md:hidden">
            <NavContent />
          </div>
        )}

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 scrollbar-thin scrollbar-thumb-white/10">
          
          {currentView === 'stats' ? (
            appMode === 'orders' ? <Analytics orders={orders} /> : <WorkOrderAnalytics workOrders={workOrders} />
          ) : (
            <>
              <div className="max-w-5xl mx-auto mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex justify-between items-center w-full md:w-auto">
                   <h2 className="text-2xl font-bold text-white relative pl-4">
                     <span className={cn("absolute left-0 top-1 bottom-1 w-1 rounded-full", appMode === 'orders' ? "bg-primary" : "bg-secondary-light")}></span>
                     {currentView === 'active' 
                        ? (appMode === 'orders' ? 'Активные заказы' : 'Активные наряды') 
                        : (appMode === 'orders' ? 'Архив заказов' : 'Архив нарядов')}
                   </h2>
                   <span className="bg-black/30 text-text-muted px-3 py-1 rounded-full text-sm font-semibold border border-white/5 md:ml-4">
                     Всего: {getRecordCount(currentView)}
                   </span>
                </div>

                {appMode === 'work_orders' && currentView === 'active' && (
                   <div className="relative w-full md:w-64 shrink-0">
                     <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                     <input 
                       type="text" 
                       placeholder="Поиск"
                       value={searchQuery}
                       onChange={e => setSearchQuery(e.target.value)}
                       className="w-full bg-black/20 border border-white/10 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-text-muted outline-none focus:border-secondary-light transition-colors"
                     />
                   </div>
                )}
              </div>

              {appMode === 'orders' ? (
                <OrderList 
                  orders={displayedOrders} 
                  onOrderClick={handleOpenOrder} 
                />
              ) : (
                <WorkOrderList 
                  workOrders={displayedWorkOrders} 
                  onOrderClick={handleOpenOrder} 
                  searchQuery={searchQuery}
                />
              )}
            </>
          )}
        </div>
      </main>

      <OrderModal 
        isOpen={modalOpen} 
        orderId={selectedOrderId} 
        onClose={() => setModalOpen(false)} 
        onSaved={loadOrders} 
      />
      
      <WorkOrderModal 
        isOpen={workOrderModalOpen}
        workOrderId={selectedWorkOrderId}
        onClose={() => setWorkOrderModalOpen(false)}
        onSaved={loadWorkOrders}
      />
      
      <ExportModal 
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        orders={orders}
      />

      <WorkOrderExportModal 
        isOpen={exportWorkOrderModalOpen}
        onClose={() => setExportWorkOrderModalOpen(false)}
        workOrders={workOrders}
      />
    </div>
  );
}

function NavButton({ icon, label, count, active, onClick }: { icon: React.ReactNode, label: string, count: number, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex items-center justify-between p-3 rounded-lg transition-all w-full text-left",
        active 
          ? "bg-primary/10 text-primary border border-primary/20" 
          : "text-text-muted hover:bg-white/5 hover:text-white"
      )}
    >
      <div className="flex items-center font-semibold">
        <span className={cn("mr-3", active ? "text-primary" : "text-text-muted")}>{icon}</span>
        {label}
      </div>
      {count > 0 ? (
        <span className={cn(
          "text-xs font-bold px-2 py-0.5 rounded-full",
          active ? "bg-primary/20 text-primary" : "bg-black/20 text-text-muted"
        )}>
          {count}
        </span>
      ) : <div />}
    </button>
  );
}
