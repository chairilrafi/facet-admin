export type BookingStatus = "held" | "pending" | "paid" | "cancelled" | "checked_in" | "no_show";

export interface Booking {
  id: string;
  tenant_id?: string;
  tenant_name?: string | null;
  site_id?: string;
  site_name?: string | null;
  site_address?: string | null;
  site_city?: string | null;
  site_phone?: string | null;
  site_photo?: string | null;
  slot_id?: string;
  slot_cap_booked?: number | null;
  slot_cap_total?: number | null;
  resource_id?: string;
  resource_type?: string | null;
  resource_name?: string | null;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  customer_package_id?: string | null;
  notes?: string | null;
  status: BookingStatus;
  payment_ref?: string | null;
  payment_degraded?: boolean;
  qr_token?: string | null;
  total?: number;
  start_at?: string | null;
  end_at?: string | null;
  hold_expires_at?: string | null;
  reminder_sent_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  payment_mode?: "direct" | "managed" | "manual";
  discount?: number;
  promo_code?: string | null;
  covered?: boolean;
}

export interface BookingStats {
  total: number;
  paid: number;
  pending: number;
  revenue: number;
}

export interface Resource {
  id: string;
  name: string;
  type?: string;
  site_id?: string;
  capacity?: number;
  price: number;
  duration_min: number;
  is_active?: boolean;
}

export interface Slot {
  id: string;
  tenant_id?: string;
  site_id?: string;
  resource_id: string;
  resource_name?: string | null;
  resource_type?: string | null;
  start_at: string;
  end_at: string;
  cap_total: number;
  cap_booked: number;
  remain?: number;
  price?: number;
  status: "open" | "closed";
}

export interface BookingPayload {
  slot_id: string;
  customer_name: string;
  customer_wa: string;
  customer_email: string;
  notes: string | null;
}
