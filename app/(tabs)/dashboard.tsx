
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';

import { useFocusEffect } from 'expo-router';
import * as Notifications from 'expo-notifications';

import { getTasks } from '@/database/database';

// Show notifications while the app is running
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

type TimeUnit = 'seconds' | 'minutes' | 'hours';

export default function DashboardScreen() {
  const [totalTasks, setTotalTasks] = useState(0);
  const [completedTasks, setCompletedTasks] = useState(0);
  const [pendingTasks, setPendingTasks] = useState(0);

  const [loading, setLoading] = useState(true);
  const [reminderLoading, setReminderLoading] = useState(false);

  // Reminder settings
  const [reminderValue, setReminderValue] = useState('5');
  const [timeUnit, setTimeUnit] = useState<TimeUnit>('seconds');

  // Load task statistics from SQLite
  const loadStatistics = useCallback(async () => {
    try {
      setLoading(true);

      const tasks = await getTasks();

      const completed = tasks.filter(
        (task) => task.status === 'Completed'
      ).length;

      const pending = tasks.filter(
        (task) => task.status === 'Pending'
      ).length;

      setTotalTasks(tasks.length);
      setCompletedTasks(completed);
      setPendingTasks(pending);

    } catch (error) {
      console.error('Statistics loading error:', error);

      Alert.alert(
        'Statistics Error',
        'Could not load study statistics.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Automatically refresh statistics whenever Dashboard is focused
  useFocusEffect(
    useCallback(() => {
      loadStatistics();
    }, [loadStatistics])
  );

  // Schedule study break reminder
  const scheduleBreakReminder = async () => {
    const value = Number(reminderValue.trim());

    if (
      reminderValue.trim() === '' ||
      !Number.isSafeInteger(value) ||
      value <= 0
    ) {
      Alert.alert(
        'Invalid Time',
        'Please enter a valid positive whole number.'
      );
      return;
    }

    // Convert selected time to seconds
    let seconds = value;

    if (timeUnit === 'minutes') {
      seconds = value * 60;
    } else if (timeUnit === 'hours') {
      seconds = value * 3600;
    }

    if (!Number.isSafeInteger(seconds) || seconds < 5) {
      Alert.alert(
        'Invalid Time',
        'The reminder must be at least 5 seconds.'
      );
      return;
    }

    try {
      setReminderLoading(true);

      // Request notification permissions
      const permission =
        await Notifications.requestPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          'Permission Required',
          'Please allow notifications in your device settings.'
        );
        return;
      }

      // Schedule notification
      const notificationId =
        await Notifications.scheduleNotificationAsync({
          content: {
            title: 'Time for a Study Break! ☕',
            body: 'You have been studying. Take a short break and relax!',
            sound: 'default',
          },

          trigger: {
            type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
            seconds,
            repeats: false,
          },
        });

      console.log(
        'Scheduled notification:',
        notificationId
      );

      const unitLabel =
        timeUnit === 'seconds'
          ? 'seconds'
          : timeUnit === 'minutes'
            ? 'minutes'
            : 'hours';

      Alert.alert(
        'Reminder Scheduled',
        `Your reminder will appear after ${value} ${unitLabel}.`
      );

    } catch (error) {
      console.error('Notification scheduling error:', error);

      Alert.alert(
        'Notification Error',
        error instanceof Error
          ? error.message
          : JSON.stringify(error)
      );

    } finally {
      setReminderLoading(false);
    }
  };

  const completionPercentage =
    totalTasks === 0
      ? 0
      : Math.round(
          (completedTasks / totalTasks) * 100
        );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
    >
      <Text style={styles.heading}>Dashboard</Text>

      <Text style={styles.subtitle}>
        Your study progress at a glance.
      </Text>

      {loading ? (
        <ActivityIndicator
          size="large"
          color="#2563EB"
          style={styles.loader}
        />
      ) : (
        <>
          {/* Total Tasks */}
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total Tasks</Text>

            <Text style={styles.totalNumber}>
              {totalTasks}
            </Text>

            <Text style={styles.cardDescription}>
              All your study tasks
            </Text>
          </View>

          {/* Statistics */}
          <View style={styles.statisticsContainer}>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>✅</Text>

              <Text style={styles.statNumber}>
                {completedTasks}
              </Text>

              <Text style={styles.statLabel}>Completed</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statIcon}>⏳</Text>

              <Text style={styles.statNumber}>
                {pendingTasks}
              </Text>

              <Text style={styles.statLabel}>Pending</Text>
            </View>
          </View>

          {/* Progress */}
          <View style={styles.progressCard}>
            <Text style={styles.sectionTitle}>
              Study Progress
            </Text>

            <Text style={styles.percentage}>
              {completionPercentage}%
            </Text>

            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${completionPercentage}%` },
                ]}
              />
            </View>

            <Text style={styles.progressDescription}>
              {completedTasks} of {totalTasks} tasks completed
            </Text>
          </View>
        </>
      )}

      {/* Study Break Reminder */}
      <View style={styles.reminderCard}>
        <Text style={styles.reminderIcon}>☕</Text>

        <Text style={styles.reminderTitle}>
          Study Break Reminder
        </Text>

        <Text style={styles.reminderDescription}>
          Choose your preferred reminder time.
        </Text>

        {/* Time Input */}
        <Text style={styles.inputLabel}>
          Enter Reminder Time
        </Text>

        <TextInput
          style={styles.timeInput}
          value={reminderValue}
          onChangeText={setReminderValue}
          placeholder="Enter a number"
          keyboardType="number-pad"
          maxLength={9}
        />

        {/* Time Unit Selection */}
        <Text style={styles.inputLabel}>
          Select Time Unit
        </Text>

        <View style={styles.unitContainer}>
          <TouchableOpacity
            style={[
              styles.unitButton,
              timeUnit === 'seconds' && styles.selectedUnit,
            ]}
            onPress={() => setTimeUnit('seconds')}
          >
            <Text
              style={[
                styles.unitText,
                timeUnit === 'seconds' && styles.selectedUnitText,
              ]}
            >
              Seconds
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.unitButton,
              timeUnit === 'minutes' && styles.selectedUnit,
            ]}
            onPress={() => setTimeUnit('minutes')}
          >
            <Text
              style={[
                styles.unitText,
                timeUnit === 'minutes' && styles.selectedUnitText,
              ]}
            >
              Minutes
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.unitButton,
              timeUnit === 'hours' && styles.selectedUnit,
            ]}
            onPress={() => setTimeUnit('hours')}
          >
            <Text
              style={[
                styles.unitText,
                timeUnit === 'hours' && styles.selectedUnitText,
              ]}
            >
              Hours
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.timeHint}>
          Minimum reminder duration: 5 seconds.
        </Text>

        {/* Schedule Button */}
        <TouchableOpacity
          style={[
            styles.reminderButton,
            reminderLoading && styles.disabledButton,
          ]}
          onPress={scheduleBreakReminder}
          disabled={reminderLoading}
        >
          <Text style={styles.buttonText}>
            {reminderLoading
              ? 'Scheduling...'
              : 'Set Study Break Reminder'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FB',
  },

  content: {
    padding: 20,
    paddingBottom: 40,
  },

  heading: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 22,
  },

  loader: {
    marginVertical: 40,
  },

  totalCard: {
    backgroundColor: '#2563EB',
    borderRadius: 15,
    padding: 22,
    marginBottom: 16,
  },

  totalLabel: {
    color: '#DBEAFE',
    fontSize: 16,
    fontWeight: '600',
  },

  totalNumber: {
    color: '#FFFFFF',
    fontSize: 42,
    fontWeight: 'bold',
    marginVertical: 8,
  },

  cardDescription: {
    color: '#DBEAFE',
    fontSize: 13,
  },

  statisticsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },

  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 18,
    alignItems: 'center',
    elevation: 2,
  },

  statIcon: {
    fontSize: 27,
    marginBottom: 8,
  },

  statNumber: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#1E293B',
  },

  statLabel: {
    color: '#64748B',
    fontSize: 13,
    marginTop: 5,
  },

  progressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 18,
    marginBottom: 18,
    elevation: 2,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 12,
  },

  percentage: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#2563EB',
    marginBottom: 12,
  },

  progressBackground: {
    height: 12,
    backgroundColor: '#E2E8F0',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#22C55E',
    borderRadius: 10,
  },

  progressDescription: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
  },

  reminderCard: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    borderRadius: 14,
    alignItems: 'center',
    elevation: 2,
  },

  reminderIcon: {
    fontSize: 36,
    marginBottom: 10,
  },

  reminderTitle: {
    fontSize: 19,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 8,
  },

  reminderDescription: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 16,
  },

  inputLabel: {
    alignSelf: 'flex-start',
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
    marginTop: 10,
  },

  timeInput: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    padding: 13,
    fontSize: 16,
    color: '#1E293B',
    textAlign: 'center',
  },

  unitContainer: {
    flexDirection: 'row',
    width: '100%',
    gap: 8,
  },

  unitButton: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 9,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },

  selectedUnit: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },

  unitText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },

  selectedUnitText: {
    color: '#FFFFFF',
  },

  timeHint: {
    alignSelf: 'flex-start',
    fontSize: 12,
    color: '#64748B',
    marginTop: 10,
    marginBottom: 16,
  },

  reminderButton: {
    backgroundColor: '#16A34A',
    padding: 14,
    borderRadius: 9,
    alignItems: 'center',
    width: '100%',
  },

  disabledButton: {
    opacity: 0.6,
  },

  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
});
