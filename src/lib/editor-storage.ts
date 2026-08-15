import { DRAFT_KEY, migrateDraft, newId, stripRuntime, type PackDraft } from "./editor-model";

const DB_NAME = "olk-pack-media";
const STORE = "blobs";

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) {
        request.result.createObjectStore(STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}

export async function putBlob(key: string, blob: Blob): Promise<void> {
  const db = await openDb();
  if (!db) {
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getBlob(key: string): Promise<Blob | undefined> {
  const db = await openDb();
  if (!db) {
    return undefined;
  }
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const request = tx.objectStore(STORE).get(key);
    request.onsuccess = () => resolve(request.result as Blob | undefined);
    request.onerror = () => resolve(undefined);
  });
}

export async function deleteBlob(key: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    return;
  }
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
  });
}

export async function hydrateMedia(draft: PackDraft): Promise<PackDraft> {
  const images = await Promise.all(
    draft.images.map(async (item) => {
      if (item.objectUrl) {
        return item;
      }
      const blob = await getBlob(item.blobKey || item.id);
      return blob ? { ...item, objectUrl: URL.createObjectURL(blob) } : item;
    })
  );
  const audio = await Promise.all(
    draft.audio.map(async (item) => {
      if (item.objectUrl) {
        return item;
      }
      const blob = await getBlob(item.blobKey || item.id);
      return blob ? { ...item, objectUrl: URL.createObjectURL(blob) } : item;
    })
  );
  return { ...draft, images, audio };
}

export function loadDraftSync(): PackDraft {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) {
      return migrateDraft(null);
    }
    return migrateDraft(JSON.parse(raw));
  } catch {
    return migrateDraft(null);
  }
}

export function saveDraftMeta(draft: PackDraft): void {
  localStorage.setItem(DRAFT_KEY, JSON.stringify(stripRuntime(draft)));
}

export async function loadDraft(): Promise<PackDraft> {
  return hydrateMedia(loadDraftSync());
}

export function saveDraft(draft: PackDraft): void {
  saveDraftMeta(draft);
}

export async function storeFile(file: File): Promise<{ id: string; blobKey: string; objectUrl: string; name: string }> {
  const id = newId("media");
  await putBlob(id, file);
  return { id, blobKey: id, objectUrl: URL.createObjectURL(file), name: file.name };
}

export function downloadBlob(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
