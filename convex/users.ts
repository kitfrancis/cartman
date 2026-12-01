import { mutation, query } from "./_generated/server";

export const ensureCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Authentication is required.");

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
    const now = Date.now();

    if (!existing) {
      const user: {
        clerkId: string;
        createdAt: number;
        updatedAt: number;
        email?: string;
        emailVerified?: boolean;
        name?: string;
        pictureUrl?: string;
      } = {
        clerkId: identity.subject,
        createdAt: now,
        updatedAt: now,
      };

      if (identity.email !== undefined) user.email = identity.email;
      if (identity.emailVerified !== undefined) {
        user.emailVerified = identity.emailVerified;
      }
      if (identity.name !== undefined) user.name = identity.name;
      if (identity.pictureUrl !== undefined) {
        user.pictureUrl = identity.pictureUrl;
      }

      return await ctx.db.insert("users", user);
    }

    const updates: {
      email?: string;
      emailVerified?: boolean;
      name?: string;
      pictureUrl?: string;
      updatedAt?: number;
    } = {};

    if (identity.email !== undefined && identity.email !== existing.email) {
      updates.email = identity.email;
    }
    if (
      identity.emailVerified !== undefined &&
      identity.emailVerified !== existing.emailVerified
    ) {
      updates.emailVerified = identity.emailVerified;
    }
    if (identity.name !== undefined && identity.name !== existing.name) {
      updates.name = identity.name;
    }
    if (
      identity.pictureUrl !== undefined &&
      identity.pictureUrl !== existing.pictureUrl
    ) {
      updates.pictureUrl = identity.pictureUrl;
    }

    if (Object.keys(updates).length > 0) {
      updates.updatedAt = now;
      await ctx.db.patch(existing._id, updates);
    }

    return existing._id;
  },
});

export const current = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});
