export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'customer' | 'admin';
  created_at?: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  parent_id?: string | null;
  image_url?: string | null;
  is_active: boolean;
  sort_order: number;
  children?: Category[];
}

export interface ProductImage {
  id: string;
  url: string;
  alt?: string | null;
  is_primary: boolean;
  sort_order: number;
}

export interface Product {
  id: string;
  category_id?: string | null;
  category_name?: string | null;
  category_slug?: string | null;
  name: string;
  slug: string;
  description?: string | null;
  sku?: string | null;
  price: string | number;
  compare_at_price?: string | number | null;
  currency: string;
  stock: number;
  is_active: boolean;
  is_featured: boolean;
  sort_order?: number;
  rating_avg: string | number;
  rating_count: number;
  attributes: Record<string, unknown>;
  images: ProductImage[];
  primary_image?: string | null;
  reviews?: Review[];
}

export interface Review {
  id: string;
  rating: number;
  title?: string | null;
  body?: string | null;
  user_name: string;
  created_at: string;
}

export interface CartItem {
  id: string;
  product_id: string;
  name: string;
  slug: string;
  quantity: number;
  unit_price: string | number;
  line_total: number;
  image?: string | null;
  stock: number;
}

export interface Cart {
  id: string;
  items: CartItem[];
  summary: { itemCount: number; subtotal: number; currency: string };
}

export interface WishlistItem {
  id: string;
  product_id: string;
  name: string;
  slug: string;
  price: string | number;
  compare_at_price?: string | number | null;
  stock: number;
  rating_avg: string | number;
  image?: string | null;
}

export interface Address {
  id: string;
  label: string;
  recipient?: string | null;
  phone?: string | null;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postal_code: string;
  country: string;
  is_default: boolean;
}

export interface OrderItem {
  id: string;
  product_id?: string | null;
  product_name: string;
  sku?: string | null;
  unit_price: string | number;
  quantity: number;
  line_total: string | number;
  image_url?: string | null;
}

export interface Order {
  id: string;
  order_number: string;
  status: string;
  subtotal: string | number;
  discount?: string | number;
  shipping_fee: string | number;
  tax: string | number;
  total: string | number;
  currency: string;
  shipping_address?: Record<string, string>;
  notes?: string | null;
  created_at: string;
  placed_at?: string | null;
  payment_method?: string;
  items?: OrderItem[];
  payment?: { status: string; provider?: string } | null;
}

export interface MediaItem {
  id: string;
  filename: string;
  original_name?: string | null;
  url: string;
  mime_type?: string | null;
  size: number;
  created_at: string;
}

export interface ImageUrl {
  id: string;
  title?: string | null;
  url: string;
  is_active: boolean;
  media_id?: string | null;
  sort_order: number;
  created_at: string;
  updated_at?: string;
}

export interface Paginated<T> {
  items: T[];
  meta: { total: number; page: number; limit: number; totalPages?: number };
}

export interface Page {
  id: string;
  slug: string;
  title: string;
  content: string;
  meta_title?: string | null;
  meta_description?: string | null;
  is_published: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type ContactStatus = 'new' | 'read' | 'archived';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject?: string | null;
  message: string;
  status: ContactStatus;
  ip?: string | null;
  created_at: string;
  updated_at: string;
}
