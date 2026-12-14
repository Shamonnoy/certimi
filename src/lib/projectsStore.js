"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_PROJECTS, DEFAULT_SETTINGS } from "./mockData";

const PROJECTS_STORAGE_KEY = "certimi.projects.v1";
const SETTINGS_STORAGE_KEY = "certimi.settings.v1";
const IDB_NAME = "certimi_storage_v1";
const IDB_STORE = "project_payloads";

function openPayloadDb() {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || !window.indexedDB) {
      reject(new Error("IndexedDB unavailable"));
      return;
    }
    const request = window.indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error("IndexedDB error"));
  });
}

export async function saveLargeProjectPayload(projectId, payload) {
  try {
    const db = await openPayloadDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(payload, projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return true;
  } catch {
    return false;
  }
}

export async function loadLargeProjectPayload(projectId) {
  try {
    const db = await openPayloadDb();
    const result = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readonly");
      const req = tx.objectStore(IDB_STORE).get(projectId);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteLargeProjectPayload(projectId) {
  if (typeof window === "undefined" || !projectId) return;
  try {
    const db = await openPayloadDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(projectId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IndexedDB delete errors
  }
}

const DRAFT_LOCAL_PREFIX = "certimi.draft.v1.";
const UI_SESSION_PREFIX = "certimi.ui_session.v1.";
export const DRAFT_SCHEMA_VERSION = 1;

export function saveUiSessionState(draftKey, uiState) {
  if (typeof window === "undefined" || !draftKey || !uiState) return false;
  try {
    const payload = {
      version: DRAFT_SCHEMA_VERSION,
      ...uiState,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(
      `${UI_SESSION_PREFIX}${draftKey}`,
      JSON.stringify(payload)
    );
    return true;
  } catch {
    return false;
  }
}

export function loadUiSessionState(draftKey) {
  if (typeof window === "undefined" || !draftKey) return null;
  try {
    const raw = window.localStorage.getItem(`${UI_SESSION_PREFIX}${draftKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.version && parsed.version !== DRAFT_SCHEMA_VERSION) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearUiSessionState(draftKey) {
  if (typeof window === "undefined" || !draftKey) return;
  try {
    window.localStorage.removeItem(`${UI_SESSION_PREFIX}${draftKey}`);
  } catch {
    // Ignore storage errors
  }
}

export async function saveEditorDraft(draftKey, payload) {
  if (typeof window === "undefined" || !draftKey || !payload) return false;
  const versioned = {
    version: DRAFT_SCHEMA_VERSION,
    ...payload,
  };
  const fullKey = `${DRAFT_LOCAL_PREFIX}${draftKey}`;
  const idbSaved = await saveLargeProjectPayload(fullKey, versioned);
  if (idbSaved) {
    return true;
  }
  // Fallback to localStorage if IndexedDB is unavailable
  try {
    window.localStorage.setItem(fullKey, JSON.stringify(versioned));
    return true;
  } catch {
    return false;
  }
}

export async function loadEditorDraft(draftKey) {
  if (typeof window === "undefined" || !draftKey) return null;
  const fullKey = `${DRAFT_LOCAL_PREFIX}${draftKey}`;
  const idbData = await loadLargeProjectPayload(fullKey);
  if (idbData && typeof idbData === "object") {
    if (!idbData.version || idbData.version === DRAFT_SCHEMA_VERSION) {
      return idbData;
    }
  }
  try {
    const raw = window.localStorage.getItem(fullKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    if (parsed.version && parsed.version !== DRAFT_SCHEMA_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function clearEditorDraft(draftKey) {
  if (typeof window === "undefined" || !draftKey) return;
  clearUiSessionState(draftKey);
  const fullKey = `${DRAFT_LOCAL_PREFIX}${draftKey}`;
  try {
    window.localStorage.removeItem(fullKey);
  } catch {
    // Ignore storage errors
  }
  try {
    const db = await openPayloadDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).delete(fullKey);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore IndexedDB delete errors
  }
}

function createLocalStore(storageKey, fallbackValue, mergeWithFallback = false) {
  const listeners = new Set();
  let cachedRaw = undefined;
  let cachedValue = fallbackValue;

  const getSnapshot = () => {
    if (typeof window === "undefined") {
      return fallbackValue;
    }
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw === cachedRaw) {
        return cachedValue;
      }
      cachedRaw = raw;
      if (!raw) {
        cachedValue = fallbackValue;
        return cachedValue;
      }
      const parsed = JSON.parse(raw);
      if (
        mergeWithFallback &&
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      ) {
        cachedValue = { ...fallbackValue, ...parsed };
      } else if (!mergeWithFallback && Array.isArray(parsed)) {
        cachedValue = parsed;
      } else {
        cachedValue = fallbackValue;
      }
      return cachedValue;
    } catch {
      return fallbackValue;
    }
  };

  const getServerSnapshot = () => fallbackValue;

  const subscribe = (listener) => {
    listeners.add(listener);
    const onStorage = (e) => {
      if (e.key === storageKey) {
        listener();
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("storage", onStorage);
    }
    return () => {
      listeners.delete(listener);
      if (typeof window !== "undefined") {
        window.removeEventListener("storage", onStorage);
      }
    };
  };

  const setValue = (nextValue) => {
    let persisted = true;
    try {
      const serialized = JSON.stringify(nextValue);
      if (typeof window !== "undefined") {
        window.localStorage.setItem(storageKey, serialized);
      }
      cachedRaw = serialized;
      cachedValue = nextValue;
    } catch {
      cachedValue = nextValue;
      persisted = false;
    }
    listeners.forEach((listener) => listener());
    return persisted;
  };

  return { getSnapshot, getServerSnapshot, subscribe, setValue };
}

const projectsStore = createLocalStore(
  PROJECTS_STORAGE_KEY,
  DEFAULT_PROJECTS,
  false
);

const settingsStore = createLocalStore(
  SETTINGS_STORAGE_KEY,
  DEFAULT_SETTINGS,
  true
);

export function useProjectsStore() {
  const projects = useSyncExternalStore(
    projectsStore.subscribe,
    projectsStore.getSnapshot,
    projectsStore.getServerSnapshot
  );

  const deleteProject = (projectId) => {
    projectsStore.setValue(projects.filter((project) => project.id !== projectId));
    clearEditorDraft(`project:${projectId}`);
    deleteLargeProjectPayload(projectId);
  };

  const restoreSampleProjects = () => {
    projectsStore.setValue(DEFAULT_PROJECTS);
  };

  const saveProjectSnapshot = async (snapshot) => {
    const exists = projects.some((p) => p.id === snapshot.id);
    const nextList = exists
      ? projects.map((p) => (p.id === snapshot.id ? { ...p, ...snapshot } : p))
      : [snapshot, ...projects];

    const savedInLocal = projectsStore.setValue(nextList);
    if (savedInLocal) {
      return { ok: true, storage: "localStorage" };
    }

    // If LocalStorage quota exceeded (large Excel/CSV dataset or high-res images),
    // offload heavy payload to IndexedDB and keep lightweight metadata in LocalStorage.
    const payloadSaved = await saveLargeProjectPayload(snapshot.id, {
      elements: snapshot.elements,
      dataset: snapshot.dataset,
      columnMappings: snapshot.columnMappings,
      selectedRecordIndex: snapshot.selectedRecordIndex,
    });

    const lightweightElements = payloadSaved
      ? (snapshot.elements || []).map((el) =>
          el?.src && String(el.src).startsWith("data:")
            ? { ...el, src: null }
            : el
        )
      : snapshot.elements;

    const lightweightSnapshot = {
      ...snapshot,
      hasExternalPayload: payloadSaved,
      elements: lightweightElements,
      dataset: snapshot.dataset
        ? {
            fileName: snapshot.dataset.fileName,
            fileSize: snapshot.dataset.fileSize,
            fileType: snapshot.dataset.fileType,
            sheets: snapshot.dataset.sheets,
            activeSheet: snapshot.dataset.activeSheet,
            headers: snapshot.dataset.headers,
            rows: [],
            rowCount: snapshot.dataset.rows?.length || 0,
            idConfig: snapshot.dataset.idConfig,
            activeIdColumn: snapshot.dataset.activeIdColumn,
            detectedOriginalIdColumn: snapshot.dataset.detectedOriginalIdColumn,
          }
        : null,
    };

    const lightweightList = exists
      ? projects.map((p) =>
          p.id === snapshot.id ? { ...p, ...lightweightSnapshot } : p
        )
      : [lightweightSnapshot, ...projects];

    const savedLight = projectsStore.setValue(lightweightList);
    if (!savedLight && payloadSaved) {
      const minimalSnapshot = { ...lightweightSnapshot, elements: [] };
      const minimalList = exists
        ? projects.map((p) =>
            p.id === snapshot.id ? { ...p, ...minimalSnapshot } : p
          )
        : [minimalSnapshot, ...projects];
      projectsStore.setValue(minimalList);
    }
    return {
      ok: payloadSaved,
      storage: payloadSaved ? "indexeddb" : "memory",
    };
  };

  return {
    projects,
    deleteProject,
    restoreSampleProjects,
    saveProjectSnapshot,
  };
}

export function useSettingsStore() {
  const settings = useSyncExternalStore(
    settingsStore.subscribe,
    settingsStore.getSnapshot,
    settingsStore.getServerSnapshot
  );

  const updateSettings = (patch) => {
    settingsStore.setValue({ ...settings, ...patch });
  };

  const resetSettings = () => {
    settingsStore.setValue(DEFAULT_SETTINGS);
  };

  return {
    settings,
    updateSettings,
    resetSettings,
  };
}
