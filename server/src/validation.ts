import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
  phone: z.string().optional(),
  telegram: z.string().optional()
});

export const loginSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1)
});

export const orderSchema = z.object({
  sourceMethodId: z.string().min(1),
  destinationMethodId: z.string().min(1),
  sourceAmount: z.coerce.number().positive(),
  destinationAmount: z.coerce.number().positive(),
  sourceDetails: z.string().min(3),
  destinationDetails: z.string().min(3),
  contact: z.string().optional().or(z.literal("")),
  note: z.string().optional()
});

export const supportMessageSchema = z.object({
  sessionId: z.string().min(6),
  content: z.string().min(1).max(1000)
});

export const supportAdminReplySchema = z.object({
  content: z.string().min(1).max(1000)
});

export const supportTicketStatusSchema = z.object({
  status: z.enum(["OPEN", "IN_PROGRESS", "CLOSED"])
});

export const savePaymentDetailSchema = z.object({
  label: z.string().min(2),
  valueMasked: z.string().min(2),
  paymentMethodId: z.string().min(1)
});

export const methodSchema = z.object({
  code: z.string().min(2),
  titleRu: z.string().min(2),
  titleEn: z.string().min(2),
  type: z.string().min(2),
  descriptionRu: z.string().optional(),
  descriptionEn: z.string().optional(),
  icon: z.string().optional(),
  isCrypto: z.boolean().optional(),
  network: z.string().optional(),
  address: z.string().optional(),
  enabled: z.boolean().default(true),
  sortOrder: z.coerce.number().int().default(0)
});

export const siteSettingsSchema = z.object({
  siteName: z.string().min(2),
  supportButtonTextRu: z.string().min(2),
  supportButtonTextEn: z.string().min(2),
  supportOnline: z.boolean(),
  rapiraPair: z.string().min(3),
  rateAdjustmentPercent: z.coerce.number(),
  defaultTheme: z.string().min(2),
  telegramUrl: z.string().optional().or(z.literal("")),
  whatsappUrl: z.string().optional().or(z.literal("")),
  instagramUrl: z.string().optional().or(z.literal("")),
  discordUrl: z.string().optional().or(z.literal("")),
  tiktokUrl: z.string().optional().or(z.literal(""))
});

export const moderateOrderSchema = z.object({
  status: z.enum(["PENDING", "IN_REVIEW", "COMPLETED", "CANCELED"]),
  rating: z.coerce.number().int().min(0).max(100).optional()
});

export const userRoleSchema = z.object({
  role: z.enum(["USER", "MODERATOR", "FINANCE", "ADMIN"])
});
