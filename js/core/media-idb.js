/**
 * js/core/media-idb.js
 * 独立媒体存储：专门存放图片Blob，规避大量base64存入KV对象造成鸿蒙IDB落盘失败、刷新丢失
 * 【重要】contactList / contact对象只保存 mediaId 字符串，不存大体积base64
 * 零外部依赖，浏览器原生IndexedDB，ESM模块
 *
 * 更新说明：
 * 1. 原有全部API完全保留，不做修改，保证和audit‑panel、audit.js兼容
 * 2. 新增 revokeAllObjectUrls 工具函数，用于批量释放页面临时 objectURL，解决内存泄漏
 */
let dbInstance = null;
const DB_NAME = "cardverseMediaDB";
const DB_VERSION = 1;
const STORE_MEDIA = "mediaBlobStore";

async function initMediaDB() {
    if(dbInstance) return dbInstance;
    return new Promise((resolve, reject)=>{
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = (e)=>{
            const db = e.target.result;
            if(!db.objectStoreNames.contains(STORE_MEDIA)){
                const os = db.createObjectStore(STORE_MEDIA, {keyPath:"mediaId"});
                os.createIndex("createAt","createAt");
            }
        };
        req.onsuccess = e=>{
            dbInstance = e.target.result;
            resolve(dbInstance);
        };
        req.onerror = e=> reject(e.target.error);
    })
}

/**
 * 保存File/Blob，返回唯一mediaId
 * @param {Blob|File} blob
 * @returns {Promise<string>} mediaId
 */
export async function saveMediaBlob(blob){
    const db = await initMediaDB();
    const mediaId = "m_"+Date.now()+"_"+Math.random().toString(36).slice(2);
    const tx = db.transaction(STORE_MEDIA,"readwrite");
    const store = tx.objectStore(STORE_MEDIA);
    await new Promise((res,rej)=>{
        const r = store.put({
            mediaId,
            blob,
            createAt: Date.now()
        });
        r.onsuccess = ()=>res(true);
        r.onerror = ()=>rej(r.error);
    })
    return mediaId;
}

/**
 * 根据mediaId读取Blob
 * @param {string} mediaId
 * @returns {Promise<Blob|null>}
 */
export async function getMediaBlob(mediaId){
    if(!mediaId || !mediaId.startsWith("m_")) return null;
    const db = await initMediaDB();
    return new Promise((res)=>{
        const tx = db.transaction(STORE_MEDIA,"readonly");
        const store = tx.objectStore(STORE_MEDIA);
        const req = store.get(mediaId);
        req.onsuccess = ()=>{
            if(req.result?.blob){
                res(req.result.blob);
            }else{
                res(null);
            }
        };
        req.onerror = res.bind(null,null);
    })
}

/**
 * 删除媒体
 * @param {string} mediaId
 */
export async function removeMedia(mediaId){
    if(!mediaId || !mediaId.startsWith("m_")) return;
    const db = await initMediaDB();
    const tx = db.transaction(STORE_MEDIA,"readwrite");
    const store = tx.objectStore(STORE_MEDIA);
    await new Promise(res=>{
        const r = store.delete(mediaId);
        r.onsuccess = ()=>res(true);
        r.onerror = res.bind(null,true);
    })
}

/**
 * blob生成临时objectURL（用于img.src，用完记得revokeObjectURL释放内存！）
 * @param {Blob} blob
 * @returns {string}
 */
export function blobToObjectUrl(blob){
    return URL.createObjectURL(blob);
}

/**
 * 【新增工具】批量释放DOM上data‑obj‑url保存的ObjectURL，防止内存泄漏
 * 配合 audit‑panel.js 使用：每次渲染字卡库之前调用，销毁上一轮的媒体临时url
 * 使用方式：DOM元素挂载 el.dataset.objUrl = blobUrl；属性名为 data‑obj‑url
 */
export function revokeAllObjectUrls() {
    const elements = document.querySelectorAll('img[data-obj-url], audio[data-obj-url]');
    elements.forEach(el => {
        const url = el.dataset.objUrl;
        if (url && url.startsWith('blob:')) {
            try {
                URL.revokeObjectURL(url);
            } catch(e) {
                console.warn("revokeObjectURL 释放失败", e);
            }
        }
        el.dataset.objUrl = '';
    });
}

/**
 * base64 dataURL 转Blob，用于迁移老数据（历史已经存在的base64头像）
 * @param {string} dataUrl
 * @returns {Blob}
 */
export function dataUrlToBlob(dataUrl) {
    const arr = dataUrl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while(n--){
        u8arr[n] = bstr.charCodeAt(n);
    }
    return new Blob([u8arr], {type:mime});
}

/**
 * LRU清理旧媒体，释放存储空间，可做设置面板调用
 * @param {number} keepMs 保留多少毫秒，默认7天
 */
export async function cleanExpiredMedia(keepMs = 7*24*3600*1000){
    const db = await initMediaDB();
    const tx = db.transaction(STORE_MEDIA,"readwrite");
    const store = tx.objectStore(STORE_MEDIA);
    const idx = store.index("createAt");
    const now = Date.now();
    return new Promise(resolve => {
        const cursorReq = idx.openCursor();
        function step(cursor) {
            if (!cursor) {
                resolve(true);
                return;
            }
            if((now - cursor.value.createAt) > keepMs){
                cursor.delete();
            }
            cursor.continue();
        }
        cursorReq.onsuccess = e => step(e.target.result);
        cursorReq.onerror = () => resolve(true);
    });
}

/**
 * 【增强补丁】遍历全部媒体，返回 {mediaId:base64DataUrl}
 * 修复：先在事务内把全部记录读出到内存数组，事务结束后再转 base64
 */
export async function exportAllMediaToBase64Map() {
  const db = await initMediaDB();
  // 第一步：事务内一次性读出全部记录，不做 FileReader
  const list = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, "readonly");
    const store = tx.objectStore(STORE_MEDIA);
    const cursorReq = store.openCursor();
    const arr = [];
    cursorReq.onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) {
        arr.push({ mediaId: cursor.value.mediaId, blob: cursor.value.blob });
        cursor.continue();
      } else {
        resolve(arr);
      }
    };
    cursorReq.onerror = () => reject(new Error("读取媒体库列表失败"));
  });

  // 第二步：事务已经关闭，再逐个转 base64
  const map = {};
  for (const item of list) {
    try {
      map[item.mediaId] = await new Promise((res, rej) => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result);
        reader.onerror = rej;
        reader.readAsDataURL(item.blob);
      });
    } catch (err) {
      console.warn("单条媒体转base64失败，跳过", item.mediaId, err);
    }
  }
  return map;
}

/**
 *【增强补丁】导入mediaId‑base64映射，批量写入IndexedDB
 * @param {Object} mediaMap key:mediaId, value:dataUrl(base64)
 */
export async function importMediaBase64Map(mediaMap) {
  const db = await initMediaDB();
  const entries = Object.entries(mediaMap);
  for (const [mediaId, dataUrl] of entries) {
    try {
      const blob = dataUrlToBlob(dataUrl);
      const tx = db.transaction(STORE_MEDIA, "readwrite");
      const store = tx.objectStore(STORE_MEDIA);
      await new Promise((res) => {
        const req = store.put({ mediaId, blob, createAt: Date.now() });
        req.onsuccess = res;
        req.onerror = res;
      });
    } catch (err) {
      console.warn("导入媒体跳过", mediaId, err);
    }
  }
 }
/**
 * 【新接口】导出全部媒体原始Blob对象映射 {mediaId:Blob}
 */
export async function exportAllMediaBlobMap() {
  const db = await initMediaDB();
  const list = await new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, "readonly");
    const store = tx.objectStore(STORE_MEDIA);
    const cursorReq = store.openCursor();
    const arr = [];
    cursorReq.onsuccess = (e) => {
      const cursor = e.target.result;
      if (cursor) {
        arr.push({ mediaId: cursor.value.mediaId, blob: cursor.value.blob });
        cursor.continue();
      } else {
        resolve(arr);
      }
    };
    cursorReq.onerror = () => reject(new Error("读取媒体库列表失败"));
  });
  const blobMap = {};
  for (const item of list) {
    blobMap[item.mediaId] = item.blob;
  }
  return blobMap;
}

/**
 * 【新接口】批量导入Blob媒体映射，返回成功失败计数
 * @param {Object<string, Blob>} blobMap
 * @returns {Promise<{success:number,fail:number}>}
 */
/**
 * 【新接口】批量导入Blob媒体映射，使用单个readwrite事务，等待事务oncomplete全部提交完成再resolve
 * @param {Object<string, Blob>} blobMap
 * @returns {Promise<{success:number,fail:number}>}
 */
export async function importAllMediaBlobMap(blobMap) {
  if (!blobMap || typeof blobMap !== "object") return { success: 0, fail: 0 };
  const db = await initMediaDB();
  const entries = Object.entries(blobMap);
  let success = 0;
  let fail = 0;

  // ✅全部复用同一个事务，不再循环内反复new事务
  const tx = db.transaction(STORE_MEDIA, "readwrite");
  const store = tx.objectStore(STORE_MEDIA);

  for (const [mediaId, blob] of entries) {
    try {
      const req = store.put({ mediaId, blob, createAt: Date.now() });
      req.onsuccess = () => { success++; };
      req.onerror = (ev) => {
        fail++;
        console.warn("导入媒体跳过", mediaId, ev.target.error);
      };
    } catch (err) {
      console.warn("导入媒体捕获异常跳过", mediaId, err);
      fail++;
    }
  }

  // 必须等待整个事务oncomplete，代表这批记录全部提交
  await new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = (e) => reject(e.target.error);
    tx.onabort = (e) => reject(new Error("媒体导入事务被中止"));
  });

  return { success, fail };
}
//====追加开始：挂载全局window，供非ESM的data‑backup.js调用，原有逻辑完全不变====
if (typeof window !== "undefined") {
    window.exportAllMediaToBase64Map = exportAllMediaToBase64Map;
    window.importMediaBase64Map = importMediaBase64Map;
}
//====追加结束====
