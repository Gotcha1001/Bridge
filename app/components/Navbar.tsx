"use client";

import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion } from "framer-motion";
import { useUserContext } from "../context/UserContext";
import { ThemeToggle } from "./ThemeToggle";
import { SidebarTrigger } from "@/components/ui/sidebar";

export default function Navbar() {
  const user = useUserContext();

  return (
    <motion.nav
      className="flex items-center justify-between px-6 py-4 border-b bg-white dark:bg-[#0f0a1e] border-gray-200 dark:border-purple-900/60 shadow-sm dark:shadow-purple-900/30"
      initial={{ y: -40, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <SidebarTrigger className="md:hidden mr-2" />
      <Link
        href="/"
        className="text-xl font-bold text-black dark:text-white tracking-tight"
      >
        ♠ Bridge Arena
      </Link>

      <div className="flex items-center gap-3">
        <SignedOut>
          <Link href="/sign-in">
            <Button
              variant="ghost"
              className="text-gray-700 dark:text-purple-200 hover:text-purple-600 dark:hover:text-purple-300"
            >
              Sign In
            </Button>
          </Link>
          <Link href="/sign-up">
            <Button className="bg-purple-600 text-white hover:bg-purple-500">
              Sign Up
            </Button>
          </Link>
        </SignedOut>
        <SignedIn>
          <Link href="/lobby">
            <Button
              variant="ghost"
              className="text-gray-700 dark:text-purple-200 hover:text-purple-600 dark:hover:text-purple-300"
            >
              Lobby
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button
              variant="ghost"
              className="text-gray-700 dark:text-purple-200 hover:text-purple-600 dark:hover:text-purple-300"
            >
              Dashboard
            </Button>
          </Link>
          {user?.role === "admin" && (
            <Link href="/admin">
              <Button
                variant="ghost"
                className="text-gray-700 dark:text-purple-200 hover:text-purple-600 dark:hover:text-purple-300"
              >
                Admin
              </Button>
            </Link>
          )}
          <ThemeToggle />
          <UserButton afterSignOutUrl="/" />
        </SignedIn>
      </div>
    </motion.nav>
  );
}
