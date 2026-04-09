// import { v } from "convex/values";
// import { mutation, query, internalMutation } from "./_generated/server";
// import { internal } from "./_generated/api";
// import { Id } from "./_generated/dataModel";
// import type { MutationCtx, QueryCtx } from "./_generated/server";

// // ─── CARD NORMALIZER ────────────────────────────────────────────────────────
// const SUIT_NORMALIZE: Record<string, string> = {
//   "♠": "S",
//   "♥": "H",
//   "♦": "D",
//   "♣": "C",
//   S: "S",
//   H: "H",
//   D: "D",
//   C: "C",
// };

// function normalizeCard(card: string): string {
//   if (!card || card.length < 2) return card;
//   const rank = card.slice(0, -1);
//   const rawSuit = card.slice(-1);
//   const normalizedSuit = SUIT_NORMALIZE[rawSuit] ?? rawSuit;
//   return rank + normalizedSuit;
// }

// function normalizeHand(hand: string[]): string[] {
//   return hand.map(normalizeCard);
// }

// function normalizeHands(
//   handsObj: Record<string, string[]>,
// ): Record<string, string[]> {
//   const normalized: Record<string, string[]> = {};
//   for (const [playerId, hand] of Object.entries(handsObj)) {
//     normalized[playerId] = normalizeHand(hand);
//   }
//   return normalized;
// }

// // ─── Card Types & Deck ────────────────────────────────────────────────────────

// const SUITS = ["S", "H", "D", "C"] as const;
// const RANKS = [
//   "2",
//   "3",
//   "4",
//   "5",
//   "6",
//   "7",
//   "8",
//   "9",
//   "T",
//   "J",
//   "Q",
//   "K",
//   "A",
// ] as const;
// type Suit = (typeof SUITS)[number];
// type Rank = (typeof RANKS)[number];

// const SUIT_ORDER: Record<string, number> = { C: 0, D: 1, H: 2, S: 3 };

// function rankValue(rank: string): number {
//   return RANKS.indexOf(rank as Rank);
// }

// function makeCard(rank: Rank, suit: Suit): string {
//   return rank + suit;
// }

// function parseCard(card: string): { rank: Rank; suit: Suit } {
//   const normalized = normalizeCard(card);
//   return {
//     rank: normalized.slice(0, -1) as Rank,
//     suit: normalized.slice(-1) as Suit,
//   };
// }

// function createDeck(): string[] {
//   const deck: string[] = [];
//   for (const suit of SUITS)
//     for (const rank of RANKS) deck.push(makeCard(rank, suit));
//   return shuffle(deck);
// }

// function shuffle<T>(array: T[]): T[] {
//   const arr = [...array];
//   for (let i = arr.length - 1; i > 0; i--) {
//     const j = Math.floor(Math.random() * (i + 1));
//     [arr[i], arr[j]] = [arr[j], arr[i]];
//   }
//   return arr;
// }

// // ─── Bridge Bid Types ──────────────────────────────────────────────────────────

// type BidSuit = "C" | "D" | "H" | "S" | "NT";
// const BID_SUITS: BidSuit[] = ["C", "D", "H", "S", "NT"];
// const BID_SUIT_ORDER: Record<string, number> = {
//   C: 0,
//   D: 1,
//   H: 2,
//   S: 3,
//   NT: 4,
// };

// interface ParsedBid {
//   type: "pass" | "double" | "redouble" | "contract";
//   level?: number;
//   suit?: BidSuit;
// }

// function parseBid(bid: string): ParsedBid {
//   if (bid === "pass") return { type: "pass" };
//   if (bid === "X") return { type: "double" };
//   if (bid === "XX") return { type: "redouble" };
//   const level = parseInt(bid[0]);
//   const suit = bid.slice(1) as BidSuit;
//   return { type: "contract", level, suit };
// }

// function bidValue(bid: ParsedBid): number {
//   if (bid.type !== "contract" || !bid.level || !bid.suit) return -1;
//   return bid.level * 5 + BID_SUIT_ORDER[bid.suit];
// }

// interface BidEntry {
//   playerId: string;
//   bid: string;
// }

// interface Contract {
//   level: number;
//   suit: BidSuit;
//   declarer: string;
//   doubled: 0 | 1 | 2;
// }

// function isBiddingOver(bids: BidEntry[]): boolean {
//   if (bids.length < 4) return false;
//   if (bids.length === 4 && bids.every((b) => b.bid === "pass")) return true;
//   const last3 = bids.slice(-3);
//   if (last3.every((b) => b.bid === "pass")) {
//     const hasContractBid = bids
//       .slice(0, -3)
//       .some((b) => parseBid(b.bid).type === "contract");
//     return hasContractBid;
//   }
//   return false;
// }

// function determineContract(
//   bids: BidEntry[],
//   playerOrder: string[],
// ): Contract | null {
//   let lastContractBid: BidEntry | null = null;
//   let doubled: 0 | 1 | 2 = 0;

//   for (const b of bids) {
//     const parsed = parseBid(b.bid);
//     if (parsed.type === "contract") {
//       lastContractBid = b;
//       doubled = 0;
//     } else if (parsed.type === "double" && lastContractBid) {
//       doubled = 1;
//     } else if (parsed.type === "redouble" && lastContractBid) {
//       doubled = 2;
//     }
//   }

//   if (!lastContractBid) return null;

//   const parsed = parseBid(lastContractBid.bid);
//   if (parsed.type !== "contract" || !parsed.level || !parsed.suit) return null;

//   const bidderIdx = playerOrder.indexOf(lastContractBid.playerId);
//   const bidderTeam = bidderIdx % 2;

//   let declarer = lastContractBid.playerId;
//   for (const b of bids) {
//     const bParsed = parseBid(b.bid);
//     if (
//       bParsed.type === "contract" &&
//       bParsed.suit === parsed.suit &&
//       playerOrder.indexOf(b.playerId) % 2 === bidderTeam
//     ) {
//       declarer = b.playerId;
//       break;
//     }
//   }

//   return { level: parsed.level, suit: parsed.suit, declarer, doubled };
// }

// // ─── Scoring ───────────────────────────────────────────────────────────────────

// function scoreHand(
//   contract: Contract,
//   tricksTaken: number[],
//   playerOrder: string[],
// ): [number, number] {
//   const declarerIdx = playerOrder.indexOf(contract.declarer);
//   const declarerTeam = declarerIdx % 2;
//   const declarerTricks = tricksTaken[declarerTeam];
//   const requiredTricks = contract.level + 6;
//   const overtricks = declarerTricks - requiredTricks;

//   let declarerScore = 0;
//   let defenderScore = 0;

//   if (overtricks >= 0) {
//     const trickScore = scoreTricks(contract, requiredTricks);
//     const overtrickScore = scoreOvertricks(contract, overtricks);
//     const bonus = contractBonus(contract, trickScore);
//     declarerScore = trickScore + overtrickScore + bonus;
//   } else {
//     const undertricks = -overtricks;
//     defenderScore = scoreUndertricks(contract, undertricks);
//   }

//   if (declarerTeam === 0) {
//     return [declarerScore, defenderScore];
//   } else {
//     return [defenderScore, declarerScore];
//   }
// }

// function isMinorSuit(suit: BidSuit): boolean {
//   return suit === "C" || suit === "D";
// }

// function scoreTricks(contract: Contract, tricksNeeded: number): number {
//   const perTrick = isMinorSuit(contract.suit) ? 20 : 30;
//   const NT_bonus = contract.suit === "NT" ? 10 : 0;
//   let base = perTrick * contract.level + NT_bonus;
//   if (contract.doubled === 1) base *= 2;
//   if (contract.doubled === 2) base *= 4;
//   return base;
// }

// function scoreOvertricks(contract: Contract, overtricks: number): number {
//   if (contract.doubled === 0) {
//     const perTrick = isMinorSuit(contract.suit) ? 20 : 30;
//     return overtricks * perTrick;
//   }
//   if (contract.doubled === 1) return overtricks * 100;
//   return overtricks * 200;
// }

// function contractBonus(contract: Contract, trickScore: number): number {
//   let bonus = 50;
//   if (trickScore >= 100) bonus = 300;
//   if (contract.level >= 6) bonus += 500;
//   if (contract.level === 7) bonus += 750;
//   if (contract.doubled === 1) bonus += 50;
//   if (contract.doubled === 2) bonus += 100;
//   return bonus;
// }

// function scoreUndertricks(contract: Contract, undertricks: number): number {
//   if (contract.doubled === 0) return undertricks * 50;
//   if (contract.doubled === 1) {
//     if (undertricks === 1) return 100;
//     if (undertricks === 2) return 300;
//     return 300 + (undertricks - 2) * 200; // 500, 700, 900...
//   }
//   if (undertricks === 1) return 200;
//   if (undertricks === 2) return 600;
//   return 600 + (undertricks - 2) * 600;
// }

// // ─── Trick Logic ───────────────────────────────────────────────────────────────

// interface TrickEntry {
//   cards: Record<string, string>;
//   leader: string;
//   winner?: string;
// }

// function trickWinner(
//   trick: Record<string, string>,
//   leader: string,
//   trumpSuit: string | null,
//   playerOrder: string[],
// ): string {
//   const leadCard = normalizeCard(trick[leader]);
//   const leadSuit = leadCard.slice(-1);

//   let bestPlayer = leader;
//   let bestCard = leadCard;

//   for (const playerId of playerOrder) {
//     if (!trick[playerId] || playerId === leader) continue;
//     const card = normalizeCard(trick[playerId]);
//     const suit = card.slice(-1);
//     const rank = card.slice(0, -1);
//     const bestSuit = bestCard.slice(-1);
//     const bestRank = bestCard.slice(0, -1);

//     if (trumpSuit && suit === trumpSuit && bestSuit !== trumpSuit) {
//       bestPlayer = playerId;
//       bestCard = card;
//     } else if (trumpSuit && suit === trumpSuit && bestSuit === trumpSuit) {
//       if (rankValue(rank) > rankValue(bestRank)) {
//         bestPlayer = playerId;
//         bestCard = card;
//       }
//     } else if (suit === leadSuit && bestSuit !== trumpSuit) {
//       if (rankValue(rank) > rankValue(bestRank)) {
//         bestPlayer = playerId;
//         bestCard = card;
//       }
//     }
//   }

//   return bestPlayer;
// }

// function getTrickLeader(
//   tricks: TrickEntry[],
//   playerOrder: string[],
//   declarerIdx: number,
// ): string {
//   if (tricks.length === 0) {
//     return playerOrder[(declarerIdx + 1) % 4];
//   }
//   const lastWinner = tricks[tricks.length - 1].winner;
//   if (lastWinner && playerOrder.includes(lastWinner)) return lastWinner;
//   return playerOrder[(declarerIdx + 1) % 4];
// }

// // ─── Bot Bidding ───────────────────────────────────────────────────────────────

// function getBotBid(
//   hand: string[],
//   bids: BidEntry[],
//   playerId: string,
//   playerOrder: string[],
// ): string {
//   const normalizedHand = normalizeHand(hand);

//   const hcp = normalizedHand.reduce((sum, card) => {
//     const rank = card.slice(0, -1);
//     if (rank === "A") return sum + 4;
//     if (rank === "K") return sum + 3;
//     if (rank === "Q") return sum + 2;
//     if (rank === "J") return sum + 1;
//     return sum;
//   }, 0);

//   const suitLen: Record<string, number> = { S: 0, H: 0, D: 0, C: 0 };
//   normalizedHand.forEach((c) => {
//     suitLen[c.slice(-1)] = (suitLen[c.slice(-1)] || 0) + 1;
//   });

//   let currentHighest: ParsedBid | null = null;
//   for (const b of bids) {
//     const p = parseBid(b.bid);
//     if (p.type === "contract") currentHighest = p;
//   }

//   if (!currentHighest) {
//     if (hcp >= 15 && hcp <= 17) return "1NT";
//     if (hcp >= 13) {
//       const longest = Object.entries(suitLen).sort((a, b) => b[1] - a[1])[0][0];
//       return "1" + longest;
//     }
//     if (hcp >= 6) {
//       const longestMajor = suitLen["S"] >= suitLen["H"] ? "S" : "H";
//       if (suitLen[longestMajor] >= 4) return "1" + longestMajor;
//       return "1NT";
//     }
//     return "pass";
//   }

//   const curLevel = currentHighest.level!;
//   const curSuit = currentHighest.suit!;

//   if (hcp < 8) return "pass";

//   if (hcp >= 13) {
//     const bestSuit = suitLen["S"] >= 5 ? "S" : suitLen["H"] >= 5 ? "H" : "NT";
//     const gameLevel = bestSuit === "NT" ? 3 : 4;
//     const newBid: ParsedBid = {
//       type: "contract",
//       level: gameLevel,
//       suit: bestSuit as BidSuit,
//     };
//     if (bidValue(newBid) > bidValue(currentHighest))
//       return `${gameLevel}${bestSuit}`;
//   }

//   return "pass";
// }

// // ─── Bot Card Play ─────────────────────────────────────────────────────────────

// function getBotCard(
//   hand: string[],
//   currentTrick: Record<string, string>,
//   leader: string,
//   trumpSuit: string | null,
//   playerId: string,
// ): string {
//   const normalizedHand = normalizeHand(hand);
//   const normalizedTrick: Record<string, string> = {};
//   for (const [pid, c] of Object.entries(currentTrick)) {
//     normalizedTrick[pid] = normalizeCard(c);
//   }

//   const leadCard = normalizedTrick[leader];

//   if (!leadCard || playerId === leader) {
//     const suitLen: Record<string, number> = {};
//     normalizedHand.forEach((c) => {
//       suitLen[c.slice(-1)] = (suitLen[c.slice(-1)] || 0) + 1;
//     });
//     const longestSuit = Object.entries(suitLen).sort(
//       (a, b) => b[1] - a[1],
//     )[0]?.[0];
//     const suitCards = normalizedHand.filter((c) => c.slice(-1) === longestSuit);
//     return suitCards.sort(
//       (a, b) => rankValue(b.slice(0, -1)) - rankValue(a.slice(0, -1)),
//     )[0];
//   }

//   const leadSuit = leadCard.slice(-1);
//   const followCards = normalizedHand.filter((c) => c.slice(-1) === leadSuit);

//   if (followCards.length > 0) {
//     return followCards.sort(
//       (a, b) => rankValue(a.slice(0, -1)) - rankValue(b.slice(0, -1)),
//     )[0];
//   }

//   if (trumpSuit) {
//     const trumpCards = normalizedHand.filter((c) => c.slice(-1) === trumpSuit);
//     if (trumpCards.length > 0) {
//       return trumpCards.sort(
//         (a, b) => rankValue(a.slice(0, -1)) - rankValue(b.slice(0, -1)),
//       )[0];
//     }
//   }

//   return normalizedHand.sort(
//     (a, b) => rankValue(a.slice(0, -1)) - rankValue(b.slice(0, -1)),
//   )[0];
// }

// // ─── Document interfaces ───────────────────────────────────────────────────────

// interface GameDoc {
//   _id: Id<"games">;
//   _creationTime: number;
//   roomId: Id<"rooms">;
//   deck: string[];
//   hands: string;
//   phase: "bidding" | "playing" | "finished";
//   bids: string;
//   contract?: string;
//   currentBidderIndex: number;
//   tricks: string;
//   currentTrick: string;
//   tricksTaken: number[];
//   currentPlayerIndex: number;
//   dummyId?: string;
//   dealerIndex: number;
//   playerOrder: string[];
//   lastAction?: string;
//   status: "active" | "finished";
//   handNumber: number;
//   createdAt: number;
//   winnerTeam?: number;
//   scores: number[];
//   handScore?: string;
// }

// interface RoomDoc {
//   _id: Id<"rooms">;
//   name: string;
//   hostId: string;
//   hostName: string;
//   status: "waiting" | "playing" | "finished";
//   maxPlayers: number;
//   playerIds: string[];
//   targetScore: number;
//   createdAt: number;
// }

// interface PlayerDoc {
//   _id: Id<"players">;
//   roomId: Id<"rooms">;
//   userId: string;
//   name: string;
//   avatarUrl?: string;
//   isBot: boolean;
//   isReady: boolean;
//   isConnected: boolean;
//   teamIndex: number;
//   seatIndex: number;
// }

// interface ScoreLedgerDoc {
//   _id: Id<"scoreLedger">;
//   roomId: Id<"rooms">;
//   teamIndex: number;
//   score: number;
//   handsPlayed: number;
//   handsWon: number;
// }

// // ─── Helpers ───────────────────────────────────────────────────────────────────

// async function getLatestGame(
//   ctx: MutationCtx | QueryCtx,
//   roomId: Id<"rooms">,
// ): Promise<GameDoc | null> {
//   const doc = await ctx.db
//     .query("games")
//     .withIndex("by_room", (q) => q.eq("roomId", roomId))
//     .order("desc")
//     .first();
//   return doc as GameDoc | null;
// }

// async function getLedger(
//   ctx: MutationCtx,
//   roomId: Id<"rooms">,
//   teamIndex: number,
// ): Promise<ScoreLedgerDoc | null> {
//   const doc = await ctx.db
//     .query("scoreLedger")
//     .withIndex("by_room_team", (q) =>
//       q.eq("roomId", roomId).eq("teamIndex", teamIndex),
//     )
//     .first();
//   return doc as ScoreLedgerDoc | null;
// }

// // ─── Deal Hand ─────────────────────────────────────────────────────────────────

// async function dealHand(
//   ctx: MutationCtx,
//   roomId: Id<"rooms">,
//   room: RoomDoc,
//   players: PlayerDoc[],
//   playerOrder: string[],
//   dealerIndex: number,
//   handNumber: number,
//   scores: number[],
// ): Promise<Id<"games">> {
//   const deck = createDeck();
//   const hands: Record<string, string[]> = {};

//   const sorted = [...players].sort(
//     (a, b) => playerOrder.indexOf(a.userId) - playerOrder.indexOf(b.userId),
//   );
//   for (let i = 0; i < 13; i++) {
//     for (const p of sorted) {
//       if (!hands[p.userId]) hands[p.userId] = [];
//       hands[p.userId].push(deck.pop()!);
//     }
//   }

//   const normalizedHands = normalizeHands(hands);

//   const firstBidderIndex = (dealerIndex + 1) % 4;

//   const gameId = await ctx.db.insert("games", {
//     roomId,
//     deck,
//     hands: JSON.stringify(normalizedHands),
//     phase: "bidding",
//     bids: "[]",
//     currentBidderIndex: firstBidderIndex,
//     tricks: "[]",
//     currentTrick: "{}",
//     tricksTaken: [0, 0],
//     currentPlayerIndex: firstBidderIndex,
//     dealerIndex,
//     playerOrder,
//     lastAction: `Hand #${handNumber} — bidding begins. Dealer: ${sorted[dealerIndex]?.name ?? "Unknown"}`,
//     status: "active",
//     handNumber,
//     createdAt: Date.now(),
//     scores,
//   });

//   return gameId;
// }

// // ─── Queries ───────────────────────────────────────────────────────────────────

// export const getGame = query({
//   args: { roomId: v.id("rooms") },
//   handler: async (ctx, { roomId }) => {
//     return await ctx.db
//       .query("games")
//       .withIndex("by_room", (q) => q.eq("roomId", roomId))
//       .order("desc")
//       .first();
//   },
// });

// export const getPlayerHand = query({
//   args: { roomId: v.id("rooms"), userId: v.string() },
//   handler: async (ctx, { roomId, userId }) => {
//     const game = await ctx.db
//       .query("games")
//       .withIndex("by_room", (q) => q.eq("roomId", roomId))
//       .order("desc")
//       .first();
//     if (!game) return null;
//     const hands = JSON.parse(game.hands) as Record<string, string[]>;
//     return normalizeHand(hands[userId] ?? []);
//   },
// });

// export const getScoreLedger = query({
//   args: { roomId: v.id("rooms") },
//   handler: async (ctx, { roomId }) => {
//     return await ctx.db
//       .query("scoreLedger")
//       .withIndex("by_room", (q) => q.eq("roomId", roomId))
//       .collect();
//   },
// });

// export const getFinishedGames = query({
//   handler: async (ctx) => {
//     return await ctx.db
//       .query("games")
//       .filter((q) => q.eq(q.field("status"), "finished"))
//       .order("desc")
//       .take(100);
//   },
// });

// export const getFinishedGamesForUser = query({
//   args: { userId: v.string() },
//   handler: async (ctx, { userId }) => {
//     const all = await ctx.db
//       .query("games")
//       .filter((q) => q.eq(q.field("status"), "finished"))
//       .order("desc")
//       .take(300);
//     return all.filter((g) => g.playerOrder.includes(userId));
//   },
// });

// // ─── Start Game ────────────────────────────────────────────────────────────────

// export const startGame = mutation({
//   args: { roomId: v.id("rooms"), requesterId: v.string() },
//   handler: async (ctx, { roomId, requesterId }) => {
//     const room = (await ctx.db.get(roomId)) as RoomDoc | null;
//     if (!room) throw new Error("Room not found");
//     if (room.hostId !== requesterId) throw new Error("Only host can start");
//     if (room.playerIds.length !== 4)
//       throw new Error("Bridge requires exactly 4 players");

//     const players = (await ctx.db
//       .query("players")
//       .withIndex("by_room", (q) => q.eq("roomId", roomId))
//       .collect()) as PlayerDoc[];

//     const sorted = players.sort((a, b) => a.seatIndex - b.seatIndex);
//     const playerOrder = sorted.map((p) => p.userId);

//     for (const teamIndex of [0, 1]) {
//       const existing = await getLedger(ctx, roomId, teamIndex);
//       if (!existing) {
//         await ctx.db.insert("scoreLedger", {
//           roomId,
//           teamIndex,
//           score: 0,
//           handsPlayed: 0,
//           handsWon: 0,
//         });
//       }
//     }

//     await dealHand(ctx, roomId, room, sorted, playerOrder, 0, 1, [0, 0]);
//     await ctx.db.patch(roomId, { status: "playing" });

//     const newGame = await getLatestGame(ctx, roomId);
//     if (newGame) {
//       const firstActor = newGame.playerOrder[newGame.currentBidderIndex];
//       if (firstActor.startsWith("bot_")) {
//         await ctx.scheduler.runAfter(1200, internal.game.botBid, { roomId });
//       }
//     }
//   },
// });

// // ─── Place Bid ─────────────────────────────────────────────────────────────────

// export const placeBid = mutation({
//   args: {
//     roomId: v.id("rooms"),
//     userId: v.string(),
//     bid: v.string(),
//   },
//   handler: async (ctx, { roomId, userId, bid }) => {
//     const game = await getLatestGame(ctx, roomId);
//     if (!game || game.status !== "active") throw new Error("No active game");
//     if (game.phase !== "bidding") throw new Error("Not in bidding phase");

//     const currentBidderId = game.playerOrder[game.currentBidderIndex];
//     if (currentBidderId !== userId) throw new Error("Not your turn to bid");

//     const bids = JSON.parse(game.bids) as BidEntry[];

//     const parsed = parseBid(bid);
//     if (parsed.type === "contract") {
//       let currentHighest: ParsedBid | null = null;
//       for (const b of bids) {
//         const p = parseBid(b.bid);
//         if (p.type === "contract") currentHighest = p;
//       }
//       if (currentHighest && bidValue(parsed) <= bidValue(currentHighest)) {
//         throw new Error("Bid must be higher than the current bid");
//       }
//     }

//     bids.push({ playerId: userId, bid });
//     const nextBidderIndex = (game.currentBidderIndex + 1) % 4;

//     if (isBiddingOver(bids)) {
//       const contract = determineContract(bids, game.playerOrder);

//       if (!contract) {
//         await ctx.db.patch(game._id, {
//           bids: JSON.stringify(bids),
//           phase: "finished",
//           status: "finished",
//           lastAction: "All four players passed — hand redealt.",
//         });
//         await ctx.scheduler.runAfter(2000, internal.game.nextHandAuto, {
//           roomId,
//         });
//         return;
//       }

//       const declarerIdx = game.playerOrder.indexOf(contract.declarer);
//       const dummyIdx = (declarerIdx + 2) % 4;
//       const dummyId = game.playerOrder[dummyIdx];
//       const leaderIdx = (declarerIdx + 1) % 4;

//       await ctx.db.patch(game._id, {
//         bids: JSON.stringify(bids),
//         contract: JSON.stringify(contract),
//         phase: "playing",
//         currentPlayerIndex: leaderIdx,
//         dummyId,
//         lastAction: `Contract: ${contract.level}${contract.suit}${contract.doubled === 1 ? "X" : contract.doubled === 2 ? "XX" : ""} by ${userId} — opening lead by ${game.playerOrder[leaderIdx]}`,
//       });

//       const leaderPlayerId = game.playerOrder[leaderIdx];
//       if (leaderPlayerId.startsWith("bot_")) {
//         await ctx.scheduler.runAfter(1200, internal.game.botPlay, { roomId });
//       }
//       return;
//     }

//     await ctx.db.patch(game._id, {
//       bids: JSON.stringify(bids),
//       currentBidderIndex: nextBidderIndex,
//       lastAction: `${userId} bids ${bid}`,
//     });

//     const nextBidder = game.playerOrder[nextBidderIndex];
//     if (nextBidder.startsWith("bot_")) {
//       await ctx.scheduler.runAfter(1000, internal.game.botBid, { roomId });
//     }
//   },
// });

// // ─── Play Card ──────────────────────────────────────────────────────────────────

// export const playCard = mutation({
//   args: {
//     roomId: v.id("rooms"),
//     userId: v.string(),
//     card: v.string(),
//   },
//   handler: async (ctx, { roomId, userId, card }) => {
//     const game = await getLatestGame(ctx, roomId);
//     if (!game || game.status !== "active") throw new Error("No active game");
//     if (game.phase !== "playing") throw new Error("Not in playing phase");

//     const normalizedCard = normalizeCard(card);

//     const currentPlayerId = game.playerOrder[game.currentPlayerIndex];
//     const contract = JSON.parse(game.contract!) as Contract;
//     const dummyId = game.dummyId!;
//     const declarerIdx = game.playerOrder.indexOf(contract.declarer);
//     const declarerId = contract.declarer;

//     // ── Auth: declarer may act for dummy ──────────────────────────────────────
//     const isDummyTurn = currentPlayerId === dummyId;
//     const actualActor = isDummyTurn ? declarerId : currentPlayerId;
//     if (actualActor !== userId) throw new Error("Not your turn");

//     const hands = JSON.parse(game.hands) as Record<string, string[]>;

//     // ── FIX: resolve whose hand to look up ───────────────────────────────────
//     // When it is dummy's turn, currentPlayerId === dummyId and the card must
//     // come from dummy's hand. However the frontend may (due to a UI bug) send
//     // a card from the declarer's own hand instead. We resolve this by:
//     //   1. Always try currentPlayerId (dummy) first — the correct path.
//     //   2. If the card is not found there but IS found in the declarer's hand,
//     //      treat it as a mistake in which hand was displayed and reject with a
//     //      clear message rather than a confusing "Card not in hand" for dummy.
//     // Either way only dummy's hand is mutated; we never consume a declarer card
//     // on dummy's turn.
//     const resolvedPlayerId = currentPlayerId; // always play from the seat whose turn it is
//     const playerHand = hands[resolvedPlayerId] ?? [];

//     if (!playerHand.length) throw new Error("No hand found for current player");

//     const normalizedPlayerHand = normalizeHand(playerHand);

//     // ── Idempotency / stale-click guard ──────────────────────────────────────
//     const currentTrick = JSON.parse(game.currentTrick) as Record<
//       string,
//       string
//     >;
//     if (currentTrick[resolvedPlayerId] === normalizedCard) {
//       console.log("Idempotent call ignored for card:", normalizedCard);
//       return;
//     }

//     // ── Card-in-hand check with clear dummy diagnostics ───────────────────────
//     if (!normalizedPlayerHand.includes(normalizedCard)) {
//       // Extra diagnostic: did the declarer accidentally send one of their own cards?
//       if (isDummyTurn) {
//         const declarerHand = normalizeHand(hands[declarerId] ?? []);
//         if (declarerHand.includes(normalizedCard)) {
//           // The UI sent a card from the declarer's hand on dummy's turn.
//           // This is the frontend "displayHand" bug. Reject with a helpful message.
//           console.error(
//             `[playCard] Declarer sent their own card on dummy's turn.`,
//             `Card: '${normalizedCard}'`,
//             `Dummy hand:`,
//             normalizedPlayerHand,
//             `Declarer hand:`,
//             declarerHand,
//           );
//           throw new Error(
//             "That card belongs to declarer, not dummy. Please click a card from dummy's hand.",
//           );
//         }
//       }
//       console.error(
//         `[playCard] Card not in hand. Sent: '${normalizedCard}' Hand:`,
//         normalizedPlayerHand,
//       );
//       throw new Error("Card not in hand");
//     }

//     // ── Follow-suit validation ────────────────────────────────────────────────
//     const tricks = JSON.parse(game.tricks) as TrickEntry[];
//     const trickKeys = Object.keys(currentTrick);

//     if (trickKeys.length > 0) {
//       const trickLeaderId = getTrickLeader(
//         tricks,
//         game.playerOrder,
//         declarerIdx,
//       );
//       const leadCard = normalizeCard(currentTrick[trickLeaderId] || "");

//       if (leadCard) {
//         const leadSuit = leadCard.slice(-1);
//         const hasSuit = normalizedPlayerHand.some(
//           (c) => c.slice(-1) === leadSuit,
//         );
//         if (hasSuit && normalizedCard.slice(-1) !== leadSuit) {
//           throw new Error("Must follow suit");
//         }
//       }
//     }

//     // ── Remove the card from the correct seat's hand ──────────────────────────
//     hands[resolvedPlayerId] = playerHand.filter(
//       (c) => normalizeCard(c) !== normalizedCard,
//     );
//     currentTrick[resolvedPlayerId] = normalizedCard;

//     const playersInTrick = Object.keys(currentTrick).length;

//     // ── Trick complete ────────────────────────────────────────────────────────
//     if (playersInTrick === 4) {
//       const trickLeaderId = getTrickLeader(
//         tricks,
//         game.playerOrder,
//         declarerIdx,
//       );
//       const trumpSuit = contract.suit === "NT" ? null : contract.suit;
//       const winner = trickWinner(
//         currentTrick,
//         trickLeaderId,
//         trumpSuit,
//         game.playerOrder,
//       );

//       const winnerIdx = game.playerOrder.indexOf(winner);
//       const winnerTeam = winnerIdx % 2;
//       const newTricksTaken = [...game.tricksTaken];
//       newTricksTaken[winnerTeam]++;

//       tricks.push({
//         cards: { ...currentTrick },
//         leader: trickLeaderId,
//         winner,
//       });

//       const totalTricks = tricks.length;

//       if (totalTricks === 13) {
//         const [nsDelta, ewDelta] = scoreHand(
//           contract,
//           newTricksTaken,
//           game.playerOrder,
//         );
//         const newScores = [game.scores[0] + nsDelta, game.scores[1] + ewDelta];
//         const winnerTeamFinal = nsDelta >= ewDelta ? 0 : 1;

//         for (const ti of [0, 1]) {
//           const ledger = await getLedger(ctx, roomId, ti);
//           if (ledger) {
//             await ctx.db.patch(ledger._id, {
//               score: ledger.score + (ti === 0 ? nsDelta : ewDelta),
//               handsPlayed: ledger.handsPlayed + 1,
//               handsWon: ledger.handsWon + (ti === winnerTeamFinal ? 1 : 0),
//             });
//           }
//         }

//         const roomDoc = (await ctx.db.get(roomId)) as RoomDoc | null;
//         const gameOver =
//           roomDoc &&
//           (newScores[0] >= roomDoc.targetScore ||
//             newScores[1] >= roomDoc.targetScore);

//         await ctx.db.patch(game._id, {
//           hands: JSON.stringify(normalizeHands(hands)),
//           tricks: JSON.stringify(tricks),
//           currentTrick: "{}",
//           tricksTaken: newTricksTaken,
//           currentPlayerIndex: game.playerOrder.indexOf(winner),
//           status: "finished",
//           phase: "finished",
//           winnerTeam: winnerTeamFinal,
//           scores: newScores,
//           handScore: JSON.stringify([nsDelta, ewDelta]),
//           lastAction: `Hand complete! NS: ${nsDelta > 0 ? "+" : ""}${nsDelta} / EW: ${ewDelta > 0 ? "+" : ""}${ewDelta}. Total: NS ${newScores[0]} — EW ${newScores[1]}`,
//         });

//         if (gameOver) {
//           await ctx.db.patch(roomId, { status: "finished" });
//         }
//         return;
//       }

//       await ctx.db.patch(game._id, {
//         hands: JSON.stringify(normalizeHands(hands)),
//         tricks: JSON.stringify(tricks),
//         currentTrick: "{}",
//         tricksTaken: newTricksTaken,
//         currentPlayerIndex: winnerIdx,
//         lastAction: `${winner} wins the trick! (${winnerTeam === 0 ? "NS" : "EW"} tricks: ${newTricksTaken[winnerTeam]})`,
//       });

//       const nextPlayer = game.playerOrder[winnerIdx];
//       const nextActual = nextPlayer === dummyId ? declarerId : nextPlayer;
//       if (
//         nextActual.startsWith("bot_") ||
//         (nextPlayer === dummyId && declarerId.startsWith("bot_"))
//       ) {
//         await ctx.scheduler.runAfter(1000, internal.game.botPlay, { roomId });
//       }
//       return;
//     }

//     // ── Mid-trick: advance to next seat ───────────────────────────────────────
//     const nextIdx = (game.currentPlayerIndex + 1) % 4;
//     await ctx.db.patch(game._id, {
//       hands: JSON.stringify(normalizeHands(hands)),
//       currentTrick: JSON.stringify(currentTrick),
//       currentPlayerIndex: nextIdx,
//       lastAction: `${userId} plays ${normalizedCard}`,
//     });

//     const nextPlayer = game.playerOrder[nextIdx];
//     const nextActual = nextPlayer === dummyId ? declarerId : nextPlayer;
//     if (
//       nextActual.startsWith("bot_") ||
//       (nextPlayer === dummyId && declarerId.startsWith("bot_"))
//     ) {
//       await ctx.scheduler.runAfter(800, internal.game.botPlay, { roomId });
//     }
//   },
// });

// // ─── Bot Bid ───────────────────────────────────────────────────────────────────

// export const botBid = internalMutation({
//   args: { roomId: v.id("rooms") },
//   handler: async (ctx, { roomId }) => {
//     const game = await getLatestGame(ctx, roomId);
//     if (!game || game.status !== "active" || game.phase !== "bidding") return;

//     const botId = game.playerOrder[game.currentBidderIndex];
//     if (!botId.startsWith("bot_")) return;

//     const hands = JSON.parse(game.hands) as Record<string, string[]>;
//     const botHand = hands[botId] ?? [];
//     const bids = JSON.parse(game.bids) as BidEntry[];

//     const bid = getBotBid(botHand, bids, botId, game.playerOrder);
//     bids.push({ playerId: botId, bid });
//     const nextBidderIndex = (game.currentBidderIndex + 1) % 4;

//     if (isBiddingOver(bids)) {
//       const contract = determineContract(bids, game.playerOrder);
//       if (!contract) {
//         await ctx.db.patch(game._id, {
//           bids: JSON.stringify(bids),
//           phase: "finished",
//           status: "finished",
//           lastAction: "All four players passed — hand redealt.",
//         });
//         await ctx.scheduler.runAfter(2000, internal.game.nextHandAuto, {
//           roomId,
//         });
//         return;
//       }
//       const declarerIdx = game.playerOrder.indexOf(contract.declarer);
//       const dummyIdx = (declarerIdx + 2) % 4;
//       const dummyId = game.playerOrder[dummyIdx];
//       const leaderIdx = (declarerIdx + 1) % 4;

//       await ctx.db.patch(game._id, {
//         bids: JSON.stringify(bids),
//         contract: JSON.stringify(contract),
//         phase: "playing",
//         currentPlayerIndex: leaderIdx,
//         dummyId,
//         lastAction: `Contract: ${contract.level}${contract.suit} by ${contract.declarer} — opening lead`,
//       });

//       const leaderPlayerId = game.playerOrder[leaderIdx];
//       const isLeaderBot = leaderPlayerId.startsWith("bot_");
//       const isLeaderDummy = leaderPlayerId === dummyId;
//       if (
//         isLeaderBot ||
//         (isLeaderDummy && contract.declarer.startsWith("bot_"))
//       ) {
//         await ctx.scheduler.runAfter(1200, internal.game.botPlay, { roomId });
//       }
//       return;
//     }

//     await ctx.db.patch(game._id, {
//       bids: JSON.stringify(bids),
//       currentBidderIndex: nextBidderIndex,
//       lastAction: `🤖 ${botId} bids ${bid}`,
//     });

//     const nextBidder = game.playerOrder[nextBidderIndex];
//     if (nextBidder.startsWith("bot_")) {
//       await ctx.scheduler.runAfter(900, internal.game.botBid, { roomId });
//     }
//   },
// });

// // ─── Bot Play ──────────────────────────────────────────────────────────────────

// export const botPlay = internalMutation({
//   args: { roomId: v.id("rooms") },
//   handler: async (ctx, { roomId }) => {
//     const game = await getLatestGame(ctx, roomId);
//     if (!game || game.status !== "active" || game.phase !== "playing") return;

//     const contract = JSON.parse(game.contract!) as Contract;
//     const dummyId = game.dummyId!;
//     const declarerId = contract.declarer;
//     const currentPlayerId = game.playerOrder[game.currentPlayerIndex];

//     const actorId = currentPlayerId === dummyId ? declarerId : currentPlayerId;
//     if (!actorId.startsWith("bot_")) return;

//     const hands = JSON.parse(game.hands) as Record<string, string[]>;
//     const tricks = JSON.parse(game.tricks) as TrickEntry[];
//     const currentTrick = JSON.parse(game.currentTrick) as Record<
//       string,
//       string
//     >;
//     const declarerIdx = game.playerOrder.indexOf(declarerId);

//     const trickLeader = getTrickLeader(tricks, game.playerOrder, declarerIdx);
//     const trumpSuit = contract.suit === "NT" ? null : contract.suit;

//     const card = getBotCard(
//       hands[currentPlayerId] ?? [],
//       currentTrick,
//       trickLeader,
//       trumpSuit,
//       currentPlayerId,
//     );

//     hands[currentPlayerId] = (hands[currentPlayerId] ?? []).filter(
//       (c) => normalizeCard(c) !== card,
//     );
//     currentTrick[currentPlayerId] = normalizeCard(card);

//     const playersInTrick = Object.keys(currentTrick).length;

//     if (playersInTrick === 4) {
//       const winner = trickWinner(
//         currentTrick,
//         trickLeader,
//         trumpSuit,
//         game.playerOrder,
//       );
//       const winnerIdx = game.playerOrder.indexOf(winner);
//       const winnerTeam = winnerIdx % 2;
//       const newTricksTaken = [...game.tricksTaken];
//       newTricksTaken[winnerTeam]++;
//       tricks.push({ cards: { ...currentTrick }, leader: trickLeader, winner });

//       if (tricks.length === 13) {
//         const [nsDelta, ewDelta] = scoreHand(
//           contract,
//           newTricksTaken,
//           game.playerOrder,
//         );
//         const newScores = [game.scores[0] + nsDelta, game.scores[1] + ewDelta];
//         const winnerTeamFinal = nsDelta >= ewDelta ? 0 : 1;

//         for (const ti of [0, 1]) {
//           const ledger = await getLedger(ctx, roomId, ti);
//           if (ledger) {
//             await ctx.db.patch(ledger._id, {
//               score: ledger.score + (ti === 0 ? nsDelta : ewDelta),
//               handsPlayed: ledger.handsPlayed + 1,
//               handsWon: ledger.handsWon + (ti === winnerTeamFinal ? 1 : 0),
//             });
//           }
//         }

//         const room = (await ctx.db.get(roomId)) as RoomDoc | null;
//         const gameOver =
//           room &&
//           (newScores[0] >= room.targetScore ||
//             newScores[1] >= room.targetScore);

//         await ctx.db.patch(game._id, {
//           hands: JSON.stringify(normalizeHands(hands)),
//           tricks: JSON.stringify(tricks),
//           currentTrick: "{}",
//           tricksTaken: newTricksTaken,
//           currentPlayerIndex: winnerIdx,
//           status: "finished",
//           phase: "finished",
//           winnerTeam: winnerTeamFinal,
//           scores: newScores,
//           handScore: JSON.stringify([nsDelta, ewDelta]),
//           lastAction: `Hand complete! NS: ${nsDelta > 0 ? "+" : ""}${nsDelta} / EW: ${ewDelta > 0 ? "+" : ""}${ewDelta}`,
//         });
//         if (gameOver) await ctx.db.patch(roomId, { status: "finished" });
//         return;
//       }

//       await ctx.db.patch(game._id, {
//         hands: JSON.stringify(normalizeHands(hands)),
//         tricks: JSON.stringify(tricks),
//         currentTrick: "{}",
//         tricksTaken: newTricksTaken,
//         currentPlayerIndex: winnerIdx,
//         lastAction: `🤖 ${currentPlayerId} plays ${card}. ${winner} wins the trick!`,
//       });

//       const nextPlayer = game.playerOrder[winnerIdx];
//       const nextActual = nextPlayer === dummyId ? declarerId : nextPlayer;
//       if (
//         nextActual.startsWith("bot_") ||
//         (nextPlayer === dummyId && declarerId.startsWith("bot_"))
//       ) {
//         await ctx.scheduler.runAfter(800, internal.game.botPlay, { roomId });
//       }
//       return;
//     }

//     const nextIdx = (game.currentPlayerIndex + 1) % 4;
//     await ctx.db.patch(game._id, {
//       hands: JSON.stringify(normalizeHands(hands)),
//       currentTrick: JSON.stringify(currentTrick),
//       currentPlayerIndex: nextIdx,
//       lastAction: `🤖 ${currentPlayerId} plays ${card}`,
//     });

//     const nextPlayer = game.playerOrder[nextIdx];
//     const nextActual = nextPlayer === dummyId ? declarerId : nextPlayer;
//     if (
//       nextActual.startsWith("bot_") ||
//       (nextPlayer === dummyId && declarerId.startsWith("bot_"))
//     ) {
//       await ctx.scheduler.runAfter(700, internal.game.botPlay, { roomId });
//     }
//   },
// });

// // ─── Next Hand ────────────────────────────────────────────────────────────────

// export const nextHandAuto = internalMutation({
//   args: { roomId: v.id("rooms") },
//   handler: async (ctx, { roomId }) => {
//     const room = (await ctx.db.get(roomId)) as RoomDoc | null;
//     if (!room || room.status !== "playing") return;

//     const finishedGame = await getLatestGame(ctx, roomId);
//     if (!finishedGame || finishedGame.status !== "finished") return;

//     const players = (await ctx.db
//       .query("players")
//       .withIndex("by_room", (q) => q.eq("roomId", roomId))
//       .collect()) as PlayerDoc[];

//     const sorted = players.sort(
//       (a, b) =>
//         finishedGame.playerOrder.indexOf(a.userId) -
//         finishedGame.playerOrder.indexOf(b.userId),
//     );
//     const playerOrder = finishedGame.playerOrder;
//     const newDealerIndex = (finishedGame.dealerIndex + 1) % 4;

//     await dealHand(
//       ctx,
//       roomId,
//       room,
//       sorted,
//       playerOrder,
//       newDealerIndex,
//       finishedGame.handNumber + 1,
//       finishedGame.scores,
//     );

//     const newGame = await getLatestGame(ctx, roomId);
//     if (newGame) {
//       const firstBidder = newGame.playerOrder[newGame.currentBidderIndex];
//       if (firstBidder.startsWith("bot_")) {
//         await ctx.scheduler.runAfter(1200, internal.game.botBid, { roomId });
//       }
//     }
//   },
// });

// export const nextHand = mutation({
//   args: { roomId: v.id("rooms"), requesterId: v.string() },
//   handler: async (ctx, { roomId, requesterId }) => {
//     const room = (await ctx.db.get(roomId)) as RoomDoc | null;
//     if (!room) throw new Error("Room not found");

//     const finishedGame = await getLatestGame(ctx, roomId);
//     if (!finishedGame || finishedGame.status !== "finished")
//       throw new Error("Hand not finished");

//     const players = (await ctx.db
//       .query("players")
//       .withIndex("by_room", (q) => q.eq("roomId", roomId))
//       .collect()) as PlayerDoc[];

//     const sorted = players.sort(
//       (a, b) =>
//         finishedGame.playerOrder.indexOf(a.userId) -
//         finishedGame.playerOrder.indexOf(b.userId),
//     );

//     const newDealerIndex = (finishedGame.dealerIndex + 1) % 4;
//     await dealHand(
//       ctx,
//       roomId,
//       room,
//       sorted,
//       finishedGame.playerOrder,
//       newDealerIndex,
//       finishedGame.handNumber + 1,
//       finishedGame.scores,
//     );

//     const newGame = await getLatestGame(ctx, roomId);
//     if (newGame) {
//       const firstBidder = newGame.playerOrder[newGame.currentBidderIndex];
//       if (firstBidder.startsWith("bot_")) {
//         await ctx.scheduler.runAfter(1200, internal.game.botBid, { roomId });
//       }
//     }
//   },
// });

import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";

// ─── CARD NORMALIZER ────────────────────────────────────────────────────────
const SUIT_NORMALIZE: Record<string, string> = {
  "♠": "S",
  "♥": "H",
  "♦": "D",
  "♣": "C",
  S: "S",
  H: "H",
  D: "D",
  C: "C",
};

function normalizeCard(card: string): string {
  if (!card || card.length < 2) return card;
  const rank = card.slice(0, -1);
  const rawSuit = card.slice(-1);
  const normalizedSuit = SUIT_NORMALIZE[rawSuit] ?? rawSuit;
  return rank + normalizedSuit;
}

function normalizeHand(hand: string[]): string[] {
  return hand.map(normalizeCard);
}

function normalizeHands(
  handsObj: Record<string, string[]>,
): Record<string, string[]> {
  const normalized: Record<string, string[]> = {};
  for (const [playerId, hand] of Object.entries(handsObj)) {
    normalized[playerId] = normalizeHand(hand);
  }
  return normalized;
}

// ─── Card Types & Deck ────────────────────────────────────────────────────────

const SUITS = ["S", "H", "D", "C"] as const;
const RANKS = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "T",
  "J",
  "Q",
  "K",
  "A",
] as const;
type Suit = (typeof SUITS)[number];
type Rank = (typeof RANKS)[number];

function rankValue(rank: string): number {
  return RANKS.indexOf(rank as Rank);
}

function makeCard(rank: Rank, suit: Suit): string {
  return rank + suit;
}

function parseCard(card: string): { rank: Rank; suit: Suit } {
  const normalized = normalizeCard(card);
  return {
    rank: normalized.slice(0, -1) as Rank,
    suit: normalized.slice(-1) as Suit,
  };
}

function createDeck(): string[] {
  const deck: string[] = [];
  for (const suit of SUITS)
    for (const rank of RANKS) deck.push(makeCard(rank, suit));
  return shuffle(deck);
}

function shuffle<T>(array: T[]): T[] {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─── Bridge Bid Types ──────────────────────────────────────────────────────────

type BidSuit = "C" | "D" | "H" | "S" | "NT";
const BID_SUITS: BidSuit[] = ["C", "D", "H", "S", "NT"];
const BID_SUIT_ORDER: Record<string, number> = {
  C: 0,
  D: 1,
  H: 2,
  S: 3,
  NT: 4,
};

interface ParsedBid {
  type: "pass" | "double" | "redouble" | "contract";
  level?: number;
  suit?: BidSuit;
}

function parseBid(bid: string): ParsedBid {
  if (bid === "pass") return { type: "pass" };
  if (bid === "X") return { type: "double" };
  if (bid === "XX") return { type: "redouble" };
  const level = parseInt(bid[0]);
  const suit = bid.slice(1) as BidSuit;
  return { type: "contract", level, suit };
}

function bidValue(bid: ParsedBid): number {
  if (bid.type !== "contract" || !bid.level || !bid.suit) return -1;
  return bid.level * 5 + BID_SUIT_ORDER[bid.suit];
}

interface BidEntry {
  playerId: string;
  bid: string;
}

interface Contract {
  level: number;
  suit: BidSuit;
  declarer: string;
  doubled: 0 | 1 | 2;
}

// ─── Bidding Helpers ────────────────────────────────────────────────────────

function isBiddingOver(bids: BidEntry[]): boolean {
  if (bids.length < 4) return false;
  if (bids.length === 4 && bids.every((b) => b.bid === "pass")) return true;
  const last3 = bids.slice(-3);
  if (last3.every((b) => b.bid === "pass")) {
    const hasContractBid = bids
      .slice(0, -3)
      .some((b) => parseBid(b.bid).type === "contract");
    return hasContractBid;
  }
  return false;
}

function determineContract(
  bids: BidEntry[],
  playerOrder: string[],
): Contract | null {
  let lastContractBid: BidEntry | null = null;
  let doubled: 0 | 1 | 2 = 0;

  for (const b of bids) {
    const parsed = parseBid(b.bid);
    if (parsed.type === "contract") {
      lastContractBid = b;
      doubled = 0;
    } else if (parsed.type === "double" && lastContractBid) {
      doubled = 1;
    } else if (parsed.type === "redouble" && lastContractBid) {
      doubled = 2;
    }
  }

  if (!lastContractBid) return null;

  const parsed = parseBid(lastContractBid.bid);
  if (parsed.type !== "contract" || !parsed.level || !parsed.suit) return null;

  const bidderIdx = playerOrder.indexOf(lastContractBid.playerId);
  const bidderTeam = bidderIdx % 2;

  let declarer = lastContractBid.playerId;
  for (const b of bids) {
    const bParsed = parseBid(b.bid);
    if (
      bParsed.type === "contract" &&
      bParsed.suit === parsed.suit &&
      playerOrder.indexOf(b.playerId) % 2 === bidderTeam
    ) {
      declarer = b.playerId;
      break;
    }
  }

  return { level: parsed.level, suit: parsed.suit, declarer, doubled };
}

// ─── Scoring with Vulnerability ─────────────────────────────────────────────

function scoreHand(
  contract: Contract,
  tricksTaken: number[],
  playerOrder: string[],
  vulnerable: [boolean, boolean],
): [number, number] {
  const declarerIdx = playerOrder.indexOf(contract.declarer);
  const declarerTeam = declarerIdx % 2;
  const isVul = vulnerable[declarerTeam];

  const declarerTricks = tricksTaken[declarerTeam];
  const requiredTricks = contract.level + 6;
  const overtricks = declarerTricks - requiredTricks;

  let declarerScore = 0;
  let defenderScore = 0;

  if (overtricks >= 0) {
    const trickScore = scoreTricks(contract, requiredTricks);
    const overtrickScore = scoreOvertricks(contract, overtricks, isVul);
    const bonus = contractBonus(contract, trickScore, isVul);
    declarerScore = trickScore + overtrickScore + bonus;
  } else {
    const undertricks = -overtricks;
    defenderScore = scoreUndertricks(contract, undertricks, isVul);
  }

  return declarerTeam === 0
    ? [declarerScore, defenderScore]
    : [defenderScore, declarerScore];
}

function isMinorSuit(suit: BidSuit): boolean {
  return suit === "C" || suit === "D";
}

function scoreTricks(contract: Contract, tricksNeeded: number): number {
  const perTrick = isMinorSuit(contract.suit) ? 20 : 30;
  const NT_bonus = contract.suit === "NT" ? 10 : 0;
  let base = perTrick * contract.level + NT_bonus;
  if (contract.doubled === 1) base *= 2;
  if (contract.doubled === 2) base *= 4;
  return base;
}

function scoreOvertricks(
  contract: Contract,
  overtricks: number,
  vulnerable: boolean,
): number {
  if (contract.doubled === 0) {
    const perTrick = isMinorSuit(contract.suit) ? 20 : 30;
    return overtricks * perTrick;
  }
  return overtricks * (vulnerable ? 200 : 100);
}

function contractBonus(
  contract: Contract,
  trickScore: number,
  vulnerable: boolean,
): number {
  let bonus = 50;
  if (trickScore >= 100) bonus = 300;
  if (contract.level >= 6) bonus += vulnerable ? 750 : 500;
  if (contract.level === 7) bonus += vulnerable ? 1500 : 1000;
  if (contract.doubled === 1) bonus += 50;
  if (contract.doubled === 2) bonus += 100;
  return bonus;
}

function scoreUndertricks(
  contract: Contract,
  undertricks: number,
  vulnerable: boolean,
): number {
  if (contract.doubled === 0) return undertricks * (vulnerable ? 100 : 50);

  if (contract.doubled === 1) {
    if (undertricks === 1) return vulnerable ? 200 : 100;
    if (undertricks === 2) return vulnerable ? 500 : 300;
    return 300 + (undertricks - 2) * (vulnerable ? 300 : 200);
  }

  // redoubled
  if (undertricks === 1) return vulnerable ? 400 : 200;
  if (undertricks === 2) return vulnerable ? 1200 : 600;
  return 600 + (undertricks - 2) * (vulnerable ? 600 : 400);
}

// ─── Trick Logic ───────────────────────────────────────────────────────────────

interface TrickEntry {
  cards: Record<string, string>;
  leader: string;
  winner?: string;
}

function trickWinner(
  trick: Record<string, string>,
  leader: string,
  trumpSuit: string | null,
  playerOrder: string[],
): string {
  const leadCard = normalizeCard(trick[leader]);
  const leadSuit = leadCard.slice(-1);

  let bestPlayer = leader;
  let bestCard = leadCard;

  for (const playerId of playerOrder) {
    if (!trick[playerId] || playerId === leader) continue;
    const card = normalizeCard(trick[playerId]);
    const suit = card.slice(-1);
    const rank = card.slice(0, -1);
    const bestSuit = bestCard.slice(-1);
    const bestRank = bestCard.slice(0, -1);

    if (trumpSuit && suit === trumpSuit && bestSuit !== trumpSuit) {
      bestPlayer = playerId;
      bestCard = card;
    } else if (trumpSuit && suit === trumpSuit && bestSuit === trumpSuit) {
      if (rankValue(rank) > rankValue(bestRank)) {
        bestPlayer = playerId;
        bestCard = card;
      }
    } else if (suit === leadSuit && bestSuit !== trumpSuit) {
      if (rankValue(rank) > rankValue(bestRank)) {
        bestPlayer = playerId;
        bestCard = card;
      }
    }
  }

  return bestPlayer;
}

function getTrickLeader(
  tricks: TrickEntry[],
  playerOrder: string[],
  declarerIdx: number,
): string {
  if (tricks.length === 0) {
    return playerOrder[(declarerIdx + 1) % 4];
  }
  const lastWinner = tricks[tricks.length - 1].winner;
  if (lastWinner && playerOrder.includes(lastWinner)) return lastWinner;
  return playerOrder[(declarerIdx + 1) % 4];
}

// ─── Bot Bidding ───────────────────────────────────────────────────────────────

function getBotBid(
  hand: string[],
  bids: BidEntry[],
  playerId: string,
  playerOrder: string[],
): string {
  const normalizedHand = normalizeHand(hand);

  const hcp = normalizedHand.reduce((sum, card) => {
    const rank = card.slice(0, -1);
    if (rank === "A") return sum + 4;
    if (rank === "K") return sum + 3;
    if (rank === "Q") return sum + 2;
    if (rank === "J") return sum + 1;
    return sum;
  }, 0);

  const suitLen: Record<string, number> = { S: 0, H: 0, D: 0, C: 0 };
  normalizedHand.forEach((c) => {
    suitLen[c.slice(-1)] = (suitLen[c.slice(-1)] || 0) + 1;
  });

  let currentHighest: ParsedBid | null = null;
  for (const b of bids) {
    const p = parseBid(b.bid);
    if (p.type === "contract") currentHighest = p;
  }

  if (!currentHighest) {
    if (hcp >= 15 && hcp <= 17) return "1NT";
    if (hcp >= 13) {
      const longest = Object.entries(suitLen).sort((a, b) => b[1] - a[1])[0][0];
      return "1" + longest;
    }
    if (hcp >= 6) {
      const longestMajor = suitLen["S"] >= suitLen["H"] ? "S" : "H";
      if (suitLen[longestMajor] >= 4) return "1" + longestMajor;
      return "1NT";
    }
    return "pass";
  }

  if (hcp < 8) return "pass";

  if (hcp >= 13) {
    const bestSuit = suitLen["S"] >= 5 ? "S" : suitLen["H"] >= 5 ? "H" : "NT";
    const gameLevel = bestSuit === "NT" ? 3 : 4;
    const newBid: ParsedBid = {
      type: "contract",
      level: gameLevel,
      suit: bestSuit as BidSuit,
    };
    if (bidValue(newBid) > bidValue(currentHighest))
      return `${gameLevel}${bestSuit}`;
  }

  return "pass";
}

// ─── Bot Card Play ─────────────────────────────────────────────────────────────

function getBotCard(
  hand: string[],
  currentTrick: Record<string, string>,
  leader: string,
  trumpSuit: string | null,
  playerId: string,
): string {
  const normalizedHand = normalizeHand(hand);
  const normalizedTrick: Record<string, string> = {};
  for (const [pid, c] of Object.entries(currentTrick)) {
    normalizedTrick[pid] = normalizeCard(c);
  }

  const leadCard = normalizedTrick[leader];

  if (!leadCard || playerId === leader) {
    const suitLen: Record<string, number> = {};
    normalizedHand.forEach((c) => {
      suitLen[c.slice(-1)] = (suitLen[c.slice(-1)] || 0) + 1;
    });
    const longestSuit = Object.entries(suitLen).sort(
      (a, b) => b[1] - a[1],
    )[0]?.[0];
    const suitCards = normalizedHand.filter((c) => c.slice(-1) === longestSuit);
    return suitCards.sort(
      (a, b) => rankValue(b.slice(0, -1)) - rankValue(a.slice(0, -1)),
    )[0];
  }

  const leadSuit = leadCard.slice(-1);
  const followCards = normalizedHand.filter((c) => c.slice(-1) === leadSuit);

  if (followCards.length > 0) {
    return followCards.sort(
      (a, b) => rankValue(a.slice(0, -1)) - rankValue(b.slice(0, -1)),
    )[0];
  }

  if (trumpSuit) {
    const trumpCards = normalizedHand.filter((c) => c.slice(-1) === trumpSuit);
    if (trumpCards.length > 0) {
      return trumpCards.sort(
        (a, b) => rankValue(a.slice(0, -1)) - rankValue(b.slice(0, -1)),
      )[0];
    }
  }

  return normalizedHand.sort(
    (a, b) => rankValue(a.slice(0, -1)) - rankValue(b.slice(0, -1)),
  )[0];
}

// ─── Document Interfaces ───────────────────────────────────────────────────────

interface GameDoc {
  _id: Id<"games">;
  _creationTime: number;
  roomId: Id<"rooms">;
  deck: string[];
  hands: string;
  phase: "bidding" | "playing" | "finished";
  bids: string;
  contract?: string;
  currentBidderIndex: number;
  tricks: string;
  currentTrick: string;
  tricksTaken: number[];
  currentPlayerIndex: number;
  dummyId?: string;
  dealerIndex: number;
  playerOrder: string[];
  lastAction?: string;
  status: "active" | "finished";
  handNumber: number;
  createdAt: number;
  winnerTeam?: number;
  scores: number[];
  handScore?: string;
  vulnerable: [boolean, boolean]; // [NS vulnerable, EW vulnerable]
}

interface RoomDoc {
  _id: Id<"rooms">;
  name: string;
  hostId: string;
  hostName: string;
  status: "waiting" | "playing" | "finished";
  maxPlayers: number;
  playerIds: string[];
  targetScore: number;
  createdAt: number;
}

interface PlayerDoc {
  _id: Id<"players">;
  roomId: Id<"rooms">;
  userId: string;
  name: string;
  avatarUrl?: string;
  isBot: boolean;
  isReady: boolean;
  isConnected: boolean;
  teamIndex: number;
  seatIndex: number;
}

interface ScoreLedgerDoc {
  _id: Id<"scoreLedger">;
  roomId: Id<"rooms">;
  teamIndex: number;
  score: number;
  handsPlayed: number;
  handsWon: number;
}

// ─── Helpers ───────────────────────────────────────────────────────────────────

async function getLatestGame(
  ctx: MutationCtx | QueryCtx,
  roomId: Id<"rooms">,
): Promise<GameDoc | null> {
  const doc = await ctx.db
    .query("games")
    .withIndex("by_room", (q) => q.eq("roomId", roomId))
    .order("desc")
    .first();
  return doc as GameDoc | null;
}

async function getLedger(
  ctx: MutationCtx,
  roomId: Id<"rooms">,
  teamIndex: number,
): Promise<ScoreLedgerDoc | null> {
  const doc = await ctx.db
    .query("scoreLedger")
    .withIndex("by_room_team", (q) =>
      q.eq("roomId", roomId).eq("teamIndex", teamIndex),
    )
    .first();
  return doc as ScoreLedgerDoc | null;
}

// ─── Deal Hand with Vulnerability ─────────────────────────────────────────────

async function dealHand(
  ctx: MutationCtx,
  roomId: Id<"rooms">,
  room: RoomDoc,
  players: PlayerDoc[],
  playerOrder: string[],
  dealerIndex: number,
  handNumber: number,
  scores: number[],
): Promise<Id<"games">> {
  const deck = createDeck();
  const hands: Record<string, string[]> = {};

  const sorted = [...players].sort(
    (a, b) => playerOrder.indexOf(a.userId) - playerOrder.indexOf(b.userId),
  );
  for (let i = 0; i < 13; i++) {
    for (const p of sorted) {
      if (!hands[p.userId]) hands[p.userId] = [];
      hands[p.userId].push(deck.pop()!);
    }
  }

  const normalizedHands = normalizeHands(hands);

  // Vulnerability cycle: none, NS, EW, both (repeating every 4 hands)
  const vulIndex = (handNumber - 1) % 4;
  const vulnerable: [boolean, boolean] =
    vulIndex === 0
      ? [false, false]
      : vulIndex === 1
        ? [true, false]
        : vulIndex === 2
          ? [false, true]
          : [true, true];

  const firstBidderIndex = (dealerIndex + 1) % 4;

  const gameId = await ctx.db.insert("games", {
    roomId,
    deck,
    hands: JSON.stringify(normalizedHands),
    phase: "bidding",
    bids: "[]",
    currentBidderIndex: firstBidderIndex,
    tricks: "[]",
    currentTrick: "{}",
    tricksTaken: [0, 0],
    currentPlayerIndex: firstBidderIndex,
    dealerIndex,
    playerOrder,
    lastAction: `Hand #${handNumber} — bidding begins. Dealer: ${sorted[dealerIndex]?.name ?? "Unknown"}`,
    status: "active",
    handNumber,
    createdAt: Date.now(),
    scores,
    vulnerable,
  });

  return gameId;
}

// ─── Queries ───────────────────────────────────────────────────────────────────

export const getGame = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    return await ctx.db
      .query("games")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .order("desc")
      .first();
  },
});

export const getPlayerHand = query({
  args: { roomId: v.id("rooms"), userId: v.string() },
  handler: async (ctx, { roomId, userId }) => {
    const game = await ctx.db
      .query("games")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .order("desc")
      .first();
    if (!game) return null;
    const hands = JSON.parse(game.hands) as Record<string, string[]>;
    return normalizeHand(hands[userId] ?? []);
  },
});

export const getScoreLedger = query({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    return await ctx.db
      .query("scoreLedger")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect();
  },
});

export const getFinishedGames = query({
  handler: async (ctx) => {
    return await ctx.db
      .query("games")
      .filter((q) => q.eq(q.field("status"), "finished"))
      .order("desc")
      .take(100);
  },
});

export const getFinishedGamesForUser = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    const all = await ctx.db
      .query("games")
      .filter((q) => q.eq(q.field("status"), "finished"))
      .order("desc")
      .take(300);
    return all.filter((g) => g.playerOrder.includes(userId));
  },
});

// ─── Start Game ────────────────────────────────────────────────────────────────

export const startGame = mutation({
  args: { roomId: v.id("rooms"), requesterId: v.string() },
  handler: async (ctx, { roomId, requesterId }) => {
    const room = (await ctx.db.get(roomId)) as RoomDoc | null;
    if (!room) throw new Error("Room not found");
    if (room.hostId !== requesterId) throw new Error("Only host can start");
    if (room.playerIds.length !== 4)
      throw new Error("Bridge requires exactly 4 players");

    const players = (await ctx.db
      .query("players")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect()) as PlayerDoc[];

    const sorted = players.sort((a, b) => a.seatIndex - b.seatIndex);
    const playerOrder = sorted.map((p) => p.userId);

    for (const teamIndex of [0, 1]) {
      const existing = await getLedger(ctx, roomId, teamIndex);
      if (!existing) {
        await ctx.db.insert("scoreLedger", {
          roomId,
          teamIndex,
          score: 0,
          handsPlayed: 0,
          handsWon: 0,
        });
      }
    }

    await dealHand(ctx, roomId, room, sorted, playerOrder, 0, 1, [0, 0]);
    await ctx.db.patch(roomId, { status: "playing" });

    const newGame = await getLatestGame(ctx, roomId);
    if (newGame) {
      const firstActor = newGame.playerOrder[newGame.currentBidderIndex];
      if (firstActor.startsWith("bot_")) {
        await ctx.scheduler.runAfter(1200, internal.game.botBid, { roomId });
      }
    }
  },
});

// ─── Place Bid ─────────────────────────────────────────────────────────────────

export const placeBid = mutation({
  args: {
    roomId: v.id("rooms"),
    userId: v.string(),
    bid: v.string(),
  },
  handler: async (ctx, { roomId, userId, bid }) => {
    const game = await getLatestGame(ctx, roomId);
    if (!game || game.status !== "active") throw new Error("No active game");
    if (game.phase !== "bidding") throw new Error("Not in bidding phase");

    const currentBidderId = game.playerOrder[game.currentBidderIndex];
    if (currentBidderId !== userId) throw new Error("Not your turn to bid");

    const bids = JSON.parse(game.bids) as BidEntry[];

    const parsed = parseBid(bid);
    if (parsed.type === "contract") {
      let currentHighest: ParsedBid | null = null;
      for (const b of bids) {
        const p = parseBid(b.bid);
        if (p.type === "contract") currentHighest = p;
      }
      if (currentHighest && bidValue(parsed) <= bidValue(currentHighest)) {
        throw new Error("Bid must be higher than the current bid");
      }
    }

    bids.push({ playerId: userId, bid });
    const nextBidderIndex = (game.currentBidderIndex + 1) % 4;

    if (isBiddingOver(bids)) {
      const contract = determineContract(bids, game.playerOrder);

      if (!contract) {
        await ctx.db.patch(game._id, {
          bids: JSON.stringify(bids),
          phase: "finished",
          status: "finished",
          lastAction: "All four players passed — hand redealt.",
        });
        await ctx.scheduler.runAfter(2000, internal.game.nextHandAuto, {
          roomId,
        });
        return;
      }

      const declarerIdx = game.playerOrder.indexOf(contract.declarer);
      const dummyIdx = (declarerIdx + 2) % 4;
      const dummyId = game.playerOrder[dummyIdx];
      const leaderIdx = (declarerIdx + 1) % 4;

      await ctx.db.patch(game._id, {
        bids: JSON.stringify(bids),
        contract: JSON.stringify(contract),
        phase: "playing",
        currentPlayerIndex: leaderIdx,
        dummyId,
        lastAction: `Contract: ${contract.level}${contract.suit}${contract.doubled === 1 ? "X" : contract.doubled === 2 ? "XX" : ""} by ${userId} — opening lead by ${game.playerOrder[leaderIdx]}`,
      });

      const leaderPlayerId = game.playerOrder[leaderIdx];
      if (leaderPlayerId.startsWith("bot_")) {
        await ctx.scheduler.runAfter(1200, internal.game.botPlay, { roomId });
      }
      return;
    }

    await ctx.db.patch(game._id, {
      bids: JSON.stringify(bids),
      currentBidderIndex: nextBidderIndex,
      lastAction: `${userId} bids ${bid}`,
    });

    const nextBidder = game.playerOrder[nextBidderIndex];
    if (nextBidder.startsWith("bot_")) {
      await ctx.scheduler.runAfter(1000, internal.game.botBid, { roomId });
    }
  },
});

// ─── Play Card ──────────────────────────────────────────────────────────────────

export const playCard = mutation({
  args: {
    roomId: v.id("rooms"),
    userId: v.string(),
    card: v.string(),
  },
  handler: async (ctx, { roomId, userId, card }) => {
    const game = await getLatestGame(ctx, roomId);
    if (!game || game.status !== "active") throw new Error("No active game");
    if (game.phase !== "playing") throw new Error("Not in playing phase");

    const normalizedCard = normalizeCard(card);

    const currentPlayerId = game.playerOrder[game.currentPlayerIndex];
    const contract = JSON.parse(game.contract!) as Contract;
    const dummyId = game.dummyId!;
    const declarerIdx = game.playerOrder.indexOf(contract.declarer);
    const declarerId = contract.declarer;

    // ── Auth: declarer may act for dummy ──────────────────────────────────────
    const isDummyTurn = currentPlayerId === dummyId;
    const actualActor = isDummyTurn ? declarerId : currentPlayerId;
    if (actualActor !== userId) throw new Error("Not your turn");

    const hands = JSON.parse(game.hands) as Record<string, string[]>;

    // Always play from the seat whose turn it is
    const resolvedPlayerId = currentPlayerId;
    const playerHand = hands[resolvedPlayerId] ?? [];

    if (!playerHand.length) throw new Error("No hand found for current player");

    const normalizedPlayerHand = normalizeHand(playerHand);

    // ── Idempotency / stale-click guard ──────────────────────────────────────
    const currentTrick = JSON.parse(game.currentTrick) as Record<
      string,
      string
    >;
    if (currentTrick[resolvedPlayerId] === normalizedCard) {
      console.log("Idempotent call ignored for card:", normalizedCard);
      return;
    }

    // ── Card-in-hand check with clear dummy diagnostics ───────────────────────
    if (!normalizedPlayerHand.includes(normalizedCard)) {
      if (isDummyTurn) {
        const declarerHand = normalizeHand(hands[declarerId] ?? []);
        if (declarerHand.includes(normalizedCard)) {
          console.error(
            `[playCard] Declarer sent their own card on dummy's turn.`,
            `Card: '${normalizedCard}'`,
            `Dummy hand:`,
            normalizedPlayerHand,
            `Declarer hand:`,
            declarerHand,
          );
          throw new Error(
            "That card belongs to declarer, not dummy. Please click a card from dummy's hand.",
          );
        }
      }
      console.error(
        `[playCard] Card not in hand. Sent: '${normalizedCard}' Hand:`,
        normalizedPlayerHand,
      );
      throw new Error("Card not in hand");
    }

    // ── Follow-suit validation ────────────────────────────────────────────────
    const tricks = JSON.parse(game.tricks) as TrickEntry[];
    const trickKeys = Object.keys(currentTrick);

    if (trickKeys.length > 0) {
      const trickLeaderId = getTrickLeader(
        tricks,
        game.playerOrder,
        declarerIdx,
      );
      const leadCard = normalizeCard(currentTrick[trickLeaderId] || "");

      if (leadCard) {
        const leadSuit = leadCard.slice(-1);
        const hasSuit = normalizedPlayerHand.some(
          (c) => c.slice(-1) === leadSuit,
        );
        if (hasSuit && normalizedCard.slice(-1) !== leadSuit) {
          throw new Error("Must follow suit");
        }
      }
    }

    // ── Remove the card from the correct seat's hand ──────────────────────────
    hands[resolvedPlayerId] = playerHand.filter(
      (c) => normalizeCard(c) !== normalizedCard,
    );
    currentTrick[resolvedPlayerId] = normalizedCard;

    const playersInTrick = Object.keys(currentTrick).length;

    // ── Trick complete ────────────────────────────────────────────────────────
    if (playersInTrick === 4) {
      const trickLeaderId = getTrickLeader(
        tricks,
        game.playerOrder,
        declarerIdx,
      );
      const trumpSuit = contract.suit === "NT" ? null : contract.suit;
      const winner = trickWinner(
        currentTrick,
        trickLeaderId,
        trumpSuit,
        game.playerOrder,
      );

      const winnerIdx = game.playerOrder.indexOf(winner);
      const winnerTeam = winnerIdx % 2;
      const newTricksTaken = [...game.tricksTaken];
      newTricksTaken[winnerTeam]++;

      tricks.push({
        cards: { ...currentTrick },
        leader: trickLeaderId,
        winner,
      });

      const totalTricks = tricks.length;

      if (totalTricks === 13) {
        const [nsDelta, ewDelta] = scoreHand(
          contract,
          newTricksTaken,
          game.playerOrder,
          game.vulnerable,
        );
        const newScores = [game.scores[0] + nsDelta, game.scores[1] + ewDelta];
        const winnerTeamFinal = nsDelta >= ewDelta ? 0 : 1;

        for (const ti of [0, 1]) {
          const ledger = await getLedger(ctx, roomId, ti);
          if (ledger) {
            await ctx.db.patch(ledger._id, {
              score: ledger.score + (ti === 0 ? nsDelta : ewDelta),
              handsPlayed: ledger.handsPlayed + 1,
              handsWon: ledger.handsWon + (ti === winnerTeamFinal ? 1 : 0),
            });
          }
        }

        const roomDoc = (await ctx.db.get(roomId)) as RoomDoc | null;
        const gameOver =
          roomDoc &&
          (newScores[0] >= roomDoc.targetScore ||
            newScores[1] >= roomDoc.targetScore);

        await ctx.db.patch(game._id, {
          hands: JSON.stringify(normalizeHands(hands)),
          tricks: JSON.stringify(tricks),
          currentTrick: "{}",
          tricksTaken: newTricksTaken,
          currentPlayerIndex: game.playerOrder.indexOf(winner),
          status: "finished",
          phase: "finished",
          winnerTeam: winnerTeamFinal,
          scores: newScores,
          handScore: JSON.stringify([nsDelta, ewDelta]),
          lastAction: `Hand complete! NS: ${nsDelta > 0 ? "+" : ""}${nsDelta} / EW: ${ewDelta > 0 ? "+" : ""}${ewDelta}. Total: NS ${newScores[0]} — EW ${newScores[1]}`,
        });

        if (gameOver) {
          await ctx.db.patch(roomId, { status: "finished" });
        }
        return;
      }

      await ctx.db.patch(game._id, {
        hands: JSON.stringify(normalizeHands(hands)),
        tricks: JSON.stringify(tricks),
        currentTrick: "{}",
        tricksTaken: newTricksTaken,
        currentPlayerIndex: winnerIdx,
        lastAction: `${winner} wins the trick! (${winnerTeam === 0 ? "NS" : "EW"} tricks: ${newTricksTaken[winnerTeam]})`,
      });

      const nextPlayer = game.playerOrder[winnerIdx];
      const nextActual = nextPlayer === dummyId ? declarerId : nextPlayer;
      if (
        nextActual.startsWith("bot_") ||
        (nextPlayer === dummyId && declarerId.startsWith("bot_"))
      ) {
        await ctx.scheduler.runAfter(1000, internal.game.botPlay, { roomId });
      }
      return;
    }

    // ── Mid-trick: advance to next seat ───────────────────────────────────────
    const nextIdx = (game.currentPlayerIndex + 1) % 4;
    await ctx.db.patch(game._id, {
      hands: JSON.stringify(normalizeHands(hands)),
      currentTrick: JSON.stringify(currentTrick),
      currentPlayerIndex: nextIdx,
      lastAction: `${userId} plays ${normalizedCard}`,
    });

    const nextPlayer = game.playerOrder[nextIdx];
    const nextActual = nextPlayer === dummyId ? declarerId : nextPlayer;
    if (
      nextActual.startsWith("bot_") ||
      (nextPlayer === dummyId && declarerId.startsWith("bot_"))
    ) {
      await ctx.scheduler.runAfter(800, internal.game.botPlay, { roomId });
    }
  },
});

// ─── Bot Bid ───────────────────────────────────────────────────────────────────

export const botBid = internalMutation({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const game = await getLatestGame(ctx, roomId);
    if (!game || game.status !== "active" || game.phase !== "bidding") return;

    const botId = game.playerOrder[game.currentBidderIndex];
    if (!botId.startsWith("bot_")) return;

    const hands = JSON.parse(game.hands) as Record<string, string[]>;
    const botHand = hands[botId] ?? [];
    const bids = JSON.parse(game.bids) as BidEntry[];

    const bid = getBotBid(botHand, bids, botId, game.playerOrder);
    bids.push({ playerId: botId, bid });
    const nextBidderIndex = (game.currentBidderIndex + 1) % 4;

    if (isBiddingOver(bids)) {
      const contract = determineContract(bids, game.playerOrder);
      if (!contract) {
        await ctx.db.patch(game._id, {
          bids: JSON.stringify(bids),
          phase: "finished",
          status: "finished",
          lastAction: "All four players passed — hand redealt.",
        });
        await ctx.scheduler.runAfter(2000, internal.game.nextHandAuto, {
          roomId,
        });
        return;
      }
      const declarerIdx = game.playerOrder.indexOf(contract.declarer);
      const dummyIdx = (declarerIdx + 2) % 4;
      const dummyId = game.playerOrder[dummyIdx];
      const leaderIdx = (declarerIdx + 1) % 4;

      await ctx.db.patch(game._id, {
        bids: JSON.stringify(bids),
        contract: JSON.stringify(contract),
        phase: "playing",
        currentPlayerIndex: leaderIdx,
        dummyId,
        lastAction: `Contract: ${contract.level}${contract.suit} by ${contract.declarer} — opening lead`,
      });

      const leaderPlayerId = game.playerOrder[leaderIdx];
      const isLeaderBot = leaderPlayerId.startsWith("bot_");
      const isLeaderDummy = leaderPlayerId === dummyId;
      if (
        isLeaderBot ||
        (isLeaderDummy && contract.declarer.startsWith("bot_"))
      ) {
        await ctx.scheduler.runAfter(1200, internal.game.botPlay, { roomId });
      }
      return;
    }

    await ctx.db.patch(game._id, {
      bids: JSON.stringify(bids),
      currentBidderIndex: nextBidderIndex,
      lastAction: `🤖 ${botId} bids ${bid}`,
    });

    const nextBidder = game.playerOrder[nextBidderIndex];
    if (nextBidder.startsWith("bot_")) {
      await ctx.scheduler.runAfter(900, internal.game.botBid, { roomId });
    }
  },
});

// ─── Bot Play ──────────────────────────────────────────────────────────────────

export const botPlay = internalMutation({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const game = await getLatestGame(ctx, roomId);
    if (!game || game.status !== "active" || game.phase !== "playing") return;

    const contract = JSON.parse(game.contract!) as Contract;
    const dummyId = game.dummyId!;
    const declarerId = contract.declarer;
    const currentPlayerId = game.playerOrder[game.currentPlayerIndex];

    const actorId = currentPlayerId === dummyId ? declarerId : currentPlayerId;
    if (!actorId.startsWith("bot_")) return;

    const hands = JSON.parse(game.hands) as Record<string, string[]>;
    const tricks = JSON.parse(game.tricks) as TrickEntry[];
    const currentTrick = JSON.parse(game.currentTrick) as Record<
      string,
      string
    >;
    const declarerIdx = game.playerOrder.indexOf(declarerId);

    const trickLeader = getTrickLeader(tricks, game.playerOrder, declarerIdx);
    const trumpSuit = contract.suit === "NT" ? null : contract.suit;

    const card = getBotCard(
      hands[currentPlayerId] ?? [],
      currentTrick,
      trickLeader,
      trumpSuit,
      currentPlayerId,
    );

    hands[currentPlayerId] = (hands[currentPlayerId] ?? []).filter(
      (c) => normalizeCard(c) !== card,
    );
    currentTrick[currentPlayerId] = normalizeCard(card);

    const playersInTrick = Object.keys(currentTrick).length;

    if (playersInTrick === 4) {
      const winner = trickWinner(
        currentTrick,
        trickLeader,
        trumpSuit,
        game.playerOrder,
      );
      const winnerIdx = game.playerOrder.indexOf(winner);
      const winnerTeam = winnerIdx % 2;
      const newTricksTaken = [...game.tricksTaken];
      newTricksTaken[winnerTeam]++;
      tricks.push({ cards: { ...currentTrick }, leader: trickLeader, winner });

      if (tricks.length === 13) {
        const [nsDelta, ewDelta] = scoreHand(
          contract,
          newTricksTaken,
          game.playerOrder,
          game.vulnerable,
        );
        const newScores = [game.scores[0] + nsDelta, game.scores[1] + ewDelta];
        const winnerTeamFinal = nsDelta >= ewDelta ? 0 : 1;

        for (const ti of [0, 1]) {
          const ledger = await getLedger(ctx, roomId, ti);
          if (ledger) {
            await ctx.db.patch(ledger._id, {
              score: ledger.score + (ti === 0 ? nsDelta : ewDelta),
              handsPlayed: ledger.handsPlayed + 1,
              handsWon: ledger.handsWon + (ti === winnerTeamFinal ? 1 : 0),
            });
          }
        }

        const room = (await ctx.db.get(roomId)) as RoomDoc | null;
        const gameOver =
          room &&
          (newScores[0] >= room.targetScore ||
            newScores[1] >= room.targetScore);

        await ctx.db.patch(game._id, {
          hands: JSON.stringify(normalizeHands(hands)),
          tricks: JSON.stringify(tricks),
          currentTrick: "{}",
          tricksTaken: newTricksTaken,
          currentPlayerIndex: winnerIdx,
          status: "finished",
          phase: "finished",
          winnerTeam: winnerTeamFinal,
          scores: newScores,
          handScore: JSON.stringify([nsDelta, ewDelta]),
          lastAction: `Hand complete! NS: ${nsDelta > 0 ? "+" : ""}${nsDelta} / EW: ${ewDelta > 0 ? "+" : ""}${ewDelta}`,
        });
        if (gameOver) await ctx.db.patch(roomId, { status: "finished" });
        return;
      }

      await ctx.db.patch(game._id, {
        hands: JSON.stringify(normalizeHands(hands)),
        tricks: JSON.stringify(tricks),
        currentTrick: "{}",
        tricksTaken: newTricksTaken,
        currentPlayerIndex: winnerIdx,
        lastAction: `🤖 ${currentPlayerId} plays ${card}. ${winner} wins the trick!`,
      });

      const nextPlayer = game.playerOrder[winnerIdx];
      const nextActual = nextPlayer === dummyId ? declarerId : nextPlayer;
      if (
        nextActual.startsWith("bot_") ||
        (nextPlayer === dummyId && declarerId.startsWith("bot_"))
      ) {
        await ctx.scheduler.runAfter(800, internal.game.botPlay, { roomId });
      }
      return;
    }

    const nextIdx = (game.currentPlayerIndex + 1) % 4;
    await ctx.db.patch(game._id, {
      hands: JSON.stringify(normalizeHands(hands)),
      currentTrick: JSON.stringify(currentTrick),
      currentPlayerIndex: nextIdx,
      lastAction: `🤖 ${currentPlayerId} plays ${card}`,
    });

    const nextPlayer = game.playerOrder[nextIdx];
    const nextActual = nextPlayer === dummyId ? declarerId : nextPlayer;
    if (
      nextActual.startsWith("bot_") ||
      (nextPlayer === dummyId && declarerId.startsWith("bot_"))
    ) {
      await ctx.scheduler.runAfter(700, internal.game.botPlay, { roomId });
    }
  },
});

// ─── Next Hand (Auto) ─────────────────────────────────────────────────────────

export const nextHandAuto = internalMutation({
  args: { roomId: v.id("rooms") },
  handler: async (ctx, { roomId }) => {
    const room = (await ctx.db.get(roomId)) as RoomDoc | null;
    if (!room || room.status !== "playing") return;

    const finishedGame = await getLatestGame(ctx, roomId);
    if (!finishedGame || finishedGame.status !== "finished") return;

    const players = (await ctx.db
      .query("players")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect()) as PlayerDoc[];

    const sorted = players.sort(
      (a, b) =>
        finishedGame.playerOrder.indexOf(a.userId) -
        finishedGame.playerOrder.indexOf(b.userId),
    );
    const playerOrder = finishedGame.playerOrder;
    const newDealerIndex = (finishedGame.dealerIndex + 1) % 4;

    await dealHand(
      ctx,
      roomId,
      room,
      sorted,
      playerOrder,
      newDealerIndex,
      finishedGame.handNumber + 1,
      finishedGame.scores,
    );

    const newGame = await getLatestGame(ctx, roomId);
    if (newGame) {
      const firstBidder = newGame.playerOrder[newGame.currentBidderIndex];
      if (firstBidder.startsWith("bot_")) {
        await ctx.scheduler.runAfter(1200, internal.game.botBid, { roomId });
      }
    }
  },
});

// ─── Next Hand (Manual) ───────────────────────────────────────────────────────

export const nextHand = mutation({
  args: { roomId: v.id("rooms"), requesterId: v.string() },
  handler: async (ctx, { roomId, requesterId }) => {
    const room = (await ctx.db.get(roomId)) as RoomDoc | null;
    if (!room) throw new Error("Room not found");

    const finishedGame = await getLatestGame(ctx, roomId);
    if (!finishedGame || finishedGame.status !== "finished")
      throw new Error("Hand not finished");

    const players = (await ctx.db
      .query("players")
      .withIndex("by_room", (q) => q.eq("roomId", roomId))
      .collect()) as PlayerDoc[];

    const sorted = players.sort(
      (a, b) =>
        finishedGame.playerOrder.indexOf(a.userId) -
        finishedGame.playerOrder.indexOf(b.userId),
    );

    const newDealerIndex = (finishedGame.dealerIndex + 1) % 4;
    await dealHand(
      ctx,
      roomId,
      room,
      sorted,
      finishedGame.playerOrder,
      newDealerIndex,
      finishedGame.handNumber + 1,
      finishedGame.scores,
    );

    const newGame = await getLatestGame(ctx, roomId);
    if (newGame) {
      const firstBidder = newGame.playerOrder[newGame.currentBidderIndex];
      if (firstBidder.startsWith("bot_")) {
        await ctx.scheduler.runAfter(1200, internal.game.botBid, { roomId });
      }
    }
  },
});
