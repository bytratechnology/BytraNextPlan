import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React from 'react';
import { Pressable } from 'react-native';
import type { AppStackParamList } from '../navigation/types';
import { useTheme } from './ThemeProvider';

export function HeaderAddButton() {
  const { colors } = useTheme();
  const tabNavigation = useNavigation();
  const openForm = () => {
    const stack = tabNavigation.getParent<NativeStackNavigationProp<AppStackParamList>>();
    stack?.navigate('TaskForm', {});
  };

  return (
    <Pressable
      accessibilityLabel="Create task"
      onPress={openForm}
      hitSlop={10}
      style={{ marginRight: 16 }}
    >
      <Ionicons name="add-circle-outline" size={26} color={colors.primary} />
    </Pressable>
  );
}
