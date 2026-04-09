import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.string(),
    imageUrl: v.optional(v.string()),
    role: v.union(v.literal("admin"), v.literal("user")),
    createdAt: v.number(),
  }).index("by_clerk_id", ["clerkId"]),

  rooms: defineTable({
    name: v.string(),
    hostId: v.string(),
    hostName: v.string(),
    status: v.union(
      v.literal("waiting"),
      v.literal("playing"),
      v.literal("finished"),
    ),
    maxPlayers: v.number(), // always 4 for Bridge
    playerIds: v.array(v.string()),
    // Bridge uses a target score (e.g. 100 points), no big blind
    targetScore: v.number(),
    createdAt: v.number(),
  }).index("by_status", ["status"]),

  players: defineTable({
    roomId: v.id("rooms"),
    userId: v.string(),
    name: v.string(),
    avatarUrl: v.optional(v.string()),
    isBot: v.boolean(),
    isReady: v.boolean(),
    isConnected: v.boolean(),
    // Bridge: players are on a team (0 = North/South, 1 = East/West)
    teamIndex: v.number(),
    seatIndex: v.number(), // 0=North, 1=East, 2=South, 3=West
  })
    .index("by_room", ["roomId"])
    .index("by_user_room", ["userId", "roomId"]),

  games: defineTable({
    roomId: v.id("rooms"),

    // Deck & cards
    deck: v.array(v.string()),
    // hands: { [playerId]: ["AS","KH",...] } - each player gets 13 cards
    hands: v.string(), // JSON stringified

    // ── Bidding phase ──────────────────────────────────────────────────
    // phase: "bidding" | "playing" | "finished"
    phase: v.union(
      v.literal("bidding"),
      v.literal("playing"),
      v.literal("finished"),
    ),
    // bids: array of { playerId, bid } in order. bid = "pass"|"1C"|"2NT"|"X"|"XX"|etc.
    bids: v.string(), // JSON
    vulnerable: v.array(v.boolean()),
    // contract: the final contract e.g. { level:3, suit:"NT", declarer:"userId", doubled:0|1|2 }
    contract: v.optional(v.string()), // JSON
    // currentBidderIndex: index into playerOrder
    currentBidderIndex: v.number(),

    // ── Playing phase ──────────────────────────────────────────────────
    // tricks: array of completed tricks [{cards:{[playerId]:card}, winner:playerId}]
    tricks: v.string(), // JSON
    // currentTrick: { [playerId]: card } for the trick in progress
    currentTrick: v.string(), // JSON
    // trickCount per team: [NS_tricks, EW_tricks]
    tricksTaken: v.array(v.number()),
    // whose turn it is to play a card (index into playerOrder)
    currentPlayerIndex: v.number(),
    // dummy's hand is visible once playing starts
    dummyId: v.optional(v.string()),

    // ── Shared ─────────────────────────────────────────────────────────
    dealerIndex: v.number(),
    playerOrder: v.array(v.string()), // [North, East, South, West]
    lastAction: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("finished")),
    handNumber: v.number(),
    createdAt: v.number(),

    // ── Scoring ────────────────────────────────────────────────────────
    // winnerTeam: 0 (NS) | 1 (EW)
    winnerTeam: v.optional(v.number()),
    // scores accumulated: [NS_total, EW_total]
    scores: v.array(v.number()),
    // hand score delta: [NS_delta, EW_delta]
    handScore: v.optional(v.string()), // JSON
  }).index("by_room", ["roomId"]),

  // Per-team score ledger
  scoreLedger: defineTable({
    roomId: v.id("rooms"),
    // teamIndex: 0 = NS, 1 = EW
    teamIndex: v.number(),
    score: v.number(),
    handsPlayed: v.number(),
    handsWon: v.number(),
  })
    .index("by_room", ["roomId"])
    .index("by_room_team", ["roomId", "teamIndex"]),

  messages: defineTable({
    roomId: v.id("rooms"),
    userId: v.string(),
    userName: v.string(),
    text: v.string(),
    createdAt: v.number(),
  }).index("by_room", ["roomId"]),
});
