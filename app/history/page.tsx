"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Swords, Clock, Hash } from "lucide-react";
import { Id } from "@/convex/_generated/dataModel";

interface Contract {
  level: number;
  suit: string;
  declarer: string;
  doubled: 0 | 1 | 2;
}

interface Game {
  _id: Id<"games">;
  roomId: Id<"rooms">;
  playerOrder: string[];
  winnerTeam?: number;
  scores: number[];
  handScore?: string;
  contract?: string;
  tricksTaken: number[];
  status: "active" | "finished";
  lastAction?: string;
  createdAt: number;
  handNumber: number;
}

const SUIT_SYMBOLS: Record<string, string> = {
  S: "♠", H: "♥", D: "♦", C: "♣", NT: "NT",
};

function suitColor(s: string) {
  return s === "H" || s === "D" ? "#ef4444" : s === "NT" ? "#a78bfa" : "#e5e7eb";
}

function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function HistoryPage() {
  const { user } = useUser();
  const router = useRouter();
  const games = useQuery(
    api.game.getFinishedGamesForUser,
    user ? { userId: user.id } : "skip",
  );

  if (!user) { router.push("/"); return null; }

  const wins = games?.filter((g) => {
    const idx = (g as unknown as Game).playerOrder.indexOf(user.id);
    const myTeam = idx % 2;
    return (g as unknown as Game).winnerTeam === myTeam;
  }).length ?? 0;
  const losses = (games?.length ?? 0) - wins;
  const winRate =
    games && games.length > 0 ? Math.round((wins / games.length) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-black dark:text-white">Game History</h1>
        <p className="text-gray-500 dark:text-indigo-300">Your past Bridge hands</p>
      </div>

      {/* Summary cards */}
      <motion.div
        className="grid grid-cols-3 gap-4 mb-8"
        initial="hidden"
        animate="visible"
        variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.1 } } }}
      >
        {[
          { label: "Total Hands", value: games?.length ?? "---", icon: Hash, color: "text-indigo-600 dark:text-indigo-400" },
          { label: "Wins", value: wins || "---", icon: Trophy, color: "text-yellow-500 dark:text-yellow-400" },
          { label: "Win Rate", value: games?.length ? `${winRate}%` : "---", icon: Swords, color: "text-teal-600 dark:text-teal-400" },
        ].map(({ label, value, icon: Icon, color }) => (
          <motion.div
            key={label}
            className="p-4 rounded-2xl border border-gray-200 dark:border-indigo-800 bg-white dark:bg-indigo-950/40 shadow-sm"
            variants={{ hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } }}
          >
            <Icon className={`h-5 w-5 mb-1 ${color}`} />
            <div className="text-2xl font-bold text-black dark:text-white">{value}</div>
            <div className="text-xs text-gray-500 dark:text-indigo-300">{label}</div>
          </motion.div>
        ))}
      </motion.div>

      {/* Game list */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-indigo-300 mb-4">
          Recent Hands ({games?.length ?? 0})
        </h2>

        {games === undefined && (
          <div className="text-center py-12 text-gray-400 dark:text-indigo-400">
            Loading history...
          </div>
        )}

        {games?.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-12 text-center rounded-2xl border border-gray-200 dark:border-indigo-800 bg-white dark:bg-indigo-950/40"
          >
            <div className="text-5xl mb-4">♠</div>
            <p className="font-semibold text-black dark:text-white mb-1">No hands yet</p>
            <p className="text-gray-500 dark:text-indigo-300">Finish a game to see it here!</p>
          </motion.div>
        )}

        <AnimatePresence>
          {games?.map((rawGame, i) => {
            const game = rawGame as unknown as Game;
            const myIdx = game.playerOrder.indexOf(user.id);
            const myTeam = myIdx % 2;
            const won = game.winnerTeam === myTeam;

            const contract: Contract | null = game.contract
              ? JSON.parse(game.contract)
              : null;
            const handScore: [number, number] | null = game.handScore
              ? JSON.parse(game.handScore)
              : null;
            const myDelta = handScore ? handScore[myTeam] : null;

            const nsTricks = game.tricksTaken?.[0] ?? 0;
            const ewTricks = game.tricksTaken?.[1] ?? 0;

            return (
              <motion.div
                key={game._id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ delay: i * 0.04 }}
                className="p-4 flex items-center gap-4 rounded-2xl border border-gray-200 dark:border-indigo-800 bg-white dark:bg-indigo-950/40 shadow-sm"
              >
                {/* Win/loss badge */}
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center text-xl font-bold flex-shrink-0 ${
                    won
                      ? "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-600"
                      : "bg-gray-100 dark:bg-indigo-900/30 text-gray-400"
                  }`}
                >
                  {won ? "🏆" : "😔"}
                </div>

                {/* Hand info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span
                      className={`text-sm font-semibold ${
                        won
                          ? "text-yellow-600 dark:text-yellow-400"
                          : "text-gray-500 dark:text-indigo-300"
                      }`}
                    >
                      {won ? "Victory" : "Defeat"}
                    </span>

                    {/* Contract badge */}
                    {contract && (
                      <span
                        className="text-xs px-2 py-0.5 rounded-full font-bold border"
                        style={{
                          background: "rgba(0,0,0,0.2)",
                          borderColor: suitColor(contract.suit),
                          color: suitColor(contract.suit),
                        }}
                      >
                        {contract.level}
                        {SUIT_SYMBOLS[contract.suit] ?? contract.suit}
                        {contract.doubled === 1 ? "X" : contract.doubled === 2 ? "XX" : ""}
                      </span>
                    )}

                    {/* Score delta */}
                    {myDelta !== null && (
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                          myDelta > 0
                            ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400"
                            : "bg-red-100 dark:bg-red-900/30 text-red-500 dark:text-red-400"
                        }`}
                      >
                        {myDelta > 0 ? `+${myDelta}` : myDelta}
                      </span>
                    )}
                  </div>

                  {/* Tricks taken */}
                  <p className="text-xs text-gray-500 dark:text-indigo-400 truncate">
                    NS: {nsTricks} tricks · EW: {ewTricks} tricks
                    {contract && (
                      <span className="ml-1 text-white/40">
                        (needed {contract.level + 6})
                      </span>
                    )}
                  </p>
                </div>

                {/* Time / hand number */}
                <div className="flex flex-col items-end gap-1 text-right flex-shrink-0">
                  <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-indigo-400">
                    <Clock size={11} />
                    {timeAgo(game.createdAt)}
                  </div>
                  <div className="text-xs text-gray-400 dark:text-indigo-500">
                    Hand #{game.handNumber}
                  </div>
                  {game.scores && (
                    <div className="text-[10px] text-gray-400 dark:text-indigo-500">
                      NS {game.scores[0]} — EW {game.scores[1]}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
