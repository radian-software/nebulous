import { useEffect, useState } from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import FontAwesome from "react-native-vector-icons/FontAwesome5";

import SettingsPage from "./src/settings";
import VideoListPage from "./src/videolist";
import { statePatcher } from "./src/utils";

const Tab = createBottomTabNavigator();

export default () => {
  const defaultSettings = {
    nebulaEmailAddress: "",
    nebulaPassword: "",
  };
  const [state, setState] = useState({
    settings: {
      available: false,
      values: null,
      errorMessage: null,
    },
  });
  const updateSettings = async (newValues) => {
    await AsyncStorage.setItem("settings", JSON.stringify(newValues));
    patchState({
      settings: {
        available: true,
        values: newValues,
        errorMessage: null,
      },
    });
  };
  const patchState = statePatcher(setState);
  useEffect(() => {
    AsyncStorage.getItem("settings")
      .then((json) => {
        try {
          const settings = JSON.parse(json) || {};
          patchState({
            settings: {
              available: true,
              values: {
                nebulaEmailAddress: `${settings.nebulaEmailAddress || ""}`,
                nebulaPassword: `${settings.nebulaPassword || ""}`,
              },
              errorMessage: null,
            },
          });
        } catch (err) {
          patchState({
            settings: {
              available: true,
              values: defaultSettings,
              errorMessage: `Got invalid settings from app storage: ${err}`,
            },
          });
        }
      })
      .catch((err) =>
        patchState({
          settings: {
            available: true,
            values: defaultSettings,
            errorMessage: `Could not load settings from app storage: ${err}`,
          },
        }),
      );
  }, []);
  return (
    <NavigationContainer>
      <Tab.Navigator>
        <Tab.Screen
          name="Home"
          children={() => <VideoListPage settings={state.settings} />}
          options={{
            title: "Home",
            tabBarIcon: ({ color, size }) => (
              <FontAwesome name="home" color={color} size={size} />
            ),
          }}
        />
        <Tab.Screen
          name="Settings"
          children={() => (
            <SettingsPage
              settings={state.settings}
              updateSettings={updateSettings}
            />
          )}
          options={{
            title: "Settings",
            tabBarIcon: ({ color, size }) => (
              <FontAwesome name="cog" color={color} size={size} />
            ),
          }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
};
