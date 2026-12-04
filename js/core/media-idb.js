/**
 * js/core/media-idb.js
 * 独立媒体存储：专门存放图片Blob，规避大量base64存入KV对象造成鸿蒙IDB落盘失败、刷新丢失
 * 【重要】contactList / contact对象只保存 mediaId 字符串，不存大体积base64
 * 零外部依赖，浏览器原生IndexedDB，ESM模块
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
    return new Promise(res=>{
        const r = idx.openCursor();
        r.onsuccess = (e)=>{
            const cursor = e.target.result;
            if(cursor){
                if((now - cursor.value.createAt) > keepMs){
                    cursor.delete();
                }
                cursor.continue();
            }else{
                res(true);
            }
        }
    })
}
