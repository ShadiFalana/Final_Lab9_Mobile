
import React, { useCallback, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Linking,
} from 'react-native';

import { useFocusEffect } from 'expo-router';

import {
  getStudyResources,
  addStudyResource,
  updateStudyResource,
  deleteStudyResource,
} from '@/database/firestore';

import type { StudyResource } from '@/database/firestore';

export default function CloudRecordsScreen() {
  const [resources, setResources] = useState<StudyResource[]>([]);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [url, setUrl] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Load resources from Firestore
  const loadResources = async () => {
    try {
      const data = await getStudyResources();
      setResources(data);
    } catch (error) {
      console.error('Firestore loading error:', error);
      Alert.alert('Error', 'Could not load cloud resources.');
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadResources();
    }, [])
  );

  // Reset form
  const resetForm = () => {
    setTitle('');
    setSubject('');
    setUrl('');
    setEditingId(null);
  };

  // Save or update resource
  const handleSave = async () => {
    if (!title.trim()) {
      Alert.alert('Validation', 'Please enter the resource title.');
      return;
    }

    if (!subject.trim()) {
      Alert.alert('Validation', 'Please enter the subject.');
      return;
    }

    const trimmedUrl = url.trim();

    if (!/^https?:\/\/\S+\.\S+/i.test(trimmedUrl)) {
      Alert.alert(
        'Validation',
        'Please enter a valid URL starting with http:// or https://.'
      );
      return;
    }

    try {
      setLoading(true);

      if (editingId !== null) {
        await updateStudyResource(
          editingId,
          title,
          subject,
          trimmedUrl
        );

        Alert.alert('Success', 'Resource updated successfully.');
      } else {
        await addStudyResource(
          title,
          subject,
          trimmedUrl
        );

        Alert.alert('Success', 'Resource added successfully.');
      }

      resetForm();
      await loadResources();
    } catch (error) {
      console.error('Firestore save error:', error);
      Alert.alert('Error', 'Could not save the resource.');
    } finally {
      setLoading(false);
    }
  };

  // Edit resource
  const handleEdit = (resource: StudyResource) => {
    setTitle(resource.title);
    setSubject(resource.subject);
    setUrl(resource.url);
    setEditingId(resource.id);
  };

  // Delete resource
  const handleDelete = (id: string) => {
    Alert.alert(
      'Delete Resource',
      'Are you sure you want to delete this resource?',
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
              await deleteStudyResource(id);

              if (editingId === id) {
                resetForm();
              }

              await loadResources();

              Alert.alert(
                'Success',
                'Resource deleted successfully.'
              );
            } catch (error) {
              console.error('Firestore delete error:', error);
              Alert.alert('Error', 'Could not delete the resource.');
            }
          },
        },
      ]
    );
  };

  // Open resource URL
  const handleOpenUrl = async (resourceUrl: string) => {
    try {
      await Linking.openURL(resourceUrl);
    } catch {
      Alert.alert('Error', 'Could not open this URL.');
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.heading}>Cloud Records</Text>

      <Text style={styles.subtitle}>
        Manage your study resources using Firebase Firestore.
      </Text>

      {/* Resource Form */}
      <View style={styles.form}>
        <Text style={styles.formTitle}>
          {editingId !== null
            ? 'Edit Study Resource'
            : 'Add New Resource'}
        </Text>

        <Text style={styles.label}>Resource Title</Text>

        <TextInput
          style={styles.input}
          placeholder="Enter resource title"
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

        <Text style={styles.label}>Resource URL</Text>

        <TextInput
          style={styles.input}
          placeholder="https://example.com"
          value={url}
          onChangeText={setUrl}
          keyboardType="url"
          autoCapitalize="none"
          autoCorrect={false}
        />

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
                ? 'Update Resource'
                : 'Add Resource'}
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

      {/* Resources List */}
      <Text style={styles.sectionTitle}>
        Study Resources ({resources.length})
      </Text>

      {resources.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No cloud resources found.
          </Text>

          <Text style={styles.emptySubtext}>
            Add your first study resource above.
          </Text>
        </View>
      ) : (
        resources.map((resource) => (
          <View key={resource.id} style={styles.resourceCard}>
            <Text style={styles.resourceTitle}>
              {resource.title}
            </Text>

            <Text style={styles.resourceSubject}>
              Subject: {resource.subject}
            </Text>

            <TouchableOpacity
              onPress={() => handleOpenUrl(resource.url)}
            >
              <Text style={styles.resourceUrl}>
                Open Resource
              </Text>
            </TouchableOpacity>

            <View style={styles.actions}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => handleEdit(resource)}
              >
                <Text style={styles.actionText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDelete(resource.id)}
              >
                <Text style={styles.actionText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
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
    marginBottom: 12,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
    marginTop: 12,
    marginBottom: 7,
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
    fontSize: 15,
    fontWeight: '600',
  },
  emptySubtext: {
    color: '#94A3B8',
    fontSize: 13,
    marginTop: 7,
  },
  resourceCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 2,
  },
  resourceTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1E293B',
    marginBottom: 8,
  },
  resourceSubject: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 12,
  },
  resourceUrl: {
    fontSize: 14,
    color: '#2563EB',
    textDecorationLine: 'underline',
    marginBottom: 15,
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
