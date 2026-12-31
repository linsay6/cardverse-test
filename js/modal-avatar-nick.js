import { Store } from './core/store.js';
import { Toast } from './core/toast.js';
import { EventBus } from './core/context.js';
import { saveMediaBlob,getMediaBlob,blobToObjectUrl,dataUrlToBlob,removeMedia } from './core/media-idb.js';

/**
 * 图片压缩工具：输出最大边长180px，返回mediaId（Blob存入独立IndexedDB媒体库）
 * @param {File} file
 * @param {number} maxSize
 * @returns {Promise<string>} mediaId
 */
async function compressImage(file, maxSize = 180) {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;
    img.onload = async () => {
      URL.revokeObjectURL(url);
      let w = img.width;
      let h = img.height;
      if (w > maxSize || h > maxSize) {
        if (w > h) {
          const scale = maxSize / w;
          w = maxSize;
          h = Math.floor(h * scale);
        } else {
          const scale = maxSize / h;
          h = maxSize;
          w = Math.floor(w * scale);
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, w, h);
      canvas.toBlob(async (blob)=>{
          const mediaId = await saveMediaBlob(blob);
          resolve(mediaId);
      },"image/png",0.82);
    };
  })
}

export const ModalAvatarNick = {
  maskDom: null,
  contactId: null,
  contactInfo: null,
  callbackClose: null,
  chatModuleRef: null,
  primaryColor: "",
  mainTab: "avatar",
  subTab: "ta",
  globalRotateTimer: null,
  _clickThrottle: false,
  startBackgroundRotate() {
    if (this.globalRotateTimer) return;
    this.globalRotateTimer = setInterval(() => {
      this.checkAllContactRotate();
    }, 30 * 1000);
  },
  stopBackgroundRotate() {
    if (this.globalRotateTimer) {
      clearInterval(this.globalRotateTimer);
      this.globalRotateTimer = null;
    }
  },
  checkAllContactRotate() {
    const contactList = Store.get("contactList", []);
    const nowTs = Date.now();
    contactList.forEach(contact => {
      if (!contact) return;
      if (contact.taAvatarRandom?.enable && contact.taAvatarPool?.length > 0) {
        const cfg = contact.taAvatarRandom;
        const gapMinMs = cfg.minHour * 3600 * 1000;
        const gapMaxMs = cfg.maxHour * 3600 * 1000;
        const diff = nowTs - (cfg.lastTriggerTs || 0);
        if (diff >= gapMinMs) {
          const randWait = Math.floor(Math.random() * (gapMaxMs - gapMinMs) + gapMinMs);
          if (diff >= randWait) {
            const randImg = contact.taAvatarPool[Math.floor(Math.random() * contact.taAvatarPool.length)];
            contact.taAvatarRandom.lastTriggerTs = nowTs;
            Store.set("contactList", contactList);
            const fakeApply = {
              targetType: "taAvatar",
              newVal: randImg,
              desc: `TA发起更换自己头像`,
              from: "ta"
            };
            if (this.maskDom) {
              this.openApplyCountdownModal(fakeApply);
            }
          }
        }
      }
      if (contact.taNickRandom?.enable && contact.taNickPool?.length > 0) {
        const cfg = contact.taNickRandom;
        const gapMinMs = cfg.minHour * 3600 * 1000;
        const gapMaxMs = cfg.maxHour * 3600 * 1000;
        const diff = nowTs - (cfg.lastTriggerTs || 0);
        if (diff >= gapMinMs) {
          const randWait = Math.floor(Math.random() * (gapMaxMs - gapMinMs) + gapMinMs);
          if (diff >= randWait) {
            const randNick = contact.taNickPool[Math.floor(Math.random() * contact.taNickPool.length)];
            contact.taNickRandom.lastTriggerTs = nowTs;
            Store.set("contactList", contactList);
            const fakeApply = {
              targetType: "taNick",
              newVal: randNick,
              desc: `TA发起变更自己昵称为：${randNick}`,
              from: "ta"
            };
            if (this.maskDom) {
              this.openApplyCountdownModal(fakeApply);
            }
          }
        }
      }
      if (contact.myAvatarRandom?.enable && contact.myAvatarPool?.length > 0) {
        const cfg = contact.myAvatarRandom;
        const gapMinMs = cfg.minHour * 3600 * 1000;
        const gapMaxMs = cfg.maxHour * 3600 * 1000;
        const diff = nowTs - (cfg.lastTriggerTs || 0);
        if (diff >= gapMinMs) {
          const randWait = Math.floor(Math.random() * (gapMaxMs - gapMinMs) + gapMinMs);
          if (diff >= randWait) {
            const randImg = contact.myAvatarPool[Math.floor(Math.random() * contact.myAvatarPool.length)];
            contact.myAvatarRandom.lastTriggerTs = nowTs;
            Store.set("contactList", contactList);
            const fakeApply = {
              targetType: "myAvatar",
              newVal: randImg,
              desc: `${contact.name}邀请你换上这个头像`,
              from: "ta"
            };
            if (this.maskDom) {
              this.openApplyCountdownModal(fakeApply);
            }
          }
        }
      }
      if (contact.myNickRandom?.enable && contact.myNickPool?.length > 0) {
        const cfg = contact.myNickRandom;
        const gapMinMs = cfg.minHour * 3600 * 1000;
        const gapMaxMs = cfg.maxHour * 3600 * 1000;
        const diff = nowTs - (cfg.lastTriggerTs || 0);
        if (diff >= gapMinMs) {
          const randWait = Math.floor(Math.random() * (gapMaxMs - gapMinMs) + gapMinMs);
          if (diff >= randWait) {
            const randNick = contact.myNickPool[Math.floor(Math.random() * contact.myNickPool.length)];
            contact.myNickRandom.lastTriggerTs = nowTs;
            Store.set("contactList", contactList);
            const fakeApply = {
              targetType: "myNick",
              newVal: randNick,
              desc: `${contact.name}向你发起变更你的昵称为：${randNick}`,
              from: "ta"
            };
            if (this.maskDom) {
              this.openApplyCountdownModal(fakeApply);
            }
          }
        }
      }
    });
  },
    open(parentDom, cid, closeCb) {
    this.contactId = cid;
    this.callbackClose = closeCb;
    this.chatModuleRef = window.ChatModule;
    this._clickThrottle = false;
    // 优先读取 ThemeManager 当前生效主色调，其次读取存储，兜底默认黑色
    const theme = Store.get("app-theme", {});
    if(window.ThemeManager?.currentTheme?.colorMain){
      this.primaryColor = window.ThemeManager.currentTheme.colorMain;
    }else{
      this.primaryColor = theme.colorMain || "#000000";
    }

    const list = Store.get("contactList", []);
    this.contactInfo = list.find(i => i.id === cid);
    if (!this.contactInfo) {
      Toast.show("找不到该联系人");
      return;
    }
    if (!this.contactInfo.taAvatarPool) this.contactInfo.taAvatarPool = [];
    if (!this.contactInfo.myAvatarPool) this.contactInfo.myAvatarPool = [];
    if (!this.contactInfo.taNickPool) this.contactInfo.taNickPool = [];
    if (!this.contactInfo.myNickPool) this.contactInfo.myNickPool = [];
    if (!this.contactInfo.pendingApplyList) this.contactInfo.pendingApplyList = [];
    if (!this.contactInfo.taAvatarRandom) this.contactInfo.taAvatarRandom = { enable: false, minHour: 2, maxHour: 6, lastTriggerTs: 0 };
    if (!this.contactInfo.taNickRandom) this.contactInfo.taNickRandom = { enable: false, minHour: 2, maxHour: 6, lastTriggerTs: 0 };
    if (!this.contactInfo.myAvatarRandom) this.contactInfo.myAvatarRandom = { enable: false, minHour: 2, maxHour: 6, lastTriggerTs: 0 };
    if (!this.contactInfo.myNickRandom) this.contactInfo.myNickRandom = { enable: false, minHour: 2, maxHour: 6, lastTriggerTs: 0 };
    if (!this.contactInfo.taApplyIntervalHours) this.contactInfo.taApplyIntervalHours = 4;
    this.mainTab = "avatar";
    this.subTab = "ta";
    this.maskDom = document.createElement("div");
    this.maskDom.style.position = "absolute";
    this.maskDom.style.inset = "0";
    this.maskDom.style.background = "rgba(0,0,0,0.45)";
    this.maskDom.style.zIndex = "10000";
    this.maskDom.style.display = "flex";
    this.maskDom.style.alignItems = "center";
    this.maskDom.style.justifyContent = "center";
    parentDom.appendChild(this.maskDom);

    // =========老base64头像迁移逻辑=========
    const migrateAvatarPool = async (arr) => {
      for(let i=0;i<arr.length;i++){
          const val = arr[i];
          if(typeof val === "string" && val.startsWith("data:image/")){
              const blob = dataUrlToBlob(val);
              const mid = await saveMediaBlob(blob);
              arr[i] = mid;
          }
      }
    };
    (async ()=>{
        await migrateAvatarPool(this.contactInfo.taAvatarPool||[]);
        await migrateAvatarPool(this.contactInfo.myAvatarPool||[]);
        await this.saveContact();
        this.render();
    })();

    this.render();
  },
  close() {
    if (this.maskDom) this.maskDom.remove();
    if (typeof this.callbackClose === "function") this.callbackClose();
  },
  /**
   * 改为异步，等待IDB写入完成
   */
  async saveContact() {
    const list = Store.get("contactList", []);
    const idx = list.findIndex(x => x.id === this.contactId);
    if (idx === -1) return;
    list[idx] = this.contactInfo;
    await Store.setAsync("contactList", list);
    EventBus.emit("contactInfoChange", this.contactId);
  },
   openApplyCountdownModal(applyObj) {
    const mask = document.createElement("div");
    mask.style.position = "fixed";
    mask.style.inset = "0";
    mask.style.background = "rgba(0,0,0,0.4)";
    mask.style.zIndex = "10001";
    mask.style.display = "flex";
    mask.style.alignItems = "center";
    mask.style.justifyContent = "center";
    const modal = document.createElement("div");
    modal.style.width = "85%";
    modal.style.maxWidth = "340px";
    modal.style.background = "#fff";
    modal.style.borderRadius = "14px";
    modal.style.padding = "20px";
    let count = 5;
    const isMeSend = applyObj.from === "me";

    // =========区分头像 / 昵称申请=========
    const isNickApply = ["taNick","myNick"].includes(applyObj.targetType);
    let titleText, descText;
    if(isNickApply){
      titleText = isMeSend ? "我的换昵称邀请" : "TA的换昵称邀请";
      descText = applyObj.desc || "";
        }else{
      titleText = isMeSend ? "我的换头像邀请" : `${this.contactInfo.name}的换头像邀请`;
      if(isMeSend){
        descText = "你邀请TA更换头像";
      }else{
        if(applyObj.targetType === "taAvatar"){
          descText = `${this.contactInfo.name}申请更换自己的头像`;
        }else if(applyObj.targetType === "myAvatar"){
          descText = `${this.contactInfo.name}邀请你换上这个头像`;
        }
      }
    }
    // 昵称申请不渲染图片DOM
    let previewHtml = "";
    if(!isNickApply){
      previewHtml = `<div style="margin:10px 0;text-align:center"><img id="preview-img" style="width:80px;height:80px;border-radius:8px;object-fit:cover"></div>`;
    }

    modal.innerHTML = `
      <div style="font-weight:bold;font-size:16px;margin-bottom:12px">${titleText}</div>
      <div style="font-size:14px;color:#444;margin-bottom:12px">${descText}</div>
      ${previewHtml}
      <div id="count-text" style="font-size:13px;color:#777;margin-bottom:16px">等待判断，剩余 ${count} 秒</div>
      ${!isMeSend ? `
      <div style="display:flex;gap:10px;margin-top:10px">
        <button id="apply-reject" style="flex:1;padding:9px;border:1px solid #ccc;background:#fff;border-radius:8px">拒绝</button>
        <button id="apply-accept" style="flex:1;padding:9px;background:${this.primaryColor};color:#fff;border:none;border-radius:8px">同意</button>
      </div>
      ` : ""}
    `;
    mask.appendChild(modal);
    document.body.appendChild(mask);

    // 只有头像申请才执行图片加载逻辑；昵称申请直接跳过
    let previewImg = modal.querySelector("#preview-img");
    if(previewImg){
      (async ()=>{
          const blob = await getMediaBlob(applyObj.newVal);
          if(blob){
              const objUrl = blobToObjectUrl(blob);
              previewImg.src = objUrl;
              previewImg.dataset.objUrl = objUrl;
          }
      })();
    }

    const countText = modal.querySelector("#count-text");
    let timer = setInterval(() => {
      count--;
      countText.textContent = `等待判断，剩余 ${count} 秒`;
      if (count <= 0) {
        clearInterval(timer);
        const autoResult = Math.random() > 0.5 ? "accept" : "reject";
        countText.textContent = autoResult === "accept" ? "自动判定：已同意申请" : "自动判定：拒绝申请";
        this.doApplyResult(applyObj, autoResult);
        setTimeout(() => {
            const previewImg = modal.querySelector("#preview-img");
            if(previewImg?.dataset?.objUrl) URL.revokeObjectURL(previewImg.dataset.objUrl);
            mask.remove();
        }, 1200);
      }
    }, 1000);
    const clean = () => {
      clearInterval(timer);
      const previewImg = modal.querySelector("#preview-img");
      if(previewImg?.dataset?.objUrl) URL.revokeObjectURL(previewImg.dataset.objUrl);
      mask.remove();
    };
    if (!isMeSend) {
      modal.querySelector("#apply-accept").onclick = () => {
        clean();
        this.doApplyResult(applyObj, "accept");
      };
      modal.querySelector("#apply-reject").onclick = () => {
        clean();
        this.doApplyResult(applyObj, "reject");
      };
    }
    mask.onclick = (e) => { if (e.target === mask) clean(); };
  },
  async doApplyResult(applyObj, action) {
    const list = Store.get("contactList", []);
    const idx = list.findIndex(x => x.id === this.contactId);
    if (idx === -1) return;
    const contact = list[idx];
    const taNick = contact?.name || "TA";
    let logText = "";
    if (action === "accept") {
      switch (applyObj.targetType) {
        case "taAvatar":
          contact.avatar = applyObj.newVal;
          logText = applyObj.from === "ta" ? `TA更换了自己的头像` : `TA同意了我的换头像邀请`;
          break;
        case "taNick":
          contact.name = applyObj.newVal;
          logText = applyObj.from === "ta" ? `TA更换了自己的昵称为：${applyObj.newVal}` : `TA同意了我的换昵称邀请，昵称换成了「${applyObj.newVal}」`;
          break;
        case "myAvatar":
          contact.myAvatar = applyObj.newVal;
          logText = applyObj.from === "ta" ? `我同意了TA的换头像邀请` : `我更换了自己的头像`;
          break;
        case "myNick":
          contact.myNick = applyObj.newVal;
          logText = applyObj.from === "ta" ? `我同意了TA的换昵称邀请，我的昵称换成了「${applyObj.newVal}」` : `我更换了自己的昵称为：${applyObj.newVal}`;
          break;
      }
    } else {
      switch (applyObj.targetType) {
        case "taAvatar":
          logText = applyObj.from === "ta" ? `TA取消了换头像申请` : `TA拒绝了我的换头像邀请`;
          break;
        case "taNick":
          logText = applyObj.from === "ta" ? `TA取消了换昵称申请` : `TA拒绝了我的换昵称邀请，昵称保持不变`;
          break;
        case "myAvatar":
          logText = applyObj.from === "ta" ? `我拒绝了TA的换头像邀请` : `我取消了换头像申请`;
          break;
        case "myNick":
          logText = applyObj.from === "ta" ? `我拒绝了TA的换昵称申请，我的昵称保持不变` : `我取消了换昵称申请`;
          break;
      }
    }
    if (this.chatModuleRef?.pushSystemNotice) {
      if (applyObj.targetType === "taAvatar" || applyObj.targetType === "myAvatar") {
        this.chatModuleRef.pushSystemNotice(logText, applyObj.newVal);
      } else {
        this.chatModuleRef.pushSystemNotice(logText);
      }
    }
    await this.saveContact();
    Toast.show(action === "accept" ? "已同意" : "已拒绝");
    this.render();
  },
  render() {
    if (!this.maskDom) return;
    this.maskDom.innerHTML = "";
    const panel = document.createElement("div");
    panel.style.width = "90%";
    panel.style.maxWidth = "420px";
    panel.style.maxHeight = "82vh";
    panel.style.background = "#fff";
    panel.style.borderRadius = "16px";
    panel.style.overflow = "auto";
    panel.style.scrollbarWidth = "none";
    panel.style.msOverflowStyle = "none";
    panel.id = "modal-panel";
    const panelScrollStyle = document.createElement("style");
    panelScrollStyle.textContent = `#modal-panel::-webkit-scrollbar{display:none}
      input[type="number"]::-webkit-inner-spin-button,
      input[type="number"]::-webkit-outer-spin-button {
        -webkit-appearance: none;
        margin: 0;
      }
      input[type="number"] {
        -moz-appearance: textfield;
      }
    `;
    document.head.appendChild(panelScrollStyle);
    const head = document.createElement("div");
    head.style.padding = "14px 16px";
    head.style.display = "flex";
    head.style.justifyContent = "space-between";
    head.style.alignItems = "center";
    head.style.borderBottom = "1px solid #eee";
    head.innerHTML = `<span style="font-weight:bold;font-size:16px">头像昵称互动</span><button id="modal-an-close" style="border:none;background:none;font-size:20px">×</button>`;
    panel.appendChild(head);
    const mainTabWrap = document.createElement("div");
    mainTabWrap.style.display = "flex";
    mainTabWrap.style.borderBottom = "1px solid #eee";
    mainTabWrap.style.margin = "0 16px";
    ["avatar", "nick"].forEach(t => {
      const tabBtn = document.createElement("div");
      tabBtn.innerText = t === "avatar" ? "头像" : "昵称";
      tabBtn.style.flex = "1";
      tabBtn.style.textAlign = "center";
      tabBtn.style.padding = "11px 0";
      tabBtn.style.cursor = "pointer";
      tabBtn.style.fontSize = "14px";
      if (this.mainTab === t) {
        tabBtn.style.fontWeight = "bold";
        const botLine = document.createElement("div");
        botLine.style.position = "absolute";
        botLine.style.bottom = "0";
        botLine.style.left = "0";
        botLine.style.width = "100%";
        botLine.style.height = "2px";
        botLine.style.background = "#222";
        tabBtn.appendChild(botLine);
      }
      tabBtn.onclick = () => {
        this.mainTab = t;
        this.subTab = "ta";
        this.render();
      };
      mainTabWrap.appendChild(tabBtn);
    })
    panel.appendChild(mainTabWrap);
    const subTabWrap = document.createElement("div");
    subTabWrap.style.display = "flex";
    subTabWrap.style.margin = "12px 16px";
    subTabWrap.style.borderRadius = "8px";
    subTabWrap.style.overflow = "hidden";
    const subItems = this.mainTab === "avatar"
      ? [{ k: "ta", label: `TA头像池(${this.contactInfo.taAvatarPool.length})` }, { k: "mine", label: `我的头像池(${this.contactInfo.myAvatarPool.length})` }]
      : [{ k: "ta", label: `TA昵称池(${this.contactInfo.taNickPool.length})` }, { k: "mine", label: `我的昵称池(${this.contactInfo.myNickPool.length})` }];
    subItems.forEach(s => {
      const btn = document.createElement("div");
      btn.innerText = s.label;
      btn.style.flex = "1";
      btn.style.textAlign = "center";
      btn.style.padding = "9px 0";
      btn.style.cursor = "pointer";
      btn.style.fontSize = "13px";
      if (this.subTab === s.k) {
        btn.style.background = this.primaryColor;
        btn.style.color = "#fff";
      } else {
        btn.style.background = "#f3f3f3";
      }
      btn.onclick = () => {
        this.subTab = s.k;
        this.render();
      };
      subTabWrap.appendChild(btn);
    })
    panel.appendChild(subTabWrap);
    const contentWrap = document.createElement("div");
    contentWrap.style.padding = "0 16px 18px 16px";
    const randBox = document.createElement("div");
    randBox.style.marginBottom = "14px";
    randBox.style.borderBottom = "1px solid #eee";
    randBox.innerHTML = `<div style="font-weight:bold;font-size:14px;margin-bottom:8px">随机轮换设置（最小‑最大小时区间随机触发）</div>`;
    const switchCss = document.createElement("style");
    switchCss.textContent = `
    .switch input{display:none}
    .switch span{width:40px;height:20px;background:#ccc;border-radius:20px;display:block;position:relative}
    .switch span:after{content:"";width:16px;height:16px;background:#fff;border-radius:50%;position:absolute;top:2px;left:2px;transition:0.2s}
    .switch input:checked+span{background:${this.primaryColor}}
    .switch input:checked+span:after{left:22px}
    `;
    randBox.appendChild(switchCss);
    if (this.mainTab === "avatar") {
      const key = this.subTab === "ta" ? "taAvatarRandom" : "myAvatarRandom";
      const cfg = this.contactInfo[key];
      const rowDiv = document.createElement("div");
      rowDiv.style.display = "flex";
      rowDiv.style.justifyContent = "space-between";
      rowDiv.style.alignItems = "center";
      rowDiv.style.padding = "8px 0";
      rowDiv.innerHTML = `<span style="font-size:13px">${this.subTab === "ta" ? "TA头像随机轮换" : "我的头像随机轮换"}</span><label class="switch"><input type="checkbox" ${cfg.enable ? "checked" : ""}><span></span></label>`;
      const ck = rowDiv.querySelector("input");
      ck.onchange = async () => {
        this.contactInfo[key].enable = ck.checked;
        await this.saveContact();
        Toast.show("已保存轮换设置");
        this.render();
      };
      randBox.appendChild(rowDiv);
      const hourRow = document.createElement("div");
      hourRow.style.display = "flex";
      hourRow.style.alignItems = "center";
      hourRow.style.justifyContent = "space-between";
      hourRow.style.padding = "6px 0 8px 0";
      const minVal = Number(cfg.minHour ?? 2);
      hourRow.innerHTML = `
        <span style="font-size:13px">最小小时</span>
        <input id="rand-min" type="number" min="1" value="${minVal}" style="width:70px;padding:6px;border:1px solid #ddd;border-radius:6px;text-align:center;outline:none">
      `;
      randBox.appendChild(hourRow);
      const hourRow2 = document.createElement("div");
      hourRow2.style.display = "flex";
      hourRow2.style.alignItems = "center";
      hourRow2.style.justifyContent = "space-between";
      hourRow2.style.padding = "6px 0 8px 0";
      const maxVal = Number(cfg.maxHour ?? 6);
      hourRow2.innerHTML = `
        <span style="font-size:13px">最大小时</span>
        <input id="rand-max" type="number" min="1" value="${maxVal}" style="width:70px;padding:6px;border:1px solid #ddd;border-radius:6px;text-align:center;outline:none">
      `;
      randBox.appendChild(hourRow2);
    } else {
      const key = this.subTab === "ta" ? "taNickRandom" : "myNickRandom";
      const cfg = this.contactInfo[key];
      const rowDiv = document.createElement("div");
      rowDiv.style.display = "flex";
      rowDiv.style.justifyContent = "space-between";
      rowDiv.style.alignItems = "center";
      rowDiv.style.padding = "8px 0";
      rowDiv.innerHTML = `<span style="font-size:13px">${this.subTab === "ta" ? "TA昵称随机轮换" : "我的昵称随机轮换"}</span><label class="switch"><input type="checkbox" ${cfg.enable ? "checked" : ""}><span></span></label>`;
      const ck = rowDiv.querySelector("input");
      ck.onchange = async () => {
        this.contactInfo[key].enable = ck.checked;
        await this.saveContact();
        Toast.show("已保存轮换设置");
        this.render();
      };
      randBox.appendChild(rowDiv);
      const hourRow = document.createElement("div");
      hourRow.style.display = "flex";
      hourRow.style.alignItems = "center";
      hourRow.style.justifyContent = "space-between";
      hourRow.style.padding = "6px 0 8px 0";
      const minVal = Number(cfg.minHour ?? 2);
      hourRow.innerHTML = `
        <span style="font-size:13px">最小小时</span>
        <input id="rand-min" type="number" min="1" value="${minVal}" style="width:70px;padding:6px;border:1px solid #ddd;border-radius:6px;text-align:center;outline:none">
      `;
      randBox.appendChild(hourRow);
      const hourRow2 = document.createElement("div");
      hourRow2.style.display = "flex";
      hourRow2.style.alignItems = "center";
      hourRow2.style.justifyContent = "space-between";
      hourRow2.style.padding = "6px 0 8px 0";
      const maxVal = Number(cfg.maxHour ?? 6);
      hourRow2.innerHTML = `
        <span style="font-size:13px">最大小时</span>
        <input id="rand-max" type="number" min="1" value="${maxVal}" style="width:70px;padding:6px;border:1px solid #ddd;border-radius:6px;text-align:center;outline:none">
      `;
      randBox.appendChild(hourRow2);
    }
    contentWrap.appendChild(randBox);
    const inMin = randBox.querySelector("#rand-min");
    const inMax = randBox.querySelector("#rand-max");
    if (inMin && inMax) {
      const key = this.mainTab === "avatar" ? (this.subTab === "ta" ? "taAvatarRandom" : "myAvatarRandom") : (this.subTab === "ta" ? "taNickRandom" : "myNickRandom");
      let lastSavedMin = Number(this.contactInfo[key].minHour ?? 2);
      let lastSavedMax = Number(this.contactInfo[key].maxHour ?? 6);
      const saveRange = async () => {
        const v1 = parseInt(inMin.value, 10);
        const v2 = parseInt(inMax.value, 10);
        if (!Number.isNaN(v1) && !Number.isNaN(v2) && v1 >= 1 && v2 >= v1) {
          if (v1 === lastSavedMin && v2 === lastSavedMax) return;
          lastSavedMin = v1;
          lastSavedMax = v2;
          this.contactInfo[key].minHour = v1;
          this.contactInfo[key].maxHour = v2;
          await this.saveContact();
          Toast.show("区间已保存");
        } else {
          Toast.show("最大必须大于等于最小，且最小不能小于1");
          inMin.value = lastSavedMin;
          inMax.value = lastSavedMax;
        }
      };
      inMin.onchange = saveRange;
      inMin.onblur = saveRange;
      inMax.onchange = saveRange;
      inMax.onblur = saveRange;
    }
    let poolArr, poolKey, targetType;
    if (this.mainTab === "avatar") {
      if (this.subTab === "ta") { poolArr = this.contactInfo.taAvatarPool; poolKey = "taAvatarPool"; targetType = "taAvatar"; }
      else { poolArr = this.contactInfo.myAvatarPool; poolKey = "myAvatarPool"; targetType = "myAvatar"; }
    } else {
      if (this.subTab === "ta") { poolArr = this.contactInfo.taNickPool; poolKey = "taNickPool"; targetType = "taNick"; }
      else { poolArr = this.contactInfo.myNickPool; poolKey = "myNickPool"; targetType = "myNick"; }
    }
    const poolArea = document.createElement("div");
    if (this.mainTab === "avatar") {
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.multiple = true;
      fileInput.style.display = "none";
      const btnRow = document.createElement("div");
      btnRow.style.display = "flex";
      btnRow.style.gap = "8px";
      btnRow.style.marginBottom = "12px";
      const batchBtn = document.createElement("button");
      batchBtn.innerText = "批量添加头像";
      batchBtn.style.flex = "1";
      batchBtn.style.padding = "9px";
      batchBtn.style.border = "1px solid #ddd";
      batchBtn.style.borderRadius = "8px";
      batchBtn.style.background = "#f7f7f7";
      batchBtn.onclick = () => fileInput.click();
      const clearBtn = document.createElement("button");
      clearBtn.innerText = "清空池子";
      clearBtn.style.flex = "1";
      clearBtn.style.padding = "9px";
      clearBtn.style.border = "1px solid #ddd";
      clearBtn.style.borderRadius = "8px";
      clearBtn.style.background = "#f7f7f7";
      clearBtn.onclick = async () => {
        if (confirm("确定清空当前池子全部内容？")) {
            // 删除所有媒体
            for(const mid of this.contactInfo[poolKey]){
                await removeMedia(mid);
            }
          this.contactInfo[poolKey] = [];
          await this.saveContact();
          Toast.show("已清空");
          this.render();
        }
      };
      btnRow.appendChild(batchBtn);
      btnRow.appendChild(clearBtn);
      poolArea.appendChild(fileInput);
      poolArea.appendChild(btnRow);
      // 批量上传使用压缩函数
      fileInput.onchange = async (ev) => {
        const files = Array.from(ev.target.files);
        for (const f of files) {
          const mediaId = await compressImage(f, 180);
          if (!this.contactInfo[poolKey].includes(mediaId)) {
            this.contactInfo[poolKey].push(mediaId);
          }
        }
        await this.saveContact();
        await new Promise(r => setTimeout(r, 550));
        Toast.show(`添加${files.length}张图片`);
        this.render();
      };
      const gridWrap = document.createElement("div");
      gridWrap.style.display = "grid";
      gridWrap.style.gridTemplateColumns = "repeat(4,1fr)";
      gridWrap.style.gap = "10px";
      poolArr.forEach((src, idx) => {
        const itemDiv = document.createElement("div");
        itemDiv.style.position = "relative";
        itemDiv.style.aspectRatio = "1/1";
        itemDiv.style.borderRadius = "8px";
        itemDiv.style.overflow = "hidden";
        itemDiv.style.border = "1px solid #ddd";

        const img = document.createElement("img");
        img.style.width="100%";
        img.style.height="100%";
        img.style.objectFit="cover";
        (async ()=>{
            const blob = await getMediaBlob(src);
            if(blob){
                const objUrl = blobToObjectUrl(blob);
                img.src = objUrl;
                img.dataset.objUrl = objUrl;
            }else{
                img.alt="图片加载失败";
            }
        })();

        const delBtn = document.createElement("button");
        delBtn.dataset.delIdx = String(idx);
        delBtn.style.position="absolute";
        delBtn.style.top="2px";
        delBtn.style.right="2px";
        delBtn.style.width="18px";
        delBtn.style.height="18px";
        delBtn.style.background="rgba(0,0,0.6)";
        delBtn.style.color="#fff";
        delBtn.style.border="none";
        delBtn.style.borderRadius="50%";
        delBtn.style.fontSize="10px";
        delBtn.textContent="×";

        itemDiv.onclick = async (e) => {
          if (e.target.tagName === "BUTTON") return;
          if (this._clickThrottle) return;
          this._clickThrottle = true;
          setTimeout(() => { this._clickThrottle = false; }, 400);
          if (this.subTab === "mine") {
            this.contactInfo.myAvatar = src;
            const logText = `我更换了自己的头像`;
            if (this.chatModuleRef?.pushSystemNotice) this.chatModuleRef.pushSystemNotice(logText, src);
            await this.saveContact();
            await new Promise(r => setTimeout(r, 550));
            Toast.show("已更换我的头像");
            this.render();
          } else {
            const desc = `申请变更对方头像`;
            const applyObj = { targetType, newVal: src, desc, from: "me" };
            this.openApplyCountdownModal(applyObj);
          }
        };

        itemDiv.appendChild(img);
        itemDiv.appendChild(delBtn);
        gridWrap.appendChild(itemDiv);
      })
      poolArea.appendChild(gridWrap);
    } else {
      const inputRow = document.createElement("div");
      inputRow.style.display = "flex";
      inputRow.style.flexDirection = "column";
      inputRow.style.gap = "8px";
      inputRow.style.marginBottom = "12px";
      const nickInput = document.createElement("textarea");
      nickInput.rows = 3;
      nickInput.style.padding = "9px";
      nickInput.style.border = "1px solid #ddd";
      nickInput.style.borderRadius = "8px";
      nickInput.style.background = "#f7f7f7";
      nickInput.placeholder = "可粘贴多条，换行分隔不同昵称";
      const btnLine = document.createElement("div");
      btnLine.style.display = "flex";
      btnLine.style.gap = "8px";
      const addBtn = document.createElement("button");
      addBtn.innerText = "解析并批量添加";
      addBtn.style.padding = "9px 12px";
      addBtn.style.border = "none";
      addBtn.style.borderRadius = "8px";
      addBtn.style.background = this.primaryColor;
      addBtn.style.color = "#fff";
      addBtn.onclick = async () => {
        const raw = nickInput.value;
        const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(s => !!s);
        if (lines.length === 0) {
          Toast.show("没有有效昵称");
          return;
        }
        let addCount = 0;
        lines.forEach(v => {
          if (!this.contactInfo[poolKey].includes(v)) {
            this.contactInfo[poolKey].push(v);
            addCount++;
          }
        })
        await this.saveContact();
        await new Promise(r => setTimeout(r, 550));
        Toast.show(`成功新增${addCount}条昵称`);
        nickInput.value = "";
        this.render();
      };
      const clearBtn = document.createElement("button");
      clearBtn.innerText = "清空池子";
      clearBtn.style.padding = "9px 12px";
      clearBtn.style.border = "1px solid #ddd";
      clearBtn.style.borderRadius = "8px";
      clearBtn.style.background = "#f7f7f7";
      clearBtn.onclick = async () => {
        if (confirm("确定清空当前池子全部昵称？")) {
          this.contactInfo[poolKey] = [];
          await this.saveContact();
          await new Promise(r => setTimeout(r, 550));
          Toast.show("已清空");
          this.render();
        }
      };
      btnLine.appendChild(addBtn);
      btnLine.appendChild(clearBtn);
      inputRow.appendChild(nickInput);
      inputRow.appendChild(btnLine);
      poolArea.appendChild(inputRow);
      const listWrap = document.createElement("div");
      poolArr.forEach((text, idx) => {
        const row = document.createElement("div");
        row.style.display = "flex";
        row.style.justifyContent = "space-between";
        row.style.alignItems = "center";
        row.style.padding = "9px 0";
        row.style.borderBottom = "1px solid #f1f1f1";
        row.innerHTML = `
  <span style="font-size:13px">${text}</span>
  <div style="display:flex;gap:6px;margin-left:auto">
    <button data-apply-idx="${idx}" style="border:none;background:${this.primaryColor};color:#fff;border-radius:4px;padding:4px 7px;font-size:11px">发起申请</button>
    <button data-del-idx="${idx}" style="border:none;background:#f44336;color:#fff;border-radius:4px;padding:4px 7px;font-size:11px">删除</button>
  </div>
`;
        listWrap.appendChild(row);
      })
      poolArea.appendChild(listWrap);
    }
    contentWrap.appendChild(poolArea);
    panel.appendChild(contentWrap);
    this.maskDom.appendChild(panel);
    panel.querySelectorAll("[data-del-idx]").forEach(btn => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.delIdx);
        const mediaId = poolArr[idx];
        if(this.mainTab === "avatar"){
            await removeMedia(mediaId);
        }
        this.contactInfo[poolKey].splice(idx, 1);
        await this.saveContact();
        await new Promise(r => setTimeout(r, 550));
        Toast.show("已删除");
        this.render();
      };
    })
    panel.querySelectorAll("[data-apply-idx]").forEach(btn => {
      btn.onclick = async () => {
        const idx = Number(btn.dataset.applyIdx);
        const val = poolArr[idx];
        if (this.subTab === "mine") {
          if (this._clickThrottle) return;
          this._clickThrottle = true;
          setTimeout(() => { this._clickThrottle = false; }, 400);
          this.contactInfo.myNick = val;
          if (this.chatModuleRef?.pushSystemNotice) this.chatModuleRef.pushSystemNotice(`我更换了自己的昵称为：${val}`);
          await this.saveContact();
          await new Promise(r => setTimeout(r, 550));
          Toast.show("已更换我的昵称");
          this.render();
        } else {
          const desc = `申请变更对方昵称为：${val}`;
          const applyObj = { targetType, newVal: val, desc, from: "me" };
          this.openApplyCountdownModal(applyObj);
        }
      };
    });
    const closeBtn = panel.querySelector("#modal-an-close");
    if (closeBtn) {
      closeBtn.onclick = (e) => {
        e.stopPropagation();
        this.close();
      };
    }
  }
};
window.ModalAvatarNick = ModalAvatarNick;