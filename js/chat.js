import { Store } from './core/store.js';
import { Toast } from './core/toast.js';
import { EventBus } from './core/context.js';
import { ChatSettingSubModule } from './chat-setting.js';
import { ChatExtendPanel } from './chat-extend-panel.js';
import { saveMediaBlob, getMediaBlob, blobToObjectUrl, dataUrlToBlob } from './core/media-idb.js';

const ChatModule = {
  rootEl: null,
  msgListEl: null,
  inputEl: null,
  activeContactId: null,
  activeContactInfo: null,
  messageList: [],
  isTyping: false,
  viewMode: "chat",
  primaryColor: "",
  bgColor: "#ffffff",
  _mediaUrlCache: new Map(),
  _renderedContactId: null,
  _renderedCount: 0,

  // ========== 媒体引用兼容辅助（mediaId / 老 base64 dataURL 双兼容） ==========
  _isMediaId(ref) {
    return typeof ref === "string" && ref.startsWith("m_");
  },
  async _resolveMediaUrl(ref) {
    if (!ref) return "";
    if (this._isMediaId(ref)) {
      if (this._mediaUrlCache.has(ref)) {
        return this._mediaUrlCache.get(ref);
      }
      const blob = await getMediaBlob(ref);
      if (blob) {
        const url = blobToObjectUrl(blob);
        this._mediaUrlCache.set(ref, url);
        return url;
      }
      return "";
    }
    return ref;
  },
  async _bindImgSrc(ref, imgEl) {
    if (!imgEl) return;
    if (!ref) {
      imgEl.alt = "图片加载失败";
      return;
    }
    if (imgEl.dataset.mediaRef === ref && imgEl.src) {
      return;
    }
    imgEl.dataset.mediaRef = ref;
    if (!this._isMediaId(ref)) {
      imgEl.src = ref;
      imgEl.dataset.objUrl = "";
      return;
    }
    if (this._mediaUrlCache.has(ref)) {
      const cachedUrl = this._mediaUrlCache.get(ref);
      imgEl.src = cachedUrl;
      imgEl.dataset.objUrl = cachedUrl.startsWith("blob:") ? cachedUrl : "";
      return;
    }
    const url = await this._resolveMediaUrl(ref);
    if (url) {
      imgEl.src = url;
      imgEl.dataset.objUrl = url.startsWith("blob:") ? url : "";
    } else {
      imgEl.alt = "图片加载失败";
    }
  },

  init(containerSelector) {
    this.rootEl = document.querySelector(containerSelector);
    if (!this.rootEl) {
      console.error("聊天容器找不到", containerSelector);
      return;
    }
        const theme = Store.get("app-theme", {});
    // 优先拿全局 ThemeManager 当前生效主色
    if(window.ThemeManager?.currentTheme?.colorMain){
      this.primaryColor = window.ThemeManager.currentTheme.colorMain;
    }else{
      this.primaryColor = theme.colorMain || "#000000";
    }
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
      this.primaryColor = theme.colorMain || "#000000";
      this.bgColor = theme.colorBg || "#ffffff";
      if (this.viewMode === "chat") {
        this.renderChatLayout();
      }
    });
        EventBus.on("chatThemeChange", () => {
      this.renderMessages(true);
    });
    EventBus.on("contactInfoChange", (cid) => {
      if (cid === this.activeContactId) {
        const list = Store.get("contactList", []);
        this.activeContactInfo = list.find(item => item.id === cid);
        this.renderMessages(true);
      }
    });
    EventBus.on("chatLogClear", (cid) => {
      if (cid === this.activeContactId) {
        this.messageList = [];
        this.saveHistory();
        this.renderMessages(true);
      }
    });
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
      this.activeContactInfo.taAvatarRandom = { enable: false, minHour: 2, maxHour: 6, lastTriggerTs: 0 };
    }
    if (!this.activeContactInfo.taNickRandom) {
      this.activeContactInfo.taNickRandom = { enable: false, minHour: 2, maxHour: 6, lastTriggerTs: 0 };
    }
    if (!this.activeContactInfo.myAvatarRandom) {
      this.activeContactInfo.myAvatarRandom = { enable: false, minHour: 2, maxHour: 6, lastTriggerTs: 0 };
    }
    if (!this.activeContactInfo.myNickRandom) {
      this.activeContactInfo.myNickRandom = { enable: false, minHour: 2, maxHour: 6, lastTriggerTs: 0 };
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
    extendBtn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
<circle cx="12" cy="12" r="1"></circle>
<circle cx="19" cy="12" r="1"></circle>
<circle cx="5" cy="12" r="1"></circle>
</svg>`;
    extendBtn.style.border = "none";
    extendBtn.style.background = "transparent";
    extendBtn.style.cursor = "pointer";
    extendBtn.style.padding = "0 4px";
    extendBtn.style.display = "flex";
    extendBtn.style.alignItems = "center";
    extendBtn.style.justifyContent = "center";

    const stickerBtn = document.createElement("button");
    stickerBtn.id = "chat‑sticker‑btn";
    stickerBtn.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="12" r="10"></circle>
  <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
  <line x1="9" y1="9" x2="9.01" y2="9"></line>
  <line x1="15" y1="9" x2="15.01" y2="9"></line>
</svg>`;
    stickerBtn.style.border = "none";
    stickerBtn.style.background = "transparent";
    stickerBtn.style.cursor = "pointer";
    stickerBtn.style.padding = "0 4px";
    stickerBtn.style.display = "flex";
    stickerBtn.style.alignItems = "center";
    stickerBtn.style.justifyContent = "center";
    stickerBtn.onclick = () => {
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
    this._renderedContactId = null;
    this._renderedCount = 0;
    this.renderMessages(true);
  },
   updateContact(patch) {
    const list = Store.get("contactList", []);
    const idx = list.findIndex(x => x.id === this.activeContactId);
    if (idx === -1) return;
    list[idx] = { ...list[idx], ...patch };
    Store.set("contactList", list);
    this.activeContactInfo = list[idx];
    this.renderMessages(true);
    Toast.show("已更新");
  },
   renderMessages(forceFull = false) {
    const titleDom = document.getElementById("chat-title");
    const avatarDom = document.getElementById("chat-header-avatar");
    if (titleDom && avatarDom) {
      if (this.activeContactInfo) {
        titleDom.innerText = this.activeContactInfo.name;
        this._bindImgSrc(this.activeContactInfo.avatar || "", avatarDom);
      } else {
        titleDom.innerText = "未选择联系人";
        avatarDom.src = "";
      }
    }
    if (!this.msgListEl) return;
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
      this._renderedContactId = null;
      this._renderedCount = 0;
      this.msgListEl.innerHTML = `<div style="text-align:center;margin-top:40px;color:var(--color-text-2)">请前往设置选择一个梦角联系人开始对话</div>`;
      return;
    }
    if (this.messageList.length === 0) {
      this._renderedContactId = this.activeContactId;
      this._renderedCount = 0;
      this.msgListEl.innerHTML = `<div style="text-align:center;margin-top:40px;color:var(--color-text-2)">暂无消息，发送第一条消息吧</div>`;
      return;
    }
    const myCurrentAvatar = this.activeContactInfo?.myAvatar || "";
    const taCurrentAvatar = this.activeContactInfo?.avatar || "";

    const needFullReset =
      forceFull ||
      this._renderedContactId !== this.activeContactId ||
      this._renderedCount > this.messageList.length ||
      this._renderedCount === 0;

    if (needFullReset) {
      this.msgListEl.innerHTML = "";
      this._renderedContactId = this.activeContactId;
      this._renderedCount = 0;
    } else {
      const oldTyping = document.getElementById("chat-typing-tip");
      if (oldTyping) oldTyping.remove();
    }

    const startIndex = this._renderedCount;
    this.messageList.slice(startIndex).forEach(msg => {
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
          innerHtml += `<div style="margin-top:8px;"><img class="notice-preview-avatar" style="width:56px;height:56px;border-radius:999px;object-fit:cover;"></div>`;
        }
        noticeEl.innerHTML = innerHtml;
        if (msg.previewAvatar) {
          const previewImg = noticeEl.querySelector(".notice-preview-avatar");
          this._bindImgSrc(msg.previewAvatar, previewImg);
        }
        this.msgListEl.appendChild(noticeEl);
        return;
      }

      if (msg.mediaType) {
        const d = new Date(msg.time);
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const ss = String(d.getSeconds()).padStart(2, '0');
        const timeStr = `${hh}:${mm}:${ss}`;
        const msgItem = document.createElement("div");
        msgItem.style.marginBottom = "14px";
        msgItem.style.display = "flex";
        msgItem.style.alignItems = "flex-start";

        let bubbleInner = "";
        if (msg.mediaType === "sticker") {
          bubbleInner = `<img class="media-img" style="max-width:120px;max-height:120px;border-radius:12px;object-fit:contain;">`;
        } else if (msg.mediaType === "image") {
          bubbleInner = `<img class="media-img" style="max-width:220px;max-height:220px;border-radius:12px;object-fit:contain;">`;
        } else if (msg.mediaType === "voice") {
          const bubbleBg = msg.role === "user" ? "#fff" : "#222";
          const bubbleTextColor = msg.role === "user" ? "#222" : "#fff";
          const shadowCss = msg.role === "user" ? "box-shadow:0 1px 3px rgba(0,0,0,0.08);" : "";
          bubbleInner = `
          <div class="voice-bubble-wrap" style="background:${bubbleBg};color:${bubbleTextColor};padding:8px 12px;border-radius:12px;${shadowCss};display:flex;align-items:center;gap:10px;min-width:160px;">
            <button class="voice-play-btn" style="background:transparent;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0;">
              <svg class="icon-play" width="24" height="24" viewBox="0 0 24 24" fill="${bubbleTextColor}">
                <path d="M8 5v14l11-7z"/>
              </svg>
              <svg class="icon-pause" width="24" height="24" viewBox="0 0 24 24" fill="${bubbleTextColor}" style="display:none;">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
              </svg>
            </button>
            <span class="voice-time" style="font-size:14px;white-space:nowrap;">0:00 / 0:00</span>
            <div class="voice-progress" style="flex:1;height:6px;background:rgba(128,128,128,0.3);border-radius:3px;cursor:pointer;position:relative;">
              <div class="voice-progress-inner" style="width:0%;height:100%;background:${bubbleTextColor};border-radius:3px;"></div>
            </div>
          </div>
          `;
        }

        if (msg.role === "user") {
          msgItem.style.justifyContent = "flex-end";
          msgItem.innerHTML = `
            <div style="max-width:70%">${bubbleInner}</div>
            <div style="display:flex;flex-direction:column;align-items:center;margin-left:8px">
              <img class="avatar-img" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover">
              <div class="time-label" style="margin-top:4px">${timeStr}</div>
            </div>
          `;
        } else {
          msgItem.style.justifyContent = "flex-start";
          msgItem.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;margin-right:8px">
              <img class="avatar-img" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover">
              <div class="time-label" style="margin-top:4px">${timeStr}</div>
            </div>
            <div style="max-width:70%">${bubbleInner}</div>
          `;
        }

        const avatarImg = msgItem.querySelector(".avatar-img");
        this._bindImgSrc(msg.role === "user" ? myCurrentAvatar : taCurrentAvatar, avatarImg);

        if (msg.mediaType === "sticker" || msg.mediaType === "image") {
          const mediaImg = msgItem.querySelector(".media-img");
          this._bindImgSrc(msg.mediaSrc, mediaImg);
        }

        this.msgListEl.appendChild(msgItem);

        if (msg.mediaType === "voice") {
          const wrap = msgItem.querySelector(".voice-bubble-wrap");
          const playBtn = wrap.querySelector(".voice-play-btn");
          const iconPlay = wrap.querySelector(".icon-play");
          const iconPause = wrap.querySelector(".icon-pause");
          const timeDom = wrap.querySelector(".voice-time");
          const progressWrap = wrap.querySelector(".voice-progress");
          const progressInner = wrap.querySelector(".voice-progress-inner");

          const formatTime = (s) => {
            const m = Math.floor(s / 60);
            const sec = Math.floor(s % 60);
            return `${m}:${String(sec).padStart(2, '0')}`;
          };

          let audio = null;
          let isPlaying = false;

          this._resolveMediaUrl(msg.mediaSrc).then((audioUrl) => {
            if (!audioUrl) {
              timeDom.textContent = "语音加载失败";
              return;
            }
            audio = new Audio(audioUrl);
            audio.addEventListener("loadedmetadata", () => {
              timeDom.textContent = `0:00 / ${formatTime(audio.duration)}`;
            });
            audio.addEventListener("timeupdate", () => {
              const pct = audio.currentTime / audio.duration * 100;
              progressInner.style.width = pct + "%";
              timeDom.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
            });
            audio.addEventListener("ended", () => {
              isPlaying = false;
              iconPlay.style.display = "block";
              iconPause.style.display = "none";
              progressInner.style.width = "0%";
            });
            playBtn.onclick = () => {
              if (!audio) return;
              if (isPlaying) {
                audio.pause();
                isPlaying = false;
                iconPlay.style.display = "block";
                iconPause.style.display = "none";
              } else {
                audio.play();
                isPlaying = true;
                iconPlay.style.display = "none";
                iconPause.style.display = "block";
              }
            };
            progressWrap.onclick = (e) => {
              if (!audio || !audio.duration) return;
              const rect = progressWrap.getBoundingClientRect();
              const clickX = e.clientX - rect.left;
              const rate = clickX / rect.width;
              audio.currentTime = rate * audio.duration;
            };
          });
        }
        return;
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
              <img class="avatar-img" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover">
              <div class="time-label" style="margin-top:4px">${timeStr}</div>
            </div>
          `;
        } else {
          msgItem.style.justifyContent = "flex-start";
          msgItem.innerHTML = `
            <div style="display:flex;flex-direction:column;align-items:center;margin-right:8px">
              <img class="avatar-img" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover">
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
              <img class="avatar-img" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover;flex-shrink:0">
              <div style="max-width:70%;display:flex;flex-direction:column;align-items:flex-end">
                <div style="background:#fff;color:#222;padding:8px 12px;border-radius:12px;box-shadow:0 1px 3px rgba(0,0,0,0.08);word-break:break-all">${msg.content}</div>
              </div>
              ${timePos === "bubbleOuter" ? timeHtml : ""}
            </div>
          `;
        } else {
          msgItem.style.justifyContent = "flex-start";
          msgItem.style.alignItems = "flex-end";
          msgItem.innerHTML = `
            <div style="display:flex;align-items:flex-end;gap:6px">
              <img class="avatar-img" style="width:34px;height:34px;border-radius:${avatarRadius};background:#eee;object-fit:cover;flex-shrink:0">
              <div style="max-width:70%;display:flex;flex-direction:column;align-items:flex-start">
                <div style="background:#222;color:#fff;padding:8px 12px;border-radius:12px;word-break:break-all">${msg.content}</div>
              </div>
              ${timePos === "bubbleOuter" ? timeHtml : ""}
            </div>
          `;
        }
      }
      const avatarImg = msgItem.querySelector(".avatar-img");
      this._bindImgSrc(msg.role === "user" ? myCurrentAvatar : taCurrentAvatar, avatarImg);
      this.msgListEl.appendChild(msgItem);
    });
        this._renderedCount = this.messageList.length;
    const oldTypingAfter = document.getElementById("chat-typing-tip");
    if (oldTypingAfter) oldTypingAfter.remove();
    if (this.isTyping) {
      const tip = document.createElement("div");
      tip.id = "chat-typing-tip";
      tip.style.color = "var(--color-text-2)";
      tip.style.fontSize = "13px";
      tip.textContent = `${this.activeContactInfo.name} 正在输入...`;
      this.msgListEl.appendChild(tip);
    }
    this.msgListEl.scrollTop = this.msgListEl.scrollHeight;
  },
   sendMessage() {
    const content = this.inputEl.value.trim();
    if (!content) return;
    if (!this.activeContactId) {
      this.inputEl.value = "";
      Toast.show("提示：未选中联系人，消息不会保存");
      return;
    }
    this.messageList.push({ role: "user", content, time: Date.now() });
    this.saveHistory();
    this.inputEl.value = "";
    this.isTyping = true;
    this.renderMessages();
    setTimeout(() => {
      this.isTyping = false;
      this.messageList.push({ role: "bot", content: `${content}`, time: Date.now() });
      this.saveHistory();
      this.renderMessages();
    }, 1200);
  },
  saveHistory() {
    if (!this.activeContactId) return;
    Store.set(`chat-contact-${this.activeContactId}`, this.messageList);
  },

  openStickerPopup() {
    const self = this;
    const M = window.AuditCardModule;
    const contactId = self.activeContactId;
    const contactInfo = self.activeContactInfo;
    const dreamNick = contactInfo?.name || "梦角";
    const myNick = contactInfo?.myNick || "我";

    let activeStickerTab = "public";

    const mask = document.createElement("div");
    mask.style.cssText = `
      position:absolute;left:0;right:0;bottom:0;top:0;
      background:rgba(0,0,0,0.45);z-index:99;
      display:flex;align-items:flex-end;justify-content:center;
      box-sizing:border-box;
    `;
    const panel = document.createElement("div");
    panel.style.cssText = `
      width:100%;max-width:520px;background:var(--color-bg);
      border-radius:14px 14px 0 0;max-height:65vh;
      display:flex;flex-direction:column;overflow:hidden;
    `;
    const tabWrap = document.createElement("div");
    tabWrap.style.cssText = `display:flex;border-bottom:1px solid var(--color-border);flex-shrink:0;`;
    const tabList = [
      { key: "public", label: "公用表情包" },
      { key: "dream", label: `${dreamNick}的专属表情包` },
      { key: "me", label: `${myNick}的表情包` }
    ];
    const contentWrap = document.createElement("div");
    contentWrap.style.cssText = `flex:1;overflow-y:auto;padding:10px;`;

    function renderTabs() {
      tabWrap.innerHTML = "";
      tabList.forEach(t => {
        const btn = document.createElement("button");
        btn.textContent = t.label;
        btn.style.cssText = `
          flex:1;padding:10px 4px;border:none;background:${activeStickerTab === t.key ? "var(--color-main)" : "transparent"};
          color:${activeStickerTab === t.key ? "#fff" : "var(--color-text)"};font-size:13px;cursor:pointer;
        `;
        btn.onclick = () => {
          activeStickerTab = t.key;
          renderTabs();
          renderContent();
        };
        tabWrap.appendChild(btn);
      })
    }

    function renderContent() {
      contentWrap.innerHTML = "";
      let cardList = [];
      if (activeStickerTab === "public") {
        cardList = M.getPublicMediaCards();
      } else if (activeStickerTab === "dream") {
        cardList = M.getContactFunMediaCards(contactId);
      } else if (activeStickerTab === "me") {
        cardList = M.getMyContactMediaCards(contactId);
      }
      if (cardList.length === 0) {
        contentWrap.innerHTML = `<div style="text-align:center;padding:30px 0;color:var(--color-text-2);">暂无表情包/语音，请到字卡库上传</div>`;
        return;
      }
      const gridWrap = document.createElement("div");
      gridWrap.style.cssText = `display:grid;grid-template-columns:repeat(auto-fill,72px);gap:8px;`;
      cardList.forEach(card => {
        const item = document.createElement("div");
        item.style.cssText = `border:1px solid var(--color-border);border-radius:8px;overflow:hidden;cursor:pointer;background:var(--color-bg);`;
        if (card.mediaType === "sticker" || card.mediaType === "image") {
          const img = document.createElement("img");
          img.style.cssText = `width:70px;height:70px;object-fit:contain;`;
          img.crossOrigin = "";
          self._bindImgSrc(card.content, img);
          item.appendChild(img);
          item.onclick = () => {
            self.sendMediaCard(card, "bot");
            mask.remove();
          }
        } else if (card.mediaType === "voice") {
          item.style.gridColumn = `1 / -1`;
          item.style.padding = "8px";
          const voiceRow = document.createElement("div");
          voiceRow.style.cssText = `display:flex;align-items:center;gap:8px;`;
          const audioEl = document.createElement("audio");
          audioEl.controls = true;
          audioEl.preload = "metadata";
          audioEl.style.cssText = `height:30px;flex:1;`;
          self._resolveMediaUrl(card.content).then((url) => {
            if (url) audioEl.src = url;
          });
          const nameSpan = document.createElement("span");
          nameSpan.style.cssText = `font-size:12px;color:var(--color-text-2);`;
          nameSpan.textContent = card.displayName || card.title || "语音";
          voiceRow.appendChild(audioEl);
          voiceRow.appendChild(nameSpan);
          item.appendChild(voiceRow);
          item.onclick = (e) => {
            if (e.target.tagName === "AUDIO") return;
            self.sendMediaCard(card, "bot");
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
    self.rootEl.appendChild(mask);
    mask.onclick = (e) => { if (e.target === mask) mask.remove(); };
  },

  async sendMediaCard(card, side = "bot") {
    if (!this.activeContactId) {
      Toast.show("请先选择一个联系人");
      return false;
    }
    let mediaRef = card.content;
    if (typeof mediaRef === "string" && mediaRef.startsWith("data:")) {
      try {
        const blob = dataUrlToBlob(mediaRef);
        mediaRef = await saveMediaBlob(blob);
      } catch (err) {
        console.error("媒体迁移失败", err);
      }
    }
    this.messageList.push({
      role: side,
      mediaType: card.mediaType,
      mediaSrc: mediaRef,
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
window.sendAuditCard = function (text, side = "bot") {
  if (!window.ChatModule || !window.ChatModule.sendAuditCard) {
    Toast.show("聊天模块未就绪");
    return;
  }
  window.ChatModule.sendAuditCard(text, side);
};
export { ChatModule };
