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

// DEV ONLY: puts sample discounts on a few existing products.
export const seedDeals = mutation({
  args: {},
  handler: async (ctx) => {
    const picks: Record<string, number> = {
      "Rice (Jasmine)": 10,
      "Sardines (155g)": 20,
      Eggs: 15,
      Tomatoes: 25,
    };
    const all = await ctx.db.query("products").collect();
    for (const p of all) {
      const pct = picks[p.name];
      if (pct) await ctx.db.patch(p._id, { discountPercent: pct });
    }
  },
});
