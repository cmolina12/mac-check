import { canQuit, type System } from "./system";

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

**CPU busy** is how much of the CPU is working across all its cores. Per app, 100% is one core flat out.

**Disk free**: macOS needs room for swap and updates. Below about 10% free, things slow down.

**Uptime**: restarting clears swap and leaked memory. Worth it after a few days if pressure isn't green.
`;

export const size = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.round(mb)} MB`);

export type Finding = { title: string; severity: "Red" | "Yellow"; help: string };

/**
 * Turns the numbers into plain answers, worst first. Empty means nothing looks wrong. Titles stay
 * short to fit beside the detail pane; the help leads with the full sentence.
 */
export function diagnose(system: System): Finding[] {
  const findings: Finding[] = [];
  // Name an app the user can quit, not WindowServer or another part of macOS.
  const biggest = system.apps.find(canQuit) ?? system.apps[0];
  const busiest = [...system.apps].sort((a, b) => b.cpu - a.cpu)[0];
  const diskFree = system.diskFreeGB / system.diskTotalGB;

  if (system.pressure !== "Green" && biggest) {
    const red = system.pressure === "Red" || system.swapGB >= 2;
    findings.push({
      title: `Low memory: ${biggest.name}`,
      severity: red ? "Red" : "Yellow",
      help: `**${red ? "Memory is the problem" : "Memory is getting tight"}, and ${biggest.name} is using ${size(biggest.mb)}.**\n\nmacOS is short on memory and has moved ${system.swapGB.toFixed(1)} GB onto the SSD, which is much slower. Quit the apps at the top of the list below, starting with the ones you aren't using.`,
    });
  }

  // kernel_task takes CPU time on purpose to slow the Mac down when it's hot.
  const kernel = system.apps.find((app) => app.name === "kernel_task");
  if (kernel && kernel.cpu >= 50) {
    findings.push({
      title: "Mac is too hot",
      severity: "Red",
      help: "**Your Mac is hot and slowing itself down.**\n\nkernel_task is holding the CPU back to cool the Mac. Quit busy apps, unplug extra displays, and keep the bottom of the Mac clear.",
    });
  } else if (busiest && busiest.cpu >= 80) {
    findings.push({
      title: `High CPU: ${busiest.name}`,
      severity: busiest.cpu >= 150 ? "Red" : "Yellow",
      help: `**${busiest.name} is keeping the CPU busy at ${Math.round(busiest.cpu)}%.**\n\n100% is one CPU core working flat out. If ${busiest.name} should be idle, it may be stuck; quitting it stops the work and lets the Mac cool down.`,
    });
  }

  if (diskFree < 0.1) {
    findings.push({
      title: "Disk almost full",
      severity: diskFree < 0.05 ? "Red" : "Yellow",
      help: `**Only ${system.diskFreeGB.toFixed(0)} GB of ${system.diskTotalGB.toFixed(0)} GB is free.**\n\nmacOS needs free space for swap, updates and caches, and slows down without it. Empty the Trash and check System Settings › General › Storage.`,
    });
  }

  return findings;
}
