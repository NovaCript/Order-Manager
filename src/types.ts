export type OrderStatus = 'В ожидании' | 'Согласовано' | 'В работе' | 'Готов' | 'Оплачен';

export interface WorkOrder {
  id: number;
  order_number: string;
  work_order_number: string;
  deceased_name: string;
  entry_date: string;
  amount: number;
  is_ready: number;
  is_paid: number;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface WorkOrderPhoto {
  id: number;
  work_order_id: number;
  type: 'BEFORE' | 'AFTER' | 'DOCUMENT';
  filename: string;
  filepath: string;
  created_at: string;
}

export interface WorkOrderDetail extends WorkOrder {
  photos: WorkOrderPhoto[];
}

export const STATUSES: OrderStatus[] = ['В ожидании', 'Согласовано', 'В работе', 'Готов', 'Оплачен'];

export interface OrderItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  cost: number;
  is_completed: boolean;
}

export interface Order {
  id: number;
  customer_name: string;
  phone: string;
  deceased_name: string;
  location_name: string;
  coordinates: string;
  monument_name: string;
  monument_price: number;
  monument_installation_price: number;
  tile_quantity: number;
  tile_price: number;
  foundation_info: string;
  foundation_area: number;
  foundation_price: number;
  delivery_info: string;
  delivery_price: number;
  advance_payment: number;
  production_cost: number;
  other_costs: number;
  status: OrderStatus;
  is_active: number;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface Comment {
  id: number;
  order_id: number;
  text: string;
  created_at: string;
}

export interface Photo {
  id: number;
  order_id: number;
  type: 'BEFORE' | 'AFTER' | 'DOCUMENT';
  filename: string;
  filepath: string; // the backend returns relative path
  created_at: string;
}

export interface OrderDetail extends Order {
  comments: Comment[];
  photos: Photo[];
}
