export interface Address {
  id?: number;
  type: 'billing' | 'shipping';
  first_name: string;
  last_name: string;
  company?: string;
  address_line_1: string;
  address_line_2?: string;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

import { Product } from './product.model';

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  quantity: number;
  price: number;
  size?: string;
  color?: string;
  product: Product;
  product_snapshot: any;
  total: number;
}

export interface Order {
  id: number;
  order_number: string;
  user_id: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  subtotal: number;
  tax_amount: number;
  shipping_amount: number;
  total_amount: number;
  currency: string;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  payment_method?: string;
  // API may return billing/shipping address as objects or inline fields
  billing_address?: Address | null;
  shipping_address?: Address | null;
  // fallback inline fields sometimes present in API responses
  billing_first_name?: string;
  billing_last_name?: string;
  billing_company?: string;
  // user relation (optional) when returned by admin endpoints
  user?: { id?: number; name?: string; email?: string };
  notes?: string;
  items: OrderItem[];
  created_at: string;
  updated_at: string;
  shipped_at?: string;
  delivered_at?: string;
}

export interface CreateOrderRequest {
  billing_address: Address;
  shipping_address: Address;
  payment_method: string;
  notes?: string;
}