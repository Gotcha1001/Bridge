"use client";

import { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { WaitingRoom } from "@/app/components/WaitingRoom";
import { useSoundManager } from "@/hooks/useSoundManager";
import { GameBoard } from "../components/Gameboard";

type Stage = "creating" | "ready" | "error";

export default function PlayPage() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const createRoom = useMutation(api.rooms.createRoom);
  const addBot = useMutation(api.rooms.addBot);
  const startGame = useMutation(api.game.startGame);
  const leaveRoom = useMutation(api.rooms.leaveRoom);

  const [roomId, setRoomId] = useState<Id<"rooms"> | null>(null);
  const [stage, setStage] = useState<Stage>("creating");
  const [errorMsg, setErrorMsg] = useState("");
  const didRun = useRef(false);
  const { play } = useSoundManager();

  const room = useQuery(api.rooms.getRoom, roomId ? { roomId } : "skip");
  const players = useQuery(api.rooms.getRoomPlayers, roomId ? { roomId } : "skip");
  const game = useQuery(api.game.getGame, roomId ? { roomId } : "skip");

  useEffect(() => {
    if (!isLoaded || !user || didRun.current) return;
    didRun.current = true;

    const setup = async () => {
      try {
        const rId = await createRoom({
          name: `${user.firstName ?? "Player"}'s Bridge Game`,
          hostId: user.id,
          hostName: user.fullName ?? user.firstName ?? "Player",
          avatarUrl: user.imageUrl,
          targetScore: 100,
        });

        // Add 3 bots to fill the 4 seats (N/E/S/W)
        await addBot({ roomId: rId, requesterId: user.id });
        await addBot({ roomId: rId, requesterId: user.id });
        await addBot({ roomId: rId, requesterId: user.id });

        await startGame({ roomId: rId, requesterId: user.id });

        play("gameStart");
        setRoomId(rId);
        setStage("ready");
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : "Setup failed");
        setStage("error");
      }
    };

    setup();
  }, [isLoaded, user]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (roomId && user) {
        leaveRoom({ roomId, userId: user.id }).catch(() => {});
      }
    };
  }, [roomId, user]);

  if (!isLoaded || stage === "creating") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6">
        <motion.div
          className="flex gap-3"
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.4, repeat: Infinity }}
        >
          {["♠", "♥", "♦", "♣"].map((s, i) => (
            <motion.span
              key={i}
              className="text-4xl text-white"
              animate={{ y: [0, -12, 0] }}
              transition={{ duration: 0.8, delay: i * 0.15, repeat: Infinity }}
            >
              {s}
            </motion.span>
          ))}
        </motion.div>
        <p className="text-gray-500 dark:text-indigo-300 text-lg font-medium">
          Setting up your Bridge table…
        </p>
      </div>
    );
  }

  if (stage === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-400 mb-4">{errorMsg}</p>
          <button
            onClick={() => router.push("/dashboard")}
            className="text-indigo-400 underline"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  if (!room || !players || !game || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ opacity: [0.4, 1, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
          className="text-white/50"
        >
          Loading…
        </motion.div>
      </div>
    );
  }

  if (room.status === "playing" && game) {
    return (
      <GameBoard room={room} game={game} players={players} currentUserId={user.id} />
    );
  }

  return <WaitingRoom room={room} players={players} currentUserId={user.id} />;
}
