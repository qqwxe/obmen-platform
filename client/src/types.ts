export type ThemeMode = "dark" | "light";

export type PaymentMethod = {
  id: string;
  code: string;
  titleRu: string;
  titleEn: string;
  type: string;
  enabled: boolean;
  sortOrder: number;
  icon?: string | null;
  isCrypto?: boolean;
  network?: string | null;
  address?: string | null;
};

export type SiteSettings = {
  siteName: string;
  supportButtonTextRu: string;
  supportButtonTextEn: string;
  supportOnline: boolean;
  rapiraPair: string;
  rateAdjustmentPercent: number;
  defaultTheme: ThemeMode;
  telegramUrl?: string | null;
  whatsappUrl?: string | null;
  instagramUrl?: string | null;
  discordUrl?: string | null;
  tiktokUrl?: string | null;
};

export type RateInfo = {
  pair: string;
  base: number;
  adjusted: number;
  adjustmentPercent: number;
  updatedAt: string;
};

export type Order = {
  id: string;
  publicId: string;
  status: string;
  sourceAmount: number;
  destinationAmount: number;
  sourceDetails?: string;
  destinationDetails?: string;
  contact?: string;
  note?: string | null;
  paymentAddress?: string | null;
  paymentNetwork?: string | null;
  paymentTxId?: string | null;
  paymentDetectedAt?: string | null;
  createdAt: string;
  user?: {
    id: string;
    email: string;
    name: string;
    rating: number;
    turnoverUsd: number;
  };
};

export type UserRole = "USER" | "MODERATOR" | "FINANCE" | "ADMIN";

export type SafeUser = {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  telegram?: string | null;
  role: UserRole;
  rating: number;
  turnoverUsd: number;
  createdAt: string;
};

export type SavedPaymentDetail = {
  id: string;
  label: string;
  valueMasked: string;
  paymentMethodId: string;
};

export type SupportMessage = {
  id: string;
  sessionId: string;
  content: string;
  authorType: "USER" | "SUPPORT" | "SYSTEM" | string;
  createdAt: string;
  user?: {
    id: string;
    email: string;
    name: string;
  } | null;
};

export type SupportTicket = {
  id: string;
  publicId: string;
  sessionId: string;
  title: string;
  status: "OPEN" | "IN_PROGRESS" | "CLOSED" | string;
  lastMessage: string;
  lastAuthorType: string;
  updatedAt: string;
  messageCount: number;
  user?: {
    id: string;
    email: string;
    name: string;
  } | null;
};

export type AdminDashboard = {
  stats: {
    users: number;
    turnoverDay: number;
    turnoverWeek: number;
    turnoverMonth: number;
  };
  methods: PaymentMethod[];
  settings: SiteSettings;
  orders: Order[];
  topUsers: SafeUser[];
};
