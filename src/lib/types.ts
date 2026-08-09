export type ProductStatus = 'draft' | 'published' | 'archived';
export type OrderStatus =
  | 'pending' | 'confirmed' | 'processing' | 'packed' | 'shipped'
  | 'out_for_delivery' | 'delivered' | 'cancelled' | 'returned' | 'refunded';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded' | 'cod_pending' | 'cod_collected';
export type PaymentMethod = 'razorpay' | 'stripe' | 'upi' | 'card' | 'netbanking' | 'wallet' | 'cod';
export type CategoryKind = 'watch' | 'perfume' | 'attar' | 'eyewear' | 'accessory' | 'generic';
export type AttributeType = 'text' | 'number' | 'select' | 'multiselect' | 'boolean' | 'richtext';

export interface Category {
  id: string; parent_id: string | null; name: string; slug: string;
  description: string | null; kind: CategoryKind; image_url: string | null;
  banner_url: string | null; tagline: string | null; sort_order: number;
  is_active: boolean; show_in_nav: boolean;
  seo_title: string | null; seo_description: string | null;
  children?: Category[];
}

export interface CategoryAttribute {
  id: string; category_id: string; key: string; label: string;
  type: AttributeType; options: string[]; unit: string | null;
  group_name: string; is_filterable: boolean; is_required: boolean;
  show_on_card: boolean; sort_order: number;
}

export interface ProductImage {
  id: string; product_id: string; url: string; alt: string | null;
  caption: string | null; sort_order: number; is_primary: boolean;
}

export interface ProductVariant {
  id: string; product_id: string; name: string; option_type: string;
  option_value: string; sku: string | null; price: number | null;
  mrp: number | null; sale_price: number | null; image_url: string | null;
  sort_order: number; is_active: boolean;
  inventory?: InventoryRow[] | InventoryRow | null;
}

export interface InventoryRow {
  id: string; product_id: string; variant_id: string | null;
  stock: number; reserved: number; sold: number;
}

export interface Product {
  id: string; name: string; slug: string; sku: string | null;
  category_id: string | null; brand_id: string | null;
  short_description: string | null; description: string | null; story: string | null;
  mrp: number; price: number; sale_price: number | null; tax_rate: number;
  attributes: Record<string, unknown>;
  tags: string[]; status: ProductStatus;
  is_featured: boolean; is_new_arrival: boolean; is_best_seller: boolean; is_limited: boolean;
  track_inventory: boolean; low_stock_threshold: number;
  warranty: string | null; included_items: string[] | null;
  rating_avg: number; rating_count: number; units_sold: number;
  display_order: number;
  seo_title: string | null; seo_description: string | null; og_image_url: string | null;
  created_at: string; published_at: string | null;
  // joins
  category?: Category | null;
  images?: ProductImage[];
  variants?: ProductVariant[];
  inventory?: InventoryRow[];
}

export interface GiftSet {
  id: string; name: string; slug: string; description: string | null;
  cover_image_url: string | null; bundle_price: number; original_price: number;
  stock: number; is_published: boolean; sort_order: number;
  items?: { product_id: string; quantity: number; product?: Product }[];
}

export interface Collection {
  id: string; name: string; slug: string; description: string | null;
  banner_url: string | null; mobile_banner_url: string | null;
  display_order: number; is_featured: boolean; is_published: boolean;
}

export interface Banner {
  id: string; title: string; headline: string | null; subheadline: string | null;
  kicker: string | null; desktop_image_url: string | null; mobile_image_url: string | null;
  video_url: string | null; cta_label: string | null; cta_url: string | null;
  cta2_label: string | null; cta2_url: string | null;
  position: 'hero' | 'category' | 'campaign' | 'sale' | 'collection' | 'strip';
  starts_at: string | null; ends_at: string | null; priority: number;
  sort_order: number; is_active: boolean;
}

export interface HomepageSection {
  id: string; key: string; title: string | null; subtitle: string | null;
  kicker: string | null; cta_label: string | null; cta_url: string | null;
  config: Record<string, any>; sort_order: number; is_enabled: boolean;
}

export interface SiteSettings {
  brand_name: string; tagline: string; logo_url: string | null; favicon_url: string | null;
  phone: string | null; email: string | null; whatsapp: string | null;
  instagram: string | null; facebook: string | null; youtube: string | null; address: string | null;
  currency: string; accent_color: string;
  announcement_enabled: boolean; announcement_text: string | null; announcement_url: string | null;
  shipping_fee: number; free_shipping_threshold: number; express_shipping_fee: number;
  cod_enabled: boolean; cod_fee: number; cod_max_order_value: number | null;
  return_window_days: number;
  return_policy: string | null; privacy_policy: string | null; terms: string | null;
  warranty_policy: string | null; shipping_policy: string | null;
}

export interface Address {
  id?: string; full_name: string; phone: string; line1: string; line2?: string | null;
  landmark?: string | null; city: string; state: string; pincode: string; country?: string;
  label?: string; is_default?: boolean;
}

export interface OrderItem {
  id: string; order_id: string; product_id: string | null; variant_id: string | null;
  gift_set_id: string | null; name: string; variant_name: string | null;
  sku: string | null; image_url: string | null; unit_price: number; mrp: number | null;
  quantity: number; line_total: number;
}

export interface Order {
  id: string; order_number: string; user_id: string | null;
  email: string; phone: string; customer_name: string;
  status: OrderStatus; payment_status: PaymentStatus; payment_method: PaymentMethod | null;
  payment_reference: string | null;
  subtotal: number; discount_amount: number; coupon_code: string | null;
  shipping_fee: number; cod_fee: number; tax_amount: number; total: number;
  shipping_address: Address; shipping_method: string | null;
  courier_name: string | null; tracking_number: string | null; tracking_url: string | null;
  estimated_delivery: string | null; customer_note: string | null; admin_note: string | null;
  placed_at: string; created_at: string;
  items?: OrderItem[];
}

export interface Review {
  id: string; product_id: string; user_id: string | null; author_name: string;
  rating: number; title: string | null; body: string | null;
  status: 'pending' | 'approved' | 'rejected'; is_featured: boolean;
  is_verified_purchase: boolean; created_at: string;
  product?: { name: string; slug: string } | null;
}

/** Local cart line — persisted in localStorage, hydrated against the DB at checkout. */
export interface CartLine {
  key: string;
  productId?: string;
  variantId?: string | null;
  giftSetId?: string;
  slug: string;
  /** Where the line links to. Defaults to /product/<slug>. */
  href?: string;
  name: string;
  variantName?: string | null;
  image: string | null;
  price: number;
  mrp: number | null;
  quantity: number;
  maxStock?: number;
}
