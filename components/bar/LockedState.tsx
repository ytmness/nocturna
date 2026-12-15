"use client";

import { Lock } from "lucide-react";
import { BARRA_COPY } from "@/lib/copy/barra";

interface LockedStateProps {
  reason?: string | null;
  eventName?: string;
}

export function LockedState({ reason, eventName }: LockedStateProps) {
  const message = reason?.trim() || BARRA_COPY.unlockHint;

  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-6 text-center">
      <div className="w-16 h-16 rounded-2xl border border-white/15 bg-white/5 flex items-center justify-center mb-6">
        <Lock className="w-8 h-8 text-white/70" aria-hidden />
      </div>
      <h1 className="text-2xl font-semibold text-white mb-2">
        {BARRA_COPY.lockedTitle}
      </h1>
      {eventName ? (
        <p className="text-white/50 text-sm uppercase tracking-wider mb-4">
          {eventName}
        </p>
      ) : null}
      <p className="text-white/70 max-w-sm text-base leading-relaxed">{message}</p>
      {reason === BARRA_COPY.reasonNotEntered ? (
        <p className="text-white/45 text-sm mt-4 max-w-xs">{BARRA_COPY.unlockHint}</p>
      ) : null}
    </div>
  );
}