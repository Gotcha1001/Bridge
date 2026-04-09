"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { toast } from "sonner";
import { Users, Plus, LogIn, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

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

export default function LobbyPage() {
  const { user } = useUser();
  const router = useRouter();
  const rooms = useQuery(api.rooms.listOpenRooms);
  const createRoom = useMutation(api.rooms.createRoom);
  const joinRoom = useMutation(api.rooms.joinRoom);

  const [showCreate, setShowCreate] = useState(false);
  const [roomName, setRoomName] = useState("");
  const [targetScore, setTargetScore] = useState(100);
  const [isCreating, setIsCreating] = useState(false);

  if (!user) {
    router.push("/");
    return null;
  }

  const handleCreate = async () => {
    if (!roomName.trim()) return toast.error("Enter a room name");
    setIsCreating(true);
    try {
      const roomId = await createRoom({
        name: roomName.trim(),
        hostId: user.id,
        hostName: user.firstName ?? user.username ?? "Player",
        avatarUrl: user.imageUrl,
        targetScore,
      });
      toast.success("Room created!");
      router.push(`/game/${roomId}`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to create room");
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoin = async (roomId: Id<"rooms">) => {
    try {
      await joinRoom({
        roomId,
        userId: user.id,
        userName: user.firstName ?? user.username ?? "Player",
        avatarUrl: user.imageUrl,
      });
      router.push(`/game/${roomId}`);
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to join room");
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-black dark:text-white">Game Lobby</h1>
          <p className="text-gray-500 dark:text-indigo-300">Join an open table or create your own</p>
        </div>
        <Button
          className="bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-2"
          onClick={() => setShowCreate(!showCreate)}
        >
          <Plus size={18} /> Create Table
        </Button>
      </div>

      {/* Create Room Panel */}
      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            className="p-6 mb-6 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-indigo-950/40 shadow-sm overflow-hidden"
          >
            <h2 className="font-semibold text-lg mb-4 text-black dark:text-white">
              Create a New Bridge Table
            </h2>
            <p className="text-xs text-gray-500 dark:text-indigo-400 mb-4">
              Bridge always has exactly 4 players (North/South vs East/West). Add AI bots to fill empty seats.
            </p>
            <div className="grid sm:grid-cols-2 gap-3 mb-3">
              <input
                type="text"
                placeholder="Table name (e.g. Friday Night Bridge)"
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                className="sm:col-span-2 px-4 py-3 rounded-xl text-sm outline-none bg-gray-50 dark:bg-indigo-900/30 border border-gray-200 dark:border-indigo-700 text-black dark:text-white placeholder:text-gray-400 dark:placeholder:text-indigo-400"
              />
              <div>
                <label className="block text-xs text-gray-500 dark:text-indigo-400 mb-1">
                  Target Score (points to win)
                </label>
                <select
                  value={targetScore}
                  onChange={(e) => setTargetScore(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl text-sm outline-none bg-gray-50 dark:bg-indigo-900/30 border border-gray-200 dark:border-indigo-700 text-black dark:text-white"
                >
                  <option value={100}>100 points (standard)</option>
                  <option value={200}>200 points (longer game)</option>
                  <option value={300}>300 points (marathon)</option>
                  <option value={50}>50 points (quick game)</option>
                </select>
              </div>
              <Button
                className="bg-indigo-600 hover:bg-indigo-500 text-white self-end"
                onClick={handleCreate}
                disabled={isCreating}
              >
                {isCreating ? "Creating..." : "Create & Enter"}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Room List */}
      <div className="space-y-3">
        <h2 className="font-semibold text-sm uppercase tracking-wider text-gray-500 dark:text-indigo-300 mb-4">
          Open Tables ({rooms?.length ?? 0})
        </h2>

        {rooms === undefined && (
          <div className="text-center py-12 text-gray-400 dark:text-indigo-400">
            Loading tables...
          </div>
        )}

        {rooms?.length === 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="p-12 text-center rounded-2xl border border-gray-200 dark:border-indigo-800 bg-white dark:bg-indigo-950/40"
          >
            <div className="text-5xl mb-4">♠</div>
            <p className="font-semibold text-black dark:text-white mb-1">No open tables yet</p>
            <p className="text-gray-500 dark:text-indigo-300">
              Be the first — create a table above!
            </p>
          </motion.div>
        )}

        <AnimatePresence>
          {rooms?.map((room: Room, i: number) => (
            <motion.div
              key={room._id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: i * 0.05 }}
              className="p-5 flex items-center justify-between gap-4 rounded-2xl border border-gray-200 dark:border-indigo-800 bg-white dark:bg-indigo-950/40 shadow-sm"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xl text-white bg-gradient-to-br from-indigo-600 to-purple-700">
                  {room.name[0].toUpperCase()}
                </div>
                <div>
                  <p className="font-semibold text-black dark:text-white">{room.name}</p>
                  <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-indigo-300 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Users size={13} /> {room.playerIds.length} / {room.maxPlayers}
                    </span>
                    <span>Host: {room.hostName}</span>
                    <span className="text-indigo-500 dark:text-indigo-400">
                      Target: {room.targetScore}pts
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={13} />
                      {Math.round((Date.now() - room.createdAt) / 60000)}m ago
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Seat dots — 4 always */}
                <div className="hidden sm:flex gap-1 mr-2">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div
                      key={j}
                      className="w-2 h-2 rounded-full"
                      style={{
                        background: j < room.playerIds.length ? "#4f46e5" : "#e5e7eb",
                      }}
                    />
                  ))}
                </div>

                {room.playerIds.includes(user.id) ? (
                  <Button
                    size="sm"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1"
                    onClick={() => router.push(`/game/${room._id}`)}
                  >
                    <LogIn size={15} /> Rejoin
                  </Button>
                ) : room.playerIds.length >= room.maxPlayers ? (
                  <span className="text-sm px-4 py-2 rounded-xl text-gray-400 dark:text-indigo-400 bg-gray-100 dark:bg-indigo-900/30">
                    Full
                  </span>
                ) : (
                  <Button
                    size="sm"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1"
                    onClick={() => handleJoin(room._id)}
                  >
                    <LogIn size={15} /> Join
                  </Button>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}
