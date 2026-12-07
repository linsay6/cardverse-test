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
/**
 * @param {Function} [onProgress] 可选回调 (current, total, text)
 */
export async function exportAllMediaToBase64Map(onProgress=null) {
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
  const total = list.length;
  if(onProgress) onProgress(0, total, `共${total}个媒体资源待导出`);

  // 第二步：事务已经关闭，再逐个转 base64
  const map = {};
  let current = 0;
  for (const item of list) {
    current +=1;
    if(onProgress) onProgress(current, total, `导出媒体 ${current}/${total}`);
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
  if(onProgress) onProgress(total, total, "媒体导出全部完成");
  return map;
}

/**
 *【增强补丁】导入mediaId‑base64映射，批量写入IndexedDB
 * @param {Object} mediaMap key:mediaId, value:dataUrl(base64)
 */
/**
 * @param {Object} mediaMap key:mediaId, value:dataUrl(base64)
 * @param {Function} [onProgress] 可选回调 (current, total, text)
 */
export async function importMediaBase64Map(mediaMap, onProgress=null) {
  const db = await initMediaDB();
  const entries = Object.entries(mediaMap);
  const total = entries.length;
  if(onProgress) onProgress(0, total, `共${total}个媒体资源待导入`);
  let current = 0;
  for (const [mediaId, dataUrl] of entries) {
    current +=1;
    if(onProgress) onProgress(current, total, `导入媒体 ${current}/${total}`);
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
    // 核心修复：每处理完一张图片，强制让出主线程 15 毫秒，防止手机端转码瞬间卡死
    await new Promise(r => setTimeout(r, 15));
  }
  if(onProgress) onProgress(total, total, "媒体导入全部完成");
}
