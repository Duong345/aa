import { APP } from "./config.js";

const memoryStore = new Map();
let storageAvailable;

function canUseStorage() {
  if (typeof storageAvailable === "boolean") return storageAvailable;
  try {
    const key = `${APP.storagePrefix}probe`;
    localStorage.setItem(key, "1");
    localStorage.removeItem(key);
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  return storageAvailable;
}

function namespaced(key) {
  return `${APP.storagePrefix}${key}`;
}

export function readState(key, fallback) {
  try {
    const raw = canUseStorage()
      ? localStorage.getItem(namespaced(key))
      : memoryStore.get(namespaced(key));
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeState(key, value) {
  const raw = JSON.stringify(value);
  try {
    if (canUseStorage()) localStorage.setItem(namespaced(key), raw);
    else memoryStore.set(namespaced(key), raw);
    window.dispatchEvent(new CustomEvent("drceutics:state-change", { detail: { key, value } }));
    return { ok: true, persistent: canUseStorage() };
  } catch (error) {
    memoryStore.set(namespaced(key), raw);
    return { ok: false, persistent: false, error };
  }
}

export function removeState(key) {
  try {
    if (canUseStorage()) localStorage.removeItem(namespaced(key));
    memoryStore.delete(namespaced(key));
    window.dispatchEvent(new CustomEvent("drceutics:state-change", { detail: { key, value: null } }));
  } catch {
    memoryStore.delete(namespaced(key));
  }
}

export function onStateChange(key, callback) {
  const localHandler = (event) => {
    if (event.detail?.key === key) callback(event.detail.value);
  };
  const storageHandler = (event) => {
    if (event.key === namespaced(key)) callback(readState(key, null));
  };
  window.addEventListener("drceutics:state-change", localHandler);
  window.addEventListener("storage", storageHandler);
  return () => {
    window.removeEventListener("drceutics:state-change", localHandler);
    window.removeEventListener("storage", storageHandler);
  };
}
