const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { dbFile, resetDbOnBoot } = require('../config');

if (resetDbOnBoot && fs.existsSync(dbFile)) {
  fs.unlinkSync(dbFile);
  console.log('[db] RESET_DB=1 — removed existing database');
}

fs.mkdirSync(path.dirname(dbFile), { recursive: true });

let db;
try {
  db = new DatabaseSync(dbFile);
  console.log('[db] ready (node:sqlite) at', dbFile);
} catch (err) {
  console.error('[db] connection failed:', err.message);
  throw err;
}

const sql = {
  async run(statement, params = []) {
    try {
      const stmt = db.prepare(statement);
      const result = stmt.run(...params);
      return { 
        lastId: result.lastInsertRowid, 
        changes: result.changes 
      };
    } catch (err) {
      console.error(`[db] run error on statement "${statement}":`, err.message);
      throw err;
    }
  },
  async one(statement, params = []) {
    try {
      const stmt = db.prepare(statement);
      return stmt.get(...params);
    } catch (err) {
      console.error(`[db] one error on statement "${statement}":`, err.message);
      throw err;
    }
  },
  async many(statement, params = []) {
    try {
      const stmt = db.prepare(statement);
      return stmt.all(...params);
    } catch (err) {
      console.error(`[db] many error on statement "${statement}":`, err.message);
      throw err;
    }
  },
  async batch(statement) {
    try {
      db.exec(statement);
    } catch (err) {
      console.error(`[db] batch error:`, err.message);
      throw err;
    }
  }
};

module.exports = { db, sql };
