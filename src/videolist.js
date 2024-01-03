import { useEffect, useState } from "react";
import { Text, View } from "react-native";

import styles from "./styles";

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
    status: "AUTHENTICATING",
  });
  return (
    <View style={styles.container}>
      <Text>Loaded settings!</Text>
    </View>
  );
};
