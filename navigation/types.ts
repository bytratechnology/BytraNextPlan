import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';

export type AuthStackParamList = {
  Login: undefined;
  Register: undefined;
};

export type MainTabParamList = {
  Today: undefined;
  AllTasks: undefined;
  Stats: undefined;
  Settings: undefined;
};

export type AppStackParamList = {
  MainTabs: undefined;
  TaskDetail: { taskId: string };
  TaskForm: { taskId?: string };
};

export type AuthNav = NativeStackNavigationProp<AuthStackParamList>;
export type TabNav = BottomTabNavigationProp<MainTabParamList>;
export type AppNav = NativeStackNavigationProp<AppStackParamList>;
