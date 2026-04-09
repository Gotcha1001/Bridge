"use client";

import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Bot, UserRound, Crown, Play, LogOut, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useEffect, useRef } from "react";
import { useSoundManager } from "@/hooks/useSoundManager";

interface Room {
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

interface Player {
  _id: Id<"players">;
  userId: string;
  name: string;
  avatarUrl?: string;
  isBot: boolean;
  isReady: boolean;
  isConnected: boolean;
  teamIndex: number;
  seatIndex: number;
}

interface Props {
  room: Room;
  players: Player[];
  currentUserId: string;
}

const SEAT_LABELS = ["North", "East", "South", "West"];

export function WaitingRoom({ room, players, currentUserId }: Props) {
  const router = useRouter();
  const startGame = useMutation(api.game.startGame);
  const addBot = useMutation(api.rooms.addBot);
  const leaveRoom = useMutation(api.rooms.leaveRoom);
  const setReady = useMutation(api.rooms.setReady);
  const { play } = useSoundManager();

  const isHost = room.hostId === currentUserId;
  const myPlayer = players.find((p) => p.userId === currentUserId);
  // Bridge requires exactly 4 players
  const canStart = isHost && players.length === 4;

  const prevPlayerCount = useRef(players.length);
  useEffect(() => {
    if (players.length > prevPlayerCount.current) play("roomJoin");
    prevPlayerCount.current = players.length;
  }, [players.length, play]);

  const handleStart = async () => {
    try {
      play("gameStart");
      await startGame({ roomId: room._id, requesterId: currentUserId });
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to start game");
    }
  };

  const handleAddBot = async () => {
    try {
      play("buttonClick");
      await addBot({ roomId: room._id, requesterId: currentUserId });
      toast.success("Bot added!");
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to add bot");
    }
  };

  const handleLeave = async () => {
    await leaveRoom({ roomId: room._id, userId: currentUserId });
    router.push("/lobby");
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    play("buttonClick");
    toast.success("Room link copied!");
  };

  const handleToggleReady = async () => {
    play("buttonClick");
    await setReady({
      roomId: room._id,
      userId: currentUserId,
      isReady: !myPlayer?.isReady,
    });
  };

  return (
    <div className="max-w-md mx-auto py-8 px-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-black dark:text-white">{room.name}</h1>
        <Button variant="outline" size="sm" className="flex items-center gap-1" onClick={handleLeave}>
          <LogOut size={14} /> Leave
        </Button>
      </div>

      {/* Room settings */}
      <motion.div
        className="p-4 rounded-2xl border border-gray-200 dark:border-indigo-800 bg-white dark:bg-indigo-950/40 mb-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="grid grid-cols-2 gap-3 text-sm mb-3">
          <div className="text-center">
            <div className="text-gray-500 dark:text-indigo-400 text-xs uppercase tracking-wider mb-1">
              Target Score
            </div>
            <div className="font-bold text-black dark:text-white text-lg">{room.targetScore}</div>
          </div>
          <div className="text-center">
            <div className="text-gray-500 dark:text-indigo-400 text-xs uppercase tracking-wider mb-1">
              Players
            </div>
            <div className="font-bold text-black dark:text-white text-lg">
              {players.length} / {room.maxPlayers}
            </div>
          </div>
        </div>
        <p className="text-gray-500 dark:text-indigo-300 text-sm text-center mb-3">
          {players.length < 4
            ? `Need ${4 - players.length} more player${4 - players.length !== 1 ? "s" : ""} to start`
            : "All seats filled — ready to deal!"}
        </p>
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-2 mx-auto"
          onClick={handleCopyLink}
        >
          <Copy size={14} /> Share Room Link
        </Button>
      </motion.div>

      {/* Players list */}
      <div className="p-4 rounded-2xl border border-gray-200 dark:border-indigo-800 bg-white dark:bg-indigo-950/40 mb-4 space-y-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500 dark:text-indigo-300 mb-3">
          Seats
        </h2>

        {players.map((player, i) => {
          const seatLabel = SEAT_LABELS[player.seatIndex] ?? `Seat ${player.seatIndex + 1}`;
          const teamLabel = player.teamIndex === 0 ? "NS" : "EW";
          return (
            <motion.div
              key={player._id}
              initial={{ opacity: 0, x: -15 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.08 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 dark:bg-indigo-900/30"
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold"
                style={{
                  background: player.isBot
                    ? "#4a4a6a"
                    : player.teamIndex === 0
                    ? "linear-gradient(135deg, #4f46e5, #7c3aed)"
                    : "linear-gradient(135deg, #dc2626, #b91c1c)",
                }}
              >
                {player.isBot ? <Bot size={18} /> : <UserRound size={18} />}
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm text-black dark:text-white">
                    {player.name}
                  </span>
                  {player.userId === room.hostId && (
                    <Crown size={12} className="text-yellow-500" />
                  )}
                  {player.isBot && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 dark:bg-indigo-800 text-gray-600 dark:text-indigo-300">
                      BOT
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-500 dark:text-indigo-400">
                  <span>{seatLabel}</span>
                  <span>·</span>
                  <span
                    className="font-bold"
                    style={{ color: player.teamIndex === 0 ? "#818cf8" : "#f87171" }}
                  >
                    {teamLabel}
                  </span>
                </div>
              </div>

              <div
                className="w-2 h-2 rounded-full"
                style={{ background: player.isReady || player.isBot ? "#22c55e" : "#d1d5db" }}
              />
            </motion.div>
          );
        })}

        {/* Empty slots */}
        {Array.from({ length: room.maxPlayers - players.length }).map((_, i) => {
          const slotSeat = players.length + i;
          return (
            <div
              key={`empty-${i}`}
              className="flex items-center gap-3 p-3 rounded-xl border-2 border-dashed border-gray-200 dark:border-indigo-800"
            >
              <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-indigo-900" />
              <div>
                <span className="text-sm text-gray-400 dark:text-indigo-400">
                  Waiting for player…
                </span>
                <div className="text-xs text-gray-300 dark:text-indigo-600">
                  {SEAT_LABELS[slotSeat] ?? `Seat ${slotSeat + 1}`} ·{" "}
                  {slotSeat % 2 === 0 ? "NS" : "EW"}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Team legend */}
      <div className="flex gap-3 justify-center text-xs mb-4">
        <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/40 text-indigo-600 dark:text-indigo-300 font-semibold">
          🔵 North + South
        </span>
        <span className="px-3 py-1 rounded-full bg-red-100 dark:bg-red-900/40 text-red-600 dark:text-red-300 font-semibold">
          🔴 East + West
        </span>
      </div>

      {/* Actions */}
      <div className="space-y-3">
        {isHost ? (
          <>
            {players.length < room.maxPlayers && (
              <Button
                variant="outline"
                className="w-full flex items-center justify-center gap-2 border-indigo-400 text-indigo-600 dark:text-indigo-300"
                onClick={handleAddBot}
              >
                <Bot size={16} /> Add AI Bot
              </Button>
            )}
            <Button
              className={`w-full py-6 text-lg flex items-center justify-center gap-2 ${
                canStart
                  ? "bg-indigo-600 hover:bg-indigo-500 text-white"
                  : "bg-gray-200 dark:bg-indigo-900/30 text-gray-400 cursor-not-allowed"
              }`}
              onClick={canStart ? handleStart : undefined}
              disabled={!canStart}
            >
              <Play size={20} />
              {players.length < 4 ? `Need ${4 - players.length} More Player${4 - players.length !== 1 ? "s" : ""}` : "Deal Cards"}
            </Button>
          </>
        ) : (
          <Button
            variant="outline"
            className="w-full py-6 text-lg border-indigo-400 text-indigo-600 dark:text-indigo-300"
            onClick={handleToggleReady}
          >
            {myPlayer?.isReady ? "✓ Ready! (click to unready)" : "Mark as Ready"}
          </Button>
        )}
      </div>

      {!isHost && (
        <p className="text-center text-sm mt-4 text-gray-500 dark:text-indigo-400">
          Waiting for host to start the game…
        </p>
      )}
    </div>
  );
}
