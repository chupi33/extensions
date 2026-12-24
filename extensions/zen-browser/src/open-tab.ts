import { closeMainWindow, getPreferenceValues, LaunchProps } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { openTabByNumber } from "./actions";

export default async function Command(props: LaunchProps<{ arguments: Arguments.OpenTab }>) {
  try {
    const { workspaceModifier } = getPreferenceValues<Preferences.OpenTab>();
    await closeMainWindow();
    await openTabByNumber(props.arguments.number, props.arguments.workspace, workspaceModifier);
  } catch (error) {
    await showFailureToast(error, { title: "Failed opening tab" });
  }
}
