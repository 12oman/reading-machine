/**
 * Story 1 — System text capture and centred native display
 *
 * "As a user, I want to focus on text anywhere on my OS and have it presented
 *  serially in the centre of the screen — not in a browser or separate app."
 */
import React from "react";
import { render, screen, act, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";

// Import mock controls (must come before importing the component)
import { __setSelectedTextResult, __setPreferences } from "@raycast/api";

import Command from "../read-selection";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Advance all pending timers by one tick and flush React state updates. */
async function tickTimers() {
  await act(async () => {
    jest.advanceTimersByTime(1000);
  });
}

/**
 * Flush microtasks (resolved promises) within an act() boundary.
 * Uses Promise.resolve() chains instead of setTimeout to avoid being
 * captured by Jest's fake timer implementation.
 */
async function flushPromises() {
  await act(async () => {
    // Chain several microtask ticks to ensure React processes all pending state updates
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
  __setPreferences({ defaultWpm: "250", fontSize: "large" });
});

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe("Story 1 — System text capture and centred native display", () => {
  // -----------------------------------------------------------------------
  // 1. getSelectedText() returns text → RSVP session initialises
  // -----------------------------------------------------------------------
  it("initialises an RSVP session when getSelectedText() returns text", async () => {
    __setSelectedTextResult(Promise.resolve("The quick brown fox jumps"));

    render(<Command />);
    await flushPromises();

    const md = getMarkdown();
    // Session should show word counter (word 1 of 5) confirming all words loaded
    expect(md).toMatch(/word 1 of 5/);
    // WPM indicator confirms playback is initialised
    expect(md).toContain("WPM");
    // Should not show an error
    expect(md).not.toContain("Nothing to read");
    expect(md).not.toContain("No text selected");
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
  });

  it("renders an error when getSelectedText() returns only whitespace", async () => {
    __setSelectedTextResult(Promise.resolve("   \t\n  "));

    render(<Command />);
    await flushPromises();

    const md = getMarkdown();
    expect(md).toContain("Nothing to read");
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
  // 4. Words render one at a time in sequence at configured interval
  // -----------------------------------------------------------------------
  it("renders words one at a time advancing on each timer tick", async () => {
    const sentence = "alpha beta gamma delta";
    __setSelectedTextResult(Promise.resolve(sentence));

    render(<Command />);
    await flushPromises();

    // First word — word counter should show "word 1 of 4"
    expect(getMarkdown()).toMatch(/word 1 of 4/);

    // Advance timer enough to move to second word
    // At 250 WPM, base interval = 240ms; first word has ramp slowdown (~400ms)
    await tickTimers();

    expect(getMarkdown()).toMatch(/word 2 of 4/);

    // Continue advancing
    await tickTimers();
    expect(getMarkdown()).toMatch(/word 3 of 4/);

    await tickTimers();
    expect(getMarkdown()).toMatch(/word 4 of 4/);
  });

  it("displays only one word at a time, not the full sentence", async () => {
    __setSelectedTextResult(Promise.resolve("one two three"));

    render(<Command />);
    await flushPromises();

    const md = getMarkdown();
    // Should show the current word but NOT the others simultaneously
    // The word appears split across ORP segments, but only one word's content
    // should be present — not all words at once
    expect(md).not.toContain("two");
    expect(md).not.toContain("three");
  });

  // -----------------------------------------------------------------------
  // 5. Display appears as a native floating Raycast window (Detail component)
  // -----------------------------------------------------------------------
  it("renders using Raycast's Detail component (native window layer)", async () => {
    __setSelectedTextResult(Promise.resolve("test text here"));

    render(<Command />);
    await flushPromises();

    // The component must use Raycast's <Detail> — our mock renders data-testid="raycast-detail"
    expect(screen.getByTestId("raycast-detail")).toBeInTheDocument();
  });

  it("does not use HTML, iframe, or WebView for display", async () => {
    __setSelectedTextResult(Promise.resolve("native display test"));

    render(<Command />);
    await flushPromises();

    const md = getMarkdown();
    // Must not contain HTML tags or iframe/webview indicators
    expect(md).not.toMatch(/<html/i);
    expect(md).not.toMatch(/<iframe/i);
    expect(md).not.toMatch(/<webview/i);
    expect(md).not.toMatch(/<body/i);
  });

  // -----------------------------------------------------------------------
  // 6. No browser process is spawned
  // -----------------------------------------------------------------------
  describe("no browser process is spawned", () => {
    it("source code does not import child_process or exec", async () => {
      // Static analysis: read the source and verify no process-spawning imports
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

      // No `open` command to launch browser
      expect(source).not.toMatch(/\bopen\s*\(\s*['"]http/);
      expect(source).not.toMatch(/\bopen\s*\(\s*['"]file:\/\//);
      // No writing HTML to tmp
      expect(source).not.toMatch(/writeFileSync.*\.html/);
      expect(source).not.toMatch(/\/tmp\//);
    });

    it("source code does not import or reference Raycast's open() API for URLs", async () => {
      const fs = require("fs");
      const path = require("path");
      const source = fs.readFileSync(path.resolve(__dirname, "../read-selection.tsx"), "utf-8");

      // Raycast's `open` function opens URLs in default browser — must not be used
      const imports = source.match(/import\s*\{([^}]+)\}\s*from\s*['"]@raycast\/api['"]/);
      if (imports) {
        const importedNames = imports[1].split(",").map((s: string) => s.trim());
        expect(importedNames).not.toContain("open");
      }
    });
  });

  // -----------------------------------------------------------------------
  // 7. Window is dismissible with Escape without leaving orphan processes
  // -----------------------------------------------------------------------
  it("does not spawn child processes that could become orphans", async () => {
    const fs = require("fs");
    const path = require("path");
    const source = fs.readFileSync(path.resolve(__dirname, "../read-selection.tsx"), "utf-8");

    // No child_process usage at all
    expect(source).not.toMatch(/child_process/);
    // No setInterval (only setTimeout with cleanup is acceptable)
    expect(source).not.toMatch(/\bsetInterval\b/);
  });

  it("cleans up timers on unmount (no orphan timers)", async () => {
    const clearTimeoutSpy = jest.spyOn(global, "clearTimeout");

    __setSelectedTextResult(Promise.resolve("word1 word2 word3 word4 word5"));

    const { unmount } = render(<Command />);
    await flushPromises();

    // Playback should have started — there should be pending timers
    const timersBefore = jest.getTimerCount();
    expect(timersBefore).toBeGreaterThan(0);

    const clearCountBefore = clearTimeoutSpy.mock.calls.length;

    // Unmount the component (simulates Escape / window close)
    act(() => {
      unmount();
    });

    // clearTimeout must have been called during cleanup (effect teardown)
    expect(clearTimeoutSpy.mock.calls.length).toBeGreaterThan(clearCountBefore);

    // Timer count should have decreased — our playback timer was cleaned up
    // (React may retain its own internal scheduling timer, so we check decrease, not zero)
    expect(jest.getTimerCount()).toBeLessThan(timersBefore);

    clearTimeoutSpy.mockRestore();
  });

  it("uses only setTimeout (not setInterval) for playback, with proper cleanup", async () => {
    const setTimeoutSpy = jest.spyOn(global, "setTimeout");
    const clearTimeoutSpy = jest.spyOn(global, "clearTimeout");

    __setSelectedTextResult(Promise.resolve("one two three"));

    const { unmount } = render(<Command />);
    await flushPromises();

    // setTimeout should have been called for the playback timer
    const timeoutCalls = setTimeoutSpy.mock.calls.length;
    expect(timeoutCalls).toBeGreaterThan(0);

    unmount();

    // clearTimeout should have been called on cleanup
    expect(clearTimeoutSpy).toHaveBeenCalled();

    setTimeoutSpy.mockRestore();
    clearTimeoutSpy.mockRestore();
  });
});
