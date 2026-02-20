const DB_NAME = "beauty-db";
const DB_VERSION = 1;

export function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("products"))
        db.createObjectStore("products", { keyPath: "id" });
      if (!db.objectStoreNames.contains("variants")) {
        const s = db.createObjectStore("variants", { keyPath: "id" });
        s.createIndex("productId", "productId", { unique: false });
        s.createIndex("tags", "tags", { multiEntry: true });
      }
      if (!db.objectStoreNames.contains("collections"))
        db.createObjectStore("collections", { keyPath: "id" });
      if (!db.objectStoreNames.contains("looks"))
        db.createObjectStore("looks", { keyPath: "id" });
      if (!db.objectStoreNames.contains("skincare_items"))
        db.createObjectStore("skincare_items", { keyPath: "id" });
      if (!db.objectStoreNames.contains("synergy_logs")) {
        const s = db.createObjectStore("synergy_logs", { keyPath: "id" });
        s.createIndex("date", "date", { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function put(store, value) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).put(value);
    tx.oncomplete = () => res(true);
    tx.onerror = () => rej(tx.error);
  });
}

export async function getAll(store, indexName, query) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(store, "readonly");
    const s = tx.objectStore(store);
    const req = indexName ? s.index(indexName).getAll(query) : s.getAll();
    req.onsuccess = () => res(req.result || []);
    req.onerror = () => rej(req.error);
  });
}

export async function del(store, key) {
  const db = await openDB();
  return new Promise((res, rej) => {
    const tx = db.transaction(store, "readwrite");
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => res(true);
    tx.onerror = () => rej(tx.error);
  });
}