import { useState } from "react";
import { Button, Text, TextInput, View } from "react-native";

import styles from "./styles";
import { statePatcher } from "./utils";

export default ({ settings, updateSettings }) => {
  if (!settings.available) {
    return (
      <View style={styles.container}>
        <Text>Loading settings...</Text>
      </View>
    );
  }
  const [state, setState] = useState({
    status: "LOADING",
    errorMessage: null,
    pendingSettings: settings.values,
  });
  const patchState = statePatcher(setState);
  const statusPatch = (status, errorMessage) => ({
    status: status,
    errorMessage: errorMessage || null,
  });
  let saveButtonText = "Save changes";
  switch (state.status) {
    case "NO_CHANGES":
      saveButtonText = "No changes to save";
      break;
    case "SAVING_CHANGES":
      saveButtonText = "Saving changes...";
      break;
    case "CHANGES_SAVED":
      saveButtonText = "Changes saved";
      break;
    case "ERROR_SAVING":
      saveButtonText = "Error saving!";
      break;
  }
  return (
    <View style={styles.container}>
      <Text style={styles.formFieldLabel}>Nebula Email address</Text>
      <TextInput
        style={styles.formField}
        autoComplete="email"
        autoCorrect={false}
        autoCapitalize="none"
        inputMode="email"
        textContentType="username"
        value={state.pendingSettings.nebulaEmailAddress}
        onChangeText={(text) =>
          patchState(statusPatch("UNSAVED_CHANGES"), {
            pendingSettings: { nebulaEmailAddress: text },
          })
        }
      />
      <Text style={styles.formFieldLabel}>Nebula password</Text>
      <TextInput
        style={styles.formField}
        autoComplete="password"
        autoCorrect={false}
        autoCapitalize="none"
        inputMode="text"
        secureTextEntry={true}
        textContentType="password"
        value={state.pendingSettings.nebulaPassword}
        onChangeText={(text) =>
          patchState(statusPatch("UNSAVED_CHANGES"), {
            pendingSettings: { nebulaPassword: text },
          })
        }
      />
      <View style={styles.formButton}>
        <Button
          onPress={() => {
            patchState(statusPatch("SAVING_CHANGES"));
            updateSettings(state.pendingSettings)
              .then(() => patchState(statusPatch("CHANGES_SAVED")))
              .catch((err) =>
                patchState(
                  statusPatch(
                    "ERROR_SAVING_CHANGES",
                    `Failed to save changes: ${err}`,
                  ),
                ),
              );
          }}
          title={saveButtonText}
          disabled={state.status !== "UNSAVED_CHANGES"}
        />
      </View>
      {state.errorMessage && <Text>Error: {state.errorMessage}</Text>}
    </View>
  );
};
