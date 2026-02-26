/**
 * Manual mock for swift:ReadingMachine.
 *
 * Provides a controllable stub for the Swift startReading function.
 * In real usage, the Swift overlay blocks until dismissed — in tests
 * it resolves immediately.
 */

let _startReadingResult: Promise<string> = Promise.resolve("done");
let _startReadingCalls: Array<{ wordsJSON: string; wpm: number }> = [];

/**
 * Override what startReading() returns.
 */
export function __setStartReadingResult(result: Promise<string>) {
  _startReadingResult = result;
}

/**
 * Get all calls made to startReading().
 */
export function __getStartReadingCalls() {
  return _startReadingCalls;
}

/**
 * Reset call history.
 */
export function __resetStartReadingCalls() {
  _startReadingCalls = [];
}

export async function startReading(wordsJSON: string, wpm: number): Promise<string> {
  _startReadingCalls.push({ wordsJSON, wpm });
  return _startReadingResult;
}
