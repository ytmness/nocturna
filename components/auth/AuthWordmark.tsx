import { NocturnaMoonMark } from "@/components/brand/NocturnaMoonMark";

type AuthWordmarkProps = {
  /** Smaller mark for the mobile stack above the form. */
  compact?: boolean;
};

/**
 * Auth wordmark: N ☾ C T U R N A with gold moon (same mark as the hero).
 * Kept separate from HeroWordmark so landing/hero work can evolve independently.
 */
export function AuthWordmark({ compact = false }: AuthWordmarkProps) {
  return (
    <div
      className={`flex flex-col items-center ${compact ? "w-full max-w-[16rem]" : "w-full max-w-[22rem]"}`}
      translate="no"
    >
      <p
        className={
          compact
            ? "flex items-center justify-center gap-[0.07em] font-[family-name:var(--font-cormorant)] text-[clamp(1.65rem,8vw,2.15rem)] font-light uppercase tracking-[0.22em] text-[#F3EDE0] [text-shadow:0_1px_2px_rgba(0,0,0,0.9),0_4px_24px_rgba(0,0,0,0.5)]"
            : "flex items-center justify-center gap-[0.08em] font-[family-name:var(--font-cormorant)] text-[clamp(2.1rem,4.2vw,3.35rem)] font-light uppercase tracking-[0.22em] text-[#F3EDE0] [text-shadow:0_1px_2px_rgba(0,0,0,0.9),0_6px_28px_rgba(0,0,0,0.5)]"
        }
        aria-label="NOCTURNA"
        role="img"
      >
        <span>N</span>
        <span className="inline-flex items-center justify-center text-[#C9A96E] [filter:drop-shadow(0_1px_8px_rgba(0,0,0,0.55))]">
          <NocturnaMoonMark
            className={
              compact
                ? "h-[0.88em] w-[0.88em] translate-y-[0.02em]"
                : "h-[0.9em] w-[0.9em] translate-y-[0.02em]"
            }
          />
        </span>
        <span>C</span>
        <span>T</span>
        <span>U</span>
        <span>R</span>
        <span>N</span>
        <span>A</span>
      </p>
      <div
        className={`mt-3 h-px w-full bg-gradient-to-r from-transparent via-[#C9A96E] to-transparent opacity-90 ${compact ? "mt-2" : "mt-3.5"}`}
        aria-hidden
      />
    </div>
  );
}
