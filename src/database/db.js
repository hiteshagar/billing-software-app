import SQLite from 'react-native-sqlite-storage';
import { runMigrations } from './migrations';

SQLite.enablePromise(true);

let db = null;
let dbReady = false;
let dbReadyCallbacks = [];

const onDBReady = (callback) => {
  if (dbReady) {
    callback(db);
  } else {
    dbReadyCallbacks.push(callback);
  }
};

const resolveCallbacks = () => {
  dbReady = true;
  dbReadyCallbacks.forEach(cb => cb(db));
  dbReadyCallbacks = [];
};

export const getDB = async () => {
  if (db && dbReady) return db;

  if (db && !dbReady) {
    // DB is opening but not ready yet - wait for it
    return new Promise((resolve) => {
      onDBReady(resolve);
    });
  }

  try {
    db = await SQLite.openDatabase({
      name: 'billing.db',
      location: 'default',
    });

    await runMigrations(db);
    resolveCallbacks();
    return db;
  } catch (error) {
    console.error('Failed to open database:', error);
    throw error;
  }
};

export const initDB = async () => {
  return getDB();
};
