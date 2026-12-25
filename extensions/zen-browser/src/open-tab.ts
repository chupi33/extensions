import { closeMainWindow, LaunchProps } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { openTabByNumber } from "./actions";
import { readShortcuts } from "./hooks/useShortcuts";

function getWorkspaceShortcut(workspaceNumber: string) {
  const shortcut = readShortcuts().find((s) => s.id === `zen-workspace-switch-${workspaceNumber}`);
  if (!shortcut) {
    throw new Error(`No keyboard shortcut is set for workspace ${workspaceNumber} in Zen`);
  }
  return shortcut;
}

export default async function Command(props: LaunchProps<{ arguments: Arguments.OpenTab }>) {
  try {
    const { number, workspace } = props.arguments;
    const workspaceShortcut = workspace ? getWorkspaceShortcut(workspace) : undefined;
    await closeMainWindow();
    await openTabByNumber(number, workspaceShortcut);
  } catch (error) {
    await showFailureToast(error, { title: "Failed opening tab" });
  }
}
