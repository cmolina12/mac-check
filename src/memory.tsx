import { Action, ActionPanel, Alert, Cache, Color, confirmAlert, Icon, List, showToast, Toast } from "@raycast/api";
import { useEffect, useState } from "react";
import { diagnose, explainProcess, size, systemHelp } from "./explain";
import { App, canQuit, quitApp, readSystem, System } from "./system";

const colors: Record<string, Color> = { Green: Color.Green, Yellow: Color.Yellow, Red: Color.Red };
// Yellow washes out on a light background, so warnings use orange.
const findingColors: Record<string, Color> = { Yellow: Color.Orange, Red: Color.Red };
// `top` takes ~0.3 s, so opening shows the last result and swaps in fresh numbers when they arrive.
// The key changes whenever System gains fields, so an older cached shape is never read.
const cacheKey = "system-v2";
const cache = new Cache();
const cached = cache.get(cacheKey);

export default function Command() {
  const [system, setSystem] = useState<System | undefined>(cached ? JSON.parse(cached) : undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [searchText, setSearchText] = useState("");

  // Tinycast only shows loading on an empty list, so a manual refresh says so in a toast.
  async function refresh(announce = false) {
    setIsLoading(true);
    if (announce) await showToast({ style: Toast.Style.Animated, title: "Refreshing…" });
    try {
      const fresh = await readSystem();
      setSystem(fresh);
      cache.set(cacheKey, JSON.stringify(fresh));
      if (announce) await showToast({ style: Toast.Style.Success, title: "Updated" });
    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: "Could not read memory", message: String(error) });
    }
    setIsLoading(false);
  }

  useEffect(() => {
    refresh();
  }, []);

  async function quit(app: App) {
    const confirmed = await confirmAlert({
      title: `Quit ${app.name}?`,
      message: `Frees about ${size(app.mb)}. ${app.name} may ask you to save first.`,
      primaryAction: { title: "Quit", style: Alert.ActionStyle.Destructive },
    });
    if (!confirmed) return;
    try {
      await quitApp(app.path!);
      await showToast({ style: Toast.Style.Success, title: `Asked ${app.name} to quit` });
      setTimeout(() => refresh(), 1500);
    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: `Could not quit ${app.name}`, message: String(error) });
    }
  }

  const refreshAction = (
    <Action title="Refresh" icon={Icon.ArrowClockwise} shortcut={{ modifiers: ["cmd"], key: "r" }} onAction={() => refresh(true)} />
  );

  if (!system) return <List isLoading={isLoading} isShowingDetail />;
  const restartHint = system.uptimeDays >= 3 && system.pressure !== "Green";
  const findings = diagnose(system);
  // Searching looks through every process, not only the top 20, and hides the summary rows.
  const query = searchText.trim().toLowerCase();
  const apps = query ? system.apps.filter((app) => app.name.toLowerCase().includes(query)) : system.apps.slice(0, 20);

  return (
    <List searchBarPlaceholder="Search apps" isLoading={isLoading} isShowingDetail onSearchTextChange={setSearchText}>
      {!query && (
        <List.Section title="Why it's slow">
          {findings.length ? (
            findings.map((finding) => (
              <List.Item
                key={finding.title}
                title={finding.title}
                icon={{ source: Icon.Warning, tintColor: findingColors[finding.severity] }}
                detail={<List.Item.Detail markdown={finding.help} />}
                actions={<ActionPanel>{refreshAction}</ActionPanel>}
              />
            ))
          ) : (
            <List.Item
              title="Nothing looks wrong"
              icon={{ source: Icon.CheckCircle, tintColor: Color.Green }}
              detail={
                <List.Item.Detail markdown="Memory, CPU and disk space all look fine right now. If the Mac still feels slow, refresh while it's happening." />
              }
              actions={<ActionPanel>{refreshAction}</ActionPanel>}
            />
          )}
        </List.Section>
      )}
      {!query && (
        <List.Section title="System">
          <List.Item
            title={`Memory pressure: ${system.pressure}`}
            icon={{ source: Icon.CircleFilled, tintColor: colors[system.pressure] }}
            accessories={restartHint ? [{ text: "Consider restarting" }] : undefined}
            detail={
              <List.Item.Detail
                markdown={systemHelp}
                metadata={
                  <List.Item.Detail.Metadata>
                    <List.Item.Detail.Metadata.Label title="Memory pressure" text={system.pressure} />
                    <List.Item.Detail.Metadata.Label title="Swap used" text={`${system.swapGB.toFixed(1)} GB`} />
                    <List.Item.Detail.Metadata.Label title="Wired" text={`${system.wiredGB.toFixed(1)} GB`} />
                    <List.Item.Detail.Metadata.Label title="CPU busy" text={`${Math.round(system.cpuBusy)}%`} />
                    <List.Item.Detail.Metadata.Label
                      title="Disk free"
                      text={`${system.diskFreeGB.toFixed(0)} of ${system.diskTotalGB.toFixed(0)} GB`}
                    />
                    <List.Item.Detail.Metadata.Label title="Uptime" text={`${system.uptimeDays.toFixed(1)} days`} />
                  </List.Item.Detail.Metadata>
                }
              />
            }
            actions={<ActionPanel>{refreshAction}</ActionPanel>}
          />
        </List.Section>
      )}
      <List.Section title={query ? "Matching apps" : "Memory per app"}>
        {apps.map((app) => (
          <List.Item
            key={app.name}
            title={app.name}
            icon={app.path ? { fileIcon: app.path } : Icon.Gear}
            accessories={[...(app.cpu >= 1 ? [{ text: `${Math.round(app.cpu)}% CPU` }] : []), { text: size(app.mb) }]}
            detail={
              <List.Item.Detail
                markdown={explainProcess(app.name, canQuit(app))}
                metadata={
                  <List.Item.Detail.Metadata>
                    <List.Item.Detail.Metadata.Label title="Memory" text={size(app.mb)} />
                    <List.Item.Detail.Metadata.Label title="CPU" text={`${Math.round(app.cpu)}%`} />
                    <List.Item.Detail.Metadata.Label title="Processes" text={String(app.processes)} />
                    <List.Item.Detail.Metadata.Label title="Location" text={app.path ?? app.command} />
                  </List.Item.Detail.Metadata>
                }
              />
            }
            actions={
              <ActionPanel>
                {refreshAction}
                {canQuit(app) && (
                  <Action
                    title={`Quit ${app.name}`}
                    icon={Icon.XMarkCircle}
                    style={Action.Style.Destructive}
                    shortcut={{ modifiers: ["ctrl"], key: "x" }}
                    onAction={() => quit(app)}
                  />
                )}
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
