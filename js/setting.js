import { ThemeManager } from './core/css-theme.js';
import { Toast } from './core/toast.js';
import { Store } from './core/store.js';
import { EventBus } from './core/context.js';
import { getMediaBlob, saveMediaBlob } from './core/media-idb.js';

/**
 * blob转base64 工具函数（导出用）
 */
async function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}
/**
 * base64转blob 工具函数（导入用）
 */
async function base64ToBlob(base64Str) {
  const arr = base64Str.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while(n--){
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type:mime });
}

export const SettingModule = {
  rootEl: null,
  page: "home",
  // 全局新设置存储key
  SETTING_STORE_KEY: "app‑settings",
  getAppSettings() {
    return Store.get(this.SETTING_STORE_KEY, {
      fullscreen: false,
      groupChatEnable: false,
      crossContactCheck: false,
      crossContactCall: false,
      crossCheckFrequency: "normal", // normal / quiet / quieter / quietest
      nightDisturb: false,
      openGoHereFirst: false,
      openShowContactList: false,
      defaultOpenContactId: null,
      darkMode: false,
      mobileDesktopBeauty: false
    });
  },
  saveAppSettings(obj) {
    const curr = this.getAppSettings();
    const newVal = { ...curr, ...obj };
    Store.set(this.SETTING_STORE_KEY, newVal);
  },
  searchIndex: [
    { title: "深色模式", page: "general", key: "darkmode" },
    { title: "联系人 / 桌面", page: "general", key: "contactEntry" },
    { title: "清除全部本地数据", page: "general", key: "clearData" },
    { title: "主题配色", page: "chat", key: "themeColor" },
    { title: "全屏模式", page: "general", key: "fullscreen" },
    { title: "导出全部数据", page: "general", key: "exportData" },
    { title: "导入数据", page: "general", key: "importData" },
    { title: "开启群聊", page: "general", key: "groupChatEnable" },
    { title: "联系人跨桌面查岗", page: "general", key: "crossContactCheck" },
    { title: "联系人跨桌面打电话", page: "general", key: "crossContactCall" },
    { title: "跨桌面查岗频率", page: "general", key: "crossCheckFrequency" },
    { title: "夜间免打扰模式", page: "general", key: "nightDisturb" },
    { title: "打开时先进入此间", page: "general", key: "openGoHereFirst" },
    { title: "打开时显示联系人列表", page: "general", key: "openShowContactList" },
    { title: "默认进入的桌面", page: "general", key: "defaultOpenContactId" },
    { title: "手机桌面美化", page: "general", key: "mobileDesktopBeauty" },
  ],
  // 需要导出/导入的全部存储key，新增存储在这里追加
    backupKeys: [
    "contactList",
    "app-theme",
    "cardList",
    "desktop-layout",
    "activeContactId",
    "app‑settings",
  ],
    /** 弹出模式选择确认弹窗 返回Promise resolve返回mode字符串，取消返回null */
  showBackupModeSelect(title, optionList){
    return new Promise((resolve)=>{
      const mask = document.createElement("div");
      mask.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;`;
      const box = document.createElement("div");
      box.style.cssText = `width:100%;max-width:400px;background:var(--color-bg);border-radius:14px;padding:16px;box-sizing:border-box;`;
      box.innerHTML = `<div style="font-weight:bold;margin-bottom:12px;color:var(--color-text)">${title}</div>`;
      optionList.forEach(opt=>{
        const btn = document.createElement("button");
        btn.textContent = opt.label;
        btn.dataset.mode = opt.mode;
        btn.style.cssText = `width:100%;padding:10px;margin-bottom:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);text-align:left;cursor:pointer;`;
        btn.onclick = ()=>{
          mask.remove();
          resolve(opt.mode);
        }
        box.appendChild(btn);
      })
      const cancelBtn = document.createElement("button");
      cancelBtn.textContent = "取消";
      cancelBtn.style.cssText = `width:100%;padding:10px;border:none;border-radius:8px;background:#88888822;color:var(--color-text);cursor:pointer;`;
      cancelBtn.onclick = ()=>{ mask.remove(); resolve(null); };
      box.appendChild(cancelBtn);
      mask.appendChild(box);
      mask.onclick = (e)=>{ if(e.target===mask){ mask.remove(); resolve(null); } };
      document.body.appendChild(mask);
    })
  },
  init(containerSelector) {
    this.rootEl = document.querySelector(containerSelector);
    if (!this.rootEl) {
      console.error("设置容器找不到", containerSelector);
      return;
    }
    document.addEventListener('setting:open-contact', () => {
      this.page = "contact";
      this.render();
    });
    // 新增：监听联系人信息变更，若当前正在联系人列表页自动刷新
    EventBus.on("contactInfoChange", () => {
      if (this.page === "contact") {
        this.render();
      }
    });
    this.render();
  },
  getContactList() {
    return Store.get("contactList") || [];
  },
  saveContactList(list) {
    Store.set("contactList", list);
  },
  setActiveContact(id) {
    Store.set("activeContactId", id);
    document.dispatchEvent(new CustomEvent("contact:change", { detail: id }));
    // 更新全局上下文会话ID，并广播session‑changed事件总线
    window.GLOBAL_CONTEXT.activeSessionId = id;
    EventBus.emit("session-changed", { sessionId: id });
  },
    /**
   * @param {string} exportMode full|noMusic|onlyChat
   * full完整备份；noMusic不含音乐；onlyChat仅聊天记录
   */
  async exportAllData(exportMode="full") {
    try {
      Toast.show("正在打包备份数据...");
      const backupData = {};
      // full/noMusic读取全部backupKeys
      if(exportMode === "full" || exportMode === "noMusic"){
        for (const key of this.backupKeys) {
          backupData[key] = Store.get(key, null);
        }
        if(exportMode === "noMusic"){
          // 不含音乐模式：清空音乐相关字段（根据你的业务自行扩展key）
          delete backupData.musicList;
        }
            }else if(exportMode === "onlyChat"){
        // =========仅聊天记录模式：只导出联系人列表 + 全部联系人聊天会话，其余全部舍弃=====
        backupData.contactList = Store.get("contactList", null);
        // 收集全部聊天会话key：chat-contact‑*
        backupData._chatContactRecords = {};
        // 注意：Store是内存优先封装；我们直接读取底层localStorage拿到全部key名称（用于筛选chat‑contact‑前缀）
        for(const rawKey of Object.keys(localStorage)){
          if(rawKey.startsWith("chat-contact-")){
            backupData._chatContactRecords[rawKey] = Store.get(rawKey,null);
          }
        }
      }

            // ✅【重要】full / noMusic模式额外追加所有聊天会话（因为chat‑contact‑*是动态key，不在backupKeys静态列表）
      if(exportMode === "full" || exportMode === "noMusic"){
        backupData._chatContactRecords = {};
        for(const rawKey of Object.keys(localStorage)){
          if(rawKey.startsWith("chat-contact-")){
            backupData._chatContactRecords[rawKey] = Store.get(rawKey,null);
          }
        }

        // -----【新增：导出桌面自定义图标mediaId→base64映射】-----
        backupData._desktopIconMediaMap = {};
        const desktopLayout = backupData["desktop-layout"];
        if(desktopLayout && Array.isArray(desktopLayout.pages)){
          for(const page of desktopLayout.pages){
            if(!Array.isArray(page.cards)) continue;
            for(const card of page.cards){
              const iconVal = card.customIcon;
              if(!iconVal) continue;
              // 只处理 m_ 开头mediaId；已是data:image的老base64跳过
              if(iconVal.startsWith("m_")){
                try{
                  const blob = await getMediaBlob(iconVal);
                  if(blob){
                    const b64 = await blobToBase64(blob);
                    backupData._desktopIconMediaMap[iconVal] = b64;
                  }
                }catch(e){
                  console.warn("导出读取桌面图标失败，跳过该图标", iconVal, e);
                }
              }
            }
          }
        }
      }

      backupData._backupMeta = {
        createAt: new Date().toISOString(),
        appName: "Cardverse",
        exportMode: exportMode
      };
      const d = new Date();
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      let suffix = "";
      if(exportMode === "noMusic") suffix = "-不含音乐";
      if(exportMode === "onlyChat") suffix = "-仅聊天记录";
      const fileName = `Cardverse数据备份-${y}-${m}-${day}${suffix}.json`;

      const jsonStr = JSON.stringify(backupData, null, 2);
      const blob = new Blob([jsonStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      Toast.show(`备份文件已下载：${fileName}`);
    } catch (err) {
      console.error('导出失败', err);
      Toast.show('导出失败：' + err.message);
    }
  },
    /**
   * @param {string} importMode full|onlyChat
   * full完整备份覆盖全部；onlyChat仅聊天记录，只恢复contactList和聊天会话，其他设置/字卡/审核配置不动
   */
  async importData(importMode="full") {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = async (ev) => {
        const file = ev.target.files[0];
        if (!file) return;
        Toast.show('正在读取备份文件...');
        const text = await file.text();
        const data = JSON.parse(text);
        if (!data._backupMeta || data._backupMeta.appName !== "Cardverse") {
          Toast.show('不是Cardverse合法备份文件！');
          return;
        }
        let confirmTip = "";
        if(importMode === "full"){
          confirmTip = '确认【完整备份导入】？导入后会覆盖当前全部本地数据，联系人、头像、聊天、字卡、配置全部替换！';
        }else if(importMode === "onlyChat"){
          confirmTip = '确认【仅聊天记录导入】？只会恢复联系人列表、聊天会话记录；本机设置、字卡、审核配置、桌面布局保持不变。';
        }
        if (!confirm(confirmTip)) {
          return;
        }
        Toast.show('正在写入数据，请不要关闭页面，鸿蒙手机耐心等待...');
        const keys = Object.keys(data);
                // 区分模式处理导入
        if(importMode === "onlyChat"){
          // 仅聊天记录模式：只恢复 contactList + _chatContactRecords 内全部会话
          for (const k of keys) {
            if (k === '_backupMeta') continue;
            if(k === "contactList"){
              await Store.setAsync(k, data[k]);
            }
            // 处理打包好的全部聊天会话
            else if(k === "_chatContactRecords" && data._chatContactRecords){
              const chatRec = data._chatContactRecords;
              for(const chatKey of Object.keys(chatRec)){
                await Store.setAsync(chatKey, chatRec[chatKey]);
              }
            }
            // 其余所有key：字卡、设置、审核配置全部跳过，不覆盖本机
          }
             }else{
          // full完整备份模式：全部key覆盖写入，包含 _chatContactRecords 拆解开写回聊天记录
          // -----【新增：导入桌面图标映射：把 _desktopIconMediaMap 里base64恢复进media‑idb，更新desktop‑layout中的customIcon】-----
          if(data._desktopIconMediaMap && data["desktop‑layout"]){
            const desktopLayout = data["desktop‑layout"];
            const mediaMap = data._desktopIconMediaMap;
            // 遍历映射表，base64→blob→存入media‑idb，得到新mediaId
            const idRemap = {};
            for(const oldMediaId of Object.keys(mediaMap)){
              try{
                const b64Str = mediaMap[oldMediaId];
                const blob = await base64ToBlob(b64Str);
                const newMid = await saveMediaBlob(blob);
                idRemap[oldMediaId] = newMid;
              }catch(e){
                console.warn("导入恢复桌面图标失败，跳过", oldMediaId, e);
              }
            }
            // 替换desktop‑layout里面卡片的customIcon为新mediaId
            if(desktopLayout && Array.isArray(desktopLayout.pages)){
              for(const page of desktopLayout.pages){
                if(!Array.isArray(page.cards)) continue;
                for(const card of page.cards){
                  const iconVal = card.customIcon;
                  if(iconVal && idRemap[iconVal]){
                    card.customIcon = idRemap[iconVal];
                  }
                }
              }
            }
          }

          for (const k of keys) {
            if (k === '_backupMeta') continue;
            // 映射表本身不需要存入Storage，只做内存转换
            if(k === "_desktopIconMediaMap") continue;
            if(k === "_chatContactRecords" && data._chatContactRecords){
              const chatRec = data._chatContactRecords;
              for(const chatKey of Object.keys(chatRec)){
                await Store.setAsync(chatKey, chatRec[chatKey]);
              }
            }else{
              await Store.setAsync(k, data[k]);
            }
          }
        }
        Toast.show('✅ 导入完成，即将刷新页面');
        setTimeout(() => location.reload(), 800);
      };
      input.click();
    } catch (err) {
      console.error('导入失败', err);
      Toast.show('导入失败，文件损坏或者格式错误');
    }
  },
  render() {
    if (!this.rootEl) return;
    // 新增：开关样式
    let switchStyle = document.getElementById("setting-switch-style");
    if (!switchStyle) {
      switchStyle = document.createElement("style");
      switchStyle.id = "setting-switch-style";
      switchStyle.textContent = `
.setting-switch {
  display:flex;align-items:center;cursor:pointer;
}
.setting-switch input{display:none;}
.setting-switch span{
  width:42px;height:22px;background:var(--color-border);
  border-radius:999px;display:block;position:relative;
  transition:0.2s;
}
.setting-switch span:after{
  content:"";position:absolute;
  width:18px;height:18px;background:#fff;border-radius:50%;
  top:2px;left:2px;transition:0.2s;
}
.setting-switch input:checked+span{
  background:var(--color-main);
}
.setting-switch input:checked+span:after{
  left:22px;
}
      `;
      document.head.appendChild(switchStyle);
    }
    this.rootEl.innerHTML = "";
    const wrap = document.createElement('div');
wrap.style.height = "100%";
wrap.style.overflowY = "auto";
wrap.style.padding = "14px";
/* 隐藏滚动条，保留滚动行为 */
wrap.style.scrollbarWidth = "none";
wrap.style.msOverflowStyle = "none";
// 给dom元素挂载类，或者内联伪元素不行，改用动态style
    const searchWrap = document.createElement("div");
    searchWrap.style.marginBottom = "16px";
    searchWrap.innerHTML = `
    <input id="setting-search" placeholder="搜索设置项 (如 壁纸 / 备份 / 深色模式)" style="width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid var(--color-border);border-radius:999px;background:var(--color-bg);color:var(--color-text)">
    <div id="search-result" style="margin-top:8px;display:none"></div>
    `;
    wrap.appendChild(searchWrap);
    setTimeout(() => {
      const searchInput = document.getElementById("setting-search");
      const resultBox = document.getElementById("search-result");
      if (!searchInput) return;
      searchInput.oninput = () => {
        const kw = searchInput.value.trim().toLowerCase();
        if (!kw) {
          resultBox.style.display = "none";
          return;
        }
        const hits = this.searchIndex.filter(item => item.title.toLowerCase().includes(kw));
        if (hits.length === 0) {
          resultBox.innerHTML = `<div style="padding:8px;color:var(--color-text-2)">没有找到匹配项</div>`;
        } else {
          resultBox.innerHTML = hits.map(hit => `
            <div class="search-item" data-page="${hit.page}" style="padding:8px;border:1px solid var(--color-border);border-radius:8px;margin-bottom:4px;cursor:pointer;background:var(--color-bg)">${hit.title}</div>
          `).join("");
          document.querySelectorAll(".search-item").forEach(el => {
            el.onclick = () => {
              this.page = el.dataset.page;
              this.render();
            }
          })
        }
        resultBox.style.display = "block";
      }
    }, 0);
    if (this.page === "home") {
      const menuList = [
        { key: "general", label: "通用", desc: "联系人、深色模式、清除数据" },
        { key: "chat", label: "聊天", desc: "主题配色、气泡美化" },
        { key: "system", label: "系统", desc: "全屏、导入导出数据" },
        { key: "tool", label: "工具", desc: "屏幕适配、图片工具" },
        { key: "diagnose", label: "信息诊断", desc: "日志、自检" },
        { key: "about", label: "关于", desc: "版本信息" },
      ];
      menuList.forEach(item => {
        const card = document.createElement("div");
        card.style.border = "1px solid var(--color-border)";
        card.style.borderRadius = "var(--radius-card)";
        card.style.padding = "16px";
        card.style.marginBottom = "12px";
        card.style.cursor = "pointer";
        card.innerHTML = `
          <div style="font-size:16px;font-weight:bold;color:var(--color-text)">${item.label}</div>
          <div style="font-size:13px;color:var(--color-text-2);margin-top:4px">${item.desc}</div>
        `;
        card.onclick = () => {
          this.page = item.key;
          this.render();
        }
        wrap.appendChild(card);
      })
    }
    else if (this.page === "general") {
      const appSet = this.getAppSettings();
      wrap.innerHTML += `<div style="margin-bottom:12px"><button id="back-home" style="padding:6px 8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg)">← 返回设置主页</button></div>`;

      // 1、全屏模式
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">全屏模式（隐藏手机状态栏）</span>
      <label class="setting-switch"><input type="checkbox" id="opt-fullscreen" ${appSet.fullscreen ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">
手机端切到后台（锁屏 / 切去别的应用）会自动退出全屏，这是设备限制、不是 bug，切回来手动再开一次即可。
开启后尽量隐藏手机顶部状态栏/浏览器栏，让内容占满全屏。<br>
iOS 限制：iPhone 顶部系统状态栏（时间/电量）由系统控制，任何网页都无法隐藏；从主屏幕打开时本开关会让内容顶满屏幕，应用内模拟状态栏（时间/电量）下移到系统状态栏正下方、两栏不重叠。
    </div>
  </div>
  `;

            // 2、数据导入导出
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="font-weight:bold;margin-bottom:10px;color:var(--color-text)">数据导入 / 导出</div>
    <div id="backup‑size‑tip" style="font-size:11px;color:var(--color-text-2);margin-bottom:10px;line-height:1.5;">正在计算存储占用...</div>
    <div style="font-size:11px;color:var(--color-text-2);margin-bottom:10px;line-height:1.5;">
📤导出选项说明：<br />
• <b>完整备份</b>：全部数据（含音乐、桌面自定义图标图片、语音），文件最大，超过约120.0 MB时新设备可能导不回来。<br />
• <b>不含音乐</b>：跳过本地上传歌曲；其余全部保留，桌面自定义图标图片会打包进备份。<br />
• <b>仅聊天记录</b>：只要聊天——各桌面联系人（含默认桌面）与群聊的记录，消息引用的图片语音一并带走；设置/字卡/朋友圈/音乐、桌面图标不进文件。
    </div>
    <button id="btn-export-all" style="width:100%;padding:8px;margin-bottom:10px;background:var(--color-main);color:#fff;border:none;border-radius:var(--radius-btn)">导出全部数据</button>
    <div style="font-size:11px;color:var(--color-text-2);margin-bottom:10px;line-height:1.5;">
📥导入选项说明：<br/>
• <b>完整备份</b>：按文件覆盖本机全部数据（设置/字卡/朋友圈/音乐等）。<br/>
• <b>仅聊天记录</b>：只恢复各桌面联系人与群聊的聊天，其他数据一律不动（可从整份备份里单独找回聊天）。<br/>
建议导入前先「导出数据」留底。
    </div>
    <button id="btn-import" style="width:100%;padding:8px;border:1px solid var(--color-border);background:transparent;color:var(--color-text);border-radius:var(--radius-btn)">导入数据</button>
  </div>
  `;

      //3、联系人/桌面原有模块
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="font-weight:bold;margin-bottom:10px;color:var(--color-text)">联系人 / 桌面</div>
    <div style="font-size:13px;color:var(--color-text-2);margin-bottom:8px">管理多个梦角联系人，切换对话桌面</div>
    <button id="btn-goto-contact-list" style="width:100%;padding:8px;background:var(--color-main);color:#fff;border:none;border-radius:var(--radius-btn);margin-bottom:8px">打开联系人列表</button>
    <button id="btn-goto-desktop-edit" style="width:100%;padding:8px;background:var(--color-main);color:#fff;border:none;border-radius:var(--radius-btn)">桌面图标编辑</button>
  </div>
  `;

      //4、开启群聊
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">开启群聊</span>
      <label class="setting-switch"><input type="checkbox" id="opt-groupChatEnable" ${appSet.groupChatEnable ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">功能说明：开启群聊会话功能，支持多角色同时对话。</div>
  </div>
  `;

      //5、联系人跨桌面查岗
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">联系人跨桌面查岗</span>
      <label class="setting-switch"><input type="checkbox" id="opt-crossContactCheck" ${appSet.crossContactCheck ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">功能说明：不同联系人桌面之间可以互相发起查岗询问。</div>
  </div>
  `;

      //6、联系人跨桌面打电话
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">联系人跨桌面打电话</span>
      <label class="setting-switch"><input type="checkbox" id="opt-crossContactCall" ${appSet.crossContactCall ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">功能说明：允许跨桌面发起模拟语音通话。</div>
  </div>
  `;

      //7、跨桌面查岗频率
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="font-weight:bold;margin-bottom:8px;color:var(--color-text)">跨桌面查岗频率</div>
    <select id="opt-crossCheckFrequency" style="width:100%;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;box-sizing:border-box;">
      <option value="normal" ${appSet.crossCheckFrequency === "normal" ? "selected" : ""}>原频率</option>
      <option value="quiet" ${appSet.crossCheckFrequency === "quiet" ? "selected" : ""}>安静</option>
      <option value="quieter" ${appSet.crossCheckFrequency === "quieter" ? "selected" : ""}>更安静</option>
      <option value="quietest" ${appSet.crossCheckFrequency === "quietest" ? "selected" : ""}>最安静</option>
    </select>
    <div style="font-size:12px;color:var(--color-text-2);margin-top:6px;line-height:1.4;">功能说明：控制自动触发跨桌面查岗消息的间隔频率。</div>
  </div>
  `;

      //8、夜间免打扰模式
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">夜间免打扰模式</span>
      <label class="setting-switch"><input type="checkbox" id="opt-nightDisturb" ${appSet.nightDisturb ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">功能说明：开启后 22:00–7:00 自动抑制各类主动消息推送。</div>
  </div>
  `;

      //9、打开时先进入此间
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">打开时先进入此间</span>
      <label class="setting-switch"><input type="checkbox" id="opt-openGoHereFirst" ${appSet.openGoHereFirst ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">功能说明：每次打开先看此间，返回后再选本次进入哪个桌面。</div>
  </div>
  `;

      //10、打开时显示联系人列表
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">打开时显示联系人列表</span>
      <label class="setting-switch"><input type="checkbox" id="opt-openShowContactList" ${appSet.openShowContactList ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">功能说明：每次打开软件先列出全部联系人，点一个进入其桌面。</div>
  </div>
  `;

      //11、默认进入的桌面
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="font-weight:bold;margin-bottom:8px;color:var(--color-text)">默认进入的桌面</div>
    <div style="font-size:12px;color:var(--color-text-2);margin-bottom:8px;">开启后每次打开直接进入所选联系人桌面；关闭=不自动进入。</div>
    <select id="opt-defaultOpenContactId" style="width:100%;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;box-sizing:border-box;">
      <option value="">--关闭，不自动进入--</option>
    </select>
  </div>
  `;

      //12、深色模式
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">深色模式</span>
      <label class="setting-switch"><input type="checkbox" id="opt-darkMode" ${appSet.darkMode ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">功能说明：切换应用深浅色外观主题。</div>
  </div>
  `;

      //13、手机桌面美化
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
      <span style="font-weight:bold;color:var(--color-text)">手机桌面美化</span>
      <label class="setting-switch"><input type="checkbox" id="opt-mobileDesktopBeauty" ${appSet.mobileDesktopBeauty ? "checked" : ""}><span></span></label>
    </div>
    <div style="font-size:12px;color:var(--color-text-2);line-height:1.4;">功能说明：开启移动端桌面布局美化优化。</div>
  </div>
  `;

      //危险操作块
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px">
    <div style="font-weight:bold;margin-bottom:10px;color:#c92a2a">危险操作</div>
    <div style="font-size:12px;color:var(--color-text-2);margin-bottom:8px;">不可恢复：清空本机全部数据（先「导出数据」备份再清）</div>
    <button id="btn-clear-all" style="width:100%;padding:8px;background:#c92a2a;color:#fff;border:none;border-radius:var(--radius-btn)">清除全部本地数据</button>
  </div>
  `;
    }
    else if (this.page === "chat") {
      wrap.innerHTML += `<div style="margin-bottom:12px"><button id="back-home" style="padding:6px 8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg)">← 返回设置主页</button></div>`;
      wrap.innerHTML += `
      <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;">
        <div style="font-weight:bold;margin-bottom:12px;color:var(--color-text)">主题配色</div>
        <div style="margin-bottom:10px;">
          <div style="font-size:13px;color:var(--color-text-2);margin-bottom:4px;">主色调</div>
          <input id="input-main-color" type="color" value="${ThemeManager.currentTheme.colorMain}">
        </div>
        <div style="margin-bottom:10px;">
          <div style="font-size:13px;color:var(--color-text-2);margin-bottom:4px;">背景色</div>
          <input id="input-bg-color" type="color" value="${ThemeManager.currentTheme.colorBg}">
        </div>
        <div style="margin-bottom:10px;">
          <div style="font-size:13px;color:var(--color-text-2);margin-bottom:4px;">文字颜色</div>
          <input id="input-text-color" type="color" value="${ThemeManager.currentTheme.colorText}">
        </div>
        <div style="margin-bottom:12px;">
          <div style="font-size:13px;color:var(--color-text-2);margin-bottom:4px;">次要文字颜色</div>
          <input id="input-text2-color" type="color" value="${ThemeManager.currentTheme.colorText2}">
        </div>
        <button id="btn-save-theme" style="width:100%;padding:8px;background:var(--color-main);color:#fff;border:none;border-radius:var(--radius-btn);margin-bottom:8px">保存配色</button>
        <button id="btn-reset-theme" style="width:100%;padding:8px;border:1px solid var(--color-border);background:var(--color-bg);color:var(--color-text);border-radius:var(--radius-btn)">恢复默认配色</button>
      </div>
      <div style="margin-top:12px;border:1px dashed var(--color-border);border-radius:var(--radius-card);padding:14px">
        <div style="color:var(--color-text-2)">聊天气泡、壁纸、字体美化（待开发）</div>
      </div>
      `;
    }
    else if (this.page === "system") {
      wrap.innerHTML += `<div style="margin-bottom:12px"><button id="back-home" style="padding:6px 8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg)">← 返回设置主页</button></div>`;
      wrap.innerHTML += `
  <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px">
    <div style="font-weight:bold;margin-bottom:10px;color:var(--color-text)">全屏模式</div>
    <div style="font-size:13px;color:var(--color-text-2)">手机切后台锁屏会自动退出全屏</div>
  </div>
  `;
    }
    else if (this.page === "tool") {
      wrap.innerHTML += `<div style="margin-bottom:12px"><button id="back-home" style="padding:6px 8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg)">← 返回设置主页</button></div>`;
      wrap.innerHTML += `<div style="padding:20px;color:var(--color-text-2)">工具面板（屏幕适配、图片压缩等，待开发）</div>`;
    }
    else if (this.page === "diagnose") {
      wrap.innerHTML += `<div style="margin-bottom:12px"><button id="back-home" style="padding:6px 8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg)">← 返回设置主页</button></div>`;
      wrap.innerHTML += `<div style="padding:20px;color:var(--color-text-2)">信息诊断、卡顿自检、日志查看，待开发</div>`;
    }
    else if (this.page === "about") {
      wrap.innerHTML += `<div style="margin-bottom:12px"><button id="back-home" style="padding:6px 8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg)">← 返回设置主页</button></div>`;
      wrap.innerHTML += `<div style="padding:20px;color:var(--color-text-2)">关于本项目版本信息</div>`;
    }
    else if (this.page === "contact") {
      const list = this.getContactList();
      const activeId = Store.get("activeContactId");
      let html = `
      <div style="margin-bottom:10px">
        <button id="back-general" style="padding:4px 8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg)">← 返回通用设置</button>
      </div>
      <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;margin-bottom:12px;">
        <div style="font-weight:bold;margin-bottom:10px;color:var(--color-text)">新增梦角联系人</div>
        <div style="margin-bottom:8px">
          <div style="font-size:13px;color:var(--color-text-2)">名称</div>
          <input id="c-name" placeholder="输入名字" style="width:100%;box-sizing:border-box;padding:6px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text)">
        </div>
        <div style="margin-bottom:8px">
          <div style="font-size:13px;color:var(--color-text-2)">简介</div>
          <textarea id="c-desc" rows="2" placeholder="人设简介" style="width:100%;box-sizing:border-box;padding:6px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text)"></textarea>
        </div>
        <button id="btn-add-contact" style="width:100%;padding:8px;background:var(--color-main);color:#fff;border:none;border-radius:var(--radius-btn)">+ 添加联系人</button>
      </div>
      <div style="border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;">
        <div style="font-weight:bold;margin-bottom:10px;color:var(--color-text)">联系人列表</div>
      `;
      if (list.length === 0) {
        html += `<div style="color:var(--color-text-2)">暂无联系人，请添加</div>`;
      } else {
        for (const item of list) {
          html += `
          <div data-cid="${item.id}" style="display:flex;align-items:center;justify-content:space-between;padding:8px;border-radius:6px;margin-bottom:6px;${activeId === item.id ? 'background:var(--color-main);color:#fff' : 'background:var(--color-bg)'}">
            <div style="flex:1">
              <div>${item.name}</div>
              <div style="font-size:12px;opacity:0.7">${item.desc || ''}</div>
            </div>
            <div style="display:flex;gap:6px">
              <button class="btn-select-c" data-id="${item.id}" style="padding:4px 6px;border:1px solid currentColor;border-radius:4px;background:transparent">选中</button>
              <button class="btn-del-c" data-id="${item.id}" style="padding:4px 6px;border:1px solid #ff6b6b;border-radius:4px;background:transparent;color:#ff6b6b">删除</button>
            </div>
          </div>
          `;
        }
      }
      html += `</div>`;
      wrap.innerHTML += html;
    }
    this.rootEl.appendChild(wrap);

    // ========== 原有全部事件绑定（原样保留） ==========
    const backBtn = document.getElementById('back-home');
    if (backBtn) {
      backBtn.onclick = () => {
        this.page = "home";
        this.render();
      }
    }
    const backGeneralBtn = document.getElementById("back-general");
    if (backGeneralBtn) {
      backGeneralBtn.onclick = () => {
        this.page = "general";
        this.render();
      }
    }
    // 桌面编辑按钮
    const btnGotoDesktopEdit = document.getElementById("btn-goto-desktop-edit");
    if (btnGotoDesktopEdit) {
      btnGotoDesktopEdit.onclick = () => {
        if (!window.TabManager || !window.DesktopModule) {
          Toast.show("模块未就绪");
          return;
        }
        // 切到桌面tab
        window.TabManager.switchTab("desktop");
        // 延迟等待tab渲染完成，进入编辑模式
        setTimeout(() => {
          window.DesktopModule.enterEditMode();
        }, 120);
      }
    }
    // 导入导出按钮绑定
        const exportBtn = document.getElementById("btn-export-all");
    if(exportBtn){
      exportBtn.onclick = async ()=>{
        const mode = await this.showBackupModeSelect("选择导出范围",[
          {label:"完整备份（全部数据，含音乐图片语音）",mode:"full"},
          {label:"不含音乐（跳过上传歌曲，其余完整）",mode:"noMusic"},
          {label:"仅聊天记录（只导出联系人与聊天）",mode:"onlyChat"}
        ]);
        if(mode){
          await this.exportAllData(mode);
        }
      };
    }
    const importBtn = document.getElementById("btn-import");
    if(importBtn){
      importBtn.onclick = async ()=>{
        const mode = await this.showBackupModeSelect("选择导入范围",[
          {label:"完整备份（覆盖本机全部数据）",mode:"full"},
          {label:"仅聊天记录（只恢复联系人与聊天，其余不动）",mode:"onlyChat"}
        ]);
        if(mode){
          await this.importData(mode);
        }
      };
    }

          // ===计算本地存储占用，更新备份大小提示===
    setTimeout(()=>{
      const sizeTipEl = document.getElementById("backup‑size‑tip");
      if(!sizeTipEl) return;
      let totalChar = 0;
      for(const k of Object.keys(localStorage)){
        const v = localStorage.getItem(k)||"";
        totalChar += k.length + v.length;
      }
      const localMb = (totalChar * 2 / 1024 /1024).toFixed(2);
      // 预估不同模式文件大小
      const estFullMb = (totalChar / 1024 / 1024).toFixed(2);
      const estNoMusicMb = (estFullMb*0.98).toFixed(2);
      const estOnlyChatMb = (estFullMb*0.85).toFixed(2);
      sizeTipEl.innerHTML = `本机数据约 ${localMb} MB（占配额 0.1%）；预估文件：完整 ${estFullMb} MB、不含音乐 ${estNoMusicMb} MB、仅聊天记录 ${estOnlyChatMb} MB、只备份文字更小。<br/>⚠ 口径说明：本机数据按存储占用算（1字符2字节），文件按实际字节算（图片/语音base64约1字符1字节，汉字3字节）。附件多时文件约为本机数据一半，中文文字多时两者接近、文件甚至更大。`;
    },0);
    const gotoContactBtn = document.getElementById('btn-goto-contact-list');
    if (gotoContactBtn) {
      gotoContactBtn.onclick = () => {
        this.page = "contact";
        this.render();
      }
    }
    const saveThemeBtn = document.getElementById("btn-save-theme");
    if (saveThemeBtn) {
      saveThemeBtn.onclick = () => {
        const newTheme = {
          colorMain: document.getElementById("input-main-color").value,
          colorBg: document.getElementById("input-bg-color").value,
          colorText: document.getElementById("input-text-color").value,
          colorText2: document.getElementById("input-text2-color").value
        };
        ThemeManager.update(newTheme);
        Toast.show("配色已保存");
        this.render();
      };
    }
    const resetThemeBtn = document.getElementById("btn-reset-theme");
    if (resetThemeBtn) {
      resetThemeBtn.onclick = () => {
        ThemeManager.update(ThemeManager.defaultTheme);
        Toast.show("已恢复默认配色");
        this.render();
      };
    }
    const clearAllBtn = document.getElementById('btn-clear-all');
    if (clearAllBtn) {
      clearAllBtn.onclick = () => {
        if (confirm("确定要清空全部本地存储？删除后无法恢复，建议先导出备份！")) {
          Store.clearAll();
          Toast.show("已清空全部本地数据，页面即将刷新");
          setTimeout(() => location.reload(), 600);
        }
      }
    }

    const addContactBtn = document.getElementById('btn-add-contact');
    if (addContactBtn) {
      addContactBtn.onclick = () => {
        const nameInput = document.getElementById("c-name");
        const descInput = document.getElementById("c-desc");
        const name = nameInput.value.trim();
        if (!name) {
          Toast.show("名字不能为空");
          return;
        }
        const list = this.getContactList();
        const newItem = {
          id: Date.now().toString(),
          name,
          desc: descInput.value.trim(),
          avatar: ""
        };
        list.push(newItem);
        this.saveContactList(list);
        Toast.show("添加成功");
        this.render();
      }
    }
    document.querySelectorAll(".btn-select-c").forEach(btn => {
      btn.onclick = (e) => {
        const id = e.target.dataset.id;
        this.setActiveContact(id);
        Toast.show("已切换联系人");
        this.render();
      }
    })
    document.querySelectorAll(".btn-del-c").forEach(btn => {
      btn.onclick = (e) => {
        const id = e.target.dataset.id;
        if (!confirm("确定删除这个联系人？聊天记录也会跟着丢失")) return;
        let list = this.getContactList();
        list = list.filter(x => x.id !== id);
        this.saveContactList(list);
        const activeId = Store.get("activeContactId");
        if (activeId === id) {
          Store.remove("activeContactId");
        }
        Toast.show("已删除");
        this.render();
      }
    })

    //==== 新增设置项事件绑定（放在所有原有事件之后） ====
    const appSet = this.getAppSettings();
    // 全屏开关
    const optFullscreen = document.getElementById("opt-fullscreen");
    if (optFullscreen) {
      optFullscreen.onchange = async () => {
        this.saveAppSettings({ fullscreen: optFullscreen.checked });
        if (optFullscreen.checked) {
          try {
            await document.documentElement.requestFullscreen();
          } catch (e) {
            Toast.show("当前设备/浏览器不支持全屏");
          }
        } else {
          if (document.fullscreenElement) await document.exitFullscreen();
        }
      };
    }
    // 群聊
    const optGroupChatEnable = document.getElementById("opt-groupChatEnable");
    if (optGroupChatEnable) {
      optGroupChatEnable.onchange = () => {
        this.saveAppSettings({ groupChatEnable: optGroupChatEnable.checked });
      };
    }
    //跨桌面查岗
    const optCrossContactCheck = document.getElementById("opt-crossContactCheck");
    if (optCrossContactCheck) {
      optCrossContactCheck.onchange = () => {
        this.saveAppSettings({ crossContactCheck: optCrossContactCheck.checked });
      };
    }
    //跨桌面打电话
    const optCrossContactCall = document.getElementById("opt-crossContactCall");
    if (optCrossContactCall) {
      optCrossContactCall.onchange = () => {
        this.saveAppSettings({ crossContactCall: optCrossContactCall.checked });
      };
    }
    //查岗频率下拉
    const optCrossCheckFrequency = document.getElementById("opt-crossCheckFrequency");
    if (optCrossCheckFrequency) {
      optCrossCheckFrequency.onchange = () => {
        this.saveAppSettings({ crossCheckFrequency: optCrossCheckFrequency.value });
      };
    }
    //夜间免打扰
    const optNightDisturb = document.getElementById("opt-nightDisturb");
    if (optNightDisturb) {
      optNightDisturb.onchange = () => {
        this.saveAppSettings({ nightDisturb: optNightDisturb.checked });
      };
    }
    //打开先进入此间
    const optOpenGoHereFirst = document.getElementById("opt-openGoHereFirst");
    if (optOpenGoHereFirst) {
      optOpenGoHereFirst.onchange = () => {
        this.saveAppSettings({ openGoHereFirst: optOpenGoHereFirst.checked });
      };
    }
    //打开显示联系人列表
    const optOpenShowContactList = document.getElementById("opt-openShowContactList");
    if (optOpenShowContactList) {
      optOpenShowContactList.onchange = () => {
        this.saveAppSettings({ openShowContactList: optOpenShowContactList.checked });
      };
    }
    //默认进入桌面下拉框填充联系人列表
    const optDefaultOpenContactId = document.getElementById("opt-defaultOpenContactId");
    if (optDefaultOpenContactId) {
      const contactList = this.getContactList();
      optDefaultOpenContactId.innerHTML = `<option value="">--关闭，不自动进入--</option>`;
      contactList.forEach(c => {
        const op = document.createElement("option");
        op.value = c.id;
        op.textContent = c.name;
        if (c.id === appSet.defaultOpenContactId) op.selected = true;
        optDefaultOpenContactId.appendChild(op);
      });
      optDefaultOpenContactId.onchange = () => {
        this.saveAppSettings({ defaultOpenContactId: optDefaultOpenContactId.value || null });
      };
    }
    //深色模式
    const optDarkMode = document.getElementById("opt-darkMode");
    if (optDarkMode) {
      optDarkMode.onchange = () => {
        this.saveAppSettings({ darkMode: optDarkMode.checked });
        // 这里需要你自己实现 ThemeManager 深色切换逻辑
        // ThemeManager.setDark(optDarkMode.checked);
      };
    }
    //手机桌面美化
    const optMobileDesktopBeauty = document.getElementById("opt-mobileDesktopBeauty");
    if (optMobileDesktopBeauty) {
      optMobileDesktopBeauty.onchange = () => {
        this.saveAppSettings({ mobileDesktopBeauty: optMobileDesktopBeauty.checked });
      };
    }
  }
};
