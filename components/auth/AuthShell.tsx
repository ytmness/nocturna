"use client";

import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { AuthBackground } from "@/components/auth/AuthBackground";
import { AuthWordmark } from "@/components/auth/AuthWordmark";

export type AuthBenefit = {
  icon: LucideIcon;
  title: string;
  body: string;
};

type AuthShellProps = {
  headline: string;
  subtitle: string;
  benefits: AuthBenefit[];
  children: ReactNode;
  /** Optional card heading (one clear title; no icon). */
  cardTitle?: string;
  cardSubtitle?: string;
  /**
   * En móvil pone la tarjeta (formulario) antes del bloque de marca y
   * beneficios, para que el campo principal quede visible sin hacer scroll.
   */
  mobileCardFirst?: boolean;
};

function BrandBlock({
  headline,
  subtitle,
  benefits,
  compact,
}: {
  headline: string;
  subtitle: string;
  benefits: AuthBenefit[];
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "flex flex-col items-center text-center gap-3"
          : "flex flex-col justify-center gap-8 lg:pr-4"
      }
    >
      <div className={compact ? "flex flex-col items-center gap-3" : "space-y-5"}>
        <AuthWordmark compact={compact} />
        <div className={compact ? "space-y-1.5 max-w-sm" : "space-y-3 max-w-md"}>
          <h1
            className={
              compact
                ? "font-[family-name:var(--font-cormorant)] text-[1.45rem] leading-tight font-medium text-[#F3EDE0] text-balance"
                : "font-[family-name:var(--font-cormorant)] text-[clamp(2rem,3.2vw,2.75rem)] leading-[1.15] font-medium text-[#F3EDE0] text-balance"
            }
          >
            {headline}
          </h1>
          <p
            className={
              compact
                ? "text-sm text-[#F3EDE0]/70 leading-relaxed text-pretty"
                : "text-base text-[#F3EDE0]/75 leading-relaxed text-pretty"
            }
          >
            {subtitle}
          </p>
        </div>
      </div>

      {!compact && (
        <ul className="space-y-5">
          {benefits.map((b) => {
            const Icon = b.icon;
            return (
              <li key={b.title} className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C9A96E]/35 bg-[#C9A96E]/10">
                  <Icon className="h-5 w-5 text-[#E0C58A]" aria-hidden />
                </div>
                <div className="min-w-0 pt-0.5">
                  <p className="font-[family-name:var(--font-cormorant)] text-lg text-[#F3EDE0] leading-tight">
                    {b.title}
                  </p>
                  <p className="mt-1 text-sm text-[#F3EDE0]/60 leading-relaxed">
                    {b.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {compact && (
        <ul className="mt-1 flex w-full max-w-sm flex-col gap-2.5 text-left">
          {benefits.map((b) => {
            const Icon = b.icon;
            return (
              <li
                key={b.title}
                className="flex items-center gap-3 rounded-xl border border-[#C9A96E]/20 bg-black/25 px-3 py-2.5 backdrop-blur-sm"
              >
                <Icon className="h-4 w-4 shrink-0 text-[#E0C58A]" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm text-[#F3EDE0] leading-tight">{b.title}</p>
                  <p className="text-xs text-[#F3EDE0]/55 leading-snug truncate">
                    {b.body}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/**
 * Shared atmospheric layout for login / registro / verificar / reset.
 */
export function AuthShell({
  headline,
  subtitle,
  benefits,
  children,
  cardTitle,
  cardSubtitle,
  mobileCardFirst = false,
}: AuthShellProps) {
  return (
    <div className="relative min-h-screen overflow-x-hidden text-[#F3EDE0]">
      <AuthBackground />
      <SiteHeader eventsHref="/" />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl items-center px-4 pb-10 pt-[calc(env(safe-area-inset-top,0px)+5.5rem)] sm:px-6 lg:px-8 lg:pb-12">
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-2 lg:gap-14 xl:gap-16">
          {/* Desktop brand column */}
          <div className="hidden lg:block">
            <BrandBlock
              headline={headline}
              subtitle={subtitle}
              benefits={benefits}
            />
          </div>

          <div className="mx-auto flex w-full max-w-md flex-col gap-6 lg:mx-0 lg:max-w-none">
            {/* Mobile compact brand */}
            <div
              className={
                mobileCardFirst ? "order-2 lg:hidden" : "lg:hidden"
              }
            >
              <BrandBlock
                headline={headline}
                subtitle={subtitle}
                benefits={benefits}
                compact
              />
            </div>

            <div
              className={
                "w-full rounded-2xl border border-[#C9A96E]/30 bg-[#0A0810]/72 p-5 shadow-[0_24px_80px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-7 lg:p-8" +
                (mobileCardFirst ? " order-1 lg:order-none" : "")
              }
            >
              {(cardTitle || cardSubtitle) && (
                <div className="mb-6 text-center sm:mb-7">
                  {cardTitle ? (
                    <h2 className="font-[family-name:var(--font-cormorant)] text-2xl font-medium tracking-wide text-[#F3EDE0] sm:text-[1.65rem]">
                      {cardTitle}
                    </h2>
                  ) : null}
                  {cardSubtitle ? (
                    <p className="mt-1.5 text-sm text-[#F3EDE0]/60 text-pretty">
                      {cardSubtitle}
                    </p>
                  ) : null}
                </div>
              )}
              {children}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
