"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { LessonSound, LessonStep } from "@/lib/fundamentals";
import { useSound } from "@/lib/useSound";
import { rich } from "@/lib/richText";
import MouthArc from "./MouthArc";

/**
 * A lesson taken one card at a time. The mouth arc stays at the top of
 * the card and lights up the place each step is about, so the student
 * watches the sound move forward through the mouth as they continue.
 *
 * `recorded` lists the audio files that are actually in /public (checked
 * when the page is built); only those sounds become play buttons.
 */
export default function StepLesson({
  places,
  steps,
  recorded,
}: {
  places: { id: string; label: string }[];
  steps: LessonStep[];
  recorded: string[];
}) {
  const [i, setI] = useState(0);
  const moved = useRef(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const step = steps[i];
  const last = i === steps.length - 1;
  const has = (s: LessonSound) => Boolean(s.audio && recorded.includes(s.audio));

  function go(to: number) {
    if (to < 0 || to >= steps.length) return;
    moved.current = true;
    setI(to);
  }

  // After a step changes, bring the card's top back into view (on a phone
  // the Continue button sits below the fold) and move focus to the new
  // title so a screen reader announces it.
  useEffect(() => {
    if (!moved.current) return;
    const top = cardRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0) cardRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    titleRef.current?.focus({ preventScroll: true });
  }, [i]);

  // Arrow keys step through on a laptop.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (e.key === "ArrowRight") go(i + 1);
      else if (e.key === "ArrowLeft") go(i - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const arcActive = step.table ? "all" : step.place;
  const rows = steps.filter((s) => s.place && s.groups?.length);

  return (
    <div ref={cardRef} className="scroll-mt-20">
      {/* Progress */}
      <div className="mb-3 flex items-center gap-3">
        <div className="flex flex-1 gap-1.5" aria-hidden>
          {steps.map((_, j) => (
            <span
              key={j}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${
                j <= i ? "bg-[var(--accent)]" : "bg-[var(--hairline)]"
              }`}
            />
          ))}
        </div>
        <span className="shrink-0 text-xs tabular-nums text-ink-3">
          {i + 1} of {steps.length}
        </span>
      </div>

      <div className="rounded-3xl border border-hairline bg-elevated px-5 pb-7 pt-6 shadow-[0_24px_60px_-30px_rgb(0_0_0/0.35)] sm:px-9 sm:pb-9 sm:pt-8">
        <MouthArc places={places} active={arcActive} />

        <div key={i} className="mt-6 animate-fade-up">
          {step.eyebrow && <span className="eyebrow">{step.eyebrow}</span>}
          <h2
            ref={titleRef}
            tabIndex={-1}
            style={{ outline: "none" }}
            className="mt-1 font-serif text-3xl leading-tight tracking-tight text-ink"
          >
            {step.title}
          </h2>

          {step.text && (
            <div className="scalable-text mt-3 space-y-3 text-pretty text-lg leading-relaxed text-ink-2">
              {step.text.split(/\n\s*\n/).map((p, j) => (
                <p key={j}>{rich(p)}</p>
              ))}
            </div>
          )}

          {step.groups?.map((g, j) => (
            <div key={j} className="mt-6">
              <p className="eyebrow mb-2.5">{g.label}</p>
              <div className="flex flex-wrap gap-2">
                {g.sounds.map((s) => (
                  <SoundChip key={s.iast} sound={s} hasAudio={has(s)} />
                ))}
              </div>
            </div>
          ))}

          {step.examples && step.examples.length > 0 && (
            <div className="mt-6">
              <p className="eyebrow mb-2.5">Heard in the chants</p>
              <ul className="flex flex-wrap gap-2">
                {step.examples.map((ex, j) => (
                  <li
                    key={j}
                    className="inline-flex items-baseline gap-2 rounded-xl border border-hairline px-3.5 py-2"
                  >
                    <span className="font-serif text-base text-accent-ink">{ex.sound}</span>
                    <span className="iast-text font-serif text-lg text-ink">
                      {marked(ex.word, ex.sound)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {step.vowels && step.vowels.length > 0 && (
            <p className="mt-5 text-sm text-ink-3">
              Vowels made here too:{" "}
              {step.vowels.map((v, j) => (
                <span key={v} className="font-serif text-base text-ink-2">
                  {j > 0 && ", "}
                  {v}
                </span>
              ))}
            </p>
          )}

          {step.table && (
            <div className="mt-6 space-y-4">
              {rows.map((r) => {
                const [varga, ...rest] = r.groups!;
                const others = rest.flatMap((g) => g.sounds);
                return (
                  <div key={r.place} className="sm:flex sm:items-center sm:gap-4">
                    <p className="eyebrow mb-1.5 sm:mb-0 sm:w-16 sm:shrink-0">
                      {places.find((p) => p.id === r.place)?.label}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <div className="grid grid-cols-5 gap-1.5">
                        {varga.sounds.map((s) => (
                          <SoundChip key={s.iast} sound={s} hasAudio={has(s)} compact />
                        ))}
                      </div>
                      {others.length > 0 && (
                        <div className="flex gap-1.5 sm:border-l sm:border-hairline sm:pl-4">
                          {others.map((s) => (
                            <SoundChip key={s.iast} sound={s} hasAudio={has(s)} compact />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-4 flex gap-3">
        {i > 0 && (
          <button
            type="button"
            onClick={() => go(i - 1)}
            aria-label="Back"
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-hairline text-ink-2 transition hover:border-hairline-hi hover:text-ink"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M19 12H5M11 18l-6-6 6-6" />
            </svg>
          </button>
        )}
        {last ? (
          <>
            <button
              type="button"
              onClick={() => go(0)}
              className="h-14 flex-1 rounded-2xl border border-hairline text-base font-semibold text-ink-2 transition hover:border-hairline-hi hover:text-ink"
            >
              Start again
            </button>
            <Link
              href="/?view=fundamentals"
              className="continue-btn flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl text-base font-semibold"
            >
              Done
            </Link>
          </>
        ) : (
          <button
            type="button"
            onClick={() => go(i + 1)}
            className="continue-btn flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl text-lg font-semibold"
          >
            Continue
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

/** Bold the letters of `sound` (without its closing "a") inside the word. */
function marked(word: string, sound: string): React.ReactNode {
  word = word.normalize("NFC");
  sound = sound.normalize("NFC");
  const core = sound.endsWith("a") ? sound.slice(0, -1) : sound;
  const at = core ? word.toLowerCase().indexOf(core.toLowerCase()) : -1;
  if (at < 0) return word;
  return (
    <>
      {word.slice(0, at)}
      <strong className="font-bold text-accent-ink">{word.slice(at, at + core.length)}</strong>
      {word.slice(at + core.length)}
    </>
  );
}

function SoundChip({
  sound,
  hasAudio,
  compact = false,
}: {
  sound: LessonSound;
  hasAudio: boolean;
  compact?: boolean;
}) {
  const { playing, toggle } = useSound(sound.audio);

  const inner = (
    <>
      <span className="flex items-baseline justify-center gap-1.5">
        <span className={`font-serif leading-none text-ink ${compact ? "text-lg" : "text-2xl"}`}>
          {sound.iast}
        </span>
        {!compact && (
          <span className="font-devanagari text-xl leading-none text-ink-3">{sound.devanagari}</span>
        )}
      </span>
      {/* Every full-size chip keeps the tag line, empty or not, so a row of
          them lines up whether or not each sound carries a tag. */}
      {!compact && (
        <span className="mt-1 block text-[0.65rem] font-medium uppercase tracking-wider text-ink-3">
          {sound.tag ?? "\u00a0"}
        </span>
      )}
      {hasAudio && (
        <span
          aria-hidden
          className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${
            playing ? "bg-[var(--accent)]" : "bg-[color-mix(in_srgb,var(--accent)_55%,transparent)]"
          }`}
        />
      )}
    </>
  );

  const frame = `relative inline-flex flex-col items-center justify-center rounded-xl border text-center transition-colors ${
    compact ? "min-w-[2.75rem] px-2 py-2" : "min-w-[4.25rem] px-3 py-2.5"
  }`;

  if (!hasAudio) {
    return (
      <span className={`${frame} border-hairline`} title={sound.devanagari}>
        {inner}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`${playing ? "Stop" : "Hear"} ${sound.iast}`}
      className={`${frame} ${
        playing
          ? "border-[color-mix(in_srgb,var(--accent)_70%,transparent)] bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]"
          : "border-[color-mix(in_srgb,var(--accent)_40%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]"
      }`}
    >
      {inner}
    </button>
  );
}
