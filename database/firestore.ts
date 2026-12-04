
import {
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
} from 'firebase/firestore';

import { db } from '../firebase';

// Study Resource interface
export interface StudyResource {
  id: string;
  title: string;
  subject: string;
  url: string;
}

const resourcesCollection = collection(db, 'studyResources');

// Get all study resources
export async function getStudyResources(): Promise<StudyResource[]> {
  const snapshot = await getDocs(resourcesCollection);

  return snapshot.docs.map((item) => ({
    id: item.id,
    title: item.data().title,
    subject: item.data().subject,
    url: item.data().url,
  }));
}

// Add a new study resource
export async function addStudyResource(
  title: string,
  subject: string,
  url: string
): Promise<void> {
  await addDoc(resourcesCollection, {
    title: title.trim(),
    subject: subject.trim(),
    url: url.trim(),
  });
}

// Update an existing study resource
export async function updateStudyResource(
  id: string,
  title: string,
  subject: string,
  url: string
): Promise<void> {
  const resourceRef = doc(db, 'studyResources', id);

  await updateDoc(resourceRef, {
    title: title.trim(),
    subject: subject.trim(),
    url: url.trim(),
  });
}

// Delete a study resource
export async function deleteStudyResource(
  id: string
): Promise<void> {
  const resourceRef = doc(db, 'studyResources', id);

  await deleteDoc(resourceRef);
}
