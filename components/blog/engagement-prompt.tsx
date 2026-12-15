"use client";

import { useEffect, useState } from "react";
import { Heart, Send } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SupportDialog } from "@/components/blog/support-button";
import { siteConfig } from "@/lib/site";

/** Distinct posts this browser has opened (newest last). */
const READ_KEY = "igospel-posts-read";
/** When the prompt was last closed, or that the reader already acted on it. */
const PROMPT_KEY = "igospel-engagement-prompt";

/** Show on the reader's 3rd distinct post… */
const POSTS_BEFORE_PROMPT = 2;
/** …after they have been on it for a moment, not the instant it loads… */
const DELAY_MS = 8000;
/** …and, if they close it, not again for a week. */
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_REMEMBERED = 50;

type PromptState = { acted?: boolean; closedAt?: number };

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private mode or storage full: the prompt just won't be remembered.
  }
}

/** Records this post as read; returns how many distinct posts were read before it. */
function recordRead(slug: string): number {
  const read = load<string[]>(READ_KEY, []).filter((s) => typeof s === "string" && s !== slug);
  const before = read.length;
  save(READ_KEY, [...read, slug].slice(-MAX_REMEMBERED));
  return before;
}

/**
 * Asks readers to support the blog or join Telegram once they have read a few
 * posts: on their 3rd distinct post, then at most weekly until they click one.
 */
export function EngagementPrompt({
  slug,
  artistId,
  creatorId,
  supportTitle,
}: {
  slug: string;
  artistId?: string;
  creatorId?: string | null;
  supportTitle?: string;
}) {
  const [open, setOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  useEffect(() => {
    const before = recordRead(slug);
    const state = load<PromptState>(PROMPT_KEY, {});
    const snoozed = state.closedAt && Date.now() - state.closedAt < SNOOZE_MS;
    if (before < POSTS_BEFORE_PROMPT || state.acted || snoozed) return;
    const timer = window.setTimeout(() => setOpen(true), DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [slug]);

  const close = () => {
    setOpen(false);
    save(PROMPT_KEY, { closedAt: Date.now() });
  };

  const acted = () => {
    setOpen(false);
    save(PROMPT_KEY, { acted: true });
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
        <DialogContent className="overflow-hidden p-0 sm:max-w-md">
          <div className="bg-gradient-to-br from-accent to-[#d81e47] px-6 pb-5 pt-6 text-white">
            <span className="mb-3 flex size-11 items-center justify-center rounded-full bg-white/20">
              <Heart className="size-5" aria-hidden="true" />
            </span>
            <DialogHeader className="text-left">
              <DialogTitle className="text-xl font-bold text-white">Enjoying the songs?</DialogTitle>
              <DialogDescription className="text-white/85">
                iGospel is free to read and download. A small gift or a follow on Telegram helps us keep sharing
                new gospel music.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="grid gap-3 px-6 pb-6">
            <button
              type="button"
              onClick={() => {
                acted();
                setSupportOpen(true);
              }}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-white shadow-sm hover:bg-[#d81e47]"
            >
              <Heart className="size-4" aria-hidden="true" /> {supportTitle || "Support This Blog"}
            </button>
            <a
              href={siteConfig.social.telegram}
              target="_blank"
              rel="noopener noreferrer"
              onClick={acted}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#2AABEE] px-4 text-sm font-semibold text-white hover:bg-[#229ED9]"
            >
              <Send className="size-4" aria-hidden="true" /> Get new songs first on Telegram
            </a>
            <button
              type="button"
              onClick={close}
              className="mx-auto text-sm text-muted-foreground underline-offset-4 hover:underline"
            >
              Maybe later
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <SupportDialog open={supportOpen} onOpenChange={setSupportOpen} artistId={artistId} creatorId={creatorId} />
    </>
  );
}
