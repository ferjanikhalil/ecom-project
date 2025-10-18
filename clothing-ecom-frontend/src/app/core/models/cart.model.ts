// src/app/core/models/cart.model.ts
import { Product } from './product.model';

export interface CartItem {
  id: number;
  user_id: number;
  product_id: number;
  quantity: number;
  size?: string;
  color?: string;
  selected_image?: string;
  product: Product;
  total: number;
  created_at: string;
  updated_at: string;
}

export interface CartResponse {
  items: CartItem[];
  total: number;
  count: number;
}

export interface AddToCartRequest {
  product_id: number;
  quantity: number;
  size?: string;
  color?: string;
  selected_image?: string;
}
