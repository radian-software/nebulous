import lodash from "lodash";
import { useEffect, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Button, Text, TextInput, View } from "react-native";

import styles from "./styles";

export default () => {
  const defaultSettings = {
    nebulaEmailAddress: "",
    nebulaPassword: "",
  };
  const [state, setState] = useState({
    status: "LOADING",
    errorMessage: "",
    savedSettings: defaultSettings,
    pendingSettings: defaultSettings,
  });
  const patchState = (...patches) =>
    setState((state) => {
      state = Object.assign({}, state);
      for (let patch of patches) {
        if (typeof patch === "function") {
          patch = patch(state);
        }
        state = lodash.merge(state, patch);
      }
      return state;
    });
  const statusPatch = (status, errorMessage) => ({
    status: status,
    errorMessage: errorMessage || "",
  });
  useEffect(() => {
    AsyncStorage.getItem("settings")
      .then((json) => {
        try {
          let settings = JSON.parse(json) || {};
          settings = {
            nebulaEmailAddress: `${settings.nebulaEmailAddress || ""}`,
            nebulaPassword: `${settings.nebulaPassword || ""}`,
          };
          patchState(statusPatch("NO_CHANGES"), {
            savedSettings: settings,
            pendingSettings: settings,
          });
        } catch (err) {
          patchState(
            statusPatch(
              "ERROR_LOADING",
              `Got invalid settings from app storage: ${err}`,
            ),
          );
        }
      })
      .catch((err) =>
        patchState(
          statusPatch(
            "ERROR_LOADING",
            `Could not load settings from app storage: ${err}`,
          ),
        ),
      );
  }, []);
  let saveButtonText = "Save changes";
  switch (state.status) {
    case "LOADING":
      saveButtonText = "Loading settings...";
      break;
    case "ERROR_LOADING":
      saveButtonText = "Error loading!";
      break;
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
            AsyncStorage.setItem(
              "settings",
              JSON.stringify(state.pendingSettings),
            )
              .then(() =>
                patchState(statusPatch("CHANGES_SAVED"), (state) => ({
                  savedSettings: state.pendingSettings,
                })),
              )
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
