import { openDB, DBSchema, IDBPDatabase } from 'idb';
import { Note, Label } from './types';

interface KeepDB extends DBSchema {
  notes: {
    key: string;
    value: Note;
    indexes: {
      'by-pinned': number;
      'by-archived': number;
      'by-deleted': number;
      'by-updatedAt': number;
    };
  };
  labels: {
    key: string;
    value: Label;
    indexes: { 'by-name': string };
  };
}

let dbPromise: Promise<IDBPDatabase<KeepDB>> | null = null;

function getDB() {
  if (!dbPromise) {
    dbPromise = openDB<KeepDB>('keep-notes-db', 1, {
      upgrade(db) {
        // Notes store
        const noteStore = db.createObjectStore('notes', { keyPath: 'id' });
        noteStore.createIndex('by-pinned', 'pinned');
        noteStore.createIndex('by-archived', 'archived');
        noteStore.createIndex('by-deleted', 'deleted');
        noteStore.createIndex('by-updatedAt', 'updatedAt');

        // Labels store
        const labelStore = db.createObjectStore('labels', { keyPath: 'id' });
        labelStore.createIndex('by-name', 'name');
      },
    });
  }
  return dbPromise;
}

// ---- Notes ----
export async function getAllNotes(): Promise<Note[]> {
  const db = await getDB();
  return db.getAll('notes');
}

export async function saveNote(note: Note): Promise<void> {
  const db = await getDB();
  await db.put('notes', note);
}

export async function deleteNote(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('notes', id);
}

// ---- Labels ----
export async function getAllLabels(): Promise<Label[]> {
  const db = await getDB();
  return db.getAll('labels');
}

export async function saveLabel(label: Label): Promise<void> {
  const db = await getDB();
  await db.put('labels', label);
}

export async function deleteLabel(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('labels', id);
}
