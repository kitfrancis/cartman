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
    if (!args.storeName.trim() || args.items.length === 0) {
      throw new Error("Store and at least one item are required");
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
