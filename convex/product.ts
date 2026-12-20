import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, { category }) => {
    if (category) {
      return await ctx.db
        .query("products")
        .withIndex("by_category", (q) => q.eq("category", category))
        .collect();
    }
    return await ctx.db.query("products").collect();
  },
});

export const deals = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("products").collect();
    return all.filter((p) => p.inStock && (p.discountPercent ?? 0) > 0);
  },
});

// DEV ONLY: seed sample groceries, remove before release.
export const seed = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("products").first();
    if (existing) return;
    const items = [
      {
        name: "Rice (Jasmine)",
        category: "Rice & Grains",
        price: 58,
        unit: "kg",
        soldByWeight: true,
      },
      {
        name: "Sardines (155g)",
        category: "Canned & Instant",
        price: 24,
        unit: "can",
        soldByWeight: false,
      },
      {
        name: "Instant Noodles",
        category: "Canned & Instant",
        price: 15,
        unit: "pack",
        soldByWeight: false,
      },
      {
        name: "Cooking Oil (1L)",
        category: "Cooking Essentials",
        price: 95,
        unit: "bottle",
        soldByWeight: false,
      },
      {
        name: "Eggs",
        category: "Fresh",
        price: 11,
        unit: "pc",
        soldByWeight: false,
      },
      {
        name: "Tomatoes",
        category: "Fresh",
        price: 80,
        unit: "kg",
        soldByWeight: true,
      },
      {
        name: "Laundry Soap",
        category: "Household",
        price: 18,
        unit: "bar",
        soldByWeight: false,
      },
    ];
    for (const item of items) {
      await ctx.db.insert("products", { ...item, inStock: true });
    }
  },
});
