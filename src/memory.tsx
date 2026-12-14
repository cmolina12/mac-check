import { Action, ActionPanel, Color, Icon, List, showToast, Toast } from "@raycast/api";
import { useState } from "react";
import { App, canQuit, quitApp, readSystem } from "./system";

const colors: Record<string, Color> = { Green: Color.Green, Yellow: Color.Yellow, Red: Color.Red };
const size = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.round(mb)} MB`);

export default function Command() {
  const [system, setSystem] = useState(readSystem);
  const refresh = () => setSystem(readSystem());
  const restartHint = system.uptimeDays >= 3 && system.pressure !== "Green";

  async function quit(app: App) {
    try {
      quitApp(app.path!);
      await showToast({ style: Toast.Style.Success, title: `Asked ${app.name} to quit` });
      setTimeout(refresh, 1500);
    } catch (error) {
      await showToast({ style: Toast.Style.Failure, title: `Could not quit ${app.name}`, message: String(error) });
    }
  }

  const refreshAction = (
    <Action title="Refresh" icon={Icon.ArrowClockwise} shortcut={{ modifiers: ["cmd"], key: "r" }} onAction={refresh} />
  );

  return (
    <List searchBarPlaceholder="Search apps">
      <List.Section title="System">
        <List.Item
          title={`Memory pressure: ${system.pressure}`}
          icon={{ source: Icon.CircleFilled, tintColor: colors[system.pressure] }}
          subtitle={restartHint ? "Consider restarting" : undefined}
          accessories={[
            { text: `Swap ${system.swapGB.toFixed(1)} GB` },
            { text: `Wired ${system.wiredGB.toFixed(1)} GB` },
            { text: `Up ${system.uptimeDays.toFixed(1)} days` },
          ]}
          actions={<ActionPanel>{refreshAction}</ActionPanel>}
        />
      </List.Section>
      <List.Section title="Memory per app">
        {system.apps.slice(0, 20).map((app) => (
          <List.Item
            key={app.name}
            title={app.name}
            icon={app.path ? { fileIcon: app.path } : Icon.Gear}
            subtitle={app.processes > 1 ? `${app.processes} processes` : undefined}
            accessories={[{ text: size(app.mb) }]}
            actions={
              <ActionPanel>
                {canQuit(app) && <Action title={`Quit ${app.name}`} icon={Icon.XMarkCircle} onAction={() => quit(app)} />}
                {refreshAction}
              </ActionPanel>
            }
          />
        ))}
      </List.Section>
    </List>
  );
}
