import { useEffect, useState } from "react";
import { Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import NebulaClient from "./apiclient";
import styles from "./styles";
import { statePatcher } from "./utils";

export default ({ settings }) => {
  if (!settings.available) {
    return (
      <View style={styles.container}>
        <Text>Loading settings...</Text>
      </View>
    );
  }
  if (!settings.values.nebulaEmailAddress || !settings.values.nebulaPassword) {
    return (
      <View style={styles.container}>
        <Text>
          No Nebula account credentials configured, please go to the settings
          tab to log in to your Nebula account first.
        </Text>
      </View>
    );
  }
  const [state, setState] = useState({
    client: null,
    authenticated: false,
    errorMessage: null,
  });
  const patchState = statePatcher(setState);
  useEffect(() => {
    const client = new NebulaClient(
      settings.values.nebulaEmailAddress,
      settings.values.nebulaPassword,
      {
        read: () => AsyncStorage.getItem("apiCredentials"),
        write: (newValue) => AsyncStorage.setItem("apiCredentials", newValue),
      },
    );
    patchState({
      client: client,
    });
    client
      .authenticate(true)
      .then(() =>
        patchState({
          authenticated: true,
          errorMessage: null,
        }),
      )
      .catch((err) =>
        patchState({
          authenticated: false,
          errorMessage: `Failed to authenticate: ${err}`,
        }),
      );
    return client.teardown;
  }, [settings]);
  if (state.errorMessage) {
    return (
      <View style={styles.container}>
        <Text>Error authenticating: {state.errorMessage}</Text>
      </View>
    );
  }
  if (!state.authenticated) {
    return (
      <View style={styles.container}>
        <Text>Authenticating...</Text>
      </View>
    );
  }
  return (
    <View style={styles.container}>
      <Text>Successfully authenticated!</Text>
    </View>
  );
};
