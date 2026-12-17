"use client";

import {
  Component,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { cn } from "@/lib/utils";
import type { DiscoDandyState } from "./discoDandyReactions";

export type NocturnaAvatarState = DiscoDandyState;

const DiscoDandyScene = dynamic(() => import("./DiscoDandyScene"), {
  ssr: false,
});

const FALLBACK_SRC = "/avatar/disco-dandy-fallback.svg";

class SceneBoundary extends Component<
  { onError: () => void; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function canUseWebGL(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

function isConstrainedNetwork(): boolean {
  const conn = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;
  return !!conn && (conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType ?? ""));
}

/**
 * Mascota 3D "Disco Dandy". Carga lazy: la escena (three + glb) solo se descarga
 * cuando el avatar es visible y el navegador está ocioso. Si no hay WebGL,
 * hay prefers-reduced-motion, ahorro de datos o falla la carga, muestra una imagen estática.
 */
export function NocturnaAvatar3D({
  state = "idle",
  size = 64,
  bleed = 0.2,
  className,
}: {
  state?: NocturnaAvatarState;
  size?: number | string;
  /** Fracción extra de canvas por cada lado (para saltos y confeti). */
  bleed?: number;
  className?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [staticOnly, setStaticOnly] = useState(false);
  const [load, setLoad] = useState(false);
  const [inView, setInView] = useState(true);
  const [ready, setReady] = useState(false);

  // Decide si el 3D es viable (solo en cliente).
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const evaluate = () =>
      setStaticOnly(motion.matches || isConstrainedNetwork() || !canUseWebGL());
    evaluate();
    motion.addEventListener("change", evaluate);
    return () => motion.removeEventListener("change", evaluate);
  }, []);

  // Lazy: espera a que el avatar sea visible y el hilo esté libre.
  useEffect(() => {
    const node = rootRef.current;
    if (!node || staticOnly) return;
    let idle: number | undefined;
    let timeout: number | undefined;
    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(() => setLoad(true), { timeout: 2500 });
      } else {
        timeout = window.setTimeout(() => setLoad(true), 800);
      }
    };
    if (typeof IntersectionObserver === "undefined") {
      schedule();
      return () => {
        if (idle !== undefined) window.cancelIdleCallback(idle);
        if (timeout !== undefined) window.clearTimeout(timeout);
      };
    }
    let scheduled = false;
    const observer = new IntersectionObserver(([entry]) => {
      setInView(entry.isIntersecting);
      if (entry.isIntersecting && !scheduled) {
        scheduled = true;
        schedule();
      }
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      if (idle !== undefined) window.cancelIdleCallback(idle);
      if (timeout !== undefined) window.clearTimeout(timeout);
    };
  }, [staticOnly]);

  // Pausa el render cuando la pestaña está oculta.
  const [tabVisible, setTabVisible] = useState(true);
  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  const onReady = useCallback(() => setReady(true), []);
  const onError = useCallback(() => {
    setStaticOnly(true);
    setReady(false);
  }, []);

  const show3D = load && !staticOnly;

  return (
    <div
      aria-hidden="true"
      className={cn("relative shrink-0", className)}
      ref={rootRef}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt=""
        className={cn(
          "absolute inset-0 size-full object-contain transition-opacity duration-300",
          ready && show3D ? "opacity-0" : "opacity-100"
        )}
        decoding="async"
        draggable={false}
        src={FALLBACK_SRC}
      />
      {show3D ? (
        <div
          className={cn(
            "pointer-events-none absolute transition-opacity duration-300",
            ready ? "opacity-100" : "opacity-0"
          )}
          style={{ inset: `${-bleed * 100}%` }}
        >
          <SceneBoundary onError={onError}>
            <DiscoDandyScene
              active={inView && tabVisible}
              distance={4.43 * (1 + 2 * bleed)}
              onError={onError}
              onReady={onReady}
              state={state}
            />
          </SceneBoundary>
        </div>
      ) : null}
    </div>
  );
}
