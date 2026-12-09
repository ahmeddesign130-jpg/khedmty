export type OrderStatus =
  | "WAITING_PROVIDER_ACCEPTANCE"
  | "PENDING_PAYMENT" | "PAYMENT_REVIEW" | "PAID" | "IN_PROGRESS"
  | "DELIVERY_REVIEW" | "DELIVERED" | "REVISION_REQUESTED"
  | "COMPLETED" | "CANCELLED" | "REJECTED";
export type OrderActorRole = "CUSTOMER" | "PROVIDER" | "SUPER_ADMIN";
export function canTransitionOrder(from: OrderStatus, to: OrderStatus, role: OrderActorRole): boolean;
