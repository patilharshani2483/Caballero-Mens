// Storage for the store's data.
//
// • With MONGODB_URI set (e.g. on Vercel) every collection lives in MongoDB.
//   The first time a collection is used it is filled from data/<name>.json,
//   so the existing products, coupons, users and orders carry over.
// • Without it, data stays in the JSON files in data/ — exactly as before.
//
// Every function is async and returns plain objects (no Mongo _id fields).
// Lists come newest-first, in the same order the JSON files keep them.

const path = require('path');
const { existsSync, readFileSync, writeFileSync, mkdirSync } = require('fs');

const DATA_DIR = path.join(__dirname, '..', 'data');
const KEYS = { subscribers: 'email' }; // every other collection is keyed by `id`
const keyOf = (name) => KEYS[name] || 'id';

const readJson = (name) => {
  const file = path.join(DATA_DIR, `${name}.json`);
  try {
    if (existsSync(file)) {
      const data = JSON.parse(readFileSync(file, 'utf8') || '[]');
      return Array.isArray(data) ? data : [];
    }
  } catch (e) { console.error(`Data load error (${name}):`, e.message); }
  return [];
};

// ── JSON-file driver (local development) ──────────────────────────────────
const fileDriver = () => {
  const cache = {};
  const load = (name) => (cache[name] ??= readJson(name));
  const save = (name) => {
    try {
      if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR);
      writeFileSync(path.join(DATA_DIR, `${name}.json`), JSON.stringify(cache[name], null, 2));
    } catch (e) { console.error(`Save error (${name}):`, e.message); }
  };
  const copy = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
  return {
    kind: 'files',
    async list(name) { return copy(load(name)); },
    async get(name, key) { return copy(load(name).find((d) => d[keyOf(name)] === key) || null); },
    async insert(name, doc) { cache[name] = [doc, ...load(name)]; save(name); return copy(doc); },
    async replace(name, key, doc) {
      const list = load(name); const i = list.findIndex((d) => d[keyOf(name)] === key);
      if (i === -1) return null;
      list[i] = doc; save(name); return copy(doc);
    },
    async remove(name, key) {
      const list = load(name); const i = list.findIndex((d) => d[keyOf(name)] === key);
      if (i === -1) return null;
      const [gone] = list.splice(i, 1); save(name); return copy(gone);
    },
  };
};

// ── MongoDB driver (Vercel / any hosted deployment) ───────────────────────
const mongoDriver = (uri) => {
  const { MongoClient } = require('mongodb');
  // Reuse one client across serverless invocations.
  globalThis.__caballeroMongo ??= new MongoClient(uri, { maxPoolSize: 5 }).connect();
  const dbName = process.env.MONGODB_DB || 'caballero';
  const seeded = {};
  const strip = { projection: { _id: 0, _seq: 0 } };

  const coll = async (name) => {
    const db = (await globalThis.__caballeroMongo).db(dbName);
    const c = db.collection(name);
    if (!seeded[name]) {
      seeded[name] = (async () => {
        await c.createIndex({ [keyOf(name)]: 1 }, { unique: true });
        const meta = db.collection('_meta');
        if (await meta.findOne({ _id: `seeded:${name}` })) return;
        const docs = readJson(name).filter((d) => d && d[keyOf(name)] != null);
        if (docs.length) {
          // Upserts make this safe even if two cold starts seed at once.
          await c.bulkWrite(docs.map((d, i) => ({
            updateOne: { filter: { [keyOf(name)]: d[keyOf(name)] }, update: { $setOnInsert: { ...d, _seq: docs.length - i } }, upsert: true },
          })), { ordered: false });
        }
        await meta.updateOne({ _id: `seeded:${name}` }, { $set: { at: new Date().toISOString(), count: docs.length } }, { upsert: true });
      })().catch((e) => { seeded[name] = null; throw e; });
    }
    await seeded[name];
    return c;
  };
  // Newer than anything seeded, so new records sort first like the JSON files.
  const nextSeq = () => Date.now() * 1000 + Math.floor(Math.random() * 1000);

  return {
    kind: 'mongodb',
    async list(name) { return (await coll(name)).find({}, strip).sort({ _seq: -1 }).toArray(); },
    async get(name, key) { return (await coll(name)).findOne({ [keyOf(name)]: key }, strip); },
    async insert(name, doc) { await (await coll(name)).insertOne({ ...doc, _seq: nextSeq() }); return doc; },
    async replace(name, key, doc) {
      const { _id, _seq, ...clean } = doc;
      const c = await coll(name);
      const current = await c.findOne({ [keyOf(name)]: key }, { projection: { _seq: 1 } });
      if (!current) return null;
      await c.replaceOne({ _id: current._id }, { ...clean, _seq: current._seq }); // keeps its place in the list
      return clean;
    },
    async remove(name, key) {
      return (await coll(name)).findOneAndDelete({ [keyOf(name)]: key }, strip);
    },
  };
};

const driver = process.env.MONGODB_URI ? mongoDriver(process.env.MONGODB_URI) : fileDriver();
console.log(`Data storage: ${driver.kind}`);
module.exports = driver;
