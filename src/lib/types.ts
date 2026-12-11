export type OrderStatus = "pending_payment" | "proof_uploaded" | "completed" | "cancelled";
export type TicketStatus = "valid" | "used" | "void";

export interface EventSettings {
  name: string;
  starts_at: string;
  venue: string;
  capacity: number;
  ticket_price: number;
  max_per_order: number;
  bank_holder: string;
  bank_cbu: string;
  bank_alias: string;
  bank_cuit: string | null;
  sales_open: boolean;
}

export interface Order {
  id: string;
  code: string;
  access_token: string;
  first_name: string;
  last_name: string;
  dni: string;
  email: string;
  phone: string;
  quantity: number;
  unit_price: number;
  total_amount: number;
  status: OrderStatus;
  proof_path: string | null;
  proof_uploaded_at: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_note: string | null;
  email_sent_at: string | null;
  created_at: string;
}

export interface Ticket {
  id: string;
  order_id: string;
  token: string;
  status: TicketStatus;
  used_at: string | null;
  used_by: string | null;
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: "Esperando pago",
  proof_uploaded: "Comprobante cargado",
  completed: "Completada",
  cancelled: "Cancelada",
};
