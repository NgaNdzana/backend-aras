export const USER_TYPES = Object.freeze({
  CLIENT: 'client',
  HOST: 'host',
});

export const HOST_ROLES = Object.freeze({
  PROPRIETAIRE: 'proprietaire',
  HOTEL: 'hotel',
  AGENT_IMMOBILIER: 'agent_immobilier',
});

export const KYC_STATUS = Object.freeze({
  NOT_SUBMITTED: 'not_submitted',
  PENDING: 'pending',
  UNDER_REVIEW: 'under_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
});

export const ACCOUNT_STATUS = Object.freeze({
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  INACTIVE: 'inactive',
  PENDING: 'pending',
});

export const PROPERTY_TYPES = Object.freeze({
  MEUBLES: 'meubles',
  NON_MEUBLES: 'non_meubles',
  COMMERCIAL: 'commercial',
});

export const PROPERTY_STATUS = Object.freeze({
  PENDING: 'pending',
  PUBLISHED: 'published',
  REJECTED: 'rejected',
  ARCHIVED: 'archived',
});

export const BOOKING_FLOW = Object.freeze({
  RENT: 'rent',
  VISIT: 'visit',
});

export const BILLING_UNIT = Object.freeze({
  NIGHT: 'night',
  DAY: 'day',
  MONTH: 'month',
});

export const RESERVATION_STATUS = Object.freeze({
  PENDING_PAYMENT: 'pending_payment',
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
  REJECTED: 'rejected',
  EXPIRED: 'expired',
});

export const PAYMENT_STATUS = Object.freeze({
  UNPAID: 'unpaid',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
});
