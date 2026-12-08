/**
 * backup-utils.js
 * 从data‑backup.js剥离出来的纯工具，移除全部Mochi业务逻辑，Cardverse专用
 * 能力：流式JSON下载、微信QQ内置浏览器下载兼容、IDB游标遍历、localStorage全量扫描、备份元信息常量
 */
/**
 * Blob 转可 JSON 序列化对象
 */
async function blobToSerializableObj(blob) {
  const ab = await blob.arrayBuffer();
  return {
    _blobRaw: true,
    type: blob.type,
    data: Array.from(new Uint8Array(ab))
  };
}

/**
 * 序列化对象还原成 Blob
 */
function serializableObjToBlob(obj) {
  if (!obj || !obj._blobRaw) return null;
  const uint = new Uint8Array(obj.data);
  return new Blob([uint], { type: obj.type });
}

export const BACKUP_FORMAT_VERSION = 3;

/**
 * UA判断：是否微信/QQ内置浏览器
 */
export function isWechatOrQQBrowser() {
  const ua = navigator.userAgent.toLowerCase();
  return ua.includes('micromessenger') || ua.includes('qqbrowser') || ua.includes('mqqbrowser');
}

/**
 * 安全Blob下载，针对微信QQ内置浏览器做降级
 * @param {Blob} blob
 * @param {string} filename
 */
export async function safeBlobDownload(blob, filename) {
  if (!isWechatOrQQBrowser()) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return;
  }
  // 微信/QQ内置浏览器降级：dataURL
  const buf = await blob.arrayBuffer();
  const bin = new Uint8Array(buf);
  let binary = '';
  for (let i = 0; i < bin.length; i++) {
    binary += String.fromCharCode(bin[i]);
  }
  const base64 = btoa(binary);
  const dataUrl = `data:application/json;base64,${base64}`;
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/**
 * 流式JSON生成下载：根层级换行缩进 \r\n 适配记事本，保留分片防内存溢出，兼容微信QQ浏览器
 * 注意：仅根对象层级添加换行缩进，嵌套对象/数组内部保持压缩，避免复杂递归引入bug
 * @param {object} obj 要导出的备份根对象
 * @param {string} fileName
 * @param {Function} [onExportProgress] 可选导出进度回调 (current, total)=>{}
 */
export async function streamJsonDownload(obj, fileName, onExportProgress) {
  const { ReadableStream } = window;
  const entries = Object.entries(obj);
  const total = entries.length;

  if (!ReadableStream) {
    // 环境不支持流才降级完整序列化
    if(typeof onExportProgress === 'function') onExportProgress(total, total);
    const str = JSON.stringify(obj, null, 2);
    const blob = new Blob([str], { type: 'application/json' });
    await safeBlobDownload(blob, fileName);
    return;
  }

  let first = true;
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode('{\r\n'));
      let idx = 0;

      function pushNext() {
        if (idx >= entries.length) {
          controller.enqueue(encoder.encode('\r\n}'));
          controller.close();
          if(typeof onExportProgress === 'function') onExportProgress(total, total);
          return;
        }
        const [k, v] = entries[idx];
        idx++;
        const keyJson = JSON.stringify(k);
        const valJson = JSON.stringify(v);
        const prefix = first ? '' : ',\r\n';
        first = false;
        const chunk = `${prefix}  ${keyJson}:${valJson}`;
        controller.enqueue(encoder.encode(chunk));
        if(typeof onExportProgress === 'function') onExportProgress(idx, total);
        setTimeout(pushNext, 0);
      }
      pushNext();
    }
  });

  const resp = new Response(stream, { headers: { 'Content-Type': 'application/json' } });
  const blob = await resp.blob();
  await safeBlobDownload(blob, fileName);
}

/**
 * 读取全部localStorage键值对返回plain object
 */
export function scanAllLocalStorage() {
  const res = {};
  for (const key of Object.keys(localStorage)) {
    const raw = localStorage.getItem(key);
    try {
      res[key] = JSON.parse(raw);
    } catch (e) {
      res[key] = raw;
    }
  }
  return res;
}

/**
 * 使用游标扫描单个IDB objectStore全部数据
 * @param {IDBDatabase} db
 * @param {string} storeName
 * @returns {Promise<Array>}
 */
export async function scanIDBStore(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const items = [];
    const req = store.openCursor();
    req.onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) {
        items.push(cursor.value);
        cursor.continue();
      } else {
        resolve(items);
      }
    };
    req.onerror = () => reject(req.error);
  });
}
export {
  streamJsonDownload,
  scanAllLocalStorage,
  scanIDBStore,
  isWechatOrQQBrowser,
  safeBlobDownload,
  blobToSerializableObj,
  serializableObjToBlob
};
