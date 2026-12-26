import { v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";

async function requireRider(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated.");

  const applications = await ctx.db
    .query("riderApplications")
    .withIndex("by_user", (q) => q.eq("userId", identity.subject))
    .collect();
  const rider = applications.find((a) => a.status === "approved");
  if (!rider) throw new Error("Only approved riders can do this.");

  return { userId: identity.subject, rider };
}

const MIN_LEAD_MS = 2 * 60 * 60 * 1000;
const CANCEL_BEFORE_MS = 60 * 60 * 1000;

export const myActive = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const rides = await ctx.db
      .query("hatudRides")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .take(10);

    return (
      rides.find((r) => r.status !== "completed" && r.status !== "cancelled") ??
      null
    );
  },
});

export const create = mutation({
  args: {
    mode: v.union(v.literal("now"), v.literal("later")),
    vehicle: v.union(
      v.literal("motorcycle"),
      v.literal("tricycle"),
      v.literal("car"),
    ),
    paymentMethod: v.union(v.literal("cash"), v.literal("gcash")),
    pickup: v.object({ lng: v.number(), lat: v.number(), label: v.string() }),
    destination: v.object({
      lng: v.number(),
      lat: v.number(),
      label: v.string(),
    }),
    distanceKm: v.number(),
    etaMin: v.number(),
    fare: v.number(),
    notes: v.array(v.string()),
    scheduledAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Sign in to book a Hatud ride.");

    const now = Date.now();
    if (args.mode === "later") {
      if (!args.scheduledAt || args.scheduledAt < now + MIN_LEAD_MS - 60_000) {
        throw new Error("Scheduled pickup must be at least 2 hours from now.");
      }
    }

    // Prevent duplicate active rides
    const existing = await ctx.db
      .query("hatudRides")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .order("desc")
      .take(5);

    const active = existing.find(
      (r) => r.status !== "completed" && r.status !== "cancelled",
    );
    if (active) throw new Error("You already have an active Hatud ride.");

    const rideId = await ctx.db.insert("hatudRides", {
      userId: identity.subject,
      ...args,
      status: args.mode === "later" ? "scheduled" : "searching",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("notifications", {
      userId: identity.subject,
      title:
        args.mode === "later" ? "Hatud ride scheduled" : "Looking for a driver",
      body: `${args.pickup.label} → ${args.destination.label} (₱${args.fare})`,
      read: false,
      createdAt: now,
    });

    return rideId;
  },
});

export const cancel = mutation({
  args: { rideId: v.id("hatudRides") },
  handler: async (ctx, { rideId }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated.");

    const ride = await ctx.db.get(rideId);
    if (!ride || ride.userId !== identity.subject) {
      throw new Error("Ride not found.");
    }

    if (ride.status === "in_progress" || ride.status === "completed") {
      throw new Error("This ride can no longer be cancelled.");
    }

    if (
      ride.mode === "later" &&
      ride.scheduledAt &&
      ride.scheduledAt - Date.now() < CANCEL_BEFORE_MS
    ) {
      throw new Error(
        "Free cancellation ended 1 hour before pickup. Please contact your driver.",
      );
    }

    await ctx.db.patch(rideId, {
      status: "cancelled",
      updatedAt: Date.now(),
    });
  },
});

// Rider-side: accept a searching/scheduled ride
export const accept = mutation({
  args: {
    rideId: v.id("hatudRides"),
    riderName: v.string(),
    riderPhone: v.string(),
    riderVehicle: v.string(),
    riderPlate: v.string(),
    riderLocation: v.optional(v.object({ lng: v.number(), lat: v.number() })),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated.");

    const ride = await ctx.db.get(args.rideId);
    if (!ride || (ride.status !== "searching" && ride.status !== "scheduled")) {
      throw new Error("Ride is no longer available.");
    }

    await ctx.db.patch(args.rideId, {
      status: "accepted",
      riderId: identity.subject,
      riderName: args.riderName,
      riderPhone: args.riderPhone,
      riderVehicle: args.riderVehicle,
      riderPlate: args.riderPlate,
      riderLocation: args.riderLocation,
      updatedAt: Date.now(),
    });
  },
});

// Rider-side: stream live driver GPS & status updates
export const updateProgress = mutation({
  args: {
    rideId: v.id("hatudRides"),
    status: v.optional(
      v.union(
        v.literal("arriving"),
        v.literal("in_progress"),
        v.literal("completed"),
      ),
    ),
    riderLocation: v.optional(v.object({ lng: v.number(), lat: v.number() })),
  },
  handler: async (ctx, { rideId, status, riderLocation }) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated.");

    const ride = await ctx.db.get(rideId);
    if (!ride || ride.riderId !== identity.subject) {
      throw new Error("Not authorized for this ride.");
    }

    await ctx.db.patch(rideId, {
      ...(status ? { status } : {}),
      ...(riderLocation ? { riderLocation } : {}),
      updatedAt: Date.now(),
    });
  },
});
