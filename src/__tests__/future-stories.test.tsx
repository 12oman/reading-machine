/**
 * Future story stubs — test.todo() entries.
 *
 * Stories 2–9 cover behavior owned by the Swift overlay (ReadingOverlay.swift).
 * The Swift side cannot be unit tested through Jest — these remain as
 * documentation of expected behavior for manual/integration testing.
 *
 * See stories.md for full story descriptions.
 */

describe("Story 2 — Adjustable reading speed (Swift overlay)", () => {
  test.todo("loads default WPM from value passed by TypeScript");
  test.todo("up arrow increases WPM by 25");
  test.todo("down arrow decreases WPM by 25");
  test.todo("WPM is clamped to minimum of 100");
  test.todo("WPM is clamped to maximum of 800");
  test.todo("timer reschedules immediately when WPM changes mid-session");
});

describe("Story 3 — Playback controls (Swift overlay)", () => {
  test.todo("space toggles play/pause");
  test.todo("right arrow steps forward one word and pauses");
  test.todo("left arrow steps back one word and pauses");
  test.todo("space restarts from beginning when finished");
  test.todo("mouse click toggles play/pause");
  test.todo("escape dismisses overlay and stops NSApp");
});

describe("Story 4 — ORP alignment (Swift overlay)", () => {
  test.todo("ORP is calculated at 30% of word length");
  test.todo("ORP character is anchored at horizontal center of window");
  test.todo("ORP character is rendered in warm red #C04B2B");
  test.todo("short and long words align correctly around ORP center");
});

describe("Story 5 — Punctuation-aware pacing (Swift overlay)", () => {
  test.todo("words ending in period get a 1.5× pause");
  test.todo("words ending in comma get a 1.5× pause");
  test.todo("words ending in semicolon get a 1.5× pause");
  test.todo("words ending in colon get a 1.5× pause");
  test.todo("words ending in em-dash get a 1.5× pause");
  test.todo("words without trailing punctuation use base interval");
  test.todo("punctuation pause combines correctly with ramp effect");
});

describe("Story 6 — Ramp-up for first words (Swift overlay)", () => {
  test.todo("first word appears at 60% of base speed");
  test.todo("speed linearly ramps from 60% to 100% over first 10 words");
  test.todo("word 10 onwards uses full base speed");
  test.todo("ramp interacts correctly with punctuation pauses");
});

describe("Story 7 — Progress indicator (Swift overlay)", () => {
  test.todo("progress bar shows 0% at first word");
  test.todo("progress bar shows 100% at last word");
  test.todo("word counter displays current position and total");
  test.todo("WPM value is shown in the status line");
  test.todo("play/pause icon reflects current playback state");
});

describe("Story 8 — Typography (Swift overlay)", () => {
  test.todo("font is Times New Roman at 9% of window height");
  test.todo("font size is clamped between 72pt and 200pt");
  test.todo("window is 90% of screen, borderless, floating");
});

describe("Story 9 — Graceful edge cases", () => {
  test.todo("single-word text displays and completes correctly");
  test.todo("very long words render without layout breakage");
  test.todo("text with mixed whitespace (tabs, newlines) splits cleanly");
  test.todo("unicode / emoji text does not crash the parser");
});
