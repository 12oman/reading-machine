import { closeMainWindow, Detail, getPreferenceValues, getSelectedText, showHUD } from "@raycast/api";
import { useEffect, useState } from "react";
import { startReading } from "swift:ReadingMachine";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface Preferences {
  defaultWpm: string;
}

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

// ---------------------------------------------------------------------------
// Command
// ---------------------------------------------------------------------------

export default function Command() {
  const prefs = getPreferenceValues<Preferences>();
  const initWpm = clamp(parseInt(prefs.defaultWpm) || 250, 100, 800);

  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getSelectedText()
      .then(async (text) => {
        if (cancelled) return;

        const tokens = text.split(/\s+/).filter(Boolean);
        if (tokens.length === 0) {
          setError("Selection contained no readable words.");
          setReady(true);
          return;
        }

        const wordsJSON = JSON.stringify(tokens);

        await closeMainWindow();
        await startReading(wordsJSON, initWpm);

        if (!cancelled) {
          await showHUD("Reading complete");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError("No text selected.\n\nHighlight some text anywhere, then run this command.");
          setReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────
  let md: string;

  if (error) {
    md = `\n\n\n## Nothing to read\n\n${error}`;
  } else if (!ready) {
    md = "\n\n\n# Loading\u2026";
  } else {
    md = "\n\n\n# Loading\u2026";
  }

  return <Detail markdown={md} />;
}
