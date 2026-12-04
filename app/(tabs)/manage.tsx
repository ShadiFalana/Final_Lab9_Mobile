
import React, { useCallback, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from 'expo-router';

import {
  getTasks,
  addTask,
  updateTask,
  deleteTask,
} from '@/database/database';

import type { StudyTask } from '@/database/database';

export default function ManageRecordsScreen() {
  const [tasks, setTasks] = useState<StudyTask[]>([]);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [deadline, setDeadline] = useState('');
  const [status, setStatus] = useState<'Pending' | 'Completed'>('Pending');

  const [editingId, setEditingId] = useState<number | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [loading, setLoading] = useState(false);

  // Convert date to YYYY-MM-DD
  const formatDate = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  };

  // Convert saved date to Date object
  const getPickerDate = () => {
    if (!deadline) {
      return new Date();
    }

    const parts = deadline.split('-').map(Number);

    if (parts.length !== 3 || parts.some(Number.isNaN)) {
      return new Date();
    }

    const [year, month, day] = parts;

    return new Date(year, month - 1, day);
  };

  // Load tasks from SQLite
  const loadTasks = async () => {
    try {
      const data = await getTasks();
      setTasks(data);
    } catch {
      Alert.alert('Error', 'Could not load tasks.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadTasks();
    }, [])
  );

  // Reset form
  const resetForm = () => {
    setTitle('');
    setSubject('');
    setDeadline('');
    setStatus('Pending');
    setEditingId(null);
    setShowDatePicker(false);
  };

  // Save new task or update existing task
  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Please enter the task title.');
      return;
    }

    if (!subject.trim()) {
      Alert.alert('Validation', 'Please enter the subject.');
      return;
    }

    if (!deadline) {
      Alert.alert('Validation', 'Please select a deadline.');
      return;
    }

    try {
      setLoading(true);

      if (editingId !== null) {
        await updateTask(
          editingId,
          title.trim(),
          subject.trim(),
          deadline,
          status
        );

        Alert.alert('Success', 'Task updated successfully.');
      } else {
        await addTask(
          title.trim(),
          subject.trim(),
          deadline,
          status
        );

        Alert.alert('Success', 'Task added successfully.');
      }

      resetForm();
      await loadTasks();
    } catch {
      Alert.alert('Error', 'Could not save the task.');
    } finally {
      setLoading(false);
    }
  };

  // Load task data into form for editing
  const handleEdit = (task: StudyTask) => {
    setTitle(task.title);
    setSubject(task.subject);
    setDeadline(task.deadline);
    setStatus(task.status);
    setEditingId(task.id);
  };

  // Delete task
  const handleDelete = (id: number) => {
    Alert.alert(
      'Delete Task',
      'Are you sure you want to delete this task?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTask(id);

              if (editingId === id) {
                resetForm();
              }

              await loadTasks();
              Alert.alert('Success', 'Task deleted successfully.');
            } catch {
              Alert.alert('Error', 'Could not delete the task.');
            }
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.heading}>Manage Records</Text>

        <Text style={styles.subtitle}>
          Add, edit and delete your study tasks.
        </Text>

        {/* Task Form */}
        <View style={styles.form}>
          <Text style={styles.formTitle}>
            {editingId !== null ? 'Edit Task' : 'Add New Task'}
          </Text>

          <Text style={styles.label}>Task Title</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter task title"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>Subject</Text>
          <TextInput
            style={styles.input}
            placeholder="Enter subject"
            value={subject}
            onChangeText={setSubject}
          />

          <Text style={styles.label}>Deadline</Text>

          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={deadline ? styles.dateText : styles.placeholder}>
              {deadline || 'Select deadline'}
            </Text>

            <Text style={styles.calendarIcon}>📅</Text>
          </TouchableOpacity>

          {showDatePicker && (
            <DateTimePicker
              value={getPickerDate()}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);

                if (event.type === 'set' && selectedDate) {
                  setDeadline(formatDate(selectedDate));
                }
              }}
            />
          )}

          <Text style={styles.label}>Task Status</Text>

          <View style={styles.statusContainer}>
            <TouchableOpacity
              style={[
                styles.statusButton,
                status === 'Pending' && styles.pendingSelected,
              ]}
              onPress={() => setStatus('Pending')}
            >
              <Text
                style={[
                  styles.statusText,
                  status === 'Pending' && styles.selectedText,
                ]}
              >
                Pending
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.statusButton,
                status === 'Completed' && styles.completedSelected,
              ]}
              onPress={() => setStatus('Completed')}
            >
              <Text
                style={[
                  styles.statusText,
                  status === 'Completed' && styles.selectedText,
                ]}
              >
                Completed
              </Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[
              styles.saveButton,
              loading && styles.disabledButton,
            ]}
            onPress={handleSave}
            disabled={loading}
          >
            <Text style={styles.saveButtonText}>
              {loading
                ? 'Saving...'
                : editingId !== null
                  ? 'Update Task'
                  : 'Add Task'}
            </Text>
          </TouchableOpacity>

          {editingId !== null && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetForm}
            >
              <Text style={styles.cancelButtonText}>
                Cancel Editing
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Tasks List */}
        <Text style={styles.sectionTitle}>
          All Study Tasks ({tasks.length})
        </Text>

        {tasks.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>
              No tasks found. Add your first task!
            </Text>
          </View>
        ) : (
          tasks.map((task) => (
            <View key={task.id} style={styles.taskCard}>
              <View style={styles.taskInfo}>
                <Text style={styles.taskTitle}>
                  {task.title}
                </Text>

                <Text style={styles.taskSubject}>
                  Subject: {task.subject}
                </Text>

                <Text style={styles.taskDeadline}>
                  Deadline: {task.deadline}
                </Text>

                <Text
                  style={[
                    styles.taskStatus,
                    task.status === 'Completed'
                      ? styles.completedText
                      : styles.pendingText,
                  ]}
                >
                  {task.status}
                </Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => handleEdit(task)}
                >
                  <Text style={styles.actionText}>Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => handleDelete(task.id)}
                >
                  <Text style={styles.actionText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </KeyboardAvoidingView>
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
  form: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 14,
    marginBottom: 25,
    elevation: 2,
  },
  formTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 15,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 7,
    marginTop: 12,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 15,
    color: '#1E293B',
  },
  dateButton: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 9,
    padding: 13,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    color: '#1E293B',
    fontSize: 15,
  },
  placeholder: {
    color: '#94A3B8',
    fontSize: 15,
  },
  calendarIcon: {
    fontSize: 20,
  },
  statusContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  statusButton: {
    flex: 1,
    padding: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  pendingSelected: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
  },
  completedSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#22C55E',
  },
  statusText: {
    color: '#475569',
    fontWeight: '600',
  },
  selectedText: {
    color: '#1E293B',
  },
  saveButton: {
    backgroundColor: '#2563EB',
    padding: 15,
    borderRadius: 9,
    alignItems: 'center',
    marginTop: 22,
  },
  disabledButton: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cancelButton: {
    padding: 12,
    alignItems: 'center',
    marginTop: 5,
  },
  cancelButtonText: {
    color: '#64748B',
    fontWeight: '600',
  },
  sectionTitle: {
    fontSize: 21,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 15,
  },
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    padding: 25,
    borderRadius: 12,
    alignItems: 'center',
  },
  emptyText: {
    color: '#64748B',
    fontSize: 14,
  },
  taskCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    elevation: 2,
  },
  taskInfo: {
    marginBottom: 12,
  },
  taskTitle: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 7,
  },
  taskSubject: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 5,
  },
  taskDeadline: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 7,
  },
  taskStatus: {
    fontSize: 13,
    fontWeight: 'bold',
  },
  completedText: {
    color: '#16A34A',
  },
  pendingText: {
    color: '#D97706',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  editButton: {
    flex: 1,
    backgroundColor: '#2563EB',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: '#DC2626',
    padding: 11,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});
