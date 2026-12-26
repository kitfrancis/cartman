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

const RATES = {
  motorcycle: { base: 30, perKm: 12 },
  tricycle: { base: 20, perKm: 10 },
  car: { base: 60, perKm: 25 },
};

function straightKm(
  a: { lng: number; lat: number },
  b: { lng: number; lat: number },
) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) *
      Math.cos(rad(b.lat)) *
      Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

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

    // The server computes the fare
    const straight = straightKm(args.pickup, args.destination);
    if (
      args.distanceKm < straight * 0.95 ||
      args.distanceKm > Math.max(straight * 3, straight + 5)
    ) {
      throw new Error("Invalid trip distance.");
    }
    const rate = RATES[args.vehicle];
    const fare = Math.round(rate.base + args.distanceKm * rate.perKm);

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
      fare,
      status: args.mode === "later" ? "scheduled" : "searching",
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("notifications", {
      userId: identity.subject,
      title:
        args.mode === "later" ? "Hatud ride scheduled" : "Looking for a driver",
      body: `${args.pickup.label} → ${args.destination.label} (₱${fare})`,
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
      ride.riderId &&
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
export const available = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireRider(ctx);
    const searching = await ctx.db
      .query("hatudRides")
      .withIndex("by_status", (q) => q.eq("status", "searching"))
      .take(20);
    const scheduled = await ctx.db
      .query("hatudRides")
      .withIndex("by_status", (q) => q.eq("status", "scheduled"))
      .take(20);
    return [...searching, ...scheduled].filter((r) => r.userId !== userId);
  },
});

export const myJobs = query({
  args: {},
  handler: async (ctx) => {
    const { userId } = await requireRider(ctx);
    const rides = await ctx.db
      .query("hatudRides")
      .withIndex("by_rider", (q) => q.eq("riderId", userId))
      .order("desc")
      .take(20);
    return rides.filter(
      (r) => r.status !== "completed" && r.status !== "cancelled",
    );
  },
});

export const accept = mutation({
  args: {
    rideId: v.id("hatudRides"),
    riderPhone: v.string(),
    riderLocation: v.optional(v.object({ lng: v.number(), lat: v.number() })),
  },
  handler: async (ctx, { rideId, riderPhone, riderLocation }) => {
    const { userId, rider } = await requireRider(ctx);

    const ride = await ctx.db.get(rideId);
    if (!ride || (ride.status !== "searching" && ride.status !== "scheduled")) {
      throw new Error("Ride is no longer available.");
    }
    if (ride.userId === userId) {
      throw new Error("You can't accept your own ride.");
    }

    const jobs = await ctx.db
      .query("hatudRides")
      .withIndex("by_rider", (q) => q.eq("riderId", userId))
      .collect();
    const busy = jobs.some(
      (r) =>
        r.status === "arriving" ||
        r.status === "in_progress" ||
        (r.status === "accepted" && r.mode === "now"),
    );
    if (busy) throw new Error("Finish your current ride first.");

    const now = Date.now();
    await ctx.db.patch(rideId, {
      status: "accepted",
      riderId: userId,
      riderName: rider.fullName,
      riderPhone,
      riderVehicle: rider.vehicleType,
      riderPlate: rider.plate,
      riderLocation,
      updatedAt: now,
    });
    await ctx.db.insert("notifications", {
      userId: ride.userId,
      title: "Driver found",
      body: `${rider.fullName} (${rider.plate}) accepted your ride.`,
      read: false,
      createdAt: now,
    });
  },
});

const NEXT_STATUS = {
  accepted: "arriving",
  arriving: "in_progress",
  in_progress: "completed",
} as const;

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
    const { userId } = await requireRider(ctx);

    const ride = await ctx.db.get(rideId);
    if (!ride || ride.riderId !== userId) {
      throw new Error("Not authorized for this ride.");
    }
    if (ride.status === "completed" || ride.status === "cancelled") {
      throw new Error("This ride has already ended.");
    }
    const next = NEXT_STATUS[ride.status as keyof typeof NEXT_STATUS];
    if (status && status !== next) {
      throw new Error(`Can't go from ${ride.status} to ${status}.`);
    }

    await ctx.db.patch(rideId, {
      ...(status ? { status } : {}),
      ...(riderLocation ? { riderLocation } : {}),
      updatedAt: Date.now(),
    });
  },
});

export const isRider = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;
    const applications = await ctx.db
      .query("riderApplications")
      .withIndex("by_user", (q) => q.eq("userId", identity.subject))
      .collect();
    return applications.some((a) => a.status === "approved");
  },
});
