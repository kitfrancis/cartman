import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.optional(v.string()),
    emailVerified: v.optional(v.boolean()),
    name: v.optional(v.string()),
    pictureUrl: v.optional(v.string()),
    rating: v.optional(v.number()),
    rewardPoints: v.optional(v.number()),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_clerk_id", ["clerkId"]),

  notifications: defineTable({
    userId: v.string(),
    title: v.string(),
    body: v.string(),
    read: v.boolean(),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  orders: defineTable({
    userId: v.string(),
    storeName: v.string(),
    items: v.array(v.string()),
    riderName: v.optional(v.string()),
    riderPhone: v.optional(v.string()),
    riderVehicle: v.optional(v.string()),
    lines: v.optional(
      v.array(
        v.object({
          productId: v.id("products"),
          name: v.string(),
          unit: v.string(),
          price: v.number(),
          qty: v.number(),
        }),
      ),
    ),
    subtotal: v.optional(v.number()),
    total: v.optional(v.number()),
    paymentMethod: v.optional(v.string()),
    notes: v.optional(v.string()),
    barangay: v.string(),
    deliveryFee: v.number(),
    status: v.union(
      v.literal("placed"),
      v.literal("accepted"),
      v.literal("buying"),
      v.literal("on_the_way"),
      v.literal("delivered"),
      v.literal("cancelled"),
    ),
    riderId: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_rider", ["riderId"]),

  products: defineTable({
    name: v.string(),
    category: v.string(),
    price: v.number(),
    unit: v.string(),
    soldByWeight: v.boolean(),
    discountPercent: v.optional(v.number()),
    inStock: v.boolean(),
    imageUrl: v.optional(v.string()),
  }).index("by_category", ["category"]),

  riderApplications: defineTable({
    userId: v.string(),
    fullName: v.string(),
    service: v.string(),
    vehicleType: v.string(),
    plate: v.string(),
    clearanceType: v.string(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("rejected"),
    ),
    createdAt: v.number(),
  }).index("by_user", ["userId"]),

  hatudRides: defineTable({
    userId: v.string(),
    mode: v.union(v.literal("now"), v.literal("later")),
    vehicle: v.union(
      v.literal("motorcycle"),
      v.literal("tricycle"),
      v.literal("car"),
    ),
    paymentMethod: v.union(v.literal("cash"), v.literal("gcash")),
    pickup: v.object({
      lng: v.number(),
      lat: v.number(),
      label: v.string(),
    }),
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
    status: v.union(
      v.literal("searching"),
      v.literal("scheduled"),
      v.literal("accepted"),
      v.literal("arriving"),
      v.literal("in_progress"),
      v.literal("completed"),
      v.literal("cancelled"),
    ),
    riderId: v.optional(v.string()),
    riderName: v.optional(v.string()),
    riderPhone: v.optional(v.string()),
    riderVehicle: v.optional(v.string()),
    riderPlate: v.optional(v.string()),
    riderLocation: v.optional(
      v.object({
        lng: v.number(),
        lat: v.number(),
      }),
    ),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_rider", ["riderId"]),
});
