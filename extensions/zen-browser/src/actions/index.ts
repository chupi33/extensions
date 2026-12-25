import { Clipboard, getPreferenceValues } from "@raycast/api";
import { runAppleScript, runPowerShellScript } from "@raycast/utils";
import { SEARCH_ENGINE } from "../constants";
import { Preferences, Shortcut } from "../interfaces";
import { getNewTabShortcut } from "../util";
import { openTabPowerShellScript } from "./powershell";

export * from "./powershell";

/**
 * Activates Zen browser and waits for it to become frontmost.
 * Returns the AppleScript code for the activation and wait logic.
 */
function getZenActivationScript(activateRaycastFirst = false): string {
  const lines = [
    activateRaycastFirst ? 'tell application "Raycast" to activate' : null,
    'tell application "Zen" to activate',
    'tell application "System Events"',
    "  repeat 10 times",
    '    if frontmost of process "Zen" then exit repeat',
    "    delay 0.1",
    "  end repeat",
    "end tell",
  ].filter((line): line is string => Boolean(line)); // Filter out null line

  return lines.join("\n");
}

async function executeKeystrokeInZen(
  keystroke: string,
  modifiers: string[] = [],
  activateRaycastFirst = false,
): Promise<void> {
  const modifierScript = modifiers.length > 0 ? ` using {${modifiers.map((m) => `${m} down`).join(", ")}}` : "";
  const script = [
    getZenActivationScript(activateRaycastFirst),
    'tell application "System Events"',
    `  keystroke "${keystroke}"${modifierScript}`,
    "end tell",
  ].join("\n");

  await runAppleScript(script);
}

export async function runShortcut(shortcut: Shortcut) {
  const modifierScript = shortcut.modifiers.map((m) => `${m} down`).join(", ");
  const appleScriptShortcut = `keystroke "${shortcut.key}" using {${modifierScript}}`;

  const script = [
    getZenActivationScript(true),
    'tell application "System Events"',
    `  ${appleScriptShortcut}`,
    "end tell",
  ].join("\n");

  await runAppleScript(script);
}

export async function openNewTab(queryText: string | null | undefined) {
  await Clipboard.copy(`${SEARCH_ENGINE[getPreferenceValues<Preferences>().searchEngine.toLowerCase()]}${queryText}`);
  const script = [
    getZenActivationScript(true),
    'tell application "System Events"',
    `  ${getNewTabShortcut()}`,
    "  delay 0.1",
    '  keystroke "a" using {command down}',
    "  key code 51",
    '  keystroke "v" using {command down}',
    "  key code 36",
    "end tell",
  ].join("\n");

  await runAppleScript(script);
}

export async function openNewWindow() {
  await executeKeystrokeInZen("n", ["command"]);
}

export async function openNewPrivateWindow() {
  await executeKeystrokeInZen("p", ["command", "shift"]);
}

// Physical key codes of the digit row, so shortcuts also work on layouts
// such as AZERTY where typing a digit requires Shift.
const DIGIT_KEY_CODES: Record<string, number> = {
  "0": 29,
  "1": 18,
  "2": 19,
  "3": 20,
  "4": 21,
  "5": 23,
  "6": 22,
  "7": 26,
  "8": 28,
  "9": 25,
};

function appleScriptKeyPress(key: string, modifiers: string[]): string {
  const press = key in DIGIT_KEY_CODES ? `key code ${DIGIT_KEY_CODES[key]}` : `keystroke ${JSON.stringify(key)}`;
  const using = modifiers.map((m) => `${m} down`).join(", ");
  return modifiers.length > 0 ? `  ${press} using {${using}}` : `  ${press}`;
}

/**
 * Selects the Nth visible tab (Essentials come first) with Zen's ⌘1–⌘8 (Ctrl on Windows),
 * launching Zen if needed. 9 is not offered because it selects the last tab, not the ninth.
 * When a workspace shortcut is given, it is pressed first.
 */
export async function openTabByNumber(tabNumber: string, workspaceShortcut?: Shortcut): Promise<void> {
  // The default 10s timeout is too short for a cold start
  const options = { timeout: 30000 };

  if (process.platform === "win32") {
    await runPowerShellScript(openTabPowerShellScript(tabNumber, workspaceShortcut), options);
    return;
  }

  const switchWorkspace = workspaceShortcut
    ? [
        appleScriptKeyPress(workspaceShortcut.key, workspaceShortcut.modifiers),
        // Essentials can differ between workspaces, so wait for the switch to finish
        "  delay 0.5",
      ]
    : [];
  const script = [
    'tell application "System Events" to set wasRunning to exists process "Zen"',
    'tell application "Zen" to activate',
    'tell application "System Events"',
    "  repeat 100 times",
    '    if exists window 1 of process "Zen" then exit repeat',
    "    delay 0.1",
    "  end repeat",
    // Leave a freshly launched Zen some time to restore its session
    "  if not wasRunning then delay 2",
    "  repeat 10 times",
    '    if frontmost of process "Zen" then exit repeat',
    "    delay 0.1",
    "  end repeat",
    // Never send the shortcut to another application
    '  if not (frontmost of process "Zen") then error "Zen did not come to the front"',
    ...switchWorkspace,
    appleScriptKeyPress(tabNumber, ["command"]),
    "end tell",
  ].join("\n");

  await runAppleScript(script, options);
}
