export type UserRole = 'buyer' | 'artisan' | 'admin';
export type LanguageCode = 'en' | 'hi' | 'kn' | 'te' | 'ta';

export interface User {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
  role: UserRole;
  language: LanguageCode;
  avatar_url?: string;
}

export interface Artisan {
  id: number;
  user_id: number | null;
  name: string;
  craft_specialty: string;
  state: string;
  district: string;
  village: string;
  bio: string;
  heritage_years: number;
  languages: string;
  avatar_url: string;
  studio_photo_url: string;
  approved: number;
  featured_week: number;
  payout_upi: string;
  total_earnings: number;
  pending_payout: number;
}

export interface Product {
  id: number;
  artisan_id: number;
  title: string;
  craft_form: string;
  state: string;
  district: string;
  price_inr: number;
  stock: number;
  dispatch_days: number;
  gi_tagged: number;
  gi_verified: number;
  gi_cert_number: string | null;
  materials: string;
  hours_to_craft: number;
  description: string;
  behind_craft_note: string;
  image_url: string;
  behind_craft_image_url: string;
  rating: number;
  reviews_count: number;
  featured: number;
  artisan_location?: string | null;
  size_weight?: string | null;
  discount_percent?: number;
  shipping_details?: string | null;
  images_json?: string | null;
  artisan_name?: string;
  artisan_village?: string;
  artisan_district?: string;
  artisan_state?: string;
  artisan_avatar?: string;
  artisan_bio?: string;
  heritage_years?: number;
  artisan_languages?: string;
  artisan_specialty?: string;
}

export interface Workshop {
  id: number;
  artisan_id: number;
  title: string;
  craft_form: string;
  mode: 'Online Live' | 'In-Person Studio';
  location: string;
  schedule_date: string;
  duration_hours: number;
  price_inr: number;
  seats_total: number;
  seats_booked: number;
  description: string;
  materials_included: string;
  image_url: string;
  artisan_name?: string;
  artisan_village?: string;
  artisan_state?: string;
  artisan_avatar?: string;
}

export interface OrderItem {
  product_id: number;
  artisan_id: number;
  title: string;
  price_inr: number;
  quantity: number;
  image_url: string;
}

export interface Order {
  id: number;
  order_code: string;
  buyer_name: string;
  buyer_phone: string;
  address_line: string;
  city: string;
  state: string;
  pin_code: string;
  payment_method: string;
  subtotal_inr: number;
  gst_inr: number;
  shipping_inr: number;
  total_inr: number;
  status: 'Confirmed' | 'Crafting' | 'Dispatched' | 'Delivered';
  items: OrderItem[];
  created_at: string;
}

export interface Story {
  id: number;
  title: string;
  subtitle: string;
  artisan_id: number | null;
  state: string;
  excerpt: string;
  content: string;
  cover_url: string;
  featured: number;
  artisan_name?: string;
  artisan_village?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
