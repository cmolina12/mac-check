import { execFile } from "node:child_process";

export type App = { name: string; path?: string; command: string; mb: number; processes: number };

const run = (file: string, args: string[]) =>
  new Promise<string>((resolve, reject) =>
    execFile(file, args, { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 }, (error, stdout) =>
      error ? reject(error) : resolve(stdout),
    ),
  );

const units: Record<string, number> = { B: 1 / 1024 ** 2, K: 1 / 1024, M: 1, G: 1024 };

/** Memory footprint in MB per pid, the number Activity Monitor shows as "Memory". */
export function parseTop(top: string) {
  const footprint = new Map<string, number>();
  for (const line of top.split("\n")) {
    const match = line.match(/^\s*(\d+)\s+([\d.]+)([BKMG])[+-]?\s*$/);
    if (match) footprint.set(match[1], Number(match[2]) * units[match[3]]);
  }
  return footprint;
}

/** Adds up every process of an app, so helpers count toward their parent. */
export function groupByApp(ps: string, footprint: Map<string, number>): App[] {
  const apps = new Map<string, App>();
  for (const line of ps.split("\n")) {
    const match = line.match(/^\s*(\d+)\s+(.+)$/);
    if (!match) continue;
    const [, pid, command] = match;
    // The first ".app" in the path is the outermost bundle.
    const bundle = command.match(/^(.*?\/([^/]+)\.app)\//);
    const name = bundle?.[2] ?? command.split("/").pop()!;
    const app = apps.get(name) ?? { name, path: bundle?.[1], command, mb: 0, processes: 0 };
    app.mb += footprint.get(pid) ?? 0;
    app.processes += 1;
    apps.set(name, app);
  }
  return [...apps.values()].sort((a, b) => b.mb - a.mb);
}

export type System = Awaited<ReturnType<typeof readSystem>>;

/** Runs every command at once; `top` takes ~300 ms and the rest finish well inside it. */
export async function readSystem() {
  const [sysctl, vm, ps, top] = await Promise.all([
    run("/usr/sbin/sysctl", ["-n", "kern.memorystatus_vm_pressure_level", "vm.swapusage", "kern.boottime"]),
    run("/usr/bin/vm_stat", []),
    run("/bin/ps", ["-axww", "-o", "pid=,comm="]),
    run("/usr/bin/top", ["-l", "1", "-stats", "pid,mem"]),
  ]);
  const level = Number(sysctl.split("\n")[0]);
  const swap = sysctl.match(/used = ([\d.]+)M/);
  const boot = sysctl.match(/sec = (\d+)/);
  const pageSize = Number(vm.match(/page size of (\d+)/)?.[1] ?? 16384);
  const wired = Number(vm.match(/Pages wired down:\s+(\d+)/)?.[1] ?? 0);

  return {
    pressure: level >= 4 ? "Red" : level >= 2 ? "Yellow" : "Green",
    swapGB: Number(swap?.[1] ?? 0) / 1024,
    wiredGB: (wired * pageSize) / 1024 ** 3,
    uptimeDays: boot ? (Date.now() / 1000 - Number(boot[1])) / 86400 : 0,
    apps: groupByApp(ps, parseTop(top)),
  };
}

/** Only user-facing apps can be quit from the list. */
export const canQuit = (app: App) =>
  !!app.path &&
  /^(\/Applications|\/System\/Applications|\/Users\/[^/]+\/Applications)\//.test(app.path) &&
  !app.name.startsWith("Tinycast");

export const quitApp = (path: string) =>
  run("/usr/bin/osascript", ["-e", "on run argv", "-e", "tell application (item 1 of argv) to quit", "-e", "end run", path]);
