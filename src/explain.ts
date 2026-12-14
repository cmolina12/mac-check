/** One-line explanations for system processes that often top the list. */
const known: Record<string, string> = {
  WindowServer: "Draws everything on your screen. More windows, displays and tabs make it bigger.",
  kernel_task: "macOS itself. It also holds the CPU back when the Mac gets hot.",
  launchd: "Starts and supervises every other process on the Mac.",
  loginwindow: "Runs your login session. Quitting it would log you out.",
  Finder: "The Finder. Big folders and file previews can grow it.",
  Dock: "The Dock, Launchpad and Mission Control.",
  ControlCenter: "Control Center and the menu bar's system icons.",
  NotificationCenter: "Notifications and widgets.",
  Spotlight: "Spotlight search.",
  mds: "Spotlight indexing. Busy after updates or when many files change, then it settles.",
  mds_stores: "Spotlight's index database. Busy after updates or when many files change.",
  mdworker_shared: "Spotlight reading files to index them. Settles on its own.",
  photoanalysisd: "Photos scanning your library for faces and objects. Runs while the Mac is idle.",
  backupd: "Time Machine backing up.",
  Tinycast: "The launcher you're using right now.",
};

export function explainProcess(name: string, isApp: boolean) {
  const line = known[name];
  if (line) return `${line} This is normal and can't be quit from here.`;
  if (isApp) return "An app you opened. Quitting it frees the memory shown here.";
  return "A background process. Mac Check doesn't quit these; most are part of macOS or another app.";
}

export const systemHelp = `
**Memory pressure** is how hard macOS is working to find free memory. Green is fine, even with
little "free" memory. Yellow means it's compressing and swapping. Red means you'll feel it.

**Swap** is memory moved onto the SSD. Some is normal; past 2–3 GB on an 8 GB Mac, quit something.

**Wired** memory is locked by macOS and can't be freed by quitting apps.

**Uptime**: restarting clears swap and leaked memory. Worth it after a few days if pressure isn't green.
`;
