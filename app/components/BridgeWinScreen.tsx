"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Trophy, RotateCcw } from "lucide-react";

interface Contract {
  level: number;
  suit: string;
  declarer: string;
  doubled: 0 | 1 | 2;
}

interface Player {
  userId: string;
  name: string;
  isBot: boolean;
  teamIndex: number;
  seatIndex: number;
}

interface Props {
  winnerTeam: number; // 0 = NS, 1 = EW
  isWinner: boolean;
  contract: Contract | null;
  tricksTaken: number[];
  handScore: [number, number];
  totalScores: number[];
  players: Player[];
  myTeam: number;
  onNextHand: () => void;
  onLobby: () => void;
  handNumber: number;
  targetScore: number;
}

const SUIT_SYMBOLS: Record<string, string> = {
  S: "♠", H: "♥", D: "♦", C: "♣", NT: "NT",
};

const SEAT_LABELS = ["North", "East", "South", "West"];

function suitColor(s: string) {
  return s === "H" || s === "D" ? "#ef4444" : s === "NT" ? "#a78bfa" : "#e5e7eb";
}

export function BridgeWinScreen({
  winnerTeam,
  isWinner,
  contract,
  tricksTaken,
  handScore,
  totalScores,
  players,
  myTeam,
  onNextHand,
  onLobby,
  handNumber,
  targetScore,
}: Props) {
  const winnerTeamLabel = winnerTeam === 0 ? "North-South" : "East-West";
  const gameOver =
    totalScores[0] >= targetScore || totalScores[1] >= targetScore;

  const nsPlayers = players.filter((p) => p.teamIndex === 0);
  const ewPlayers = players.filter((p) => p.teamIndex === 1);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-indigo-950 px-4 py-8">
      <motion.div
        initial={{ opacity: 0, scale: 0.85 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 200 }}
        className="w-full max-w-md text-center"
      >
        {/* Icon */}
        <motion.div
          className="text-7xl mb-4"
          animate={{ rotate: [0, -10, 10, -10, 0] }}
          transition={{ duration: 0.6, delay: 0.3 }}
        >
          {isWinner ? "🏆" : "😔"}
        </motion.div>

        {/* Title */}
        <h1 className="text-3xl md:text-4xl font-black text-white mb-2">
          {isWinner ? "You Win!" : `${winnerTeamLabel} Wins!`}
        </h1>

        {/* Contract result */}
        {contract && (
          <div className="mb-3">
            <p className="text-white/70 text-sm">
              Contract:{" "}
              <span className="font-bold" style={{ color: suitColor(contract.suit) }}>
                {contract.level}
                {SUIT_SYMBOLS[contract.suit] ?? contract.suit}
                {contract.doubled === 1 ? "X" : contract.doubled === 2 ? "XX" : ""}
              </span>{" "}
              by {players.find((p) => p.userId === contract.declarer)?.name ?? "Declarer"}
            </p>
            <p className="text-white/50 text-sm">
              NS took {tricksTaken[0]} tricks · EW took {tricksTaken[1]} tricks
              <span className="ml-2 text-xs">
                (needed {contract.level + 6})
              </span>
            </p>
          </div>
        )}

        <p className="text-white/40 text-sm mb-6">Hand #{handNumber}</p>

        {/* Score delta */}
        <div className="flex gap-3 justify-center mb-6">
          <div
            className="px-5 py-3 rounded-2xl border text-center"
            style={{
              background: winnerTeam === 0 ? "rgba(59,130,246,0.2)" : "rgba(0,0,0,0.2)",
              borderColor: winnerTeam === 0 ? "rgba(59,130,246,0.5)" : "rgba(255,255,255,0.1)",
            }}
          >
            <div className="text-xs text-blue-300 mb-1 font-semibold">North-South</div>
            <div className="text-2xl font-black text-blue-200">
              {handScore[0] > 0 ? `+${handScore[0]}` : handScore[0]}
            </div>
            <div className="text-xs text-white/50">
              {nsPlayers.map((p) => p.name).join(" · ")}
            </div>
          </div>
          <div
            className="px-5 py-3 rounded-2xl border text-center"
            style={{
              background: winnerTeam === 1 ? "rgba(239,68,68,0.2)" : "rgba(0,0,0,0.2)",
              borderColor: winnerTeam === 1 ? "rgba(239,68,68,0.5)" : "rgba(255,255,255,0.1)",
            }}
          >
            <div className="text-xs text-rose-300 mb-1 font-semibold">East-West</div>
            <div className="text-2xl font-black text-rose-200">
              {handScore[1] > 0 ? `+${handScore[1]}` : handScore[1]}
            </div>
            <div className="text-xs text-white/50">
              {ewPlayers.map((p) => p.name).join(" · ")}
            </div>
          </div>
        </div>

        {/* Running totals */}
        <div className="p-4 rounded-2xl border border-purple-800 bg-purple-950/40 mb-6 text-left">
          <div className="flex items-center gap-2 mb-3">
            <Trophy size={14} className="text-amber-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-300">
              Running Score{gameOver ? " — Game Over!" : ""}
            </span>
            <span className="text-[10px] text-white/40 ml-auto">Target: {targetScore}</span>
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-blue-300 font-semibold">NS</span>
                <span className="text-white font-bold">{totalScores[0]}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-blue-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((totalScores[0] / targetScore) * 100, 100)}%` }}
                  transition={{ duration: 0.8 }}
                />
              </div>
            </div>
            <div className="flex-1">
              <div className="flex justify-between text-sm mb-1">
                <span className="text-rose-300 font-semibold">EW</span>
                <span className="text-white font-bold">{totalScores[1]}</span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-rose-500"
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min((totalScores[1] / targetScore) * 100, 100)}%` }}
                  transition={{ duration: 0.8 }}
                />
              </div>
            </div>
          </div>

          {/* Player list */}
          <div className="mt-3 space-y-1">
            {[...players]
              .sort((a, b) => a.seatIndex - b.seatIndex)
              .map((p) => (
                <div key={p.userId} className="flex items-center justify-between text-xs">
                  <span className="text-white/70">
                    {p.isBot ? "🤖" : "👤"} {p.name}
                    <span className="ml-1 text-white/35">({SEAT_LABELS[p.seatIndex]})</span>
                  </span>
                  <span
                    className="font-bold"
                    style={{ color: p.teamIndex === 0 ? "#93c5fd" : "#fca5a5" }}
                  >
                    {p.teamIndex === 0 ? "NS" : "EW"}
                  </span>
                </div>
              ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-center">
          {!gameOver && (
            <Button
              className="bg-purple-600 hover:bg-purple-500 text-white px-8 py-5 text-base"
              onClick={onNextHand}
            >
              <RotateCcw size={15} className="mr-2" />
              Next Hand
            </Button>
          )}
          <Button
            variant="outline"
            className="border-purple-500 text-purple-300 hover:bg-purple-900/30 px-6 py-5 text-base"
            onClick={onLobby}
          >
            {gameOver ? "Back to Lobby" : "Leave"}
          </Button>
        </div>
      </motion.div>
    </div>
  );
}