/**
 * Story 1 — System text capture and Swift overlay handoff
 *
 * "As a user, I want to focus on text anywhere on my OS and have it presented
 *  serially in the centre of the screen — not in a browser or separate app."
 *
 * The TypeScript layer captures text, tokenizes, and hands off to the Swift
 * overlay via startReading(). These tests verify the handoff logic, error
 * handling, and that no browser processes are spawned.
 */
import React from "react";
import { render, screen, act } from "@testing-library/react";
import "@testing-library/jest-dom";

// Import mock controls (must come before importing the component)
import { __setSelectedTextResult, __setPreferences } from "@raycast/api";
import { __getStartReadingCalls, __resetStartReadingCalls } from "swift:ReadingMachine";

import Command from "../read-selection";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Flush microtasks (resolved promises) within an act() boundary.
 * Uses Promise.resolve() chains instead of setTimeout to avoid being
 * captured by Jest's fake timer implementation.
 */
async function flushPromises() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  });
}

/** Return the current markdown content rendered inside the Detail mock. */
function getMarkdown(): string {
  return screen.getByTestId("raycast-detail-markdown").textContent ?? "";
}

// ---------------------------------------------------------------------------
// Suite
// ---------------------------------------------------------------------------

beforeEach(() => {
  jest.useFakeTimers();
  __setPreferences({ defaultWpm: "250" });
  __resetStartReadingCalls();
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("Story 1 — System text capture and Swift overlay handoff", () => {
  // -----------------------------------------------------------------------
  // 1. getSelectedText() returns text → hands off to Swift overlay
  // -----------------------------------------------------------------------
  it("hands off tokenized words to Swift startReading when text is selected", async () => {
    __setSelectedTextResult(Promise.resolve("The quick brown fox jumps"));

    render(<Command />);
    await flushPromises();

    const calls = __getStartReadingCalls();
    expect(calls.length).toBe(1);

    const { wordsJSON, wpm } = calls[0];
    const words = JSON.parse(wordsJSON);
    expect(words).toEqual(["The", "quick", "brown", "fox", "jumps"]);
    expect(wpm).toBe(250);
  });

  it("passes the configured WPM preference to Swift", async () => {
    __setPreferences({ defaultWpm: "400" });
    __setSelectedTextResult(Promise.resolve("some text here"));

    render(<Command />);
    await flushPromises();

    const calls = __getStartReadingCalls();
    expect(calls.length).toBe(1);
    expect(calls[0].wpm).toBe(400);
  });

  // -----------------------------------------------------------------------
  // 2. getSelectedText() returns empty → error state with clear message
  // -----------------------------------------------------------------------
  it("renders an error when getSelectedText() returns empty string", async () => {
    __setSelectedTextResult(Promise.resolve(""));

    render(<Command />);
    await flushPromises();

    const md = getMarkdown();
    expect(md).toContain("Nothing to read");
    expect(md).toContain("no readable words");

    // Should NOT have called Swift
    expect(__getStartReadingCalls().length).toBe(0);
  });

  it("renders an error when getSelectedText() returns only whitespace", async () => {
    __setSelectedTextResult(Promise.resolve("   \t\n  "));

    render(<Command />);
    await flushPromises();

    const md = getMarkdown();
    expect(md).toContain("Nothing to read");

    expect(__getStartReadingCalls().length).toBe(0);
  });

  // -----------------------------------------------------------------------
  // 3. getSelectedText() fails (permissions) → graceful failure, no crash
  // -----------------------------------------------------------------------
  it("shows a graceful failure message when getSelectedText() rejects", async () => {
    __setSelectedTextResult(Promise.reject(new Error("No accessibility permission")));

    render(<Command />);
    await flushPromises();

    const md = getMarkdown();
    expect(md).toContain("No text selected");
    expect(md).toContain("Highlight some text");
    // The component should still be rendered (no crash)
    expect(screen.getByTestId("raycast-detail")).toBeInTheDocument();

    expect(__getStartReadingCalls().length).toBe(0);
  });

  it("does not throw or crash when getSelectedText() rejects", async () => {
    __setSelectedTextResult(Promise.reject(new Error("Permissions denied")));

    // Should not throw
    expect(() => {
      render(<Command />);
    }).not.toThrow();

    await flushPromises();

    // Component should be intact
    expect(screen.getByTestId("raycast-detail")).toBeInTheDocument();
  });

  // -----------------------------------------------------------------------
  // 4. Display uses Raycast Detail as fallback only (loading/error)
  // -----------------------------------------------------------------------
  it("renders using Raycast's Detail component for loading/error states", async () => {
    __setSelectedTextResult(Promise.resolve("test text here"));

    render(<Command />);

    // Before promises resolve, should show loading via Detail
    expect(screen.getByTestId("raycast-detail")).toBeInTheDocument();
    const md = getMarkdown();
    expect(md).toContain("Loading");
  });

  // -----------------------------------------------------------------------
  // 5. No browser process is spawned
  // -----------------------------------------------------------------------
  describe("no browser process is spawned", () => {
    it("source code does not import child_process or exec", async () => {
      const fs = require("fs");
      const path = require("path");
      const source = fs.readFileSync(path.resolve(__dirname, "../read-selection.tsx"), "utf-8");

      expect(source).not.toMatch(/require\s*\(\s*['"]child_process['"]\s*\)/);
      expect(source).not.toMatch(/from\s+['"]child_process['"]/);
      expect(source).not.toMatch(/\bexec\b\s*\(/);
      expect(source).not.toMatch(/\bexecSync\b/);
      expect(source).not.toMatch(/\bspawn\b\s*\(/);
      expect(source).not.toMatch(/\bspawnSync\b/);
    });

    it("source code does not call open() or shell out to a browser", async () => {
      const fs = require("fs");
      const path = require("path");
      const source = fs.readFileSync(path.resolve(__dirname, "../read-selection.tsx"), "utf-8");

      expect(source).not.toMatch(/\bopen\s*\(\s*['"]http/);
      expect(source).not.toMatch(/\bopen\s*\(\s*['"]file:\/\//);
      expect(source).not.toMatch(/writeFileSync.*\.html/);
      expect(source).not.toMatch(/\/tmp\//);
    });

    it("source code does not import or reference Raycast's open() API for URLs", async () => {
      const fs = require("fs");
      const path = require("path");
      const source = fs.readFileSync(path.resolve(__dirname, "../read-selection.tsx"), "utf-8");

      const imports = source.match(/import\s*\{([^}]+)\}\s*from\s*['"]@raycast\/api['"]/);
      if (imports) {
        const importedNames = imports[1].split(",").map((s: string) => s.trim());
        expect(importedNames).not.toContain("open");
      }
    });
  });

  // -----------------------------------------------------------------------
  // 6. No orphan processes or timers on the TS side
  // -----------------------------------------------------------------------
  it("does not spawn child processes that could become orphans", async () => {
    const fs = require("fs");
    const path = require("path");
    const source = fs.readFileSync(path.resolve(__dirname, "../read-selection.tsx"), "utf-8");

    expect(source).not.toMatch(/child_process/);
    // TS side should no longer use setInterval or setTimeout for playback
    expect(source).not.toMatch(/\bsetInterval\b/);
    expect(source).not.toMatch(/\bsetTimeout\b/);
  });

  it("uses cancellation flag to prevent stale updates on unmount", async () => {
    const fs = require("fs");
    const path = require("path");
    const source = fs.readFileSync(path.resolve(__dirname, "../read-selection.tsx"), "utf-8");

    // The effect should have a cleanup function that sets a cancelled flag
    expect(source).toMatch(/cancelled\s*=\s*true/);
  });
});
