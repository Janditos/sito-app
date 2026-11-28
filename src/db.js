import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('sito.db');
export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
export const today = () => new Date().toISOString().slice(0, 10);

export function initDb() {
  db.execSync(`
    CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, group_id TEXT, name TEXT);
    CREATE TABLE IF NOT EXISTS attendance (id TEXT PRIMARY KEY, student_id TEXT, group_id TEXT,
      date TEXT, present INTEGER, synced INTEGER DEFAULT 0);
    CREATE TABLE IF NOT EXISTS incidents (id TEXT PRIMARY KEY, group_id TEXT, description TEXT,
      photo_uri TEXT, lat REAL, lng REAL, created_at TEXT, synced INTEGER DEFAULT 0);
  `);
  // Migración: versiones anteriores no tenían estas columnas
  for (const col of ['synced', 'deleted']) {
    try { db.execSync(`ALTER TABLE students ADD COLUMN ${col} INTEGER DEFAULT 0`); } catch (e) {}
  }
  try { db.execSync('ALTER TABLE incidents ADD COLUMN deleted INTEGER DEFAULT 0'); } catch (e) {}
}

export const getStudents = (g = 'IDGS-10') =>
  db.getAllSync('SELECT * FROM students WHERE group_id=? AND deleted=0 ORDER BY name', [g]);

export const addStudent = (name, g = 'IDGS-10') =>
  db.runSync('INSERT INTO students (id, group_id, name, synced, deleted) VALUES (?,?,?,0,0)', [newId(), g, name]);
export const updateStudent = (id, name) =>
  db.runSync('UPDATE students SET name=?, synced=0 WHERE id=?', [name, id]);
// Borrado lógico: se conserva la fila hasta sincronizar para que la nube también lo sepa
export const deleteStudent = (id) =>
  db.runSync('UPDATE students SET deleted=1, synced=0 WHERE id=?', [id]);

export function saveAttendance(groupId, marks) {
  const date = today();
  marks.forEach(({ studentId, present }) =>
    db.runSync('INSERT OR REPLACE INTO attendance VALUES (?,?,?,?,?,0)',
      [`${date}_${studentId}`, studentId, groupId, date, present ? 1 : 0]));
}

export const getTodayMarks = () =>
  Object.fromEntries(db.getAllSync('SELECT student_id, present FROM attendance WHERE date=?', [today()])
    .map(r => [r.student_id, !!r.present]));

export const saveIncident = (i) =>
  db.runSync('INSERT INTO incidents (id, group_id, description, photo_uri, lat, lng, created_at, synced, deleted) VALUES (?,?,?,?,?,?,?,0,0)',
    [newId(), i.groupId, i.description, i.photoUri, i.lat, i.lng, new Date().toISOString()]);

export const getUnsynced = (table) => db.getAllSync(`SELECT * FROM ${table} WHERE synced=0`);
export const markSynced = (table, id) => db.runSync(`UPDATE ${table} SET synced=1 WHERE id=?`, [id]);
export const pendingCount = () =>
  db.getFirstSync('SELECT (SELECT COUNT(*) FROM attendance WHERE synced=0) + (SELECT COUNT(*) FROM incidents WHERE synced=0) + (SELECT COUNT(*) FROM students WHERE synced=0) AS n').n;

// ---- Avisos (se guardan localmente para leerlos sin conexión) ----
db.execSync('CREATE TABLE IF NOT EXISTS notices (id TEXT PRIMARY KEY, title TEXT, body TEXT, urgent INTEGER, created_at TEXT)');
try { db.execSync('ALTER TABLE notices ADD COLUMN hidden INTEGER DEFAULT 0'); } catch (e) {}
// El upsert conserva `hidden`: un aviso eliminado no reaparece al volver a sincronizar.
export const upsertNotice = (n) =>
  db.runSync(`INSERT INTO notices (id, title, body, urgent, created_at, hidden) VALUES (?,?,?,?,?,0)
    ON CONFLICT(id) DO UPDATE SET title=excluded.title, body=excluded.body, urgent=excluded.urgent, created_at=excluded.created_at`,
    [n.id, n.title, n.body, n.urgent, n.created_at]);
export const getNotices = () => db.getAllSync('SELECT * FROM notices WHERE hidden=0 ORDER BY created_at DESC');
export const deleteNotice = (id) => db.runSync('UPDATE notices SET hidden=1 WHERE id=?', [id]);

export const getIncidents = () => db.getAllSync('SELECT * FROM incidents WHERE deleted=0 ORDER BY created_at DESC');
// Borrado lógico: se sincroniza como deleted=1 para que la nube también lo refleje
export const deleteIncident = (id) => db.runSync('UPDATE incidents SET deleted=1, synced=0 WHERE id=?', [id]);
