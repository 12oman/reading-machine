import { Action, ActionPanel, Detail, getPreferenceValues, getSelectedText } from "@raycast/api";
import { useCallback, useEffect, useState } from "react";

// ---------------------------------------------------------------------------
// Types & helpers
// ---------------------------------------------------------------------------

interface Preferences {
  defaultWpm: string;
  fontSize: string;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

/** Unicode block progress bar */
function progressBar(ratio: number, width = 20): string {
  const filled = Math.round(ratio * width);
  return "█".repeat(filled) + "░".repeat(width - filled);
}

const PUNCT = /[.,;:\u2014]$/; // . , ; : —
const ORP_COL = 20; // fixed column where the ORP character lands

// ---------------------------------------------------------------------------
// Command
// ---------------------------------------------------------------------------

export default function Command() {
  const prefs = getPreferenceValues<Preferences>();
  const initWpm = clamp(parseInt(prefs.defaultWpm) || 250, 100, 800);
  const heading = prefs.fontSize === "small" ? "###" : prefs.fontSize === "medium" ? "##" : "#";

  const [words, setWords] = useState<string[]>([]);
  const [idx, setIdx] = useState(0);
  const [wpm, setWpm] = useState(initWpm);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  // ── Grab selected text on mount ──────────────────────────────────────────
  useEffect(() => {
    getSelectedText()
      .then((text) => {
        const tokens = text.split(/\s+/).filter(Boolean);
        if (tokens.length === 0) {
          setError("Selection contained no readable words.");
        } else {
          setWords(tokens);
          setPlaying(true);
        }
      })
      .catch(() => {
        setError("No text selected.\n\nHighlight some text anywhere, then run this command.");
      })
      .finally(() => setReady(true));
  }, []);

  // ── Playback timer ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!playing || words.length === 0 || idx >= words.length) {
      if (idx >= words.length && words.length > 0) setPlaying(false);
      return;
    }

    // Base interval from WPM
    let ms = 60_000 / wpm;

    // Ramp: first 10 words start at 60 % speed, linearly reaching 100 %
    if (idx < 10) {
      ms /= 0.6 + (0.4 * idx) / 9;
    }

    // 1.5× pause after punctuation
    if (PUNCT.test(words[idx])) {
      ms *= 1.5;
    }

    const timer = setTimeout(() => {
      setIdx((i) => {
        if (i >= words.length - 1) {
          setPlaying(false);
          return i;
        }
        return i + 1;
      });
    }, ms);

    return () => clearTimeout(timer);
  }, [playing, idx, wpm, words]);

  // ── Actions ──────────────────────────────────────────────────────────────
  const toggle = useCallback(() => {
    if (idx >= words.length - 1 && !playing) {
      // finished → restart
      setIdx(0);
      setPlaying(true);
    } else {
      setPlaying((p) => !p);
    }
  }, [idx, words.length, playing]);

  const stepFwd = useCallback(() => {
    setPlaying(false);
    setIdx((i) => Math.min(i + 1, words.length - 1));
  }, [words.length]);

  const stepBack = useCallback(() => {
    setPlaying(false);
    setIdx((i) => Math.max(i - 1, 0));
  }, []);

  const faster = useCallback(() => setWpm((w) => clamp(w + 25, 100, 800)), []);
  const slower = useCallback(() => setWpm((w) => clamp(w - 25, 100, 800)), []);

  // ── Markdown ─────────────────────────────────────────────────────────────
  let md: string;

  if (!ready) {
    md = "\n\n\n# Loading\u2026";
  } else if (error) {
    md = `\n\n\n## Nothing to read\n\n${error}`;
  } else {
    const word = words[idx] ?? "";
    const orpIdx = Math.floor(word.length * 0.3);

    // Pad so the ORP character always lands at ORP_COL (monospace alignment)
    const pad = Math.max(0, ORP_COL - orpIdx);
    const left = " ".repeat(pad) + word.slice(0, orpIdx);
    const mid = word[orpIdx] ?? "";
    const right = word.slice(orpIdx + 1);
    const rightPart = right ? ` \`${right}\`` : "";

    const ratio = words.length > 1 ? idx / (words.length - 1) : 1;
    const icon = playing ? "▶" : "⏸";

    md = [
      "",
      "",
      `${heading} \`${left}\` **\`${mid}\`**${rightPart}`,
      "",
      "---",
      "",
      `\`${icon}  ${wpm} WPM \u00B7 word ${idx + 1} of ${words.length} \u00B7 ${progressBar(ratio)}\``,
    ].join("\n");
  }

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <Detail
      markdown={md}
      actions={
        ready && !error ? (
          <ActionPanel>
            <Action title={playing ? "Pause" : "Play"} onAction={toggle} />
            <Action
              title="Step Forward"
              shortcut={{ modifiers: ["cmd"], key: "arrowRight" }}
              onAction={stepFwd}
            />
            <Action
              title="Step Back"
              shortcut={{ modifiers: ["cmd"], key: "arrowLeft" }}
              onAction={stepBack}
            />
            <Action
              title="Speed up"
              shortcut={{ modifiers: ["cmd"], key: "arrowUp" }}
              onAction={faster}
            />
            <Action
              title="Slow Down"
              shortcut={{ modifiers: ["cmd"], key: "arrowDown" }}
              onAction={slower}
            />
          </ActionPanel>
        ) : undefined
      }
    />
  );
}
