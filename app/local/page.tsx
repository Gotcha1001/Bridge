"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { RotateCcw, Eye, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PokerCard } from "../components/PokerCard";

// ─── Types ────────────────────────────────────────────────────────────────────

type GameStatus = "setup" | "bidding" | "handoff" | "playing" | "trickResult" | "handResult" | "gameOver";

interface LocalPlayer {
  id: number;
  name: string;
  seatIndex: number; // 0=N,1=E,2=S,3=W
  teamIndex: number; // 0=NS, 1=EW
  hand: string[];
}

interface Contract {
  level: number;
  suit: BidSuit;
  declarer: number; // player id
  doubled: 0 | 1 | 2;
}

interface CompletedTrick {
  cards: Record<number, string>; // playerId -> card
  winner: number;
}

interface HandResult {
  winnerTeam: number;
  contract: Contract;
  tricksTaken: number[];
  handScore: [number, number];
  totalScores: [number, number];
}

type BidSuit = "C" | "D" | "H" | "S" | "NT";

interface LocalGameState {
  players: LocalPlayer[];
  dealerId: number;
  phase: "bidding" | "playing";
  bids: { playerId: number; bid: string }[];
  currentBidderId: number;
  contract: Contract | null;
  tricks: CompletedTrick[];
  currentTrick: Record<number, string>;
  currentLeaderId: number;
  currentPlayerId: number;
  dummyId: number | null;
  declarerId: number | null;
  tricksTaken: number[]; // [NS, EW]
  scores: [number, number]; // running totals
  handNumber: number;
  lastTrickWinner: number | null;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const SUITS = ["S", "H", "D", "C"] as const;
const RANKS = ["2","3","4","5","6","7","8","9","T","J","Q","K","A"] as const;
const BID_SUITS: BidSuit[] = ["C", "D", "H", "S", "NT"];
const SEAT_LABELS = ["North", "East", "South", "West"];
const SUIT_SYMBOLS: Record<string, string> = { S:"♠", H:"♥", D:"♦", C:"♣", NT:"NT" };
const TARGET_SCORE = 100;

// ─── CARD NORMALIZER (CRITICAL FIX) ───────────────────────────────────────────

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

// ─── Helpers ──────────────────────────────────────────────────────────────────

function rankVal(r: string) { return RANKS.indexOf(r as typeof RANKS[number]); }

function suitColor(s: string) { 
  return s === "H" || s === "D" ? "#ef4444" : s === "NT" ? "#a78bfa" : "#e5e7eb"; 
}

function createDeck(): string[] {
  const deck: string[] = [];
  for (const s of SUITS) for (const r of RANKS) deck.push(r + s);
  return shuffle(deck);
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function sortHand(cards: string[]): string[] {
  const normalized = normalizeHand(cards);

  const sO: Record<string, number> = { S:0, H:1, D:2, C:3 };
  const rO: Record<string, number> = { A:14,K:13,Q:12,J:11,T:10,"9":9,"8":8,"7":7,"6":6,"5":5,"4":4,"3":3,"2":2 };

  return [...normalized].sort((a, b) => {
    const sa = sO[a.slice(-1)] ?? 0;
    const sb = sO[b.slice(-1)] ?? 0;
    if (sa !== sb) return sa - sb;
    return (rO[b.slice(0,-1)] ?? 0) - (rO[a.slice(0,-1)] ?? 0);
  });
}

function bidValue(bid: string): number {
  if (bid === "pass" || bid === "X" || bid === "XX") return -1;
  const level = parseInt(bid[0]);
  const suit = bid.slice(1) as BidSuit;
  return level * 5 + BID_SUITS.indexOf(suit);
}

function isBiddingOver(bids: { playerId: number; bid: string }[]): boolean {
  if (bids.length < 4) return false;
  if (bids.length === 4 && bids.every(b => b.bid === "pass")) return true;
  const last3 = bids.slice(-3);
  if (last3.every(b => b.bid === "pass")) {
    return bids.slice(0,-3).some(b => b.bid !== "pass" && b.bid !== "X" && b.bid !== "XX");
  }
  return false;
}

function determineContract(bids: { playerId: number; bid: string }[], players: LocalPlayer[]): Contract | null {
  let lastContractBid: { playerId: number; bid: string } | null = null;
  let doubled: 0 | 1 | 2 = 0;
  for (const b of bids) {
    if (b.bid !== "pass" && b.bid !== "X" && b.bid !== "XX") {
      lastContractBid = b;
      doubled = 0;
    } else if (b.bid === "X" && lastContractBid) {
      doubled = 1;
    } else if (b.bid === "XX" && lastContractBid) {
      doubled = 2;
    }
  }
  if (!lastContractBid) return null;
  const level = parseInt(lastContractBid.bid[0]);
  const suit = lastContractBid.bid.slice(1) as BidSuit;
  const bidderTeam = players.find(p => p.id === lastContractBid!.playerId)!.teamIndex;

  let declarerId = lastContractBid.playerId;
  for (const b of bids) {
    if (b.bid !== "pass" && b.bid !== "X" && b.bid !== "XX") {
      const bSuit = b.bid.slice(1);
      const bTeam = players.find(p => p.id === b.playerId)!.teamIndex;
      if (bSuit === suit && bTeam === bidderTeam) {
        declarerId = b.playerId;
        break;
      }
    }
  }

  return { level, suit, declarer: declarerId, doubled };
}

function trickWinner(trick: Record<number, string>, leaderId: number, trumpSuit: string | null, players: LocalPlayer[]): number {
  const normalizedTrick: Record<number, string> = {};
  for (const [id, card] of Object.entries(trick)) {
    normalizedTrick[Number(id)] = normalizeCard(card);
  }

  const leadCard = normalizedTrick[leaderId];
  const leadSuit = leadCard.slice(-1);
  let bestPlayerId = leaderId;
  let bestCard = leadCard;

  for (const p of players) {
    if (!normalizedTrick[p.id] || p.id === leaderId) continue;
    const card = normalizedTrick[p.id];
    const suit = card.slice(-1);
    const rank = card.slice(0, -1);
    const bestSuit = bestCard.slice(-1);
    const bestRank = bestCard.slice(0, -1);

    if (trumpSuit && suit === trumpSuit && bestSuit !== trumpSuit) {
      bestPlayerId = p.id; bestCard = card;
    } else if (trumpSuit && suit === trumpSuit && bestSuit === trumpSuit) {
      if (rankVal(rank) > rankVal(bestRank)) { bestPlayerId = p.id; bestCard = card; }
    } else if (suit === leadSuit && bestSuit !== trumpSuit) {
      if (rankVal(rank) > rankVal(bestRank)) { bestPlayerId = p.id; bestCard = card; }
    }
  }
  return bestPlayerId;
}

// ─── Scoring ──────────────────────────────────────────────────────────────────

function scoreHand(contract: Contract, tricksTaken: number[], players: LocalPlayer[]): [number, number] {
  const declarerTeam = players.find(p => p.id === contract.declarer)!.teamIndex;
  const declarerTricks = tricksTaken[declarerTeam];
  const required = contract.level + 6;
  const overtricks = declarerTricks - required;

  const isMinor = contract.suit === "C" || contract.suit === "D";
  const perTrick = isMinor ? 20 : 30;
  const NT_bonus = contract.suit === "NT" ? 10 : 0;

  let declarerScore = 0, defenderScore = 0;

  if (overtricks >= 0) {
    let trickScore = (perTrick * contract.level + NT_bonus);
    if (contract.doubled === 1) trickScore *= 2;
    if (contract.doubled === 2) trickScore *= 4;
    const overtrickScore = contract.doubled === 0
      ? overtricks * perTrick
      : contract.doubled === 1 ? overtricks * 100 : overtricks * 200;
    let bonus = trickScore >= 100 ? 300 : 50;
    if (contract.level >= 6) bonus += 500;
    if (contract.level === 7) bonus += 750;
    if (contract.doubled === 1) bonus += 50;
    if (contract.doubled === 2) bonus += 100;
    declarerScore = trickScore + overtrickScore + bonus;
  } else {
    const undertricks = -overtricks;
    defenderScore = contract.doubled === 0
      ? undertricks * 50
      : contract.doubled === 1
        ? undertricks === 1 ? 100 : undertricks === 2 ? 300 : 300 + (undertricks - 2) * 300
        : undertricks === 1 ? 200 : undertricks === 2 ? 600 : 600 + (undertricks - 2) * 600;
  }

  if (declarerTeam === 0) return [declarerScore, defenderScore];
  return [defenderScore, declarerScore];
}

// ─── Deal ──────────────────────────────────────────────────────────────────────

function dealGame(playerNames: string[], dealerIdx: number, scores: [number, number], handNumber: number): LocalGameState {
  const deck = createDeck();
  const players: LocalPlayer[] = playerNames.map((name, i) => ({
    id: i,
    name,
    seatIndex: i,
    teamIndex: i % 2,
    hand: [],
  }));

  // Deal 13 cards each
  for (let i = 0; i < 13; i++) {
    for (const p of players) {
      p.hand.push(deck.pop()!);
    }
  }

  // Normalize all hands
  players.forEach(p => {
    p.hand = normalizeHand(p.hand);
  });

  const firstBidder = (dealerIdx + 1) % 4;

  return {
    players,
    dealerId: dealerIdx,
    phase: "bidding",
    bids: [],
    currentBidderId: firstBidder,
    contract: null,
    tricks: [],
    currentTrick: {},
    currentLeaderId: firstBidder,
    currentPlayerId: firstBidder,
    dummyId: null,
    declarerId: null,
    tricksTaken: [0, 0],
    scores,
    handNumber,
    lastTrickWinner: null,
  };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function LocalPage() {
  const [status, setStatus] = useState<GameStatus>("setup");
  const [playerNames, setPlayerNames] = useState(["North", "East", "South", "West"]);
  const [gameState, setGameState] = useState<LocalGameState | null>(null);
  const [handoffTo, setHandoffTo] = useState<number | null>(null);
  const [showCards, setShowCards] = useState(false);
  const [handResult, setHandResult] = useState<HandResult | null>(null);
  const [muted, setMuted] = useState(false);
  const [selectedBidLevel, setSelectedBidLevel] = useState<number | null>(null);

  const startGame = useCallback(() => {
    const state = dealGame(playerNames, 0, [0, 0], 1);
    setGameState(state);
    setHandoffTo(state.currentBidderId);
    setShowCards(false);
    setStatus("handoff");
  }, [playerNames]);

  const confirmHandoff = () => {
    setShowCards(true);
    setStatus("bidding");
    setSelectedBidLevel(null);
  };

  const placeBid = (bid: string) => {
    if (!gameState) return;
    const gs = { ...gameState };
    gs.bids = [...gs.bids, { playerId: gs.currentBidderId, bid }];

    if (isBiddingOver(gs.bids)) {
      const contract = determineContract(gs.bids, gs.players);
      if (!contract) {
        // Passed out — redeal
        const newState = dealGame(playerNames, (gs.dealerId + 1) % 4, gs.scores, gs.handNumber + 1);
        setGameState(newState);
        setHandoffTo(newState.currentBidderId);
        setShowCards(false);
        setSelectedBidLevel(null);
        setStatus("handoff");
        return;
      }
      // Start playing
      const declarerIdx = gs.players.findIndex(p => p.id === contract.declarer);
      const dummyId = (declarerIdx + 2) % 4;
      const leaderId = (declarerIdx + 1) % 4;
      gs.contract = contract;
      gs.phase = "playing";
      gs.dummyId = dummyId;
      gs.declarerId = contract.declarer;
      gs.currentLeaderId = leaderId;
      gs.currentPlayerId = leaderId;
      setGameState(gs);
      setHandoffTo(leaderId === dummyId ? contract.declarer : leaderId);
      setShowCards(false);
      setSelectedBidLevel(null);
      setStatus("handoff");
    } else {
      const nextBidder = (gs.currentBidderId + 1) % 4;
      gs.currentBidderId = nextBidder;
      setGameState(gs);
      setHandoffTo(nextBidder);
      setShowCards(false);
      setSelectedBidLevel(null);
      setStatus("handoff");
    }
  };

  const playCard = (card: string) => {
    if (!gameState || !gameState.contract) return;

    const normalizedCard = normalizeCard(card);
    const gs = { ...gameState };
    const currentPlayerId = gs.currentPlayerId;

    // Remove card from hand using normalized comparison
    const player = gs.players.find(p => p.id === currentPlayerId)!;
    player.hand = normalizeHand(player.hand).filter(c => c !== normalizedCard);
    gs.currentTrick = { ...gs.currentTrick, [currentPlayerId]: normalizedCard };

    if (Object.keys(gs.currentTrick).length === 4) {
      // Trick complete
      const trumpSuit = gs.contract!.suit === "NT" ? null : gs.contract!.suit;
      const winner = trickWinner(gs.currentTrick, gs.currentLeaderId, trumpSuit, gs.players);
      const winnerTeam = gs.players.find(p => p.id === winner)!.teamIndex;
      gs.tricks = [...gs.tricks, { cards: { ...gs.currentTrick }, winner }];
      gs.tricksTaken = [...gs.tricksTaken];
      gs.tricksTaken[winnerTeam]++;
      gs.lastTrickWinner = winner;

      if (gs.tricks.length === 13) {
        // Hand complete
        const [nsDelta, ewDelta] = scoreHand(gs.contract!, gs.tricksTaken, gs.players);
        const newScores: [number, number] = [gs.scores[0] + nsDelta, gs.scores[1] + ewDelta];
        const winnerTeamFinal = nsDelta >= ewDelta ? 0 : 1;
        setGameState({ ...gs, scores: newScores });
        setHandResult({
          winnerTeam: winnerTeamFinal,
          contract: gs.contract!,
          tricksTaken: gs.tricksTaken,
          handScore: [nsDelta, ewDelta],
          totalScores: newScores,
        });
        if (newScores[0] >= TARGET_SCORE || newScores[1] >= TARGET_SCORE) {
          setStatus("gameOver");
        } else {
          setStatus("handResult");
        }
        return;
      }

      // Next trick
      gs.currentTrick = {};
      gs.currentLeaderId = winner;
      gs.currentPlayerId = winner;
      setGameState(gs);
      setStatus("trickResult");
    } else {
      // Next player in trick
      const nextPlayerId = (currentPlayerId + 1) % 4;
      gs.currentPlayerId = nextPlayerId;
      const nextActual = nextPlayerId === gs.dummyId ? gs.declarerId! : nextPlayerId;
      setGameState(gs);
      setHandoffTo(nextActual);
      setShowCards(false);
      setStatus("handoff");
    }
  };

  const continueTrick = () => {
    if (!gameState) return;
    const gs = gameState;
    const nextActual = gs.currentPlayerId === gs.dummyId ? gs.declarerId! : gs.currentPlayerId;
    setHandoffTo(nextActual);
    setShowCards(false);
    setStatus("handoff");
  };

  const nextHand = () => {
    if (!gameState || !handResult) return;
    const newState = dealGame(
      playerNames,
      (gameState.dealerId + 1) % 4,
      handResult.totalScores,
      gameState.handNumber + 1,
    );
    setGameState(newState);
    setHandResult(null);
    setHandoffTo(newState.currentBidderId);
    setShowCards(false);
    setSelectedBidLevel(null);
    setStatus("handoff");
  };

  const resetGame = () => {
    setStatus("setup");
    setGameState(null);
    setHandResult(null);
    setHandoffTo(null);
    setShowCards(false);
  };

  // ── Derived state ──────────────────────────────────────────────────────────
  const gs = gameState;
  const currentPlayer = gs ? gs.players.find(p => p.id === (gs.phase === "bidding" ? gs.currentBidderId : gs.currentPlayerId)) : null;
  const handoffPlayer = gs && handoffTo !== null ? gs.players.find(p => p.id === handoffTo) : null;
  const isDummy = gs && gs.dummyId !== null && gs.currentPlayerId === gs.dummyId;

  // Current highest bid for validation
  let currentHighest = "";
  if (gs) {
    for (const b of gs.bids) {
      if (b.bid !== "pass" && b.bid !== "X" && b.bid !== "XX") currentHighest = b.bid;
    }
  }

  // ── Render ─────────────────────────────────────────────────────────────────

  // SETUP
  if (status === "setup") {
    return (
      <div className="min-h-screen bg-indigo-950 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md bg-indigo-900/60 rounded-3xl border border-indigo-700/50 p-8"
        >
          <h1 className="text-3xl font-black text-white text-center mb-2">🃏 Local Bridge</h1>
          <p className="text-indigo-300 text-center text-sm mb-8">
            Pass-and-play for 4 players · North/South vs East/West
          </p>

          <div className="space-y-3 mb-8">
            {playerNames.map((name, i) => (
              <div key={i} className="flex items-center gap-3">
                <span
                  className="w-16 text-xs font-bold text-center py-1.5 rounded-lg"
                  style={{
                    background: i % 2 === 0 ? "rgba(59,130,246,0.25)" : "rgba(239,68,68,0.25)",
                    color: i % 2 === 0 ? "#93c5fd" : "#fca5a5",
                    border: `1px solid ${i % 2 === 0 ? "rgba(59,130,246,0.4)" : "rgba(239,68,68,0.4)"}`,
                  }}
                >
                  {SEAT_LABELS[i]}
                </span>
                <input
                  className="flex-1 bg-indigo-800/50 border border-indigo-600/50 rounded-xl px-4 py-2.5 text-white text-sm placeholder-indigo-400 focus:outline-none focus:border-indigo-400"
                  value={name}
                  onChange={e => {
                    const names = [...playerNames];
                    names[i] = e.target.value;
                    setPlayerNames(names);
                  }}
                  placeholder={SEAT_LABELS[i]}
                />
                <span className="text-xs text-indigo-400 w-8 text-center">
                  {i % 2 === 0 ? "NS" : "EW"}
                </span>
              </div>
            ))}
          </div>

          <div className="text-xs text-indigo-400 text-center mb-6 p-3 rounded-xl bg-indigo-800/30 border border-indigo-700/30">
            Target: <strong className="text-indigo-300">{TARGET_SCORE} points</strong> to win ·
            Partners: North+South vs East+West
          </div>

          <Button
            className="w-full py-6 text-lg bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold"
            onClick={startGame}
          >
            Deal Hand
          </Button>
        </motion.div>
      </div>
    );
  }

  // GAME OVER
  if (status === "gameOver" && handResult) {
    const winLabel = handResult.winnerTeam === 0 ? "North-South Win!" : "East-West Win!";
    return (
      <div className="min-h-screen bg-indigo-950 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm text-center"
        >
          <div className="text-6xl mb-4">🏆</div>
          <h1 className="text-3xl font-black text-white mb-2">{winLabel}</h1>
          <p className="text-indigo-300 mb-6">Game over — target score reached!</p>

          <div className="flex gap-3 justify-center mb-6">
            {[0, 1].map(ti => (
              <div
                key={ti}
                className="flex-1 px-4 py-4 rounded-2xl border text-center"
                style={{
                  background: handResult.winnerTeam === ti ? (ti === 0 ? "rgba(59,130,246,0.2)" : "rgba(239,68,68,0.2)") : "rgba(0,0,0,0.2)",
                  borderColor: handResult.winnerTeam === ti ? (ti === 0 ? "rgba(59,130,246,0.5)" : "rgba(239,68,68,0.5)") : "rgba(255,255,255,0.1)",
                }}
              >
                <div className="text-xs font-semibold mb-1" style={{ color: ti === 0 ? "#93c5fd" : "#fca5a5" }}>
                  {ti === 0 ? "North-South" : "East-West"}
                </div>
                <div className="text-3xl font-black text-white">{handResult.totalScores[ti]}</div>
                <div className="text-xs text-white/40 mt-1">
                  {gs?.players.filter(p => p.teamIndex === ti).map(p => p.name).join(" · ")}
                </div>
              </div>
            ))}
          </div>

          <Button
            className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white text-lg rounded-2xl"
            onClick={resetGame}
          >
            <RotateCcw size={16} className="mr-2" /> New Game
          </Button>
        </motion.div>
      </div>
    );
  }

  // HAND RESULT
  if (status === "handResult" && handResult && gs) {
    const contract = handResult.contract;
    const madeContract = handResult.tricksTaken[gs.players.find(p => p.id === contract.declarer)!.teamIndex] >= contract.level + 6;
    return (
      <div className="min-h-screen bg-indigo-950 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm text-center"
        >
          <div className="text-5xl mb-3">{madeContract ? "✅" : "❌"}</div>
          <h1 className="text-2xl font-black text-white mb-1">
            {madeContract ? "Contract Made!" : "Contract Down!"}
          </h1>

          <p className="text-indigo-300 text-sm mb-4">
            {contract.level}{SUIT_SYMBOLS[contract.suit]}
            {contract.doubled === 1 ? "X" : contract.doubled === 2 ? "XX" : ""}
            {" "}by {gs.players.find(p => p.id === contract.declarer)?.name}
            {" "}· NS {handResult.tricksTaken[0]} tricks / EW {handResult.tricksTaken[1]} tricks
          </p>

          <div className="flex gap-3 justify-center mb-6">
            {[0, 1].map(ti => (
              <div
                key={ti}
                className="flex-1 px-4 py-3 rounded-2xl border text-center"
                style={{
                  background: handResult.winnerTeam === ti ? (ti === 0 ? "rgba(59,130,246,0.2)" : "rgba(239,68,68,0.2)") : "rgba(0,0,0,0.2)",
                  borderColor: handResult.winnerTeam === ti ? (ti === 0 ? "rgba(59,130,246,0.5)" : "rgba(239,68,68,0.5)") : "rgba(255,255,255,0.1)",
                }}
              >
                <div className="text-xs mb-0.5" style={{ color: ti === 0 ? "#93c5fd" : "#fca5a5" }}>
                  {ti === 0 ? "NS" : "EW"}
                </div>
                <div className="text-lg font-black text-white">
                  {handResult.handScore[ti] > 0 ? `+${handResult.handScore[ti]}` : handResult.handScore[ti]}
                </div>
                <div className="text-xs text-white/40">Total: {handResult.totalScores[ti]}</div>
              </div>
            ))}
          </div>

          {/* Score bars */}
          {[0, 1].map(ti => (
            <div key={ti} className="mb-2">
              <div className="flex justify-between text-xs mb-0.5" style={{ color: ti === 0 ? "#93c5fd" : "#fca5a5" }}>
                <span>{ti === 0 ? "NS" : "EW"}</span>
                <span>{handResult.totalScores[ti]} / {TARGET_SCORE}</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: ti === 0 ? "#3b82f6" : "#ef4444" }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((handResult.totalScores[ti] / TARGET_SCORE) * 100, 100)}%` }}
                  transition={{ duration: 0.8 }}
                />
              </div>
            </div>
          ))}

          <div className="flex gap-3 mt-6">
            <Button
              className="flex-1 py-5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl"
              onClick={nextHand}
            >
              <RotateCcw size={14} className="mr-1.5" /> Next Hand
            </Button>
            <Button
              variant="outline"
              className="px-5 py-5 border-indigo-500 text-indigo-300 rounded-2xl"
              onClick={resetGame}
            >
              Quit
            </Button>
          </div>
        </motion.div>
      </div>
    );
  }

  // TRICK RESULT
  if (status === "trickResult" && gs) {
    const winner = gs.players.find(p => p.id === gs.lastTrickWinner);
    const lastTrick = gs.tricks[gs.tricks.length - 1];
    return (
      <div className="min-h-screen bg-indigo-950 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm text-center"
        >
          <div className="text-4xl mb-3">🃏</div>
          <h2 className="text-xl font-black text-white mb-1">
            {winner?.name} wins the trick!
          </h2>
          <p className="text-indigo-300 text-sm mb-6">
            {winner?.teamIndex === 0 ? "NS" : "EW"} ·
            NS: {gs.tricksTaken[0]} tricks / EW: {gs.tricksTaken[1]} tricks
            {gs.contract && <span className="ml-1">(needed {gs.contract.level + 6})</span>}
          </p>

          {/* Cards played */}
          <div className="flex gap-2 justify-center mb-6">
            {Object.entries(lastTrick.cards).map(([pid, card]) => {
              const pl = gs.players.find(p => p.id === parseInt(pid));
              return (
                <div key={pid} className="flex flex-col items-center gap-1">
                  <PokerCard card={card} size="md" index={0} />
                  <span className="text-[10px] text-indigo-400">{pl?.name}</span>
                </div>
              );
            })}
          </div>

          <Button
            className="w-full py-5 bg-indigo-600 hover:bg-indigo-500 text-white text-base rounded-2xl"
            onClick={continueTrick}
          >
            {winner?.name} leads next trick →
          </Button>
        </motion.div>
      </div>
    );
  }

  // HANDOFF SCREEN
  if (status === "handoff" && gs && handoffPlayer) {
    return (
      <div className="min-h-screen bg-indigo-950 flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-sm text-center"
        >
          <div className="text-5xl mb-4">🤫</div>
          <h2 className="text-2xl font-black text-white mb-1">
            Hand to {handoffPlayer.name}
          </h2>
          <p className="text-indigo-300 text-sm mb-2">
            {SEAT_LABELS[handoffPlayer.seatIndex]} ·{" "}
            <span style={{ color: handoffPlayer.teamIndex === 0 ? "#93c5fd" : "#fca5a5" }}>
              {handoffPlayer.teamIndex === 0 ? "North-South" : "East-West"}
            </span>
          </p>
          {isDummy && gs.phase === "playing" && (
            <p className="text-amber-300 text-xs mb-2">
              (You are playing as Declarer for Dummy)
            </p>
          )}
          <p className="text-indigo-400 text-xs mb-8">
            Pass the device to {handoffPlayer.name} and tap below to reveal cards
          </p>

          {gs.phase === "bidding" && gs.bids.length > 0 && (
            <div className="flex flex-wrap gap-1 justify-center mb-6">
              {gs.bids.map((b, i) => (
                <span
                  key={i}
                  className="text-xs px-2 py-1 rounded-lg border"
                  style={{
                    background: "rgba(0,0,0,0.3)",
                    borderColor: "rgba(255,255,255,0.1)",
                    color: b.bid === "pass" ? "rgba(255,255,255,0.4)" : suitColor(b.bid.length > 1 ? b.bid.slice(1) : "NT"),
                  }}
                >
                  {gs.players.find(p => p.id === b.playerId)?.name?.split(" ")[0]}: {b.bid}
                </span>
              ))}
            </div>
          )}

          {gs.contract && gs.phase === "playing" && (
            <div className="text-xs text-indigo-300 mb-6 p-3 rounded-xl bg-indigo-800/30 border border-indigo-700/30">
              Contract: {gs.contract.level}{SUIT_SYMBOLS[gs.contract.suit]}
              {gs.contract.doubled === 1 ? "X" : gs.contract.doubled === 2 ? "XX" : ""}
              {" "}by {gs.players.find(p => p.id === gs.contract!.declarer)?.name}
              <br />NS {gs.tricksTaken[0]} / EW {gs.tricksTaken[1]} tricks
            </div>
          )}

          <Button
            className="w-full py-6 text-lg bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl font-bold"
            onClick={confirmHandoff}
          >
            <Eye size={18} className="mr-2" /> Show My Cards
          </Button>
        </motion.div>
      </div>
    );
  }

  // BIDDING / PLAYING
  if ((status === "bidding" || status === "playing") && gs) {
    const activePlayer = gs.phase === "bidding"
      ? gs.players.find(p => p.id === gs.currentBidderId)!
      : gs.players.find(p => p.id === (isDummy ? gs.declarerId! : gs.currentPlayerId))!;

    const activeHand = sortHand(activePlayer.hand);

    // For playing dummy: show dummy's cards
    const dummyPlayer = gs.dummyId !== null ? gs.players.find(p => p.id === gs.dummyId) : null;
    const dummyHand = dummyPlayer ? sortHand(dummyPlayer.hand) : [];

    const isPlayingDummy = gs.phase === "playing" && isDummy;
    const displayHand = isPlayingDummy ? dummyHand : activeHand;
    const playingPlayerId = isPlayingDummy ? gs.dummyId! : gs.currentPlayerId;

    return (
      <div className="min-h-screen bg-indigo-950 flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div>
            <span className="text-sm font-bold text-white">{activePlayer.name}</span>
            <span
              className="ml-2 text-xs px-2 py-0.5 rounded font-bold"
              style={{
                background: activePlayer.teamIndex === 0 ? "rgba(59,130,246,0.25)" : "rgba(239,68,68,0.25)",
                color: activePlayer.teamIndex === 0 ? "#93c5fd" : "#fca5a5",
              }}
            >
              {SEAT_LABELS[activePlayer.seatIndex]} · {activePlayer.teamIndex === 0 ? "NS" : "EW"}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="px-2 py-1 rounded-lg bg-blue-900/50 text-blue-200 font-bold">NS {gs.scores[0]}</span>
            <span className="px-2 py-1 rounded-lg bg-rose-900/50 text-rose-200 font-bold">EW {gs.scores[1]}</span>
            <button onClick={resetGame} className="p-1.5 rounded-lg border border-white/20 text-white/60 hover:text-white">
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        {/* Contract / auction info */}
        <div className="px-4 py-2 text-xs text-center">
          {gs.contract ? (
            <span className="text-indigo-300">
              Contract: <strong style={{ color: suitColor(gs.contract.suit) }}>
                {gs.contract.level}{SUIT_SYMBOLS[gs.contract.suit]}
              </strong>
              {" "}by {gs.players.find(p => p.id === gs.contract!.declarer)?.name}
              {" "}· NS {gs.tricksTaken[0]} / EW {gs.tricksTaken[1]} tricks
            </span>
          ) : (
            <span className="text-indigo-400">
              Hand #{gs.handNumber} · Dealer: {gs.players[gs.dealerId]?.name} ·{" "}
              {gs.phase === "bidding" ? "Bidding in progress" : "Playing"}
            </span>
          )}
        </div>

        {/* Current trick */}
        {gs.phase === "playing" && Object.keys(gs.currentTrick).length > 0 && (
          <div className="flex flex-col items-center gap-1 py-2">
            <span className="text-[10px] text-white/35 uppercase tracking-widest">Current Trick</span>
            <div className="flex gap-2 flex-wrap justify-center">
              {Object.entries(gs.currentTrick).map(([pid, card]) => {
                const pl = gs.players.find(p => p.id === parseInt(pid));
                return (
                  <div key={pid} className="flex flex-col items-center gap-0.5">
                    <PokerCard card={card} size="md" index={0} />
                    <span className="text-[9px] text-white/50">{pl?.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Dummy hand (visible once contract set, when playing) */}
        {gs.phase === "playing" && dummyPlayer && !isPlayingDummy && (
          <div className="flex flex-col items-center gap-1 py-1">
            <span className="text-[10px] text-amber-300/70 uppercase tracking-widest">
              Dummy ({SEAT_LABELS[dummyPlayer.seatIndex]})
            </span>
            <div className="flex flex-wrap gap-1 justify-center max-w-xs opacity-70">
              {sortHand(dummyPlayer.hand).map((card, i) => (
                <PokerCard key={card} card={card} size="sm" index={i} />
              ))}
            </div>
          </div>
        )}

        {/* Bid auction */}
        {gs.phase === "bidding" && gs.bids.length > 0 && (
          <div className="flex flex-wrap gap-1 justify-center px-4 py-1">
            {gs.bids.map((b, i) => (
              <span
                key={i}
                className="text-xs px-2 py-0.5 rounded-lg border"
                style={{
                  background: "rgba(0,0,0,0.3)",
                  borderColor: "rgba(255,255,255,0.1)",
                  color: b.bid === "pass" ? "rgba(255,255,255,0.4)" : suitColor(b.bid.length > 1 ? b.bid.slice(1) : "NT"),
                }}
              >
                {gs.players.find(p => p.id === b.playerId)?.name?.split(" ")[0]}: {b.bid}
              </span>
            ))}
          </div>
        )}

        <div className="flex-1" />

        {/* Bottom panel */}
        <div className="border-t border-white/10 bg-black/40 backdrop-blur-md px-4 pt-3 pb-6">

          {/* Playing: your cards */}
          {gs.phase === "playing" && (
            <>
              {isPlayingDummy && (
                <p className="text-center text-[10px] text-amber-300 mb-2 uppercase tracking-widest">
                  Playing for Dummy — tap a card
                </p>
              )}
              <div className="flex flex-wrap gap-1 justify-center max-w-full mb-3">
                {displayHand.map((card, i) => (
                  <PokerCard
                    key={card}
                    card={card}
                    size="md"
                    index={i}
                    isPlayable={true}
                    onClick={() => playCard(card)}
                  />
                ))}
              </div>
            </>
          )}

          {/* Bidding: bid grid */}
          {gs.phase === "bidding" && (
            <div className="flex flex-col gap-1.5">
              {/* Hand preview */}
              <div className="flex flex-wrap gap-1 justify-center mb-2 opacity-70">
                {activeHand.map((card, i) => (
                  <PokerCard key={card} card={card} size="sm" index={i} />
                ))}
              </div>

              {/* Bid grid */}
              {[1,2,3,4,5,6,7].map(level => (
                <div key={level} className="flex gap-1 items-center justify-center">
                  <span className="text-xs text-white/40 w-4 text-right">{level}</span>
                  {BID_SUITS.map(suit => {
                    const bid = `${level}${suit}`;
                    const isHigher = !currentHighest || bidValue(bid) > bidValue(currentHighest);
                    return (
                      <button
                        key={bid}
                        disabled={!isHigher}
                        onClick={() => placeBid(bid)}
                        className="w-10 h-8 rounded-lg text-xs font-bold transition-all border active:scale-95 disabled:opacity-20 disabled:cursor-not-allowed"
                        style={{
                          background: isHigher ? "rgba(0,0,0,0.4)" : "rgba(0,0,0,0.1)",
                          borderColor: isHigher ? suitColor(suit) : "rgba(255,255,255,0.1)",
                          color: isHigher ? suitColor(suit) : "rgba(255,255,255,0.2)",
                        }}
                      >
                        {SUIT_SYMBOLS[suit]}
                      </button>
                    );
                  })}
                </div>
              ))}

              <div className="flex gap-2 justify-center mt-1">
                <button
                  onClick={() => placeBid("pass")}
                  className="px-6 py-2 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-semibold hover:bg-white/20 active:scale-95 transition-all"
                >
                  Pass
                </button>
                {currentHighest && gs.bids.length > 0 && gs.bids[gs.bids.length - 1]?.bid !== "pass" && (
                  <button
                    onClick={() => placeBid("X")}
                    className="px-5 py-2 rounded-xl bg-red-900/60 border border-red-500/40 text-red-200 text-sm font-semibold hover:bg-red-900/80 active:scale-95 transition-all"
                  >
                    Double (X)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return null;
}