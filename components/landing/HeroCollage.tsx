"use client";

import { useMemo, useState } from "react";

const HERO_IMAGES = [1, 2, 3, 4, 5].map(
  (n) => `/landing/hero-${n}.webp`
);

type CellLayout = {
  src: string;
  className: string;
  animDelay: string;
};

export function HeroCollage() {
  const [failed, setFailed] = useState<Set<number>>(new Set());
  const allFailed = failed.size >= HERO_IMAGES.length;

  const desktopCells: CellLayout[] = useMemo(
    () => [
      {
        src: HERO_IMAGES[0],
        className: "col-span-2 row-span-1",
        animDelay: "0s",
      },
      {
        src: HERO_IMAGES[1],
        className: "col-span-1 row-span-1",
        animDelay: "2s",
      },
      {
        src: HERO_IMAGES[2],
        className: "col-span-1 row-span-1",
        animDelay: "4s",
      },
      {
        src: HERO_IMAGES[3],
        className: "col-span-1 row-span-1",
        animDelay: "1s",
      },
      {
        src: HERO_IMAGES[4],
        className: "col-span-2 row-span-1",
        animDelay: "3s",
      },
    ],
    []
  );

  const mobileCells: CellLayout[] = useMemo(
    () =>
      HERO_IMAGES.map((src, i) => ({
        src,
        className: i === 4 ? "col-span-2" : "col-span-1",
        animDelay: `${i * 1.25}s`,
      })),
    []
  );

  const onImgError = (index: number) => {
    setFailed((prev) => {
      const next = new Set(prev);
      next.add(index);
      return next;
    });
  };

  const renderCell = (cell: CellLayout, index: number, key: string) => {
    const showDisco = allFailed || failed.has(index);
    return (
      <div
        key={key}
        className={`relative overflow-hidden ${cell.className} min-h-[28vw] sm:min-h-[22vh]`}
      >
        {showDisco ? (
          <div
            className="hero-collage-disco absolute inset-0"
            aria-hidden
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cell.src}
            alt=""
            onError={() => onImgError(index)}
            className="hero-collage-ken absolute inset-0 w-full h-full object-cover blur-[5px] scale-110 saturate-[1.25] brightness-90"
            style={{ animationDelay: cell.animDelay }}
          />
        )}
      </div>
    );
  };

  return (
    <div className="absolute inset-0 z-[1] w-full h-full overflow-hidden">
      <div className="hidden md:grid md:grid-cols-3 md:grid-rows-2 w-full h-full min-h-screen gap-1 bg-black">
        {desktopCells.map((cell, i) =>
          renderCell(cell, i, `d-${i}`)
        )}
      </div>
      <div className="grid grid-cols-2 md:hidden w-full h-full min-h-screen gap-1 bg-black auto-rows-fr">
        {mobileCells.map((cell, i) =>
          renderCell(cell, i, `m-${i}`)
        )}
      </div>
      <div className="absolute inset-0 bg-black/55 pointer-events-none" />
      <div
        className="absolute inset-0 pointer-events-none hero-collage-vignette"
        aria-hidden
      />
    </div>
  );
}