import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const placeOrder = mutation({
  args: {
    storeName: v.string(),
    items: v.array(v.string()),
    notes: v.optional(v.string()),
    barangay: v.string(),
    deliveryFee: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not signed in");
    if (args.deliveryFee < 0 || args.deliveryFee > 100) {
      throw new Error("Invalid delivery fee");
    }

    const orderId = await ctx.db.insert("orders", {
      ...args,
      userId: identity.subject,
      status: "placed",
      createdAt: Date.now(),
    });

    await ctx.db.insert("notifications", {
      userId: identity.subject,
      title: "Order placed 🛒",
      body: `We're finding a rider to buy from ${args.storeName}.`,
      read: false,
      createdAt: Date.now(),
    });

    return orderId;
  },
});

export const getById = query({
  args: { id: v.id("orders") },
  handler: async (ctx, { id }) => {
    const identity = await ctx.auth.getUserIdentity();
    const order = await ctx.db.get(id);
    if (!identity || !order || order.userId !== identity.subject) return null;
    return order;
  },
});

export const placePabakalOrder = mutation({
  args: {
    lines: v.array(v.object({ productId: v.id("products"), qty: v.number() })),
    notes: v.optional(v.string()),
    barangay: v.string(),
    deliveryFee: v.number(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not signed in");
    if (args.deliveryFee < 0 || args.deliveryFee > 100) {
      throw new Error("Invalid delivery fee");
    }
    if (args.lines.length === 0) throw new Error("Your cart is empty");

    const lines = [];
    let subtotal = 0;
    for (const l of args.lines) {
      const p = await ctx.db.get(l.productId);
      if (!p || !p.inStock) {
        throw new Error(`${p?.name ?? "An item"} is out of stock`);
      }
      const qty = Math.max(1, Math.floor(l.qty));
      lines.push({
        productId: p._id,
        name: p.name,
        unit: p.unit,
        price: p.price,
        qty,
      });
      subtotal += p.price * qty;
    }

    const orderId = await ctx.db.insert("orders", {
      userId: identity.subject,
      storeName: "Pabakal",
      items: lines.map((l) => `${l.qty}x ${l.name}`),
      lines,
      subtotal,
      total: subtotal + args.deliveryFee,
      paymentMethod: "cod",
      notes: args.notes,
      barangay: args.barangay,
      deliveryFee: args.deliveryFee,
      status: "placed",
      createdAt: Date.now(),
    });

    await ctx.db.insert("notifications", {
      userId: identity.subject,
      title: "Order placed 🛒",
      body: "We're finding a nearby rider to buy your groceries.",
      read: false,
      createdAt: Date.now(),
    });

    return orderId;
  },
});

// DEV ONLY: moves your own order to the next status. Remove before release.
export const devAdvance = mutation({
  args: { id: v.id("orders") },
  handler: async (ctx, { id }) => {
    const identity = await ctx.auth.getUserIdentity();
    const order = await ctx.db.get(id);
    if (!identity || !order || order.userId !== identity.subject) return;
    const flow = [
      "placed",
      "accepted",
      "buying",
      "on_the_way",
      "delivered",
    ] as const;
    const i = flow.indexOf(order.status as (typeof flow)[number]);
    if (i === -1 || i === flow.length - 1) return;
    await ctx.db.patch(id, {
      status: flow[i + 1],
      riderName: "Pedro Ramos",
      riderPhone: "09123456789",
      riderVehicle: "Tricycle #104",
    });
  },
});

export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .collect();
    return orders.sort((a, b) => b.createdAt - a.createdAt);
  },
});

export const cancel = mutation({
  args: { id: v.id("orders") },
  handler: async (ctx, { id }) => {
    const identity = await ctx.auth.getUserIdentity();
    const order = await ctx.db.get(id);
    if (!identity || !order || order.userId !== identity.subject) return;
    if (order.status !== "placed") throw new Error("Order already accepted");
    await ctx.db.patch(id, { status: "cancelled" });
  },
});

export const countMine = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;

    const orders = await ctx.db
      .query("orders")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .collect();

    return orders.filter((o) => o.status !== "cancelled").length;
  },
});
