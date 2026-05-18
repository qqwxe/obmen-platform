import type { AdminDashboard, RateInfo, SavedPaymentDetail, SafeUser, SiteSettings, SupportMessage, SupportTicket, UserRole } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "/api";

export function getToken() {
  return localStorage.getItem("obmen_token");
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem("obmen_token", token);
  } else {
    localStorage.removeItem("obmen_token");
  }
}

async function request<T>(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers);
  headers.set("Content-Type", "application/json");

  const token = getToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: "Request failed" }));
    const rawMessage = error?.message;

    if (typeof rawMessage === "string" && rawMessage.trim().length > 0) {
      throw new Error(rawMessage);
    }

    if (rawMessage && typeof rawMessage === "object") {
      const fieldErrors = rawMessage.fieldErrors ?? {};
      const messages = Object.values(fieldErrors)
        .flat()
        .filter((item) => typeof item === "string");

      if (messages.length > 0) {
        throw new Error(messages.join(", "));
      }

      throw new Error(JSON.stringify(rawMessage));
    }

    throw new Error("Request failed");
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  bootstrap: () =>
    request<{
      methods: import("./types").PaymentMethod[];
      settings: SiteSettings;
      recentOrders: import("./types").Order[];
    }>("/public/bootstrap"),
  rate: () => request<RateInfo>("/public/rate"),
  register: (body: Record<string, unknown>) =>
    request<{ token: string; user: SafeUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(body)
    }),
  login: (body: Record<string, unknown>) =>
    request<{ token: string; user: SafeUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify(body)
    }),
  me: () => request<{ user: SafeUser; paymentDetails: SavedPaymentDetail[] }>("/me"),
  savePaymentDetail: (body: Record<string, unknown>) =>
    request<SavedPaymentDetail>("/me/payment-details", {
      method: "POST",
      body: JSON.stringify(body)
    }),
  myOrders: () => request<import("./types").Order[]>("/orders/my"),
  createOrder: (body: Record<string, unknown>) =>
    request<import("./types").Order>("/orders", { method: "POST", body: JSON.stringify(body) }),
  orderPaymentStatus: (publicId: string) =>
    request<{ status: string; order?: import("./types").Order; reason?: string }>(`/orders/${publicId}/payment-status`),
  supportMessages: (sessionId: string) => request<SupportMessage[]>(`/support/messages/${sessionId}`),
  sendSupportMessage: (body: Record<string, unknown>) =>
    request<SupportMessage>("/support/messages", { method: "POST", body: JSON.stringify(body) }),
  adminSupportTickets: () => request<SupportTicket[]>("/admin/support/tickets"),
  adminSupportMessages: (ticketId: string) => request<SupportMessage[]>(`/admin/support/tickets/${ticketId}/messages`),
  adminReplySupport: (ticketId: string, body: Record<string, unknown>) =>
    request<SupportMessage>(`/admin/support/tickets/${ticketId}/messages`, { method: "POST", body: JSON.stringify(body) }),
  adminUpdateSupportTicket: (ticketId: string, body: { status: "OPEN" | "IN_PROGRESS" | "CLOSED" }) =>
    request<SupportTicket>(`/admin/support/tickets/${ticketId}/status`, { method: "PATCH", body: JSON.stringify(body) }),
  adminDashboard: () => request<AdminDashboard>("/admin/dashboard"),
  adminSeedMethods: () => request("/admin/methods/templates", { method: "POST" }),
  createMethod: (body: Record<string, unknown>) =>
    request("/admin/methods", { method: "POST", body: JSON.stringify(body) }),
  updateMethod: (id: string, body: Record<string, unknown>) =>
    request(`/admin/methods/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
  deleteMethod: (id: string) => request(`/admin/methods/${id}`, { method: "DELETE" }),
  updateSettings: (body: Record<string, unknown>) =>
    request("/admin/settings", { method: "PATCH", body: JSON.stringify(body) }),
  updateUserRole: (id: string, role: UserRole) =>
    request<SafeUser>(`/admin/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) }),
  moderateOrder: (id: string, body: Record<string, unknown>) =>
    request(`/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify(body) })
};
