/**
 * Future story stubs — test.todo() entries.
 *
 * Each story maps to a describe block. Tests are defined as todo() placeholders
 * so the full acceptance surface is visible in the test runner before implementation.
 *
 * See stories.md for full story descriptions.
 */

describe("Story 2 — Adjustable reading speed", () => {
  test.todo("loads default WPM from preferences");
  test.todo("speed up action increases WPM by 25");
  test.todo("slow down action decreases WPM by 25");
  test.todo("WPM is clamped to minimum of 100");
  test.todo("WPM is clamped to maximum of 800");
  test.todo("interval recalculates immediately when WPM changes mid-session");
});

describe("Story 3 — Playback controls (play, pause, step)", () => {
  test.todo("play/pause toggle works correctly");
  test.todo("step forward advances by one word and pauses");
  test.todo("step back goes back one word and pauses");
  test.todo("restart from end resets to first word and plays");
  test.todo("Cmd+Right shortcut is bound to step forward");
  test.todo("Cmd+Left shortcut is bound to step back");
  test.todo("Cmd+Up shortcut is bound to speed up");
  test.todo("Cmd+Down shortcut is bound to slow down");
});

describe("Story 4 — Optimal Recognition Point (ORP) alignment", () => {
  test.todo("ORP is calculated at 30% of word length");
  test.todo("ORP character is always positioned at column 20");
  test.todo("short words align correctly at ORP column");
  test.todo("long words align correctly at ORP column");
  test.todo("ORP character is visually distinguished (bold)");
});

describe("Story 5 — Punctuation-aware pacing", () => {
  test.todo("words ending in period get a 1.5× pause");
  test.todo("words ending in comma get a 1.5× pause");
  test.todo("words ending in semicolon get a 1.5× pause");
  test.todo("words ending in colon get a 1.5× pause");
  test.todo("words ending in em-dash get a 1.5× pause");
  test.todo("words without trailing punctuation use base interval");
  test.todo("punctuation pause combines correctly with ramp effect");
});

describe("Story 6 — Ramp-up for first words", () => {
  test.todo("first word appears at 60% of base speed");
  test.todo("speed linearly ramps from 60% to 100% over first 10 words");
  test.todo("word 10 onwards uses full base speed");
  test.todo("ramp interacts correctly with punctuation pauses");
});

describe("Story 7 — Progress indicator", () => {
  test.todo("progress bar shows 0% at first word");
  test.todo("progress bar shows 100% at last word");
  test.todo("word counter displays 'word N of M'");
  test.todo("WPM value is shown in the status line");
  test.todo("play/pause icon reflects current playback state");
});

describe("Story 8 — Font size preference", () => {
  test.todo("large preference renders # heading");
  test.todo("medium preference renders ## heading");
  test.todo("small preference renders ### heading");
});

describe("Story 9 — Graceful edge cases", () => {
  test.todo("single-word text displays and completes correctly");
  test.todo("very long words render without layout breakage");
  test.todo("text with mixed whitespace (tabs, newlines) splits cleanly");
  test.todo("unicode / emoji text does not crash the parser");
});
