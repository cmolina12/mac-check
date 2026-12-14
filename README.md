# Mac Check

A [Tinycast](https://github.com/abue-ammar/tinycast) extension that answers "why is my Mac slow?".
Written in the Raycast extension format, so it should also run in Raycast.

One command, **Why Is My Mac Slow**, shows:

- Memory pressure (green, yellow, red), swap used, wired memory and uptime
- A restart hint when the Mac has been up 3+ days and pressure isn't green
- The top 20 apps by memory, with helper processes added to their parent app
- Quit an app from the list, and refresh with Cmd+R

Per-app memory is each process's footprint, the same number Activity Monitor shows in its
Memory column, read from `top`. System numbers come from `sysctl` and `vm_stat`.

## Run it in Tinycast

1. `npm install`
2. `npm run build`
3. Tinycast: Settings > Extensions > Add from folder, and pick `build/` (not the project root).

Tinycast copies the files, so build and add the folder again after each change.
