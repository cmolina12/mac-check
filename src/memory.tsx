import { Action, ActionPanel, Alert, Color, confirmAlert, Icon, List, showToast, Toast } from "@raycast/api";
import { useState } from "react";
import { explainProcess, systemHelp } from "./explain";
import { App, canQuit, quitApp, readSystem } from "./system";

const colors: Record<string, Color> = { Green: Color.Green, Yellow: Color.Yellow, Red: Color.Red };
const size = (mb: number) => (mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${Math.round(mb)} MB`);

export default function Command() {
  const [system, setSystem] = useState(readSystem);
  const refresh = () => setSystem(readSystem());
  const restartHint = system.uptimeDays >= 3 && system.pressure !== "Green";

  async function quit(app: App) {
    const confirmed = await confirmAlert({
      title: `Quit ${app.name}?`,
      message: `Frees about ${size(app.mb)}. ${app.name} may ask you to save first.`,
      primaryAction: { title: "Quit", style: Alert.ActionStyle.Destructive },
    });
    if (!confirmed) return;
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
    <List searchBarPlaceholder="Search apps" isShowingDetail>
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
                  <List.Item.Detail.Metadata.Label title="Uptime" text={`${system.uptimeDays.toFixed(1)} days`} />
                </List.Item.Detail.Metadata>
              }
            />
          }
          actions={<ActionPanel>{refreshAction}</ActionPanel>}
        />
      </List.Section>
      <List.Section title="Memory per app">
        {system.apps.slice(0, 20).map((app) => (
          <List.Item
            key={app.name}
            title={app.name}
            icon={app.path ? { fileIcon: app.path } : Icon.Gear}
            accessories={[{ text: size(app.mb) }]}
            detail={
              <List.Item.Detail
                markdown={explainProcess(app.name, canQuit(app))}
                metadata={
                  <List.Item.Detail.Metadata>
                    <List.Item.Detail.Metadata.Label title="Memory" text={size(app.mb)} />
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
