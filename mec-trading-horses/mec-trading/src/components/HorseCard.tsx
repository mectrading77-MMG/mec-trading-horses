"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import type { Horse, Locale } from "@/types/horse";
import { ageFromDob, formatPriceRange } from "@/lib/horses";
import { formatJumpHeight } from "@/lib/levels";
import HorsePreview from "@/components/HorsePreview";
import InquiryOptions from "@/components/InquiryOptions";
import FavoriteStar from "@/components/FavoriteStar";

export default function HorseCard({ horse, locale, dict }: { horse: Horse; locale: Locale; dict: any }) {
  const cover = horse.media.find((m) => m.isCover) ?? horse.media[0];
  const price = formatPriceRange(horse.priceAmount, horse.priceCurrency, horse.priceOnRequest, locale);
  const t = horse.translations[locale] ?? horse.translations.en;

  const ref = useRef<HTMLAnchorElement>(null);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const [canHover, setCanHover] = useState(false);

  // Only pointer devices get the floating preview; touch users tap straight through.
  useEffect(() => {
    setCanHover(window.matchMedia("(hover: hover) and (pointer: fine)").matches);
  }, []);

  const show = () => {
    if (!canHover || !ref.current) return;
    setAnchor(ref.current.getBoundingClientRect());
  };
  const hide = () => setAnchor(null);

  const statusClass =
    horse.status === "AVAILABLE"
      ? "bg-hunter text-ivory"
      : horse.status === "RESERVED"
      ? "bg-gold text-charcoal"
      : "bg-charcoal/80 text-ivory";

  const statusDotClass =
    horse.status === "AVAILABLE"
      ? "bg-[#B6FF00]"
      : horse.status === "RESERVED"
      ? "bg-[#FF8C00]"
      : "bg-[#FF2B2B]";

  return (
    <>
      <div className="relative">
      <Link
        ref={ref}
        href={`/${locale}/horses-for-sale/${horse.slug}`}
        className="group block"
        onMouseEnter={show}
        onMouseLeave={hide}
        onFocus={show}
        onBlur={hide}
      >
        <div className="relative aspect-[4/5] overflow-hidden bg-charcoal-soft">
          <FavoriteStar horseId={horse.id} />
          {cover && (
            <Image
              src={cover.url}
              alt={cover.alt ?? t.name}
              fill
              sizes="(min-width: 1024px) 30vw, 90vw"
              className="object-cover transition-transform duration-400 group-hover:scale-105"
            />
          )}
          <span className={`absolute left-4 top-4 flex items-center gap-2 px-3 py-1 font-mono text-[10px] uppercase tracking-eyebrow ${statusClass}`}>
            <span className={`h-2 w-2 shrink-0 rounded-full ${statusDotClass}`} aria-hidden="true" />
            {dict.horse.statusLabel[horse.status]}
          </span>
          <span className="absolute bottom-4 left-4 bg-ivory/95 px-3 py-1 font-display text-sm italic text-charcoal">
            {formatJumpHeight(horse.jumpHeightCm)}
          </span>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex min-w-0 flex-col gap-2 border-b border-charcoal-line/70 pb-3 sm:flex-row sm:items-start sm:justify-between">
            <h3 className="min-w-0 break-words font-display text-[clamp(1.45rem,2vw,1.9rem)] italic leading-[1.12] text-charcoal">
              {t.name}
            </h3>
            <p className="shrink-0 font-display text-lg leading-tight tabular-nums text-gold sm:text-right sm:text-xl">
              {price ?? "—"}
            </p>
          </div>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            <div className="min-w-0">
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-charcoal/45">{dict.horse.breed}</dt>
              <dd className="mt-1 break-words text-sm leading-snug text-charcoal">{horse.breed}</dd>
            </div>
            <div className="min-w-0">
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-charcoal/45">{dict.horse.sex}</dt>
              <dd className="mt-1 text-sm leading-snug text-charcoal">{dict.horse.sexLabel[horse.sex]}</dd>
            </div>
            <div className="min-w-0">
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-charcoal/45">{dict.horse.years}</dt>
              <dd className="mt-1 text-sm leading-snug text-charcoal">{ageFromDob(horse.dateOfBirth)} {dict.horse.years}</dd>
            </div>
            <div className="min-w-0">
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-charcoal/45">{dict.horse.level}</dt>
              <dd className="mt-1 text-sm leading-snug text-charcoal">{formatJumpHeight(horse.jumpHeightCm)}</dd>
            </div>
            {horse.competitionLevel && (
              <div className="min-w-0">
                <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-charcoal/45">{dict.detail.competitionLevel}</dt>
                <dd className="mt-1 break-words text-sm leading-snug text-charcoal">{horse.competitionLevel}</dd>
              </div>
            )}
            <div className="min-w-0">
              <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-charcoal/45">{dict.horse.location}</dt>
              <dd className="mt-1 break-words text-sm leading-snug text-charcoal">{horse.locationLabel}</dd>
            </div>
          </dl>

          {horse.highlights[0] && (
            <p className="border-s-2 border-gold ps-3 text-sm leading-relaxed text-charcoal/65">
              {horse.highlights[0]}
            </p>
          )}

          <div className="border-t border-charcoal-line/70 pt-3">
            <InquiryOptions horseName={t.name} label={dict.horse.inquireHorse} />
          </div>
        </div>
      </Link>
      </div>

      {anchor &&
        typeof document !== "undefined" &&
        createPortal(<HorsePreview horse={horse} locale={locale} dict={dict} anchor={anchor} />, document.body)}
    </>
  );
}
