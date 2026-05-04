import React, { useState, useEffect } from 'react';
import { fetchOrders } from './api';
import { Order } from './types';
import OrderList from './components/OrderList';
import OrderModal from './components/OrderModal';
import { PlusCircle, Archive, LayoutList, Menu, X, BarChart3, Download } from 'lucide-react';
import { cn } from './lib/utils';
import Analytics from './components/Analytics';
import ExportModal from './components/ExportModal';

export default function App() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  
  // Navigation
  const [currentView, setCurrentView] = useState<'active' | 'archive' | 'stats'>('active');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const data = await fetchOrders();
      setOrders(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenNew = () => {
    setSelectedOrderId(null);
    setModalOpen(true);
    setMobileMenuOpen(false);
  };

  const handleOpenOrder = (id: number) => {
    setSelectedOrderId(id);
    setModalOpen(true);
  };

  const activeOrders = orders.filter(o => o.is_active === 1);
  const archivedOrders = orders.filter(o => o.is_active === 0);

  const displayedOrders = currentView === 'active' ? activeOrders : archivedOrders;

  const NavContent = () => (
    <div className="flex flex-col gap-2 h-full">
      <button 
        onClick={handleOpenNew}
        className="bg-primary hover:bg-primary-light text-white px-4 py-3 rounded-xl font-bold transition-all shadow-lg shadow-primary/20 flex items-center justify-center mb-6 hover:scale-105 active:scale-95"
      >
        <PlusCircle size={20} className="mr-2" />
        Новый заказ
      </button>

      <div className="flex flex-col gap-1 flex-1">
        <NavButton 
          icon={<LayoutList size={20} />} 
          label="Все активные" 
          count={activeOrders.length}
          active={currentView === 'active'}
          onClick={() => { setCurrentView('active'); setMobileMenuOpen(false); }}
        />
        <NavButton 
          icon={<Archive size={20} />} 
          label="Архив (Удаленные)" 
          count={archivedOrders.length}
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
        <div className="my-2 border-t border-white/5"></div>
        <NavButton 
          icon={<Download size={20} />} 
          label="Выгрузка (Офлайн)" 
          count={0}
          active={false}
          onClick={() => { setExportModalOpen(true); setMobileMenuOpen(false); }}
        />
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
            <Analytics orders={orders} />
          ) : (
            <>
              <div className="max-w-5xl mx-auto mb-6 flex items-center justify-between">
                <h2 className="text-2xl font-bold text-white relative pl-4">
                  <span className="absolute left-0 top-1 bottom-1 w-1 bg-primary rounded-full"></span>
                  {currentView === 'active' ? 'Активные заказы' : 'Архив заказов'}
                </h2>
                <span className="bg-black/30 text-text-muted px-3 py-1 rounded-full text-sm font-semibold border border-white/5">
                  Всего: {displayedOrders.length}
                </span>
              </div>

              <OrderList 
                orders={displayedOrders} 
                onOrderClick={handleOpenOrder} 
              />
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
      
      <ExportModal 
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        orders={orders}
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
