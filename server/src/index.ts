import cors from "cors";
import express from "express";
import jwt from "jsonwebtoken";
import { adminOnly, authRequired, comparePassword, getSafeUser, hashPassword, requireRoles, signToken } from "./auth.js";
import { config } from "./config.js";
import { prisma } from "./db.js";
import { fetchRapiraRate } from "./rate-service.js";
import { checkPaymentStatus } from "./payment-check.js";
import { methodTemplates } from "./method-templates.js";
import { ensureTatumAddressSubscription, isTatumEnabled, parseTatumWebhookPayment } from "./tatum.js";
import {
  loginSchema,
  methodSchema,
  moderateOrderSchema,
  orderSchema,
  registerSchema,
  supportAdminReplySchema,
  supportTicketStatusSchema,
  savePaymentDetailSchema,
  siteSettingsSchema,
  supportMessageSchema,
  userRoleSchema
} from "./validation.js";

const app = express();

app.use(
  cors({
    origin: config.clientUrl,
    credentials: false
  })
);
app.use(express.json());

function getOptionalUserId(authorization?: string) {
  if (!authorization?.startsWith("Bearer ")) {
    return undefined;
  }

  try {
    const payload = jwt.verify(authorization.slice(7), config.jwtSecret) as { userId?: string };
    return payload.userId;
  } catch {
    return undefined;
  }
}

function getParamId(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function getOrCreateSupportTicket(sessionId: string, userId?: string) {
  const existing = await prisma.supportTicket.findUnique({ where: { sessionId } });
  if (existing) {
    if (!existing.userId && userId) {
      return prisma.supportTicket.update({
        where: { id: existing.id },
        data: { userId }
      });
    }
    return existing;
  }

  return prisma.supportTicket.create({
    data: {
      sessionId,
      publicId: `SUP-${Date.now().toString().slice(-8)}`,
      userId
    }
  });
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/public/bootstrap", async (_req, res) => {
  const [methods, settings, recentOrders] = await Promise.all([
    prisma.paymentMethod.findMany({ where: { enabled: true }, orderBy: { sortOrder: "asc" } }),
    prisma.siteSetting.findUnique({ where: { id: 1 } }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      where: { status: "COMPLETED" },
      select: {
        id: true,
        publicId: true,
        status: true,
        sourceAmount: true,
        destinationAmount: true,
        createdAt: true
      }
    })
  ]);

  res.json({ methods, settings, recentOrders });
});

app.get("/api/public/rate", async (_req, res) => {
  const settings = await prisma.siteSetting.findUnique({ where: { id: 1 } });
  const pair = settings?.rapiraPair ?? "USDT/RUB";
  const adjustment = Number(settings?.rateAdjustmentPercent ?? 0);
  const snapshot = await fetchRapiraRate(pair);

  if (!snapshot) {
    return res.status(404).json({ message: "Pair not found on Rapira" });
  }

  const base = snapshot.askPrice || snapshot.close;
  const adjusted = Number((base * (1 - adjustment / 100)).toFixed(6));
  res.json({ pair, base, adjusted, adjustmentPercent: adjustment, updatedAt: new Date().toISOString() });
});

app.post("/api/auth/register", async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const exists = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) {
    return res.status(409).json({ message: "Email already in use" });
  }

  const user = await prisma.user.create({
    data: {
      email: parsed.data.email,
      passwordHash: await hashPassword(parsed.data.password),
      name: parsed.data.name,
      phone: parsed.data.phone,
      telegram: parsed.data.telegram
    }
  });

  res.status(201).json({ token: signToken({ userId: user.id, role: user.role }), user: await getSafeUser(user.id) });
});

app.post("/api/auth/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const user = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || !(await comparePassword(parsed.data.password, user.passwordHash))) {
    return res.status(401).json({ message: "Invalid credentials" });
  }

  await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
  res.json({ token: signToken({ userId: user.id, role: user.role }), user: await getSafeUser(user.id) });
});

app.get("/api/me", authRequired, async (req, res) => {
  const [user, paymentDetails] = await Promise.all([
    getSafeUser(req.user!.id),
    prisma.savedPaymentDetail.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } })
  ]);

  res.json({ user, paymentDetails });
});

app.post("/api/me/payment-details", authRequired, async (req, res) => {
  const parsed = savePaymentDetailSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const record = await prisma.savedPaymentDetail.create({
    data: {
      ...parsed.data,
      userId: req.user!.id
    }
  });

  res.status(201).json(record);
});

app.get("/api/orders/my", authRequired, async (req, res) => {
  const orders = await prisma.order.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: "desc" } });
  res.json(orders);
});

app.post("/api/orders", async (req, res) => {
  const parsed = orderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const sourceMethod = await prisma.paymentMethod.findUnique({ where: { id: parsed.data.sourceMethodId } });
  if (!sourceMethod) {
    return res.status(404).json({ message: "Source method not found" });
  }

  const settings = await prisma.siteSetting.findUnique({ where: { id: 1 } });
  const pair = settings?.rapiraPair ?? "USDT/RUB";
  const adjustment = Number(settings?.rateAdjustmentPercent ?? 0);
  const snapshot = await fetchRapiraRate(pair);
  if (!snapshot) {
    return res.status(404).json({ message: "Pair not found on Rapira" });
  }

  const rateBase = snapshot.askPrice || snapshot.close;
  const rateAdjusted = Number((rateBase * (1 - adjustment / 100)).toFixed(6));
  const userId = getOptionalUserId(req.headers.authorization);
  const orderData = {
    ...parsed.data,
    contact: parsed.data.contact ?? "",
    publicId: `ORD-${Date.now().toString().slice(-8)}`,
    rateBase,
    rateAdjusted,
    discountPercent: adjustment,
    isGuest: !userId,
    ...(userId ? { userId } : {}),
    ...(sourceMethod.isCrypto && sourceMethod.address
      ? {
          paymentAddress: sourceMethod.address,
          paymentNetwork: sourceMethod.network ?? sourceMethod.code.toUpperCase()
        }
      : {})
  };

  const order = await prisma.order.create({
    data: orderData
  });

  if (order.paymentAddress && order.paymentNetwork) {
    void ensureTatumAddressSubscription(order.paymentNetwork, order.paymentAddress).catch((error) => {
      console.error(error);
      console.log(`[tatum] failed to ensure subscription order=${order.publicId}`);
    });
  }

  if (userId) {
    await prisma.user.update({
      where: { id: userId },
      data: { turnoverUsd: { increment: parsed.data.sourceAmount } }
    });
  }

  res.status(201).json(order);
});

app.get("/api/orders/:publicId/payment-status", async (req, res) => {
  const publicId = getParamId(req.params.publicId);
  if (!publicId) {
    return res.status(400).json({ message: "Missing order id" });
  }

  const order = await prisma.order.findUnique({ where: { publicId } });
  if (!order) {
    return res.status(404).json({ message: "Order not found" });
  }

  if (!order.paymentAddress || !order.paymentNetwork) {
    console.log(`[payment-status] order=${publicId} no crypto payment fields`);
    return res.json({ status: "not_applicable" });
  }

  try {
    console.log(
      `[payment-status] checking order=${publicId} network=${order.paymentNetwork} address=${order.paymentAddress} amount=${order.sourceAmount.toString()}`
    );

    if (!isTatumEnabled()) {
      console.log(`[payment-status] Tatum disabled, using fallback check order=${publicId}`);
    }

    if (order.paymentTxId) {
      console.log(`[payment-status] order=${publicId} already locked with tx=${order.paymentTxId}`);
      return res.json({ status: "paid", order });
    }

    const result = await checkPaymentStatus(order.paymentNetwork, order.paymentAddress, Number(order.sourceAmount), order.createdAt);
    if (result.paid) {
      if (result.txId) {
        const duplicateOrder = await prisma.order.findFirst({
          where: {
            paymentTxId: result.txId,
            id: { not: order.id }
          }
        });

        if (duplicateOrder) {
          console.log(
            `[payment-status] duplicate tx blocked order=${publicId} tx=${result.txId} alreadyUsedBy=${duplicateOrder.publicId}`
          );
          return res.json({ status: "pending", reason: "duplicate-tx" });
        }
      }

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: order.status === "PENDING" ? "IN_REVIEW" : order.status,
          paymentTxId: result.txId ?? order.paymentTxId,
          paymentDetectedAt: result.detectedAt ?? order.paymentDetectedAt
        }
      });

      console.log(`[payment-status] payment detected order=${publicId} tx=${result.txId ?? "unknown"}`);
      return res.json({ status: "paid", order: updated });
    }

    console.log(`[payment-status] payment pending order=${publicId} reason=${result.reason ?? "none"}`);
    return res.json({ status: "pending", reason: result.reason ?? "" });
  } catch (error) {
    console.error(error);
    console.log(`[payment-status] payment check failed order=${publicId}`);
    return res.json({ status: "pending", reason: "check_failed" });
  }
});

app.post("/api/webhooks/tatum", async (req, res) => {
  const payload = (req.body ?? {}) as Record<string, unknown>;
  console.log(`[tatum-webhook] incoming event=${String(payload.type ?? payload.subscriptionType ?? "unknown")}`);

  try {
    const address = String(
      payload.address ??
        payload.counterAddress ??
        (payload.data as Record<string, unknown> | undefined)?.address ??
        (payload.data as Record<string, unknown> | undefined)?.counterAddress ??
        ""
    ).trim();

    if (!address) {
      console.log("[tatum-webhook] skipped: address missing");
      return res.json({ ok: true, skipped: "missing-address" });
    }

    const candidateOrders = await prisma.order.findMany({
      where: {
        paymentAddress: address,
        paymentTxId: null
      },
      orderBy: { createdAt: "asc" }
    });

    if (candidateOrders.length === 0) {
      console.log(`[tatum-webhook] no matching open orders for address=${address}`);
      return res.json({ ok: true, skipped: "no-open-orders" });
    }

    for (const order of candidateOrders) {
      const matched = parseTatumWebhookPayment(payload, {
        paymentAddress: order.paymentAddress,
        paymentNetwork: order.paymentNetwork,
        sourceAmount: Number(order.sourceAmount),
        createdAt: order.createdAt
      });

      if (!matched) {
        continue;
      }

      const duplicateOrder = await prisma.order.findFirst({
        where: {
          paymentTxId: matched.txId,
          id: { not: order.id }
        }
      });

      if (duplicateOrder) {
        console.log(
          `[tatum-webhook] duplicate tx blocked order=${order.publicId} tx=${matched.txId} alreadyUsedBy=${duplicateOrder.publicId}`
        );
        return res.json({ ok: true, skipped: "duplicate-tx" });
      }

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          status: order.status === "PENDING" ? "IN_REVIEW" : order.status,
          paymentTxId: matched.txId,
          paymentDetectedAt: matched.detectedAt
        }
      });

      console.log(`[tatum-webhook] payment applied order=${updated.publicId} tx=${matched.txId}`);
      return res.json({ ok: true, orderId: updated.publicId, txId: matched.txId });
    }

    console.log(`[tatum-webhook] no suitable order matched address=${address}`);
    return res.json({ ok: true, skipped: "no-suitable-order" });
  } catch (error) {
    console.error(error);
    console.log("[tatum-webhook] failed to process event");
    return res.status(500).json({ message: "Webhook processing failed" });
  }
});

app.get("/api/support/messages/:sessionId", async (req, res) => {
  const messages = await prisma.supportMessage.findMany({
    where: { sessionId: req.params.sessionId },
    orderBy: { createdAt: "asc" }
  });

  res.json(messages);
});

app.post("/api/support/messages", async (req, res) => {
  const parsed = supportMessageSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const userId = getOptionalUserId(req.headers.authorization);
  const ticket = await getOrCreateSupportTicket(parsed.data.sessionId, userId);

  const message = await prisma.supportMessage.create({
    data: {
      ...parsed.data,
      ticketId: ticket.id,
      authorType: "USER",
      userId
    }
  });

  await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      title:
        ticket.title === "Новое обращение"
          ? parsed.data.content.slice(0, 72)
          : ticket.title,
      lastMessageAt: new Date(),
      status: "OPEN"
    }
  });

  res.status(201).json(message);
});

app.get("/api/admin/support/tickets", authRequired, requireRoles(["ADMIN", "MODERATOR"]), async (_req, res) => {
  const tickets = await prisma.supportTicket.findMany({
    orderBy: { lastMessageAt: "desc" },
    include: {
      _count: {
        select: {
          messages: true
        }
      },
      user: {
        select: {
          id: true,
          email: true,
          name: true
        }
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          content: true,
          authorType: true
        }
      }
    }
  });

  res.json(
    tickets.map((ticket: (typeof tickets)[number]) => ({
      id: ticket.id,
      publicId: ticket.publicId,
      sessionId: ticket.sessionId,
      title: ticket.title,
      status: ticket.status,
      updatedAt: ticket.lastMessageAt,
      messageCount: ticket._count.messages,
      lastMessage: ticket.messages[0]?.content ?? "",
      lastAuthorType: ticket.messages[0]?.authorType ?? "SYSTEM",
      user: ticket.user
    }))
  );
});

app.get("/api/admin/support/tickets/:ticketId/messages", authRequired, requireRoles(["ADMIN", "MODERATOR"]), async (req, res) => {
  const ticketId = getParamId(req.params.ticketId);
  if (!ticketId) {
    return res.status(400).json({ message: "Missing ticket id" });
  }

  const messages = await prisma.supportMessage.findMany({
    where: { ticketId },
    orderBy: { createdAt: "asc" },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true
        }
      }
    }
  });

  res.json(messages);
});

app.post("/api/admin/support/tickets/:ticketId/messages", authRequired, requireRoles(["ADMIN", "MODERATOR"]), async (req, res) => {
  const parsed = supportAdminReplySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const ticketId = getParamId(req.params.ticketId);
  if (!ticketId) {
    return res.status(400).json({ message: "Missing ticket id" });
  }

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    return res.status(404).json({ message: "Ticket not found" });
  }

  const message = await prisma.supportMessage.create({
    data: {
      sessionId: ticket.sessionId,
      ticketId: ticket.id,
      content: parsed.data.content,
      authorType: "SUPPORT",
      userId: req.user?.id
    }
  });

  await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      lastMessageAt: new Date(),
      status: "IN_PROGRESS"
    }
  });

  res.status(201).json(message);
});

app.patch("/api/admin/support/tickets/:ticketId/status", authRequired, requireRoles(["ADMIN", "MODERATOR"]), async (req, res) => {
  const parsed = supportTicketStatusSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const ticketId = getParamId(req.params.ticketId);
  if (!ticketId) {
    return res.status(400).json({ message: "Missing ticket id" });
  }

  const ticket = await prisma.supportTicket.findUnique({ where: { id: ticketId } });
  if (!ticket) {
    return res.status(404).json({ message: "Ticket not found" });
  }

  const updated = await prisma.supportTicket.update({
    where: { id: ticket.id },
    data: {
      status: parsed.data.status,
      lastMessageAt: new Date()
    }
  });

  res.json(updated);
});

app.get("/api/admin/dashboard", authRequired, adminOnly, async (req, res) => {
  const canViewFinance = req.user!.role === "ADMIN" || req.user!.role === "FINANCE";
  if (!canViewFinance) {
    const settings = await prisma.siteSetting.findUnique({ where: { id: 1 } });
    return res.json({
      stats: {
        users: 0,
        turnoverDay: 0,
        turnoverWeek: 0,
        turnoverMonth: 0
      },
      methods: [],
      settings,
      orders: [],
      topUsers: []
    });
  }

  const now = Date.now();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000);
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now - 30 * 24 * 60 * 60 * 1000);

  const [userCount, methods, settings, orders, topUsers, dayTurnover, weekTurnover, monthTurnover] = await Promise.all([
    prisma.user.count(),
    prisma.paymentMethod.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.siteSetting.findUnique({ where: { id: 1 } }),
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            rating: true,
            turnoverUsd: true
          }
        }
      }
    }),
    prisma.user.findMany({
      orderBy: [{ turnoverUsd: "desc" }, { rating: "desc" }],
      take: req.user!.role === "ADMIN" ? 100 : 10,
      select: {
        id: true,
        email: true,
        name: true,
        phone: true,
        telegram: true,
        role: true,
        rating: true,
        turnoverUsd: true,
        createdAt: true
      }
    }),
    prisma.order.aggregate({ _sum: { sourceAmount: true }, where: { createdAt: { gte: dayAgo } } }),
    prisma.order.aggregate({ _sum: { sourceAmount: true }, where: { createdAt: { gte: weekAgo } } }),
    prisma.order.aggregate({ _sum: { sourceAmount: true }, where: { createdAt: { gte: monthAgo } } })
  ]);

  res.json({
    stats: {
      users: userCount,
      turnoverDay: dayTurnover._sum.sourceAmount ?? 0,
      turnoverWeek: weekTurnover._sum.sourceAmount ?? 0,
      turnoverMonth: monthTurnover._sum.sourceAmount ?? 0
    },
    methods,
    settings,
    orders,
    topUsers
  });
});

app.post("/api/admin/methods", authRequired, requireRoles(["ADMIN", "FINANCE"]), async (req, res) => {
  const parsed = methodSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  res.status(201).json(await prisma.paymentMethod.create({ data: parsed.data }));
});

app.post("/api/admin/methods/templates", authRequired, requireRoles(["ADMIN", "FINANCE"]), async (_req, res) => {
  const results = [];
  for (const [index, template] of methodTemplates.entries()) {
    results.push(
      await prisma.paymentMethod.upsert({
        where: { code: template.code },
        update: { ...template, sortOrder: index + 1, enabled: true },
        create: { ...template, sortOrder: index + 1, enabled: true }
      })
    );
  }

  res.status(201).json(results);
});

app.patch("/api/admin/methods/:id", authRequired, requireRoles(["ADMIN", "FINANCE"]), async (req, res) => {
  const parsed = methodSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const id = getParamId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Missing method id" });
  }

  res.json(await prisma.paymentMethod.update({ where: { id }, data: parsed.data }));
});

app.delete("/api/admin/methods/:id", authRequired, requireRoles(["ADMIN", "FINANCE"]), async (req, res) => {
  const id = getParamId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Missing method id" });
  }

  const existing = await prisma.paymentMethod.findUnique({ where: { id } });
  if (!existing) {
    return res.status(404).json({ message: "Method not found" });
  }

  await prisma.paymentMethod.delete({ where: { id } });
  res.status(204).send();
});

app.patch("/api/admin/settings", authRequired, requireRoles(["ADMIN", "FINANCE"]), async (req, res) => {
  const parsed = siteSettingsSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  res.json(
    await prisma.siteSetting.upsert({
      where: { id: 1 },
      update: parsed.data,
      create: { id: 1, ...parsed.data }
    })
  );
});

app.patch("/api/admin/users/:id/role", authRequired, requireRoles(["ADMIN"]), async (req, res) => {
  const parsed = userRoleSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const id = getParamId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Missing user id" });
  }

  const user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { role: parsed.data.role },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      telegram: true,
      role: true,
      rating: true,
      turnoverUsd: true,
      createdAt: true
    }
  });

  res.json(updated);
});

app.patch("/api/admin/orders/:id", authRequired, requireRoles(["ADMIN", "FINANCE"]), async (req, res) => {
  const parsed = moderateOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.flatten() });
  }

  const id = getParamId(req.params.id);
  if (!id) {
    return res.status(400).json({ message: "Missing order id" });
  }

  const current = await prisma.order.findUnique({ where: { id } });
  if (!current) {
    return res.status(404).json({ message: "Order not found" });
  }

  const order = await prisma.order.update({
    where: { id },
    data: { status: parsed.data.status }
  });

  if (current.userId && typeof parsed.data.rating === "number") {
    await prisma.user.update({ where: { id: current.userId }, data: { rating: parsed.data.rating } });
  }

  res.json(order);
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error(error);
  res.status(500).json({ message: "Internal server error" });
});

app.listen(config.port, () => {
  console.log(`API running on http://localhost:${config.port}`);
  console.log(`[tatum] apiKey=${config.tatumApiKey ? "configured" : "missing"} webhookBaseUrl=${config.webhookBaseUrl || "missing"}`);
});

