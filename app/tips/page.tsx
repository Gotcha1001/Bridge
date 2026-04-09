"use client";

import { motion } from "framer-motion";
import {
  BookOpen,
  ChevronRight,
  Star,
  Shield,
  Zap,
  Trophy,
  Info,
  Users,
} from "lucide-react";

// ─── Rules sections ───────────────────────────────────────────────────────────
const RULES = [
  {
    icon: BookOpen,
    color: "text-purple-400",
    bg: "bg-purple-400/10 border-purple-400/20",
    title: "The Basics",
    items: [
      "Bridge is a 4-player trick-taking card game played in two partnerships: North/South vs East/West.",
      "A standard 52-card deck is dealt equally — 13 cards per player.",
      "The game has two phases: the Bidding (auction) and the Play (tricks).",
      "The partnership that wins the auction becomes the declaring side and must fulfill their contract.",
      "The other partnership becomes the defenders and tries to stop them.",
    ],
  },
  {
    icon: Zap,
    color: "text-amber-400",
    bg: "bg-amber-400/10 border-amber-400/20",
    title: "The Bidding (Auction)",
    items: [
      "Bidding starts with the player left of the dealer and goes clockwise.",
      "A bid is a number (1–7) plus a suit (♣ ♦ ♥ ♠) or No Trump (NT). Example: 2♥ means your team will take 8 tricks with hearts as trumps.",
      "Each bid must be higher than the last — either a higher number, or the same number in a higher-ranking suit (♣ < ♦ < ♥ < ♠ < NT).",
      "You can also Pass, Double (X), or Redouble (XX) instead of bidding.",
      "Three consecutive passes after a bid ends the auction. The final bid becomes the contract.",
      "The first player on the winning side to bid the contract's suit becomes the Declarer.",
    ],
  },
  {
    icon: Users,
    color: "text-blue-400",
    bg: "bg-blue-400/10 border-blue-400/20",
    title: "The Dummy",
    items: [
      "After the auction, Declarer's partner (the Dummy) lays all their cards face-up on the table.",
      "The Dummy does not play — the Declarer plays both hands.",
      "The opening lead is made by the defender to Declarer's left, before Dummy is revealed.",
      "This is a key Bridge mechanic — understanding Dummy play is essential to good declaring.",
    ],
  },
  {
    icon: Trophy,
    color: "text-yellow-400",
    bg: "bg-yellow-400/10 border-yellow-400/20",
    title: "Playing Tricks",
    items: [
      "Play goes clockwise. Each player contributes one card to form a trick.",
      "You must follow the suit led if you can. If you can't, you may play any card.",
      "The highest card of the led suit wins the trick — unless a trump card is played.",
      "Any trump card beats any non-trump card. The highest trump wins if multiple are played.",
      "The winner of each trick leads the next one.",
      "13 tricks are played per hand. The contract level + 6 = tricks needed to make the contract (e.g. 3NT needs 9 tricks).",
    ],
  },
  {
    icon: Shield,
    color: "text-rose-400",
    bg: "bg-rose-400/10 border-rose-400/20",
    title: "Scoring",
    items: [
      "Making your contract scores points below the line. Failing (going down) gives the opponents penalty points.",
      "Doubled contracts score double if made, but concede larger penalties if failed.",
      "Overtricks (extra tricks beyond the contract) score bonus points above the line.",
      "Game is typically won by the first team to reach the target score (e.g. 100 points).",
      "Slam bonuses: bidding and making 12 tricks (Small Slam) or all 13 (Grand Slam) scores large bonuses.",
    ],
  },
  {
    icon: Star,
    color: "text-indigo-400",
    bg: "bg-indigo-400/10 border-indigo-400/20",
    title: "Beginner Tips",
    items: [
      "Count your High Card Points (HCP): Ace=4, King=3, Queen=2, Jack=1. 12+ HCP is generally enough to open the bidding.",
      "With a balanced hand and 15–17 HCP, open 1NT — it's the most descriptive bid in the game.",
      "Support your partner's suit with 3+ cards rather than introducing a new suit when possible.",
      "As a defender, lead the top of a sequence (e.g. K from KQJ) to build tricks safely.",
      "Second hand plays low, third hand plays high — a classic defensive guideline.",
      "Count trumps as they're played so you know when the opponents are out of them.",
      "Communication with your partner is through bidding only — no table talk!",
    ],
  },
];

// ─── Quick reference ──────────────────────────────────────────────────────────
const SUIT_RANK = [
  {
    suit: "♣",
    name: "Clubs",
    color: "text-gray-700 dark:text-gray-300",
    rank: "Lowest",
  },
  { suit: "♦", name: "Diamonds", color: "text-red-500", rank: "" },
  { suit: "♥", name: "Hearts", color: "text-red-500", rank: "" },
  {
    suit: "♠",
    name: "Spades",
    color: "text-gray-700 dark:text-gray-300",
    rank: "",
  },
  { suit: "NT", name: "No Trump", color: "text-purple-400", rank: "Highest" },
];

const TRICKS_TABLE = [
  { level: 1, tricks: 7 },
  { level: 2, tricks: 8 },
  { level: 3, tricks: 9 },
  { level: 4, tricks: 10 },
  { level: 5, tricks: 11 },
  { level: 6, tricks: 12 },
  { level: 7, tricks: 13 },
];

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function TipsPage() {
  return (
    <main className="min-h-screen bg-white dark:bg-[#0f0a1e] pb-16 overflow-x-hidden">
      {/* Subtle static bg tint for dark mode */}
      <div className="hidden dark:block fixed inset-0 pointer-events-none z-0 bg-gradient-to-br from-purple-950/40 via-transparent to-indigo-950/30" />

      <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-8 pt-10">
        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-10"
        >
          <div className="flex items-center gap-3 mb-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 shadow-lg shadow-purple-500/30">
              <BookOpen className="h-5 w-5 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-black dark:text-white">
              How to Play Bridge
            </h1>
          </div>
          <p className="text-gray-500 dark:text-purple-300 text-sm sm:text-base max-w-xl">
            New to Contract Bridge? This guide covers everything — the auction,
            tricks, scoring, and strategy tips to get you started.
          </p>
        </motion.div>

        {/* ── Suit rank quick reference ── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="mb-8 p-5 rounded-2xl border border-purple-200 dark:border-purple-800/50 bg-purple-50 dark:bg-purple-900/20"
        >
          <h2 className="text-xs font-bold uppercase tracking-widest text-purple-500 dark:text-purple-400 mb-4">
            Suit Ranking (Bidding Order)
          </h2>
          <div className="flex items-center gap-2 flex-wrap">
            {SUIT_RANK.map((s, i) => (
              <div key={s.suit} className="flex items-center gap-1.5">
                <span className={`text-xl font-bold ${s.color}`}>{s.suit}</span>
                <span className="text-xs text-gray-500 dark:text-purple-300">
                  {s.name}
                </span>
                {s.rank && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-200 dark:bg-purple-800 text-purple-700 dark:text-purple-200 font-semibold">
                    {s.rank}
                  </span>
                )}
                {i < SUIT_RANK.length - 1 && (
                  <ChevronRight className="h-3 w-3 text-gray-300 dark:text-purple-700" />
                )}
              </div>
            ))}
          </div>
        </motion.section>

        {/* ── Tricks needed table ── */}
        <motion.section
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="mb-10 p-5 rounded-2xl border border-indigo-200 dark:border-indigo-800/50 bg-indigo-50 dark:bg-indigo-900/20"
        >
          <h2 className="text-xs font-bold uppercase tracking-widest text-indigo-500 dark:text-indigo-400 mb-4">
            Contract Level → Tricks Needed
          </h2>
          <div className="flex gap-2 flex-wrap">
            {TRICKS_TABLE.map((row) => (
              <div
                key={row.level}
                className="flex flex-col items-center px-3 py-2 rounded-xl bg-white dark:bg-indigo-900/40 border border-indigo-200 dark:border-indigo-700/50 min-w-[52px]"
              >
                <span className="text-lg font-black text-indigo-600 dark:text-indigo-300">
                  {row.level}
                </span>
                <span className="text-[10px] text-gray-400 dark:text-indigo-400 uppercase tracking-wide">
                  level
                </span>
                <div className="my-1 h-px w-full bg-indigo-100 dark:bg-indigo-700/50" />
                <span className="text-base font-bold text-black dark:text-white">
                  {row.tricks}
                </span>
                <span className="text-[10px] text-gray-400 dark:text-indigo-400 uppercase tracking-wide">
                  tricks
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-gray-400 dark:text-indigo-500 mt-3">
            Formula: Contract level + 6 = tricks required to make the contract.
          </p>
        </motion.section>

        {/* ── Divider ── */}
        <div className="flex items-center gap-3 mb-8">
          <div className="flex-1 h-px bg-gray-200 dark:bg-purple-900/60" />
          <span className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-purple-500 flex items-center gap-1.5">
            <Info className="h-3 w-3" /> Rules &amp; Strategy
          </span>
          <div className="flex-1 h-px bg-gray-200 dark:bg-purple-900/60" />
        </div>

        {/* ── Rules sections ── */}
        <div className="flex flex-col gap-5">
          {RULES.map((section, i) => {
            const Icon = section.icon;
            return (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.07, duration: 0.5 }}
                className={`rounded-2xl border p-5 ${section.bg}`}
              >
                <div className="flex items-center gap-2 mb-4">
                  <Icon className={`h-5 w-5 ${section.color}`} />
                  <h3 className="text-base font-bold text-black dark:text-white">
                    {section.title}
                  </h3>
                </div>
                <ul className="flex flex-col gap-2.5">
                  {section.items.map((item, j) => (
                    <li
                      key={j}
                      className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-purple-100"
                    >
                      <ChevronRight
                        className={`h-4 w-4 mt-0.5 flex-shrink-0 ${section.color}`}
                      />
                      <span className="leading-snug">{item}</span>
                    </li>
                  ))}
                </ul>
              </motion.div>
            );
          })}
        </div>

        {/* ── Footer ── */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="mt-10 text-center text-xs text-gray-400 dark:text-purple-700"
        >
          Ready to play? Head to the Lobby or challenge the Bot to practice your
          skills.
        </motion.p>
      </div>
    </main>
  );
}
