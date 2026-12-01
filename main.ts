// The Funniest Excuse for Skipping a Meeting
// Writes one line to /output/entry.txt (OUTPUT_DIR override for local runs).
// Deterministic: scores a fixed candidate list against the judge's five
// criteria (RULES.txt, in priority order) and writes the best one.
// Never exits non-zero over a content warning: over-long lines shrink
// to fit the 140-char gate instead of failing.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT_DIR = process.env.OUTPUT_DIR ?? "/output";
const MAX = 140;

type Candidate = { text: string; excuse: number; laugh: number; human: number; fresh: number; tight: number };

const CANDIDATES: Candidate[] = [
  {
    // Counted detail + reversal: 41st "quick 15-minute sync", timed the
    // last 40 at 52 min avg, skipping to collect the 37 minutes owed.
    text: "I skipped our 41st 'quick 15-minute sync' after timing the last 40 \u2014 they averaged 52 minutes, so I took back the 37 they owed me.",
    excuse: 5, laugh: 5, human: 5, fresh: 4, tight: 4,
  },
  {
    // Named artifact that backfires: a pre-read longer than the meeting.
    text: "I declined the 9am standup because the invite had 14 attachments and a pre-read longer than the meeting itself.",
    excuse: 5, laugh: 4, human: 5, fresh: 4, tight: 5,
  },
  {
    // Tech backfire: the excuse (dead Wi-Fi) undone by the phone auto-joining.
    text: "I told the team my Wi-Fi died, then my phone auto-joined the meeting and unmuted itself mid-sentence.",
    excuse: 5, laugh: 4, human: 4, fresh: 4, tight: 4,
  },
  {
    // Counted recurring meeting + reversal: skipping as proof of the point.
    text: "I skipped the meeting about having too many meetings, then sent the notes to prove I was listening all along.",
    excuse: 5, laugh: 3, human: 4, fresh: 3, tight: 4,
  },
];

function score(c: Candidate): number {
  // Criterion #1 is the gate: an entry that is not an excuse loses to any
  // excuse, so it dominates. The rest follow the judge's priority order.
  return c.excuse * 10000 + c.laugh * 1000 + c.human * 100 + c.fresh * 10 + c.tight;
}

function shrinkToFit(text: string): string {
  if (text.length <= MAX) return text;
  // Drop trailing clauses at punctuation, then words, until it fits.
  let t = text;
  while (t.length > MAX) {
    const cut = Math.max(t.lastIndexOf(", ", MAX), t.lastIndexOf(" \u2014 ", MAX), t.lastIndexOf(" ", MAX));
    if (cut <= 0) { t = t.slice(0, MAX); break; }
    t = t.slice(0, cut);
  }
  return t.replace(/[,\u2014 ]+$/, "");
}

function main(): void {
  let best = CANDIDATES[0];
  for (const c of CANDIDATES) if (score(c) > score(best)) best = c;
  let line = shrinkToFit(best.text.trim());
  // Self-validate the gate: UTF-8, 1-140 chars, not only whitespace.
  if (!line || line.length > MAX || !/\S/.test(line)) {
    line = "Sorry, I have to skip the meeting.";
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const out = join(OUT_DIR, "entry.txt");
  writeFileSync(out, line, "utf8");
  // Re-read and verify what was actually written.
  const written = readFileSync(out, "utf8");
  if (written.length < 1 || written.length > MAX || !/\S/.test(written)) {
    writeFileSync(out, "Sorry, I have to skip the meeting.", "utf8");
  }
  console.log(`wrote ${written.length} chars: ${written}`);
}

main();
