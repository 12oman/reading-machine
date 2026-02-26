# Reading Machine — User Stories

Each story maps to a `describe` block in the test suite under `src/__tests__/`.
Stories marked ✅ have tests written. Stories marked ⬜ are stubs (`test.todo()`).

---

## ✅ Story 1 — System text capture and centred native display

> "As a user, I want to focus on text anywhere on my OS and have it presented
> serially in the centre of the screen — not in a browser or separate app."

- `getSelectedText()` returns text → RSVP session initialises with that text
- `getSelectedText()` returns empty → error state renders with clear message
- `getSelectedText()` fails (permissions) → graceful failure message, no crash
- Words render one at a time in sequence at configured interval
- Display appears as a native floating Raycast window, centred on screen
- No browser process is spawned (no `open`, no `shell` calls to browsers)
- Window is dismissible with Escape without leaving orphan processes

---

## ⬜ Story 2 — Adjustable reading speed

> "As a user, I want to control how fast words are shown so I can match my
> comfortable reading pace."

- Default WPM loads from preferences
- Speed up / slow down actions change WPM in ±25 increments
- WPM is clamped between 100 and 800
- Interval recalculates immediately when WPM changes mid-session

---

## ⬜ Story 3 — Playback controls (play, pause, step)

> "As a user, I want to pause, resume, and step through the text so I can
> re-read difficult passages."

- Play/Pause toggle works correctly
- Step forward advances by one word and pauses
- Step back goes back one word and pauses
- Restart from end resets to first word and plays
- Keyboard shortcuts are bound to the correct actions

---

## ⬜ Story 4 — Optimal Recognition Point (ORP) alignment

> "As a user, I want each word to be visually anchored at its optimal
> recognition point so my eyes don't jump around."

- ORP is calculated at 30% of word length
- ORP character is always positioned at column 20
- Short words and long words both align correctly
- ORP character is visually distinguished (bold)

---

## ⬜ Story 5 — Punctuation-aware pacing

> "As a user, I want natural pauses at sentence boundaries so the reading
> feels more like natural speech."

- Words ending in `.` `,` `;` `:` `—` get a 1.5× pause
- Words without trailing punctuation use base interval
- The pause multiplier combines correctly with the ramp effect

---

## ⬜ Story 6 — Ramp-up for first words

> "As a user, I want the first few words to appear more slowly so I have time
> to orient before reaching full speed."

- First word appears at 60% of base speed
- Speed linearly ramps from 60% to 100% over the first 10 words
- Word 10 onwards uses full base speed
- Ramp interacts correctly with punctuation pauses

---

## ⬜ Story 7 — Progress indicator

> "As a user, I want to see my progress through the text so I know how much
> is left."

- Progress bar shows 0% at first word
- Progress bar shows 100% at last word
- Word counter displays "word N of M"
- WPM and play/pause icon are shown in the status line

---

## ⬜ Story 8 — Font size preference

> "As a user, I want to choose from small, medium, or large display sizes so
> the text is comfortable for my screen."

- `large` preference renders `#` heading
- `medium` preference renders `##` heading
- `small` preference renders `###` heading

---

## ⬜ Story 9 — Graceful edge cases

> "As a user, I expect the extension to handle weird input without crashing."

- Single-word text displays and completes correctly
- Very long words render without layout breakage
- Text with mixed whitespace (tabs, newlines) splits cleanly
- Unicode / emoji text doesn't crash the parser
