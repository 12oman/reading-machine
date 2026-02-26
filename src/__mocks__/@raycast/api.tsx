/**
 * Manual mock for @raycast/api.
 *
 * Provides lightweight React stand-ins for Raycast's native components
 * and controllable stubs for API functions used by the extension.
 */
import React from "react";

// ---------------------------------------------------------------------------
// Controllable stubs – tests set these before rendering
// ---------------------------------------------------------------------------

let _selectedTextResult: Promise<string> = Promise.resolve("hello world");

/**
 * Override what getSelectedText() returns in the next render cycle.
 * Call this BEFORE rendering the component under test.
 */
export function __setSelectedTextResult(promise: Promise<string>) {
  _selectedTextResult = promise;
}

export function getSelectedText(): Promise<string> {
  return _selectedTextResult;
}

// ---------------------------------------------------------------------------
// Preferences stub
// ---------------------------------------------------------------------------

let _preferences: Record<string, string> = { defaultWpm: "250" };

export function __setPreferences(prefs: Record<string, string>) {
  _preferences = prefs;
}

export function getPreferenceValues<T>(): T {
  return _preferences as unknown as T;
}

// ---------------------------------------------------------------------------
// Window lifecycle stubs
// ---------------------------------------------------------------------------

export async function closeMainWindow(): Promise<void> {
  // no-op in tests
}

export async function showHUD(_message: string): Promise<void> {
  // no-op in tests
}

// ---------------------------------------------------------------------------
// Component stubs – render to plain HTML so @testing-library can query them
// ---------------------------------------------------------------------------

export function Detail({ markdown, actions }: { markdown?: string; actions?: React.ReactNode }) {
  return (
    <div data-testid="raycast-detail">
      <div data-testid="raycast-detail-markdown">{markdown}</div>
      <div data-testid="raycast-detail-actions">{actions}</div>
    </div>
  );
}

export function ActionPanel({ children }: { children?: React.ReactNode }) {
  return <div data-testid="raycast-action-panel">{children}</div>;
}

export function Action({
  title,
  onAction,
  shortcut,
}: {
  title: string;
  onAction?: () => void;
  shortcut?: { modifiers: string[]; key: string };
}) {
  return (
    <button data-testid={`raycast-action-${title}`} data-shortcut={JSON.stringify(shortcut)} onClick={onAction}>
      {title}
    </button>
  );
}
