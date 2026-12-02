import { Store } from './core/store.js';
import { Toast } from './core/toast.js';
import { EventBus } from './core/context.js';
import { ChatSettingSubModule } from './chat-setting.js';
import { ChatExtendPanel } from './chat-extend-panel.js';
const ChatModule = {
  rootEl: null,
  msgListEl: null,
  inputEl: null,
  activeContactId: null,
  activeContactInfo: null,
  messageList: [],
  isTyping: false,
  viewMode: "chat",
  primaryColor: "#7c68ee",
  bgColor: "#ffffff",
  init(containerSelector) {
    this.rootEl = document.querySelector(containerSelector);
    if (!this.rootEl) {
      console.error("聊天容器找不到", containerSelector);
      return;
    }
    const theme = Store.get("app-theme", {});
    this.primaryColor = theme.colorMain || "#7c68ee";
    this.bgColor = theme.colorBg || "#ffffff";
    this.render();
    document.addEventListener("contact:change", (ev) => {
      this.loadContactSession(ev.detail);
    });
    const initCid = Store.get("activeContactId");
    if (initCid) {
      this.loadContactSession(initCid);
    }
    EventBus.on("themeChange", (theme) => {
      this.primaryColor = theme.colorMain || "#7c68ee";
      this.bgColor = theme.colorBg || "#ffffff";
      if (this.viewMode === "chat") {
        this.renderChatLayout();
      }
    });
    EventBus.on("chatThemeChange", () => {
      this.renderMessages();
    });
    EventBus.on("contactInfoChange", (cid) => {
      if (cid === this.activeContactId) {
        const list = Store.get("contactList", []);
        this.activeContactInfo = list.find(item => item.id === cid);
        this.renderMessages();
      }
    });
    EventBus.on("chatLogClear", (cid) => {
      if (cid === this.activeContactId) {
        this.messageList = [];
        this.saveHistory();
        this.renderMessages();
      }
    });
    // init执行时挂载到全局
    window.ChatModule = this;
  },
  executeApply(apply, contactObj) {
    switch (apply.targetType) {
      case "taAvatar":
        contactObj.avatar = apply.newVal;
        break;
      case "taNick":
        contactObj.name = apply.newVal;
        break;
      case "myAvatar":
        contactObj.myAvatar = apply.newVal;
        break;
      case "myNick":
        contactObj.myNick = apply.newVal;
        break;
    }
  },
  pushSystemNotice(text, previewAvatar = null) {
    this.messageList.push({
      type: "notice",
      content: text,
      previewAvatar: previewAvatar,
      time: Date.now()
    });
    this.saveHistory();
    this.renderMessages();
  },
  pushNoticeMessage(text, from = "me") {
    this.pushSystemNotice(text);
  },
  loadContactSession(contactId) {
    const contactList = Store.get("contactList", []);
    const findItem = contactList.find(c => c.id === contactId);
    if (!findItem) {
      this.activeContactId = null;
      this.activeContactInfo = null;
      this.messageList = [];
      this.render();
      return;
    }
    this.activeContactId = contactId;
    this.activeContactInfo = findItem;
    if (!this.activeContactInfo.taAvatarPool) this.activeContactInfo.taAvatarPool = [];
    if (!this.activeContactInfo.myAvatarPool) this.activeContactInfo.myAvatarPool = [];
    if (!this.activeContactInfo.taNickPool) this.activeContactInfo.taNickPool = [];
    if (!this.activeContactInfo.myNickPool) this.activeContactInfo.myNickPool = [];
    if (!this.activeContactInfo.pendingApplyList) this.activeContactInfo.pendingApplyList = [];
    if (!this.activeContactInfo.taAvatarRandom) {
      this.activeContactInfo.taAvatarRandom = {
        enable: false,
        minHour: 2,
        maxHour: 6,
        lastTriggerTs: 0
      };
    }
    if (!this.activeContactInfo.taNickRandom) {
      this.activeContactInfo.taNickRandom = {
        enable: false,
        minHour: 2,
        maxHour: 6,
        lastTriggerTs: 0
      };
    }
    if (!this.activeContactInfo.myAvatarRandom) {
      this.activeContactInfo.myAvatarRandom = {
        enable: false,
        minHour: 2,
        maxHour: 6,
        lastTriggerTs: 0
      };
    }
    if (!this.activeContactInfo.myNickRandom) {
      this.activeContactInfo.myNickRandom = {
        enable: false,
        minHour: 2,
        maxHour: 6,
        lastTriggerTs: 0
      };
    }
    if (!this.activeContactInfo.taApplyIntervalHours) {
      this.activeContactInfo.taApplyIntervalHours = 4;
    }
    this.messageList = Store.get(`chat-contact-${contactId}`, []);
    this.render();
    Toast.show(`进入对话：${findItem.name}`);
  },
  render() {
    if (this.viewMode === "setting") {
      ChatSettingSubModule.open(this.rootEl, this.activeContactId, () => {
        this.viewMode = "chat";
        this.render();
      });
      return;
    }
    this.renderChatLayout();
  },
  renderChatLayout() {
    if (!this.rootEl) return;
    this.rootEl.innerHTML = "";
    const wrap = document.createElement('div');
    wrap.style.height = "100%";
    wrap.style.display = "flex";
    wrap.style.flexDirection = "column";
    wrap.style.background = this.bgColor;
    wrap.style.position = "relative";
    wrap.style.overflow = "hidden";
    const chatHeader = document.createElement("div");
    chatHeader.style.padding = "10px 12px";
    chatHeader.style.display = "flex";
    chatHeader.style.justifyContent = "space-between";
    chatHeader.style.alignItems = "center";
    chatHeader.style.borderBottom = "1px solid #e5e5e5";
    chatHeader.style.background = this.bgColor;
    chatHeader.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px">
        <button id="chat-back-btn" style="width:32px;height:32px;border-radius:50%;border:1px solid #ddd;background:${this.bgColor};">←</button>
        <img id="chat-header-avatar" src="" style="width:36px;height:36px;object-fit:cover;background:#eee">
        <div id="chat-title" style="font-weight:bold;color:var(--color-text)">未选择联系人</div>
      </div>
      <button id="chat-more-btn" style="width:32px;height:32px;border-radius:50%;border:1px solid #ddd;background:${this.bgColor};font-size:18px">⋯</button>
    `;
    wrap.appendChild(chatHeader);
    this.msgListEl = document.createElement('div');
    this.msgListEl.style.flex = "1";
    this.msgListEl.style.overflowY = "auto";
    this.msgListEl.style.scrollbarWidth = "none";
    this.msgListEl.style.msOverflowStyle = "none";
    this.msgListEl.style.padding = "12px";
    this.msgListEl.style.boxSizing = "border-box";
    this.msgListEl.id = "msg-list";
    const styleHideScroll = document.createElement("style");
    styleHideScroll.textContent = `#msg-list::-webkit-scrollbar{display:none}`;
    document.head.appendChild(styleHideScroll);
    const inputWrap = document.createElement('div');
    inputWrap.style.padding = "10px 12px";
    inputWrap.style.borderTop = "1px solid #e5e5e5";
    inputWrap.style.display = "flex";
    inputWrap.style.gap = "8px";
    inputWrap.style.background = this.bgColor;
    const extendBtn = document.createElement("button");
    extendBtn.id = "chat-extend-btn";
    extendBtn.innerText = "···";
    extendBtn.style.border = "none";
    extendBtn.style.background = "transparent";
    extendBtn.style.fontSize = "20px";
    extendBtn.style.cursor = "pointer";
    extendBtn.style.padding = "0 4px";

    // ============【新增表情包弹窗按钮】============
    const stickerBtn = document.createElement("button");
    stickerBtn.id = "chat‑sticker‑btn";
    stickerBtn.innerText = "😀";
    stickerBtn.style.border = "none";
    stickerBtn.style.background = "transparent";
    stickerBtn.style.fontSize = "20px";
    stickerBtn.style.cursor = "pointer";
    stickerBtn.style.padding = "0 4px";
    stickerBtn.onclick = ()=>{
        if (!this.activeContactId) {
            Toast.show("请先选中联系人");
            return;
        }
        this.openStickerPopup();
    };

    this.inputEl = document.createElement('input');
    this.inputEl.style.flex = "1";
    this.inputEl.style.padding = "10px 12px";
    this.inputEl.style.border = "1px solid #ddd";
    this.inputEl.style.borderRadius = "999px";
    this.inputEl.style.background = "#f6f6f6";
    this.inputEl.style.outline = "none";
    this.inputEl.placeholder = "说点什么...";
    const sendBtn = document.createElement('button');
    sendBtn.innerText = "发送";
    sendBtn.style.padding = "10px 16px";
    sendBtn.style.border = "none";
    sendBtn.style.borderRadius = "999px";
    sendBtn.style.background = this.primaryColor;
    sendBtn.style.color = "#fff";
    sendBtn.onclick = () => this.sendMessage();
    this.inputEl.onkeydown = (e) => {
      if (e.key === "Enter") this.sendMessage();
    };
    inputWrap.appendChild(extendBtn);
    inputWrap.appendChild(stickerBtn);
    inputWrap.appendChild(this.inputEl);
    inputWrap.appendChild(sendBtn);
    wrap.appendChild(this.msgListEl);
    wrap.appendChild(inputWrap);
    this.rootEl.appendChild(wrap);
    document.getElementById("chat-more-btn").onclick = () => {
      if (!this.activeContactId) {
        Toast.show("请先选中联系人");
        return;
      }
      this.viewMode = "setting";
      this.render();
    };
    document.getElementById("chat-back-btn").onclick = () => {
      if (window.TabManager) {
        window.TabManager.switchTab("setting");
      }
      Toast.show("返回联系人列表");
    };
    document.getElementById("chat-extend-btn").onclick = () => {
      if (!this.activeContactId) {
        Toast.show("请先选中联系人");
        return;
      }
      ChatExtendPanel.open(this.rootEl, this.activeContactId, () => { });
    };
    this.renderMessages();
  },
  updateContact(patch) {
    const list = Store.get("contactList", []);
    const idx = list.findIndex(x => x.id === this.activeContactId);
    if (idx === -1) return;
    list[idx] = { ...list[idx], ...patch };
    Store.set("contactList", list);
    this.activeContactInfo = list[idx];
    this.renderMessages();
    Toast.show("已更新");
  },
    renderMessages() {
    const titleDom = document.getElementById("chat-title");
    const avatarDom = document.getElementById("chat-header-avatar");
    if (titleDom && avatarDom) {
      if (this.activeContactInfo) {
        titleDom.innerText = this.activeContactInfo.name;
        avatarDom.src = this.activeContactInfo.avatar || "";
      } else {
        titleDom.innerText = "未选择联系人";
        avatarDom.src = "";
      }
    }
    if (!this.msgListEl) return;
    this.msgListEl.innerHTML = "";
    let chatTheme = Store.get("chatTheme", { avatarShape: "circle", timePos: "avatarBottom" });
    const allowTimePos = ["avatarBottom", "bubbleOuter", "hide"];
    if (!allowTimePos.includes(chatTheme.timePos)) {
      chatTheme.timePos = "avatarBottom";
      Store.set("chatTheme", chatTheme);
    }
    const avatarRadius = chatTheme.avatarShape === "circle" ? "50%" : "8px";
    const timePos = chatTheme.timePos;
    const headerAvatar = document.getElementById("chat-header-avatar");
    if (headerAvatar) headerAvatar.style.borderRadius = avatarRadius;
    if (!this.activeContactId) {
      this.msgListEl.innerHTML = `<div style="text-align:center;margin-top:40px;color:var(--color-text-2)">请前往设置选择一个梦角联系人开始对话</div>`;
      return;
    }
    if (this.messageList.length === 0) {
      this.msgListEl.innerHTML = `<div style="text-align:center;margin-top:40px;color:var(--color-text-2)">暂无消息，发送第一条消息吧</div>`;
      return;
    }
    const myCurrentAvatar = this.activeContactInfo?.myAvatar || "";
    this.messageList.forEach(msg => {
      if (msg.type === "notice") {
        const noticeEl = document.createElement("div");
        noticeEl.style.margin = "10px auto";
        noticeEl.style.padding = "8px 16px";
        noticeEl.style.background = "rgba(255, 255, 255, 0.24)";
        noticeEl.style.backdropFilter = "blur(8px)";
        noticeEl.style.webkitBackdropFilter = "blur(8px)";
        noticeEl.style.borderRadius = "12px";
        noticeEl.style.textAlign = "center";
        noticeEl.style.fontSize = "13px";
        noticeEl.style.color = "var(--color-text)";
        noticeEl.style.maxWidth = "85%";
        noticeEl.style.wordBreak = "break-all";
        noticeEl.style.border = "1px solid rgba(255,255,255,0.35)";
        let innerHtml = `<div>${msg.content}</div>`;
        if (msg.previewAvatar) {
          innerHtml += `<div style="margin-top:8px;"><img src="${msg.previewAvatar}" style="width:56px;height:56px;border-radius:999px;object-fit:cover;"></div>`;
        }
        noticeEl.innerHTML = innerHtml;
        this.msgListEl.appendChild(noticeEl);
        return;
      }

      // =========【新增：媒体消息：表情包、图片、语音】=========
      if(msg.mediaType){
        const d = new Date(msg.time);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const timeStr = `${hh}:${mm}`;
        const msgItem = document.createElement("div");
        msgItem.style.marginBottom = "14px";
        msgItem.style.display = "flex";
        msgItem.style.alignItems = "flex-start";

        let bubbleInner = "";
        if(msg.mediaType === "sticker" || msg.mediaType === "image"){
          // 表情包、图片
          bubbleInner = `<img src="${msg.mediaSrc}" style="max-width:160px;max-height:180px;border-radius:8px;object-fit:contain;">`;
        }else if(msg.mediaType === "voice"){
          // 语音条气泡
          bubbleInner = `
          <div style="display:flex;align-items:center;gap:8px;padding:6px 8px;min-width:120px;">
              <audio controls preload="metadata" src="${msg.mediaSrc}" style="height:32px;flex:1;">
          </div>
          `;
        }

        if(msg.role === "user"){
          msgItem.style.justifyContent = "flex-end";
          msgItem.innerHTML = `
            <div style="max-width:70%">
              <div style="background:#fff;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.08);">
                ${bubbleInner}
              </div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;margin-left:8px">
              <img src="${myCurrentAvatar}" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover">
              <div class="time-label" style="margin-top:4px">${timeStr}</div>
            </div>
          `;
        }else{
          msgItem.style.justifyContent = "flex-start";
          msgItem.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;margin-right:8px">
              <img src="${this.activeContactInfo.avatar || ''}" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover">
              <div class="time-label" style="margin-top:4px">${timeStr}</div>
            </div>
            <div style="max-width:70%">
              <div style="background:#222;border-radius:12px;color:#fff;">
                ${bubbleInner}
              </div>
            </div>
          `;
        }
        this.msgListEl.appendChild(msgItem);
        return; // ✅ forEach内部使用return跳过本次循环，替代非法continue
      }

      const d = new Date(msg.time);
      const hh = String(d.getHours()).padStart(2, '0');
      const mm = String(d.getMinutes()).padStart(2, '0');
      const ss = String(d.getSeconds()).padStart(2, '0');
      const timeStr = `${hh}:${mm}:${ss}`;
      const msgItem = document.createElement("div");
      msgItem.style.marginBottom = "14px";
      msgItem.style.display = "flex";
      msgItem.style.alignItems = "flex-start";
      if (timePos === "avatarBottom") {
        if (msg.role === "user") {
          msgItem.style.justifyContent = "flex-end";
          msgItem.innerHTML = `
            <div style="max-width:70%">
              <div style="background:#fff;color:#222;padding:8px 12px;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.08);word-break:break-all">${msg.content}</div>
            </div>
            <div style="display:flex;flex-direction:column;align-items:center;margin-left:8px">
              <img src="${myCurrentAvatar}" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover">
              <div class="time-label" style="margin-top:4px">${timeStr}</div>
            </div>
          `;
        } else {
          msgItem.style.justifyContent = "flex-start";
          msgItem.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;margin-right:8px">
              <img src="${this.activeContactInfo.avatar || ''}" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover">
              <div class="time-label" style="margin-top:4px">${timeStr}</div>
            </div>
            <div style="max-width:70%">
              <div style="background:#222;color:#fff;padding:8px 12px;border-radius:12px;word-break:break-all">${msg.content}</div>
            </div>
          `;
        }
      } else {
        let timeHtml = "";
        if (timePos === "hide") timeHtml = "";
        else if (timePos === "bubbleOuter") {
          timeHtml = `<div class="time-label" style="margin-left:6px;align-self:flex-end;white-space:nowrap">${timeStr}</div>`;
        }
        if (msg.role === "user") {
          msgItem.style.justifyContent = "flex-end";
          msgItem.style.alignItems = "flex-end";
          msgItem.innerHTML = `
            <div style="display:flex;flex-direction:row-reverse;align-items:flex-end;gap:6px">
              <img src="${myCurrentAvatar}" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover;flex-shrink:0">
              <div style="max-width:70%;display:flex;flex-direction:column;align-items:flex-end">
                <div style="background:#fff;color:#222;padding:8px 12px;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.08);word-break:break-all">${msg.content}</div>
              </div>
              ${timePos==="bubbleOuter"?timeHtml:""}
            </div>
          `;
        } else {
          msgItem.style.justifyContent = "flex-start";
          msgItem.style.alignItems = "flex-end";
          msgItem.innerHTML = `
            <div style="display:flex;align-items:flex-end;gap:6px">
              <img src="${this.activeContactInfo.avatar || ''}" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover;flex-shrink:0">
              <div style="max-width:70%;display:flex;flex-direction:column;align-items:flex-start">
                <div style="background:#222;color:#fff;padding:8px 12px;border-radius:12px;word-break:break-all">${msg.content}</div>
              </div>
              ${timePos==="bubbleOuter"?timeHtml:""}
            </div>
          `;
        }
      }
      this.msgListEl.appendChild(msgItem);
    });
    if (this.isTyping) {
      const tip = document.createElement("div");
      tip.style.color="var(--color-text-2)";
      tip.style.fontSize="13px";
      tip.textContent = `${this.activeContactInfo.name} 正在输入...`;
      this.msgListEl.appendChild(tip);
    }
    this.msgListEl.scrollTop = this.msgListEl.scrollHeight;
  },
  sendMessage() {
    const content = this.inputEl.value.trim();
    if (!content) return;
    if(this.activeContactId){
      this.messageList.push({role:"user",content,time:Date.now()});
      this.saveHistory();
    }
    this.inputEl.value = "";
    this.renderMessages();
    if(!this.activeContactId){
      Toast.show("提示：未选中联系人，消息不会保存");
      return;
    }
    this.isTyping = true;
    this.renderMessages();
    setTimeout(()=>{
      this.isTyping = false;
      this.messageList.push({role:"bot",content:`${content}`,time:Date.now()});
      this.saveHistory();
      this.renderMessages();
    },1200);
  },
  saveHistory() {
    if(!this.activeContactId) return;
    Store.set(`chat-contact-${this.activeContactId}`, this.messageList);
  },

  // =========【新增：表情包/语音弹窗完整实现】==========
    openStickerPopup(){
    const self = this;
    const M = window.AuditCardModule;
    const contactId = self.activeContactId;
    const contactInfo = self.activeContactInfo;
    // 读取昵称，实时动态更新tab标题
    const dreamNick = contactInfo?.name || "梦角";
    const myNick = contactInfo?.myNick || "我";

    // 弹窗状态
    let activeStickerTab = "public"; // public公用 / dream梦角专属 / me我的

    const mask = document.createElement("div");
    // ✅修复弹窗：改为屏幕居中，增加padding防止小屏幕裁切
    mask.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,0.45);z-index:99998;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box;`;
    const panel = document.createElement("div");
    panel.style.cssText = `
      width:100%;max-width:520px;background:var(--color-bg);border-radius:14px;
      max-height:75vh;display:flex;flex-direction:column;overflow:hidden;
    `;
    //头部tab栏
    const tabWrap = document.createElement("div");
    tabWrap.style.cssText = `display:flex;border-bottom:1px solid var(--color-border);flex-shrink:0;`;
    const tabList = [
      {key:"public",label:"公用表情包"},
      {key:"dream",label:`${dreamNick}的专属表情包`},
      {key:"me",label:`${myNick}的表情包`}
    ];
    const contentWrap = document.createElement("div");
    contentWrap.style.cssText = `flex:1;overflow-y:auto;padding:10px;`;

    function renderTabs(){
      tabWrap.innerHTML = "";
      tabList.forEach(t=>{
        const btn = document.createElement("button");
        btn.textContent = t.label;
        btn.style.cssText = `
          flex:1;padding:10px 4px;border:none;background:${activeStickerTab===t.key?"var(--color-main)":"transparent"};
          color:${activeStickerTab===t.key?"#fff":"var(--color-text)"};font-size:13px;cursor:pointer;
        `;
        btn.onclick = ()=>{
          activeStickerTab = t.key;
          renderTabs();
          renderContent();
        };
        tabWrap.appendChild(btn);
      })
    }

    function renderContent(){
      contentWrap.innerHTML = "";
      let cardList = [];
      if(activeStickerTab === "public"){
        //公用表情包：custom‑global innerMap sticker + voice分类
        cardList = M.getPublicMediaCards();
      }else if(activeStickerTab === "dream"){
        //梦角专属：custom‑fun‑contact
        cardList = M.getContactFunMediaCards(contactId);
      }else if(activeStickerTab === "me"){
        //我的表情包 custom‑contact
        cardList = M.getMyContactMediaCards(contactId);
      }
      if(cardList.length === 0){
        contentWrap.innerHTML = `<div style="text-align:center;padding:30px 0;color:var(--color-text‑2);">暂无表情包/语音，请到字卡库上传</div>`;
        return;
      }
      //网格渲染表情包，语音单独一行
      const gridWrap = document.createElement("div");
      gridWrap.style.cssText = `display:grid;grid-template-columns:repeat(auto‑fill,72px);gap:8px;`;
      cardList.forEach(card=>{
        const item = document.createElement("div");
        item.style.cssText = `border:1px solid var(--color-border);border‑radius:8px;overflow:hidden;cursor:pointer;background:var(--color‑bg);`;
        if(card.mediaType === "sticker" || card.mediaType === "image"){
          // ✅增加 crossorigin 修复base64图片偶现裂图
          item.innerHTML = `<img src="${card.content}" crossorigin="" style="width:70px;height:70px;object‑fit:contain;">`;
          item.onclick = ()=>{
            self.sendMediaCard(card,"bot");
            mask.remove();
          }
        }else if(card.mediaType === "voice"){
          item.style.gridColumn = `1 / -1`;
          item.style.padding = "8px";
          item.innerHTML = `
            <div style="display:flex;align‑items:center;gap:8px;">
              <audio controls preload="metadata" src="${card.content}" style="height:30px;flex:1;">
              <span style="font‑size:12px;color:var(--color‑text‑2);">${card.displayName||card.title||"语音"}</span>
            </div>
          `;
          item.onclick = (e)=>{
            if(e.target.tagName === "AUDIO") return;
            self.sendMediaCard(card,"bot");
            mask.remove();
          }
        }
        gridWrap.appendChild(item);
      })
      contentWrap.appendChild(gridWrap);
    }
    renderTabs();
    renderContent();
    panel.appendChild(tabWrap);
    panel.appendChild(contentWrap);
    mask.appendChild(panel);
    document.body.appendChild(mask);
    mask.onclick = (e)=>{if(e.target === mask) mask.remove();};
  },
    //头部tab栏
    const tabWrap = document.createElement("div");
    tabWrap.style.cssText = `display:flex;border-bottom:1px solid var(--color-border);flex-shrink:0;`;
    const tabList = [
      {key:"public",label:"公用表情包"},
      {key:"dream",label:`${dreamNick}的专属表情包`},
      {key:"me",label:`${myNick}的表情包`}
    ];
    const contentWrap = document.createElement("div");
    contentWrap.style.cssText = `flex:1;overflow-y:auto;padding:10px;`;

    function renderTabs(){
      tabWrap.innerHTML = "";
      tabList.forEach(t=>{
        const btn = document.createElement("button");
        btn.textContent = t.label;
        btn.style.cssText = `
          flex:1;padding:10px 4px;border:none;background:${activeStickerTab===t.key?"var(--color-main)":"transparent"};
          color:${activeStickerTab===t.key?"#fff":"var(--color-text)"};font-size:13px;cursor:pointer;
        `;
        btn.onclick = ()=>{
          activeStickerTab = t.key;
          renderTabs();
          renderContent();
        };
        tabWrap.appendChild(btn);
      })
    }

    function renderContent(){
      contentWrap.innerHTML = "";
      let cardList = [];
      if(activeStickerTab === "public"){
        //公用表情包：custom‑global innerMap sticker + voice分类
        cardList = M.getPublicMediaCards();
      }else if(activeStickerTab === "dream"){
        //梦角专属：custom‑fun‑contact
        cardList = M.getContactFunMediaCards(contactId);
      }else if(activeStickerTab === "me"){
        //我的表情包 custom‑contact
        cardList = M.getMyContactMediaCards(contactId);
      }
      if(cardList.length === 0){
        contentWrap.innerHTML = `<div style="text-align:center;padding:30px 0;color:var(--color-text‑2);">暂无表情包/语音，请到字卡库上传</div>`;
        return;
      }
      //网格渲染表情包，语音单独一行
      const gridWrap = document.createElement("div");
      gridWrap.style.cssText = `display:grid;grid-template-columns:repeat(auto‑fill,72px);gap:8px;`;
      cardList.forEach(card=>{
        const item = document.createElement("div");
        item.style.cssText = `border:1px solid var(--color-border);border‑radius:8px;overflow:hidden;cursor:pointer;background:var(--color‑bg);`;
        if(card.mediaType === "sticker" || card.mediaType === "image"){
          item.innerHTML = `<img src="${card.content}" style="width:70px;height:70px;object‑fit:contain;">`;
          item.onclick = ()=>{
            self.sendMediaCard(card,"bot");
            mask.remove();
          }
        }else if(card.mediaType === "voice"){
          item.style.gridColumn = `1 / -1`;
          item.style.padding = "8px";
          item.innerHTML = `
            <div style="display:flex;align‑items:center;gap:8px;">
              <audio controls preload="metadata" src="${card.content}" style="height:30px;flex:1;">
              <span style="font‑size:12px;color:var(--color‑text‑2);">${card.displayName||card.title||"语音"}</span>
            </div>
          `;
          item.onclick = (e)=>{
            if(e.target.tagName === "AUDIO") return;
            self.sendMediaCard(card,"bot");
            mask.remove();
          }
        }
        gridWrap.appendChild(item);
      })
      contentWrap.appendChild(gridWrap);
    }
    renderTabs();
    renderContent();
    panel.appendChild(tabWrap);
    panel.appendChild(contentWrap);
    mask.appendChild(panel);
    document.body.appendChild(mask);
    mask.onclick = (e)=>{if(e.target === mask) mask.remove();};
  },

  // ==========【新增：发送媒体字卡：图片/表情包/语音】==========
  /**
   * @param {Object} card 字卡对象 {mediaType,content,displayName}
   * @param {string} side me / bot
   */
  sendMediaCard(card, side="bot"){
    if (!this.activeContactId) {
      Toast.show("请先选择一个联系人");
      return false;
    }
    this.messageList.push({
      role: side,
      mediaType: card.mediaType,
      mediaSrc: card.content,
      mediaName: card.displayName || card.title || "",
      time: Date.now(),
      data_ma_injected: "1"
    });
    this.saveHistory();
    this.renderMessages();
    return true;
  },

  sendAuditCard(text, side = "bot") {
    if (!this.activeContactId) {
      Toast.show("请先选择一个联系人");
      return;
    }
    this.messageList.push({
      role: side,
      content: text,
      time: Date.now(),
      data_ma_injected: "1"
    });
    this.saveHistory();
    this.renderMessages();
  }
};
// 全局别名，控制台/其他模块可直接调用 window.sendAuditCard
window.sendAuditCard = function(text, side="bot"){
  if(!window.ChatModule || !window.ChatModule.sendAuditCard){
    Toast.show("聊天模块未就绪");
    return;
  }
  window.ChatModule.sendAuditCard(text,side);
};
// ✅命名导出，和app.js的 import {ChatModule} 完全匹配
export { ChatModule };
