// PowerShell single-quoted literals do not expand $(...) subexpressions or
// variables, so user input passed through psLiteral stays data, not code.
export function psLiteral(s: string): string {
  return `'${s.replace(/'/g, "''")}'`;
}

// Start-Process joins its arguments with spaces and hands that string to Zen
// unquoted, so each argument has to be quoted for the Windows command line
// first: embedded quotes become \" and backslashes before a quote are doubled.
export function windowsArg(s: string): string {
  return `"${s.replace(/(\\*)"/g, '$1$1\\"').replace(/(\\+)$/, "$1$1")}"`;
}

export function newTabPowerShellScript(query?: string): string {
  if (!query) return `Start-Process "zen"`;
  // Zen reads an argument starting with - or / as an option even when it is
  // quoted, so such a query gets a leading space, which search engines ignore.
  const term = /^[-/]/.test(query) ? ` ${query}` : query;
  return `Start-Process "zen" -ArgumentList ${psLiteral(`-search ${windowsArg(term)}`)}`;
}

export function openUrlPowerShellScript(url: string): string {
  return `Start-Process "zen" -ArgumentList ${psLiteral(windowsArg(url))}`;
}

// Virtual-key codes. "command" is the Windows key and "option" is Alt.
const WINDOWS_MODIFIER_KEYS: Record<string, number> = {
  control: 0x11,
  shift: 0x10,
  option: 0x12,
  alt: 0x12,
  command: 0x5b,
};

// Keys are pressed by virtual-key code: SendKeys would type a digit, which needs Shift on AZERTY.
function keyPressLines(key: string, modifiers: string[]): string[] {
  const code = key.toUpperCase();
  if (!/^[0-9A-Z]$/.test(code)) {
    throw new Error(`Unsupported shortcut key: ${key}`);
  }
  const keys = [...modifiers.map((m) => WINDOWS_MODIFIER_KEYS[m]), code.charCodeAt(0)];
  return [
    ...keys.map((k) => `[Zen.Win32]::keybd_event(${k}, 0, 0, [UIntPtr]::Zero)`),
    // 2 is KEYEVENTF_KEYUP
    ...[...keys].reverse().map((k) => `[Zen.Win32]::keybd_event(${k}, 0, 2, [UIntPtr]::Zero)`),
  ];
}

export function openTabPowerShellScript(
  tabNumber: string,
  workspaceShortcut?: { key: string; modifiers: string[] },
): string {
  return [
    `$ErrorActionPreference = "Stop"`,
    `Add-Type -Namespace Zen -Name Win32 -MemberDefinition @'`,
    `[DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, uint flags, System.UIntPtr extra);`,
    `[DllImport("user32.dll")] public static extern System.IntPtr GetForegroundWindow();`,
    `[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(System.IntPtr window, out uint processId);`,
    `'@`,
    `function Get-ZenWindow { Get-Process zen -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 } | Select-Object -First 1 }`,
    `$zen = Get-ZenWindow`,
    `if (-not $zen) {`,
    `  Start-Process "zen"`,
    `  for ($i = 0; $i -lt 100 -and -not $zen; $i++) { Start-Sleep -Milliseconds 100; $zen = Get-ZenWindow }`,
    `  if (-not $zen) { throw "Zen did not open a window" }`,
    // Leave a freshly launched Zen some time to restore its session
    `  Start-Sleep -Seconds 2`,
    `}`,
    `$null = (New-Object -ComObject WScript.Shell).AppActivate($zen.Id)`,
    `Start-Sleep -Milliseconds 300`,
    // Never send the shortcut to another application
    `$foreground = [uint32]0`,
    `$null = [Zen.Win32]::GetWindowThreadProcessId([Zen.Win32]::GetForegroundWindow(), [ref]$foreground)`,
    `if ((Get-Process -Id $foreground).ProcessName -ne "zen") { throw "Zen did not come to the front" }`,
    ...(workspaceShortcut
      ? [...keyPressLines(workspaceShortcut.key, workspaceShortcut.modifiers), `Start-Sleep -Milliseconds 500`]
      : []),
    ...keyPressLines(tabNumber, ["control"]),
  ].join("\n");
}
