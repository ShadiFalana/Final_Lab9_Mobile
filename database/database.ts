
import * as SQLite from 'expo-sqlite';

export interface StudyTask {
  id: number;
  title: string;
  subject: string;
  deadline: string;
  status: 'Pending' | 'Completed';
}

let db: SQLite.SQLiteDatabase | null = null;

export async function getDatabase() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('studyplanner.db');

    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        subject TEXT NOT NULL,
        deadline TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'Pending'
      );
    `);
  }

  return db;
}

export async function getTasks(): Promise<StudyTask[]> {
  const database = await getDatabase();

  return await database.getAllAsync<StudyTask>(
    'SELECT * FROM tasks ORDER BY id DESC'
  );
}


export async function addTask(
  title: string,
  subject: string,
  deadline: string,
  status: 'Pending' | 'Completed' = 'Pending'
) {
  const database = await getDatabase();

  await database.runAsync(
    'INSERT INTO tasks (title, subject, deadline, status) VALUES (?, ?, ?, ?)',
    title.trim(),
    subject.trim(),
    deadline,
    status
  );
}


export async function updateTask(
  id: number,
  title: string,
  subject: string,
  deadline: string,
  status: 'Pending' | 'Completed'
) {
  const database = await getDatabase();

  await database.runAsync(
    `UPDATE tasks
     SET title = ?, subject = ?, deadline = ?, status = ?
     WHERE id = ?`,
    title.trim(),
    subject.trim(),
    deadline,
    status,
    id
  );
}

export async function deleteTask(id: number) {
  const database = await getDatabase();

  await database.runAsync(
    'DELETE FROM tasks WHERE id = ?',
    id
  );
}
