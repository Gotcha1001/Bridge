"use client";

import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ArrowLeft, Volume2, VolumeX } from "lucide-react";
import { Id } from "@/convex/_generated/dataModel";
import { useSoundManager } from "@/hooks/useSoundManager";
import { BridgeWinScreen } from "./BridgeWinScreen";
import { PokerCard } from "./PokerCard";
import { useBackground } from "../context/BackgroundContext";

// ─── CARD NORMALIZER ────────────────────────────────────────────────────────
const SUIT_NORMALIZE: Record<string, string> = {
  "♠": "S", "♥": "H", "♦": "D", "♣": "C",
  S: "S", H: "H", D: "D", C: "C",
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

// ─── Returns which cards in `hand` are legally playable given the current
// trick state. If a suit has been led and the hand contains that suit, only
// cards of that suit are legal. Otherwise every card is legal.
function getLegalCards(hand: string[], currentTrick: Record<string, string>): Set<string> {
  const trickValues = Object.values(currentTrick);
  if (trickValues.length === 0) {
    // Leading — any card is fine
    return new Set(hand);
  }
  const leadSuit = normalizeCard(trickValues[0]).slice(-1);
  const suitMatches = hand.filter((c) => normalizeCard(c).slice(-1) === leadSuit);
  return suitMatches.length > 0 ? new Set(suitMatches) : new Set(hand);
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Room {
  _id: Id<"rooms">;
  name: string;
  hostId: string;
  targetScore: number;
  playerIds: string[];
}

interface Player {
  _id: Id<"players">;
  userId: string;
  name: string;
  avatarUrl?: string;
  isBot: boolean;
  teamIndex: number;
  seatIndex: number;
}

interface Contract {
  level: number;
  suit: string;
  declarer: string;
  doubled: 0 | 1 | 2;
}

interface TrickEntry {
  cards: Record<string, string>;
  leader: string;
  winner?: string;
}

interface Game {
  _id: Id<"games">;
  phase: "bidding" | "playing" | "finished";
  hands: string;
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
  winnerTeam?: number;
  scores: number[];
  handScore?: string;
}

interface Props {
  room: Room;
  game: Game;
  players: Player[];
  currentUserId: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SEAT_LABELS = ["North", "East", "South", "West"];

const SUIT_SYMBOLS: Record<string, string> = {
  S: "♠", H: "♥", D: "♦", C: "♣", NT: "NT",
};

const BID_LEVELS = [1, 2, 3, 4, 5, 6, 7];
const BID_SUITS = ["C", "D", "H", "S", "NT"];

function suitColor(s: string) {
  return s === "H" || s === "D" ? "#ef4444" : s === "NT" ? "#a78bfa" : "#e5e7eb";
}

function sortHand(cards: string[]): string[] {
  const normalized = normalizeHand(cards);
  const suitOrder: Record<string, number> = { S: 0, H: 1, D: 2, C: 3 };
  const rankOrder: Record<string, number> = {
    A: 14, K: 13, Q: 12, J: 11, T: 10,
    "9": 9, "8": 8, "7": 7, "6": 6, "5": 5, "4": 4, "3": 3, "2": 2,
  };
  return [...normalized].sort((a, b) => {
    const sA = suitOrder[a.slice(-1)] ?? 0;
    const sB = suitOrder[b.slice(-1)] ?? 0;
    if (sA !== sB) return sA - sB;
    return (rankOrder[b.slice(0, -1)] ?? 0) - (rankOrder[a.slice(0, -1)] ?? 0);
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export function GameBoard({ room, game, players, currentUserId }: Props) {
  const router = useRouter();
  const placeBidMut = useMutation(api.game.placeBid);
  const playCardMut = useMutation(api.game.playCard);
  const nextHandMut = useMutation(api.game.nextHand);

  const myHand = useQuery(api.game.getPlayerHand, {
    roomId: room._id,
    userId: currentUserId,
  });

  const scoreLedger = useQuery(api.game.getScoreLedger, { roomId: room._id });

  const [selectedBidLevel, setSelectedBidLevel] = useState<number | null>(null);
  const [muted, setMutedState] = useState(false);
  const { play, setMuted } = useSoundManager();
  const { selected: selectedBg } = useBackground();

  const prevPhase = useRef(game.phase);
  const prevIsMyTurn = useRef(false);
  const prevStatus = useRef(game.status);

  // Parse game data
  const bids: { playerId: string; bid: string }[] = JSON.parse(game.bids);
  const tricks: TrickEntry[] = JSON.parse(game.tricks);
  const currentTrick: Record<string, string> = JSON.parse(game.currentTrick);
  const contract: Contract | null = game.contract ? JSON.parse(game.contract) : null;

  const myPlayer = players.find((p) => p.userId === currentUserId);
  const mySeat = myPlayer?.seatIndex ?? 0;
  const myTeam = myPlayer?.teamIndex ?? 0;

  // Current actor
  const currentActorId =
    game.phase === "bidding"
      ? game.playerOrder[game.currentBidderIndex]
      : game.playerOrder[game.currentPlayerIndex];

  const dummyId = game.dummyId;
  const declarerId = contract?.declarer;

  // Turn detection
  const isMyTurnToBid =
    game.phase === "bidding" &&
    currentActorId === currentUserId &&
    game.status === "active";

  const isMyTurnToPlay = (() => {
    if (game.phase !== "playing" || game.status !== "active") return false;
    if (currentActorId === currentUserId) return true;
    if (currentActorId === dummyId && declarerId === currentUserId) return true;
    return false;
  })();

  const isMyTurn = isMyTurnToBid || isMyTurnToPlay;
  const isBotTurn = currentActorId?.startsWith("bot_") && game.status === "active";

  // ── Dummy / display hand resolution ──────────────────────────────────────
  const dummyHand =
    game.phase === "playing" && dummyId
      ? sortHand(JSON.parse(game.hands)?.[dummyId] ?? [])
      : [];

  const isPlayingForDummy =
    game.phase === "playing" &&
    currentActorId === dummyId &&
    declarerId === currentUserId;

  const displayHand = isPlayingForDummy
    ? dummyHand
    : myHand
    ? sortHand(myHand)
    : [];

  // ── Legal cards: enforces follow-suit in the UI so the server never rejects
  const legalCards: Set<string> = isMyTurnToPlay
    ? getLegalCards(displayHand, currentTrick)
    : new Set();

  // Current highest bid
  let currentHighestBid: { level: number; suit: string } | null = null;
  for (const b of bids) {
    if (b.bid !== "pass" && b.bid !== "X" && b.bid !== "XX") {
      const level = parseInt(b.bid[0]);
      const suit = b.bid.slice(1);
      currentHighestBid = { level, suit };
    }
  }

  // Sound effects
  useEffect(() => {
    if (isMyTurn && !prevIsMyTurn.current) play("yourTurn");
    prevIsMyTurn.current = isMyTurn;
  }, [isMyTurn, play]);

  useEffect(() => {
    if (game.phase === "playing" && prevPhase.current === "bidding") {
      play("cardDeal");
    }
    prevPhase.current = game.phase;
  }, [game.phase, play]);

  useEffect(() => {
    if (prevStatus.current === "active" && game.status === "finished") {
      play(game.winnerTeam === myTeam ? "win" : "lose");
      prevStatus.current = game.status;
    }
  }, [game.status, game.winnerTeam, myTeam, play]);

  const toggleMute = () => {
    const next = !muted;
    setMutedState(next);
    setMuted(next);
  };

  const doBid = async (bid: string) => {
    try {
      play("buttonClick");
      await placeBidMut({ roomId: room._id, userId: currentUserId, bid });
      setSelectedBidLevel(null);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Bid failed");
    }
  };

  const doPlayCard = async (card: string) => {
    try {
      play("cardPlay");
      const normalizedCard = normalizeCard(card);
      await playCardMut({ roomId: room._id, userId: currentUserId, card: normalizedCard });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Play failed";
      toast.error(message);
      console.error("Play card failed:", message);
    }
  };

  const handleNextHand = async () => {
    try {
      await nextHandMut({ roomId: room._id, requesterId: currentUserId });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };

  // Win screen
  if (game.status === "finished" && game.winnerTeam !== undefined) {
    const isWinner = game.winnerTeam === myTeam;
    const handScore: [number, number] = game.handScore
      ? JSON.parse(game.handScore)
      : [0, 0];

    return (
      <BridgeWinScreen
        winnerTeam={game.winnerTeam}
        isWinner={isWinner}
        contract={contract}
        tricksTaken={game.tricksTaken}
        handScore={handScore}
        totalScores={game.scores}
        players={players}
        myTeam={myTeam}
        onNextHand={handleNextHand}
        onLobby={() => router.push("/lobby")}
        handNumber={game.handNumber}
        targetScore={room.targetScore}
      />
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col overflow-hidden relative"
      style={
        !selectedBg?.src
          ? {
              background: "radial-gradient(ellipse at 50% 40%, #1a3a5c 0%, #0c1f33 45%, #060d1a 100%)",
            }
          : undefined
      }
    >
      {selectedBg?.src && (
        <div
          className="fixed inset-0"
          style={{
            backgroundImage: `url(${selectedBg.src})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
            zIndex: 0,
          }}
        />
      )}
      {selectedBg?.overlay && (
        <div className="absolute inset-0" style={{ background: selectedBg.overlay, zIndex: 0 }} />
      )}

      {/* Header */}
      <header className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-white/10 bg-black/20 backdrop-blur-sm">
        <button
          className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border border-white/20 text-white/70 hover:text-white hover:bg-white/10 transition-all"
          onClick={() => router.push("/lobby")}
        >
          <ArrowLeft size={13} /> Lobby
        </button>
        <div className="flex flex-col items-center">
          <span className="text-sm font-bold text-white">{room.name}</span>
          <span className="text-[10px] text-white/40">Hand #{game.handNumber}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className="p-2 rounded-xl border border-white/20 text-white/70 hover:text-white hover:bg-white/10 transition-all"
          >
            {muted ? <VolumeX size={15} /> : <Volume2 size={15} />}
          </button>
          <div className="flex gap-1 text-xs">
            <span className="px-2 py-1 rounded-lg bg-blue-900/50 border border-blue-500/30 text-blue-200 font-bold">
              NS {game.scores[0]}
            </span>
            <span className="px-2 py-1 rounded-lg bg-rose-900/50 border border-rose-500/30 text-rose-200 font-bold">
              EW {game.scores[1]}
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col relative z-10 overflow-hidden">
        {/* Phase badge */}
        <div className="flex justify-center pt-2 pb-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={game.phase}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              className="px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest"
              style={{
                background:
                  game.phase === "bidding"
                    ? "rgba(124,58,237,0.3)"
                    : game.phase === "playing"
                    ? "rgba(16,185,129,0.25)"
                    : "rgba(239,68,68,0.25)",
                border: "1px solid rgba(255,255,255,0.15)",
                color: "rgba(255,255,255,0.85)",
              }}
            >
              {game.phase === "bidding" ? "🎤 Bidding" : game.phase === "playing" ? "🃏 Playing" : "Finished"}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Contract display */}
        {contract && (
          <div className="flex justify-center pb-1">
            <div className="px-3 py-1 rounded-lg bg-black/30 border border-white/15 text-xs text-white/70">
              Contract:{" "}
              <span className="font-bold" style={{ color: suitColor(contract.suit) }}>
                {contract.level}{SUIT_SYMBOLS[contract.suit] ?? contract.suit}
                {contract.doubled === 1 ? " ✗" : contract.doubled === 2 ? " ✗✗" : ""}
              </span>
              {" "}by {players.find((p) => p.userId === contract.declarer)?.name ?? contract.declarer}
              {" "}· Tricks: NS {game.tricksTaken[0]} / EW {game.tricksTaken[1]}
            </div>
          </div>
        )}

        {/* Opponent seats */}
        <div className="flex justify-center gap-3 pt-2 pb-1 px-4 flex-wrap">
          {players
            .filter((p) => p.userId !== currentUserId)
            .map((opp) => {
              const isTheirTurn = currentActorId === opp.userId && game.status === "active";
              const isOppDummy = opp.userId === dummyId;
              const seatLabel = SEAT_LABELS[opp.seatIndex] ?? `Seat ${opp.seatIndex}`;
              const teamLabel = opp.teamIndex === 0 ? "NS" : "EW";
              const oppHandSize =
                game.phase === "playing"
                  ? (JSON.parse(game.hands)?.[opp.userId] ?? []).length
                  : 13 - tricks.length;

              return (
                <motion.div
                  key={opp.userId}
                  className="flex flex-col items-center gap-1"
                  animate={isTheirTurn ? { scale: [1, 1.03, 1] } : {}}
                  transition={{ duration: 1.2, repeat: isTheirTurn ? Infinity : 0 }}
                >
                  <motion.div
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border backdrop-blur-sm"
                    animate={
                      isTheirTurn
                        ? { boxShadow: ["0 0 0px rgba(147,51,234,0)", "0 0 20px rgba(147,51,234,0.8)", "0 0 0px rgba(147,51,234,0)"] }
                        : {}
                    }
                    transition={{ duration: 1.5, repeat: Infinity }}
                    style={{
                      background: isTheirTurn ? "rgba(147,51,234,0.25)" : "rgba(0,0,0,0.3)",
                      borderColor: isTheirTurn ? "#9333ea" : "rgba(255,255,255,0.15)",
                      color: "white",
                    }}
                  >
                    {isTheirTurn && (
                      <motion.span
                        className="w-1.5 h-1.5 rounded-full bg-purple-400"
                        animate={{ opacity: [1, 0, 1] }}
                        transition={{ duration: 0.8, repeat: Infinity }}
                      />
                    )}
                    {opp.isBot ? "🤖" : "👤"} {opp.name}
                    <span className="px-1 py-0.5 rounded bg-white/15 text-[9px] font-bold">{seatLabel}</span>
                    <span
                      className="px-1 py-0.5 rounded text-[9px] font-bold"
                      style={{
                        background: opp.teamIndex === 0 ? "rgba(59,130,246,0.3)" : "rgba(239,68,68,0.3)",
                        color: opp.teamIndex === 0 ? "#93c5fd" : "#fca5a5",
                      }}
                    >
                      {teamLabel}
                    </span>
                    {isOppDummy && game.phase === "playing" && (
                      <span className="text-[9px] text-amber-300 bg-amber-900/40 px-1 rounded">DUMMY</span>
                    )}
                  </motion.div>
                  <div className="flex items-end" style={{ height: "2.8rem" }}>
                    {Array.from({ length: Math.min(oppHandSize, 5) }).map((_, i) => (
                      <div key={i} className="-ml-2 first:ml-0" style={{ transform: `rotate(${(i - 2) * 4}deg)` }}>
                        <PokerCard size="sm" faceDown index={i} />
                      </div>
                    ))}
                    {oppHandSize > 5 && (
                      <span className="text-[10px] text-white/50 ml-1">+{oppHandSize - 5}</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
        </div>

        {/* Dummy hand */}
        {game.phase === "playing" && dummyId && dummyHand.length > 0 && (
          <div className="flex flex-col items-center gap-1 py-2">
            <span className="text-[10px] text-amber-300/70 uppercase tracking-widest">
              Dummy ({SEAT_LABELS[players.find((p) => p.userId === dummyId)?.seatIndex ?? 0]})
            </span>
            <div className="flex flex-wrap gap-1 justify-center max-w-md">
              {dummyHand.map((card, i) => {
                const canActOnDummy = currentActorId === dummyId && declarerId === currentUserId;
                const isDummyLegal = canActOnDummy && legalCards.has(card);
                return (
                  <div
                    key={card}
                    className={canActOnDummy && !isDummyLegal ? "opacity-35 transition-opacity" : "transition-opacity"}
                  >
                    <PokerCard
                      card={card}
                      size="sm"
                      index={i}
                      isPlayable={isDummyLegal}
                      onClick={isDummyLegal ? () => doPlayCard(card) : undefined}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Current trick */}
        {game.phase === "playing" && Object.keys(currentTrick).length > 0 && (
          <div className="flex flex-col items-center gap-1 py-2">
            <span className="text-[10px] text-white/35 uppercase tracking-widest">Current Trick</span>
            <div className="flex gap-2 flex-wrap justify-center">
              {Object.entries(currentTrick).map(([pid, card]) => {
                const pl = players.find((p) => p.userId === pid);
                return (
                  <div key={pid} className="flex flex-col items-center gap-0.5">
                    <PokerCard card={card} size="md" index={0} />
                    <span className="text-[9px] text-white/50">{pl?.name ?? pid.slice(0, 6)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Bid history */}
        {game.phase === "bidding" && bids.length > 0 && (
          <div className="flex flex-col items-center gap-1 py-2 px-4">
            <span className="text-[10px] text-white/35 uppercase tracking-widest">Auction</span>
            <div className="flex flex-wrap gap-1 justify-center">
              {bids.map((b, i) => {
                const pl = players.find((p) => p.userId === b.playerId);
                return (
                  <span
                    key={i}
                    className="px-2 py-0.5 rounded text-xs border"
                    style={{
                      background: "rgba(0,0,0,0.3)",
                      borderColor: "rgba(255,255,255,0.12)",
                      color:
                        b.bid === "pass"
                          ? "rgba(255,255,255,0.4)"
                          : b.bid === "X" || b.bid === "XX"
                          ? "#fca5a5"
                          : suitColor(b.bid.slice(1)),
                    }}
                  >
                    {pl?.name?.split(" ")[0] ?? "?"}: {b.bid}
                  </span>
                );
              })}
            </div>
          </div>
        )}

        {/* Last action */}
        <AnimatePresence mode="wait">
          <motion.div
            key={game.lastAction ?? "start"}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="text-xs text-center px-4 py-1.5 mx-4 rounded-xl border border-white/10 bg-black/25 backdrop-blur-sm text-white/60 truncate"
          >
            {game.lastAction ?? "Game started"}
          </motion.div>
        </AnimatePresence>

        {/* Bot thinking */}
        <AnimatePresence>
          {isBotTurn && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex justify-center mt-1"
            >
              <motion.div
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs text-white/50 bg-black/20 border border-white/10"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              >
                🤖 {players.find((p) => p.userId === currentActorId)?.name ?? "Bot"} is thinking...
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1" />

        {/* Bottom panel */}
        <div
          className="relative border-t border-white/10 bg-black/40 backdrop-blur-md px-4 pt-3 pb-4"
          style={{ boxShadow: "0 -8px 32px rgba(0,0,0,0.5)" }}
        >
          {/* My info */}
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5 text-xs text-white/60">
              <span>{SEAT_LABELS[mySeat]}</span>
              <span
                className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                style={{
                  background: myTeam === 0 ? "rgba(59,130,246,0.3)" : "rgba(239,68,68,0.3)",
                  color: myTeam === 0 ? "#93c5fd" : "#fca5a5",
                }}
              >
                {myTeam === 0 ? "NS" : "EW"}
              </span>
              {dummyId === currentUserId && game.phase === "playing" && (
                <span className="text-amber-300 text-[9px] bg-amber-900/40 px-1 rounded">DUMMY</span>
              )}
              {declarerId === currentUserId && game.phase === "playing" && (
                <span className="text-purple-300 text-[9px] bg-purple-900/40 px-1 rounded">DECLARER</span>
              )}
            </div>
            <span className="text-[10px] text-white/40">{displayHand.length} cards</span>
          </div>

          {/* Turn indicator */}
          <AnimatePresence mode="wait">
            {isMyTurn ? (
              <motion.div
                key="myturn"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-center justify-center gap-2 px-4 py-1.5 rounded-2xl border text-sm font-bold mb-2"
                style={{
                  background: "rgba(147,51,234,0.2)",
                  borderColor: "#a855f7",
                  color: "#d8b4fe",
                  boxShadow: "0 0 24px rgba(147,51,234,0.4)",
                }}
              >
                <motion.span
                  animate={{ rotate: [0, -10, 10, 0] }}
                  transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 2 }}
                >
                  🎯
                </motion.span>
                {game.phase === "bidding" ? "Your bid!" : "Play a card!"}
              </motion.div>
            ) : (
              <motion.div
                key="wait"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-xs text-center text-white/35 mb-2"
              >
                {isBotTurn
                  ? `🤖 ${players.find((p) => p.userId === currentActorId)?.name ?? "Bot"} is deciding...`
                  : `Waiting for ${players.find((p) => p.userId === currentActorId)?.name ?? "player"}...`}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bidding controls */}
          {game.phase === "bidding" && isMyTurnToBid && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-1">
                {BID_LEVELS.map((level) => (
                  <div key={level} className="flex gap-1 items-center justify-center">
                    <span className="text-xs text-white/40 w-4 text-right">{level}</span>
                    {BID_SUITS.map((suit) => {
                      const bid = `${level}${suit}`;
                      const isHigher =
                        !currentHighestBid ||
                        level > currentHighestBid.level ||
                        (level === currentHighestBid.level &&
                          BID_SUITS.indexOf(suit) > BID_SUITS.indexOf(currentHighestBid.suit));
                      return (
                        <button
                          key={bid}
                          disabled={!isHigher}
                          onClick={() => doBid(bid)}
                          className="w-10 h-8 rounded-lg text-xs font-bold transition-all border active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed"
                          style={{
                            background: isHigher ? "rgba(0,0,0,0.4)" : "rgba(0,0,0,0.1)",
                            borderColor: isHigher ? suitColor(suit) : "rgba(255,255,255,0.1)",
                            color: isHigher ? suitColor(suit) : "rgba(255,255,255,0.2)",
                          }}
                        >
                          {SUIT_SYMBOLS[suit] ?? suit}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
              <div className="flex gap-2 justify-center">
                <button
                  onClick={() => doBid("pass")}
                  className="px-5 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/20 active:scale-95 transition-all"
                >
                  Pass
                </button>
                {bids.length > 0 && bids[bids.length - 1]?.bid !== "pass" && currentHighestBid && (
                  <button
                    onClick={() => doBid("X")}
                    className="px-5 py-2 rounded-xl bg-red-900/60 border border-red-500/40 text-red-200 text-sm font-semibold hover:bg-red-900/80 active:scale-95 transition-all"
                  >
                    Double (X)
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Card play controls with follow-suit enforcement */}
          {game.phase === "playing" && isMyTurnToPlay && (
            <div className="flex flex-col gap-1">
              <span className="text-[10px] text-white/35 uppercase tracking-widest text-center mb-1">
                {isPlayingForDummy ? "Playing for Dummy" : "Your Hand"} — click a card to play
              </span>
              <div className="flex flex-wrap gap-1 justify-center max-w-full">
                {displayHand.map((card, i) => {
                  const isLegal = legalCards.has(card);
                  return (
                    <div
                      key={card}
                      className={!isLegal ? "opacity-35 transition-opacity" : "transition-opacity"}
                    >
                      <PokerCard
                        card={card}
                        size="md"
                        index={i}
                        isPlayable={isLegal}
                        onClick={isLegal ? () => doPlayCard(card) : undefined}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Watching mode */}
          {!isMyTurn && game.phase === "playing" && (
            <div className="flex flex-wrap gap-1 justify-center max-w-full opacity-60">
              {displayHand.map((card, i) => (
                <PokerCard key={card} card={card} size="sm" index={i} />
              ))}
            </div>
          )}

          {/* Bidding hand preview */}
          {game.phase === "bidding" && !isMyTurnToBid && (
            <div className="flex flex-wrap gap-1 justify-center max-w-full opacity-50 mt-1">
              {displayHand.map((card, i) => (
                <PokerCard key={card} card={card} size="sm" index={i} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}