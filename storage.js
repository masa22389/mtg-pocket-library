"use strict";
// String-valued storage keeps all existing JSON schemas and raw preferences intact.
// Reading localStorage throws where site storage is blocked; then there is simply nothing to migrate.
function legacyStorageOrEmpty() {
  try { const storage = window.localStorage; storage.length; return storage; }
  catch { return { length: 0, key: () => null, getItem: () => null, removeItem() {} }; }
}
async function createMtgStorage({ name = "mtg-pocket-data-v1", legacy = legacyStorageOrEmpty(), notify = () => {} } = {}) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => { request.result.createObjectStore("values"); request.result.createObjectStore("meta"); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => notify("error", "保存領域を開けません。ほかのアプリ画面を閉じて再読み込みしてください。");
  });
  const complete = tx => new Promise((resolve, reject) => {
    tx.oncomplete = resolve;
    tx.onabort = () => reject(tx.error || new Error("保存処理が中断されました"));
    tx.onerror = () => {}; // onabort determines transaction failure, not individual requests.
  });
  // Marker and every key commit together. A failed migration leaves legacy untouched.
  const migration = db.transaction(["values", "meta"], "readwrite");
  const migrated = migration.objectStore("meta").get("migrated");
  migrated.onsuccess = () => {
    if (migrated.result) return;
    try {
      for (let i = 0; i < legacy.length; i++) {
        const key = legacy.key(i);
        if (key?.startsWith("mtg-pocket.")) migration.objectStore("values").put(legacy.getItem(key), key);
      }
      migration.objectStore("meta").put(true, "migrated");
    } catch { migration.abort(); }
  };
  try { await complete(migration); } catch (error) { db.close(); throw error; }
  const cache = new Map();
  const read = db.transaction("values", "readonly");
  read.objectStore("values").openCursor().onsuccess = event => {
    const cursor = event.target.result;
    if (cursor) { cache.set(cursor.key, cursor.value); cursor.continue(); }
  };
  await complete(read);
  // `failed` is set only when the connection itself is unusable (closed by an upgrade elsewhere): then every
  // later write must stop until reload. A single failed write (quota, aborted transaction) does not block the next.
  let queue = Promise.resolve(), failed = null, pending = 0, lastWriteFailed = false;
  db.onversionchange = () => { db.close(); failed = new Error("別の画面で保存領域が更新されました。再読み込みしてください。"); notify("error", failed.message); };
  const api = {
    getItem: key => cache.get(key) ?? null,
    async refreshItem(key) {
      await api.flush();const tx=db.transaction('values','readonly'),done=complete(tx),request=tx.objectStore('values').get(key);let value;
      request.onsuccess=()=>{value=request.result;};await done;if(value===undefined)cache.delete(key);else cache.set(key,value);return value??null;
    },
    // Single preferences are last-write-wins; data sets go through the guarded writeBatch.
    setItem: (key, value) => api.writeBatch([[key, String(value)]], {force: true}),
    removeItem: key => api.writeBatch([[key, null]], {force: true}),
    onconflict: null,
    writeBatch(entries, {force = false} = {}) {
      const snapshot = entries.map(([key, value]) => [key, value === null ? null : String(value)]);
      pending++; notify("saving", "端末に保存中…");
      const operation = queue.then(async () => {
        if (failed) throw failed;
        const tx = db.transaction("values", "readwrite");
        const done = complete(tx);
        const conflicts = new Map();
        try {
          // Another screen (scanner, other tab) saved since this screen read the key:
          // abort the whole batch rather than overwrite its data with a stale snapshot.
          if (!force) snapshot.forEach(([key], index) => {
            const request = tx.objectStore("values").get(key);
            request.onsuccess = () => {
              const stored = request.result ?? null;
              if (stored !== (cache.get(key) ?? null)) conflicts.set(key, stored);
              if (index === snapshot.length - 1 && conflicts.size) tx.abort();
            };
          });
          for (const [key, value] of snapshot) {
            if (value === null) tx.objectStore("values").delete(key);
            else tx.objectStore("values").put(value, key);
          }
        } catch (error) { tx.abort(); await done.catch(() => {}); throw error; }
        try { await done; } catch (error) {
          if (!conflicts.size) throw error;
          for (const [key, value] of conflicts) { if (value === null) cache.delete(key); else cache.set(key, value); }
          const conflict = new Error("別の画面で保存された内容があったため、この変更は保存せず最新の内容を読み込みました。");
          conflict.name = "StorageConflictError"; conflict.keys = [...conflicts.keys()];
          throw conflict;
        }
        for (const [key, value] of snapshot) { if (value === null) cache.delete(key); else cache.set(key, value); }
      });
      queue = operation.then(() => {
        pending--;
        if (lastWriteFailed) { lastWriteFailed = false; notify("recovered", ""); }
        if (!pending) notify("saved", "");
      }, error => {
        pending--;
        // A conflict is not a storage failure: later writes stay allowed.
        if (error.name === "StorageConflictError") { if (!pending) notify("saved", ""); try { api.onconflict?.(error.keys); } catch {} return; }
        if (error === failed || error.name === "InvalidStateError") {
          failed = failed || error;
          notify("error", "保存できませんでした。画面上の変更が未保存の可能性があります。再読み込みして保存済みデータを確認してください。（" + (error.name || "Error") + "）");
          return;
        }
        // The unsaved change is still on screen; the next save writes it again, because the cache was not updated.
        lastWriteFailed = true;
        notify("error", "保存できませんでした。端末の空き容量が不足している可能性があります。次の操作で自動的に保存を再試行します。（" + (error.name || "Error") + "）");
      });
      return operation;
    },
    flush: () => queue.then(() => { if (failed) throw failed; }),
    removeLegacy: keys => { for (const key of keys) legacy.removeItem(key); },
    close: () => db.close()
  };
  return api;
}

if (typeof window !== "undefined" && !window.MTG_STORAGE_TEST) {
  const status = document.createElement("div");
  status.hidden = true;
  status.id = "storageStatus"; status.setAttribute("role", "status");
  Object.assign(status.style, { position:"fixed", top:"0", left:"0", right:"0", zIndex:"10000", background:"#fff4d7", color:"#272727", padding:"12px", fontSize:"14px" });
  const message = document.createElement("span"); status.append(message); document.body.append(status);
  let startupTimer = null;
  let hasError = false;
  const notify = (kind, text) => {
    // A later successful save clears a temporary save error.
    if (kind === "recovered") { hasError = false; status.hidden = true; message.textContent = ""; return; }
    if (hasError && kind !== "error") return;
    if (kind === "saving") return; // Background writes should never flash a banner.
    clearTimeout(startupTimer);
    if (kind === "error") hasError = true;
    status.hidden = kind !== "error";
    message.textContent = kind === "error" ? text : "";
  };
  const addReloadButton = () => {
    if (!status.querySelector("button")) { const button=document.createElement("button"); button.textContent="再読み込み"; button.onclick=()=>location.reload(); status.append(button); }
  };
  const showStartupError = () => {
    notify("error", "保存データを開けませんでした。元データは削除していません。他の画面を閉じて再読み込みしてください。");
    addReloadButton();
  };
  // The saved data opened, but the app itself failed while starting: say so, instead of blaming the saved data.
  const showAppStartupError = error => {
    notify("error", "アプリの起動中にエラーが発生しました。保存データは変更していません。再読み込みしてください。（" + (error?.name || "Error") + (error?.message ? "：" + String(error.message).slice(0, 120) : "") + "）");
    addReloadButton();
  };
  // A saved item that could not be read stays as it is; the app says so and does not save over it.
  const showDataWarning = text => notify("error", text);
  startupTimer = setTimeout(() => {
    if (hasError) return;
    message.textContent = "保存データを準備しています。初回は既存データを引き継ぎます…";
    status.hidden = false;
  }, 1000);
  const ready = createMtgStorage({notify});
  ready.catch(showStartupError);
  // Ask the browser not to evict this site's data when the device runs low on space.
  // Chrome grants or denies silently; denial leaves the existing best-effort storage unchanged.
  const persisted = ready.then(() => navigator.storage?.persist?.() ?? false).catch(() => false);
  window.mtgStorage = {ready, showStartupError, showAppStartupError, showDataWarning, persisted};
  ready.then(() => notify("saved", ""), () => {});
}
