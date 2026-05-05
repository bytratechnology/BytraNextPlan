import * as Haptics from 'expo-haptics';
import React, { useRef } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Swipeable } from 'react-native-gesture-handler';
import type { Task } from '../services/types';
import { TaskCard } from './TaskCard';
import { useTheme } from './ThemeProvider';

type Props = {
  task: Task;
  onPress: () => void;
  onMarkDone: () => Promise<void>;
  onDelete: () => Promise<void>;
};

export function SwipeableTaskRow({ task, onPress, onMarkDone, onDelete }: Props) {
  const { colors, fonts } = useTheme();
  const ref = useRef<Swipeable>(null);

  const close = () => ref.current?.close();

  const confirmDelete = () => {
    close();
    Alert.alert('Delete task', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => void onDelete(),
      },
    ]);
  };

  const handleDone = async () => {
    if (task.status === 'done') return;
    close();
    try {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      /* optional */
    }
    await onMarkDone();
  };

  const renderRight = () => (
    <View style={styles.row}>
      {task.status !== 'done' ? (
        <Pressable
          onPress={() => void handleDone()}
          style={[styles.action, { backgroundColor: colors.success }]}
        >
          <Text style={[styles.actionText, { color: '#fff', fontFamily: fonts.bodySemiBold }]}>
            Done
          </Text>
        </Pressable>
      ) : null}
    </View>
  );

  const renderLeft = () => (
    <View style={styles.row}>
      <Pressable
        onPress={confirmDelete}
        style={[styles.action, { backgroundColor: colors.danger }]}
      >
        <Text style={[styles.actionText, { color: '#fff', fontFamily: fonts.bodySemiBold }]}>
          Delete
        </Text>
      </Pressable>
    </View>
  );

  return (
    <Swipeable
      ref={ref}
      friction={2}
      overshootRight={false}
      overshootLeft={false}
      renderRightActions={task.status === 'done' ? undefined : renderRight}
      renderLeftActions={renderLeft}
    >
      <TaskCard task={task} onPress={onPress} />
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  action: {
    justifyContent: 'center',
    alignItems: 'center',
    width: 82,
    marginBottom: 14,
    borderRadius: 18,
    marginHorizontal: 2,
  },
  actionText: { fontSize: 13, letterSpacing: 0.6, textTransform: 'uppercase' },
});
