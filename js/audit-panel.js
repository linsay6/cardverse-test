import { Toast } from './core/toast.js';
import { EventBus } from './core/context.js';
// =========新增：媒体IDB模块引入=========
import { getMediaBlob, blobToObjectUrl, exportAllMediaToBase64Map, importMediaBase64Map, revokeAllObjectUrls } from './core/media-idb.js';

const ACTION_META = {
  add:      { label: "新增", color: "var(--color-main)" },
  delete:   { label: "删除", color: "#ff3b30" },
  disable:  { label: "禁用", color: "#ff9500" },
  move:     { label: "迁移", color: "#0a84ff" },
  restore:  { label: "恢复", color: "#af52de" }
};
// ✅ 新增 SVG 图标
const SVG_EYE_OPEN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
const SVG_EYE_CLOSED = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
const SVG_SEND = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;
const SVG_TRASH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;
const SVG_PENCIL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path><path d="m15 6 4 4"></path></svg>`;
const SVG_BATCH_DELETE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;

const AuditPanelModule = {
  panelEl: null,
  activeTab: "pending",
  selectedIds: new Set(),
  _selectedCards: new Set(),
  searchKeyword: "",
  _cardSearch: "",
  lastSwitchAt: 0,
  floatBallEl: null,
  _isDraggingBall: false,
  _dragStartX: 0,
  _dragStartY: 0,
  _ballStartX: 0,
  _ballStartY: 0,
  _dragMoved: false,
  _touchSlop: 8,
      _historySearchTimer: null,
  _cardLibSearchTimer: null,
   _isComposing: false,
  _lastScrollPos: {},
  _lastRenderAt: 0,
  _scrollLockUntil: 0,
    init() {
     EventBus.on("open-panel", (payload) => {
      if (payload && payload.panel === "audit") this.open();
    });
    EventBus.on("themeChange", () => {
      if (this.panelEl) this.render(this.panelEl.firstElementChild);
      this.updateFloatBallStyle();
    });
           const self = this;
              EventBus.on("my-audit-data-updated", () => {
      // 更新悬浮球角标
      this.updateBadge();
      // 如果审核弹窗当前是打开状态，局部刷新顶部 tab 的数字，不重绘整个面板
      if (this.panelEl && this.panelEl.firstElementChild) {
        const box = this.panelEl.firstElementChild;
        // 重新计算各个tab的数量
        const tabData = [
          { key: "pending",     count: AuditCardModule.pendingApply.length },
          { key: "history",     count: AuditCardModule.auditHistory.length },
          { key: "cardlib",     count: AuditCardModule.getAuditCardCount() },
          { key: "settings",    count: 0 }
        ];
        // 找到全部tab按钮，更新里面的数字角标
        const tabBtns = box.querySelectorAll('button[data-tab]');
        tabBtns.forEach(btn => {
          const tabKey = btn.dataset.tab;
          const info = tabData.find(t => t.key === tabKey);
          if (!info) return;
          const active = this.activeTab === tabKey;
          const numText = info.count > 0 ? `<span style="margin-left:4px;font-size:11px;opacity:0.8">${info.count}</span>` : "";
          let tabName = "";
          if (tabKey === "pending") tabName = "待审核";
          if (tabKey === "history") tabName = "历史档案";
          if (tabKey === "cardlib") tabName = "字卡库";
          if (tabKey === "settings") tabName = "设置";
          btn.innerHTML = `${tabName}${numText}`;
          btn.style.cssText = `
            flex:1;padding:8px 4px;border:none;border-radius:999px;cursor:pointer;
            font-size:13px;min-height:36px;touch-action:manipulation;
            ${active
              ? "background:var(--color-main);color:#fff"
              : "background:transparent;color:var(--color-text);border:1px solid var(--color-border)"}
          `;
        });
      }
    });

    this.initFloatBall();
  },

  // ✅提升为顶层正式方法，不再在initFloatBall内部动态定义
    updateBadge() {
    if(!this.badgeEl) return;
    const count = AuditCardModule.pendingApply.length;
    if(count <= 0){
      this.badgeEl.style.display = "none";
      return;
    }
    this.badgeEl.style.display = "flex";
    this.badgeEl.innerText = count > 99 ? "99+" : String(count);
  },

  // ========== 悬浮球 ==========
     initFloatBall() {
    const cfg = AuditCardModule.auditConfig.floatBall;
    const forceShow = new URLSearchParams(location.search).get("show_audit") === "true";
    // 销毁旧DOM
    if(this.floatBallEl){
      if(this.floatBallEl.parentNode) this.floatBallEl.remove();
      this.floatBallEl = null;
      this.ballInner = null;
      this.badgeEl = null;
    }
    if (!cfg.enable && !forceShow) {
      return;
    }
    // fixed定位，不用transform
    const wrapper = document.createElement("div");
    wrapper.style.cssText = `
      position:fixed;
      z-index:99999;
    `;
       const ball = document.createElement("div");
    ball.style.cssText = `
      position:relative;
      border-radius:50%;
      background:${cfg.avatarBase64 ? "transparent" : (cfg.color || "#7c68ee")};
      display:flex;align-items:center;justify-content:center;
      color:#fff;font-weight:bold;cursor:pointer;
      user-select:none;overflow:hidden;
      border:none !important;
      outline:none !important;
      box-shadow:none !important;
      touch-action:none;
      width:${cfg.size}px;height:${cfg.size}px;
      pointer-events:auto;
    `;
    // 角标 top:-4px
    const badge = document.createElement("div");
    badge.className = "audit-badge";
    badge.style.cssText = `
      position:absolute;
      top:-4px;
      right:-6px;
      min-width:18px;
      height:18px;
      padding:0 4px;
      background:#ef4444;
      color:#fff;
      font-size:11px;
      font-weight:bold;
      border-radius:999px;
      display:flex;
      align-items:center;
      justify-content:center;
      box-shadow:0 2px 4px rgba(0,0,0,0.2);
      pointer-events:none;
    `;
    wrapper.appendChild(ball);
    wrapper.appendChild(badge);
    if (cfg.avatarBase64) {
      ball.innerHTML += `<img src="${cfg.avatarBase64}" style="display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;border:none;outline:none;box-shadow:none;background:transparent;">`;
    } else {
      ball.innerHTML += `<svg xmlns="http://www.w3.org/2000/svg" width="${cfg.size*0.5}" height="${cfg.size*0.5}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`;
    }
    document.body.appendChild(wrapper);
    this.floatBallEl = wrapper;
    this.ballInner = ball;
    this.badgeEl = badge;
    // DOM创建完成初始化角标
    if(this.updateBadge){
       this.updateBadge.call(this);
    }
        // 读取配置，0是合法值，仅null/undefined用默认
    let currentX = (cfg.posX === null || cfg.posX === undefined) ? 50 : cfg.posX;
    let currentY = (cfg.posY === null || cfg.posY === undefined) ? 80 : cfg.posY;
    // 【修复：初始位置做视口边界限制，防止旧大屏坐标在手机端跑出屏幕外】
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const size = ball.offsetWidth || cfg.size;
    currentX = Math.max(0, Math.min(vw - size, currentX));
    currentY = Math.max(0, Math.min(vh - size, currentY));

    wrapper.style.left = `${currentX}px`;
    wrapper.style.top = `${currentY}px`;
    let rafId = null;
    let dragState = {
      dragging: false,
      moved: false,
      offsetX:0,
      offsetY:0
    };
    // 【关键】捕获阶段拦截所有原生click，彻底干掉浏览器合成click事件，杜绝拖拽松手弹窗
    ball.addEventListener("click",(e)=>{
      e.stopImmediatePropagation();
      e.preventDefault();
    },true);
    const startDrag = (clientX, clientY) => {
      dragState.dragging = true;
      dragState.moved = false;
      const rect = wrapper.getBoundingClientRect();
      dragState.offsetX = clientX - rect.left;
      dragState.offsetY = clientY - rect.top;
    };
    const moveDrag = (clientX, clientY) => {
      if (!dragState.dragging) return;
      let x = clientX - dragState.offsetX;
      let y = clientY - dragState.offsetY;
      // 修复：全部英文减号
      const dist = Math.hypot( (clientX - dragState.offsetX) - x , (clientY - dragState.offsetY) - y );
      if( dist > this._touchSlop ){
        dragState.moved = true;
      }
      const vw = document.documentElement.clientWidth;
      const vh = document.documentElement.clientHeight;
      const size = ball.offsetWidth;
      x = Math.max(0, Math.min(vw - size, x));
      y = Math.max(0, Math.min(vh - size, y));
      if(!rafId){
        rafId = requestAnimationFrame(()=>{
          rafId = null;
          wrapper.style.left = `${x}px`;
          wrapper.style.top = `${y}px`;
          currentX = x;
          currentY = y;
          cfg.posX = currentX;
          cfg.posY = currentY;
        });
      }
    };
    const endDrag = () => {
      if (!dragState.dragging) return;
      // 抬起：没有拖拽位移→轻点打开弹窗；拖拽过→保存位置，不打开弹窗
      if (!dragState.moved) {
        this.open();
      } else {
        AuditCardModule.saveToStorage();
      }
      dragState.dragging = false;
    };
    // =========鼠标事件=========
    ball.addEventListener("mousedown", e=>{
      e.preventDefault();
      startDrag(e.clientX, e.clientY);
      const onMouseMove = (e)=>moveDrag(e.clientX, e.clientY);
      const onMouseUp = ()=>{
        endDrag();
        document.removeEventListener("mousemove", onMouseMove);
        document.removeEventListener("mouseup", onMouseUp);
      };
      document.addEventListener("mousemove", onMouseMove);
      document.addEventListener("mouseup", onMouseUp);
    });
    // =========触屏事件=========
    ball.addEventListener("touchstart", e=>{
      // 不调用e.preventDefault()，部分移动端浏览器拒绝touchstart preventDefault，会报错；靠捕获click拦截合成事件
      const t = e.touches[0];
      startDrag(t.clientX, t.clientY);
      const touchMove = (te)=>{
        if(!dragState.dragging) return;
        if(te.cancelable) te.preventDefault();
        const tt = te.touches[0];
        moveDrag(tt.clientX, tt.clientY);
      };
      const touchEnd = ()=>{
        endDrag();
        document.removeEventListener("touchmove", touchMove);
        document.removeEventListener("touchend", touchEnd);
        document.removeEventListener("touchcancel", touchEnd);
      };
      document.addEventListener("touchmove", touchMove, {passive:false});
      document.addEventListener("touchend", touchEnd);
      document.addEventListener("touchcancel", touchEnd);
    }, {passive:true});
  },

      updateFloatBallStyle() {
    const cfg = AuditCardModule.auditConfig.floatBall;
    const forceShow = new URLSearchParams(location.search).get("show_audit") === "true";
    if (!cfg.enable && !forceShow) {
      if(this.floatBallEl){
        if(this.floatBallEl.parentNode) this.floatBallEl.remove();
      }
      this.floatBallEl = null;
      this.ballInner = null;
      this.badgeEl = null;
      return;
    }
    if (!this.floatBallEl) {
      this.initFloatBall();
      return;
    }
    const ball = this.ballInner;
    if(!ball) return;
    ball.style.width = cfg.size + "px";
    ball.style.height = cfg.size + "px";
    ball.style.background = cfg.avatarBase64 ? "transparent" : (cfg.color || "#7c68ee");
    ball.style.border = "none";
    ball.style.outline = "none";
    ball.style.boxShadow = "none";
    const oldImg = ball.querySelector("img");
    const oldSvg = ball.querySelector("svg");
    if(oldImg) oldImg.remove();
    if(oldSvg) oldSvg.remove();
    if(cfg.avatarBase64){
      ball.insertAdjacentHTML("beforeend",`<img src="${cfg.avatarBase64}" style="display:block;width:100%;height:100%;object-fit:cover;border-radius:50%;border:none;outline:none;box-shadow:none;background:transparent;">`);
    }else{
      ball.insertAdjacentHTML("beforeend",`<svg xmlns="http://www.w3.org/2000/svg" width="${cfg.size*0.5}" height="${cfg.size*0.5}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>`);
    }
    // 修复：posX=0 合法，只排除 null undefined
    if ((cfg.posX !== null && cfg.posX !== undefined) && (cfg.posY !== null && cfg.posY !== undefined) && this.floatBallEl){
      this.floatBallEl.style.left = `${cfg.posX}px`;
      this.floatBallEl.style.top = `${cfg.posY}px`;
    }
    this.updateBadge();
  },

  // ========== 弹窗 ==========
  open() {
    if (this.panelEl) this.close();
    this.selectedIds = new Set();
    const mask = document.createElement("div");
    mask.style.cssText = `
      position:fixed;inset:0;display:flex;align-items:center;justify-content:center;
      background:rgba(0,0,0,0.45);z-index:100000;padding:12px;box-sizing:border-box;
      -webkit-overflow-scrolling:touch;
    `;
    const box = document.createElement("div");
    box.style.cssText = `
      width:100%;max-width:460px;max-height:86vh;display:flex;flex-direction:column;
      background:var(--color-bg);border-radius:18px;overflow:hidden;
      box-shadow:0 12px 40px rgba(0,0,0,0.25);box-sizing:border-box;
      accent-color:var(--color-main);
    `;
    mask.appendChild(box);
    document.body.appendChild(mask);
    this.panelEl = mask;

    this.render(box);
    this.bindMaskClose(mask);
    if (!('ontouchstart' in window)) {
      document.addEventListener("keydown", this._escHandler);
    }
  },

  close() {
    if (this.panelEl) {
      this.panelEl.remove();
      this.panelEl = null;
    }
    if (!('ontouchstart' in window)) {
      document.removeEventListener("keydown", this._escHandler);
    }
  },

  _escHandler: (e) => {
    if (e.key === "Escape") AuditPanelModule.close();
  },

  bindMaskClose(mask) {
    mask.onclick = (e) => {
      if (e.target === mask) this.close();
    };
  },
              _saveScroll(key){
    let scroller = null;
    if (this.panelEl) {
      scroller = this.panelEl.querySelector("#scrollerHide") || this.panelEl.querySelector("#settingScroller");
    } else {
      scroller = document.getElementById("scrollerHide") || document.getElementById("settingScroller");
    }
    if(scroller) {
      const oldPos = this._lastScrollPos[key] || 0;
      const now = Date.now();
      // 重建后的短暂时间内，新容器 scrollTop 可能是 0，不能用 0 覆盖旧位置
      if (!(scroller.scrollTop === 0 && now < this._scrollLockUntil && oldPos > 0)) {
        this._lastScrollPos[key] = scroller.scrollTop;
      }
    }
  },
          _restoreScroll(key){
    const targetPos = this._lastScrollPos[key] || 0;
    // 恢复期间加锁，防止刚恢复前又被 _saveScroll 记成 0
    this._scrollLockUntil = Date.now() + 1200;
    const restoreNow = () => {
      let scroller = null;
      if (this.panelEl) {
        scroller = this.panelEl.querySelector("#scrollerHide") || this.panelEl.querySelector("#settingScroller");
      } else {
        scroller = document.getElementById("scrollerHide") || document.getElementById("settingScroller");
      }
      if(scroller && targetPos >= 0) scroller.scrollTop = targetPos;
    };
    requestAnimationFrame(() => {
      restoreNow();
      setTimeout(restoreNow, 30);
      setTimeout(restoreNow, 80);
      setTimeout(restoreNow, 200);
      setTimeout(restoreNow, 350);
      setTimeout(restoreNow, 600);
    });
  },
  // ========== 主渲染 ==========
  render(box) {
    const tabs = [
      { key: "pending",     name: "待审核", count: AuditCardModule.pendingApply.length },
      { key: "history",     name: "历史档案", count: AuditCardModule.auditHistory.length },
      { key: "cardlib",     name: "字卡库", count: AuditCardModule.getAuditCardCount() },
      { key: "settings",    name: "设置", count: 0 }
    ];

    const tabBar = document.createElement("div");
    tabBar.style.cssText = `
      display:flex;gap:6px;padding:12px 12px 0;flex-wrap:wrap;flex-shrink:0;
      border-bottom:1px solid var(--color-border);
    `;
    tabs.forEach(t => {
      const btn = document.createElement("button");
      const active = this.activeTab === t.key;
      btn.innerHTML = `${t.name}${t.count > 0 ? `<span style="margin-left:4px;font-size:11px;opacity:0.8">${t.count}</span>` : ""}`;
      btn.dataset.tab = t.key;
      btn.style.cssText = `
        flex:1;padding:8px 4px;border:none;border-radius:999px;cursor:pointer;
        font-size:13px;min-height:36px;touch-action:manipulation;
        ${active
          ? "background:var(--color-main);color:#fff"
          : "background:transparent;color:var(--color-text);border:1px solid var(--color-border)"}
      `;
      btn.onclick = () => {
        const now = Date.now();
        if (now - this.lastSwitchAt < 120) return;
        this.lastSwitchAt = now;
        this.activeTab = t.key;
        this.render(box);
      };
      tabBar.appendChild(btn);
    });

    const closeBtn = document.createElement("button");
    closeBtn.textContent = "×";
    closeBtn.style.cssText = `
      width:34px;height:34px;border:none;background:transparent;
      color:var(--color-text);font-size:22px;cursor:pointer;flex-shrink:0;
      touch-action:manipulation;
    `;
    closeBtn.onclick = () => this.close();
    tabBar.appendChild(closeBtn);

    const body = document.createElement("div");
    body.style.cssText = `
      flex:1;
      display:flex;
      flex-direction:column;
      min-height:0;
      padding:0 12px 12px;
      box-sizing:border-box;
    `;

        // 清空DOM前先保存当前滚动位置（只在审核弹窗 box 内部查找，避免拿到主页面 card-editor 的同名 #scrollerHide）
    const oldScroller = box.querySelector("#scrollerHide") || box.querySelector("#settingScroller");
    const prevTab = box.dataset.currentTab || this.activeTab;
    if (oldScroller && box.dataset.currentTab) {
      const oldPos = this._lastScrollPos[prevTab] || 0;
      const now = Date.now();
      if (!(oldScroller.scrollTop === 0 && now < this._scrollLockUntil && oldPos > 0)) {
        this._lastScrollPos[prevTab] = oldScroller.scrollTop;
      }
    }
    this._lastRenderAt = Date.now();
    box.dataset.currentTab = this.activeTab;
    box.innerHTML = "";
    box.appendChild(tabBar);
    box.appendChild(body);

    if (this.activeTab === "pending")  this.renderPending(body);
    if (this.activeTab === "history") this.renderHistory(body);
    if (this.activeTab === "cardlib")  this.renderCardLib(body);
    if (this.activeTab === "settings") this.renderSettings(body);
  },

  // ========== Tab1 待审核 ==========
    renderPending(body) {
    if (!body || !body.isConnected) return;
    this._saveScroll("pending");
    this._lastRenderAt = Date.now();
    body.innerHTML = "";
    const M = AuditCardModule;
    const list = M.pendingApply || [];
    const cats = M.getAuditCategories();
    const toolbar = document.createElement("div");
    toolbar.style.cssText = `
      display:flex;gap:6px;padding:12px 0;margin-bottom:8px;flex-wrap:wrap;align-items:center;
      flex-shrink:0;border-bottom:1px solid var(--color-border);
    `;
    const countTip = document.createElement("span");
    countTip.style.cssText = `font-size:12px;color:var(--color-text-2);margin-right:auto;`;
    countTip.textContent = `共 ${list.length} 条待审`;

    const checkAll = document.createElement("label");
checkAll.style.cssText = `font-size:12px;display:flex;align-items:center;gap:4px;cursor:pointer;color:var(--color-text);`;
const checkInput = document.createElement("input");
checkInput.type = "checkbox";
// 【修复】：使用一个绝对唯一的内部UI ID，彻底摆脱底层 applyId 重复导致的勾选错乱
const allIds = list.map((p, index) => {
  if (!p.__uiUniqueId) {
    p.__uiUniqueId = "ui_" + index + "_" + Date.now() + "_" + Math.random().toString(36).slice(2);
  }
  return p.__uiUniqueId;
});
const allSelected = list.length > 0 && allIds.every(id => this.selectedIds.has(id));
const someSelected = list.length > 0 && allIds.some(id => this.selectedIds.has(id));
    
checkInput.checked = allSelected;
checkInput.indeterminate = !allSelected && someSelected;
checkInput.onchange = () => {
  if (checkInput.checked) {
    allIds.forEach(id => this.selectedIds.add(id));
  } else {
    allIds.forEach(id => this.selectedIds.delete(id));
  }
  const scroller = body.querySelector("#scrollerHide");
  if (scroller) {
    scroller.querySelectorAll(".pending-item-check").forEach(cb => {
      cb.checked = checkInput.checked;
    });
  }
  checkInput.indeterminate = false;
};
    checkAll.appendChild(checkInput);
    checkAll.appendChild(document.createTextNode("全选"));

    const agreeAll = document.createElement("button");
    agreeAll.textContent = "批量同意";
    agreeAll.style = "padding:8px 10px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;touch-action:manipulation;";
    agreeAll.onclick = () => this.batchApprove("agree");

    const rejectAll = document.createElement("button");
    rejectAll.textContent = "批量驳回";
    rejectAll.style = "padding:8px 10px;border:none;border-radius:8px;background:#ff3b30;color:#fff;font-size:12px;cursor:pointer;touch-action:manipulation;";
    rejectAll.onclick = () => this.batchApprove("reject");

    toolbar.appendChild(countTip);
    toolbar.appendChild(checkAll);
    toolbar.appendChild(agreeAll);
    toolbar.appendChild(rejectAll);

    const listWrap = document.createElement("div");
    listWrap.style.cssText = `
      flex:1;overflow-y:auto;min-height:0;padding:0;
      scrollbar-width:none;-ms-overflow-style:none;
    `;
    const styleHideScroll = document.createElement("style");
    styleHideScroll.textContent = `#scrollerHide::-webkit-scrollbar{display:none !important}`;
    listWrap.id = "scrollerHide";
    listWrap.appendChild(styleHideScroll);

    if (list.length === 0) {
      listWrap.innerHTML = `<div style="text-align:center;padding:30px 0;color:var(--color-text-2);font-size:13px">暂无待审申请</div>`;
    } else {
          list.forEach((item, index) => {
        // 【修复】：给每条申请绑定一个唯一的内存标记，防止底层 applyId 重复互相干扰
        if (!item.__uiUniqueId) {
          item.__uiUniqueId = "ui_" + index + "_" + Date.now() + "_" + Math.random().toString(36).slice(2);
        }
        const uiUniqueId = item.__uiUniqueId;
        
        const meta = ACTION_META[item.action] || { label: item.action, color: "#888" };
        const card = document.createElement("div");
        card.style.cssText = `
          border:1px solid var(--color-border);border-radius:12px;padding:10px;margin-top:10px;
          box-sizing:border-box;
        `;

        const top = document.createElement("div");
        top.style.cssText = `display:flex;align-items:center;gap:6px;margin-bottom:6px;`;

               const check = document.createElement("input");
        check.type = "checkbox";
        check.className = "pending-item-check";
        check.checked = this.selectedIds.has(uiUniqueId);
        check.onchange = () => {
          if (check.checked) {
            this.selectedIds.add(uiUniqueId);
          } else {
            this.selectedIds.delete(uiUniqueId);
          }
          const allSelNow = allIds.length > 0 && allIds.every(id => this.selectedIds.has(id));
          const someSelNow = allIds.length > 0 && allIds.some(id => this.selectedIds.has(id));
          checkInput.checked = allSelNow;
          checkInput.indeterminate = !allSelNow && someSelNow;
        };
        const tag = document.createElement("span");
        tag.textContent = meta.label;
        tag.style.cssText = `
          padding:2px 8px;border-radius:999px;font-size:11px;color:#fff;
          background:${meta.color};
        `;

        const applicant = document.createElement("span");
        applicant.style.cssText = `font-size:11px;color:var(--color-text-2);margin-left:auto;`;
        // 使用申请人字段，如果是梦角引擎发起则已经存了实时昵称
        applicant.textContent = item.applicant || "我";

        top.appendChild(check);
        top.appendChild(tag);
        top.appendChild(applicant);

        const text = document.createElement("div");
        text.style.cssText = `font-size:13px;margin:4px 0;white-space:pre-wrap;word-break:break-all;`;
        const catInfo = M.getAuditCategoryById(item.targetCatId || item.sourceCatId);
        const catName = catInfo ? catInfo.name : "未知分类";
        
        let actionDesc = "";
        switch(item.action) {
          case "add": actionDesc = `申请新增字卡到【${catName}】：「${item.cardText}」`; break;
          case "delete": actionDesc = `申请删除【${catName}】中的字卡：「${item.cardText}」`; break;
          case "disable": actionDesc = `申请禁用【${catName}】中的字卡：「${item.cardText}」`; break;
          case "restore": actionDesc = `申请恢复【${catName}】中的字卡：「${item.cardText}」`; break;
          case "move": {
            const src = M.getAuditCategoryById(item.sourceCatId);
            const dst = M.getAuditCategoryById(item.targetCatId);
            actionDesc = `申请将字卡「${item.cardText}」从【${src?.name || "未知"}】迁移至【${dst?.name || "未知"}】`;
            break;
          }
          default: actionDesc = item.cardText;
        }
        text.textContent = actionDesc;

        card.appendChild(top);
        card.appendChild(text);

        // 分类下拉框
        if (item.action === "add" || item.action === "move") {
          const selectWrap = document.createElement("div");
          selectWrap.style.cssText = "display:flex;gap:6px;margin:8px 0;font-size:12px;align-items:center;";
          selectWrap.innerHTML = item.action === "move" ? `<span>源分类：</span>` : "";
          
          if (item.action === "move") {
             const srcSel = document.createElement("select");
            srcSel.style.color = "var(--color-text)";
            srcSel.style.background = "var(--color-bg)";
            cats.forEach(c => {
              const opt = document.createElement("option");
              opt.value = c.id; opt.textContent = c.name;
              if (c.id === item.sourceCatId) opt.selected = true;
              srcSel.appendChild(opt);
            });
            srcSel.onchange = () => { item.sourceCatId = srcSel.value; };
            selectWrap.appendChild(srcSel);
            selectWrap.appendChild(document.createTextNode(" 目标分类："));
          }

          const tgtSel = document.createElement("select");
          tgtSel.style.cssText = "color:var(--color-text);background:var(--color-bg);font-size:11px;padding:4px 6px;height:24px;box-sizing:border-box;border:1px solid var(--color-border);border-radius:6px;";
          cats.forEach(c => {
            const opt = document.createElement("option");
            opt.value = c.id; opt.textContent = c.name;
            if (c.id === item.targetCatId) opt.selected = true;
            tgtSel.appendChild(opt);
          });
          tgtSel.onchange = () => { item.targetCatId = tgtSel.value; };

          selectWrap.appendChild(tgtSel);
          card.appendChild(selectWrap);
        }

        const time = document.createElement("div");
        time.style.cssText = `font-size:11px;color:var(--color-text-2);`;
        time.textContent = new Date(item.lastApplyTime).toLocaleString();
        card.appendChild(time);

        const remarkInput = document.createElement("input");
        remarkInput.placeholder = "审批备注（可选）";
        remarkInput.value = item.remark || "";
        remarkInput.style.cssText = `
          width:100%;box-sizing:border-box;margin:8px 0 6px;padding:8px 8px;
          border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);
          color:var(--color-text);font-size:12px;
        `;
        remarkInput.oninput = () => { item.remark = remarkInput.value; };
        card.appendChild(remarkInput);

        const btns = document.createElement("div");
        btns.style.cssText = `display:flex;gap:8px;`;
        const agreeBtn = document.createElement("button");
        agreeBtn.textContent = "同意";
        agreeBtn.style = "flex:1;padding:9px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;touch-action:manipulation;";
        agreeBtn.onclick = () => {
          if (item.action === "move" && item.sourceCatId === item.targetCatId) {
            Toast.show("源分类与目标分类不能相同");
            return;
          }
          this.singleApprove(item, "agree", remarkInput.value);
        };

        const rejectBtn = document.createElement("button");
        rejectBtn.textContent = "驳回";
        rejectBtn.style = "flex:1;padding:9px;border:none;border-radius:8px;background:#ff3b30;color:#fff;font-size:12px;cursor:pointer;touch-action:manipulation;";
        rejectBtn.onclick = () => this.singleApprove(item, "reject", remarkInput.value);

        btns.appendChild(agreeBtn);
        btns.appendChild(rejectBtn);
        card.appendChild(btns);

        listWrap.appendChild(card);
      });
    }

    body.appendChild(toolbar);
    body.appendChild(listWrap);
    this._restoreScroll("pending");
  },

  singleApprove(item, result, remark) {
    if (result === "agree") this.applyCardChange(item);
    // 临时重写一个唯一的 applyId，防止底层误删其他时间相同的申请
    item.applyId = "unique_" + Date.now() + "_" + Math.random().toString(36).slice(2);
    AuditCardModule.approveApply(item.applyId, result, remark || "");
    if (item.__uiUniqueId) {
      this.selectedIds.delete(item.__uiUniqueId);
    }
      Toast.show(result === "agree" ? "已同意" : "已驳回");
    const box = this.panelEl && this.panelEl.firstElementChild;
    const body = box && box.children[1];
    if (body) this.renderPending(body);
  },
    batchApprove(result) {
    const list = AuditCardModule.pendingApply || [];
    // 【修复】：通过我们独立绑定的 UI 唯一ID 来查找勾选项，绝对不误选
    const targets = list.filter((p, index) => {
      if (!p.__uiUniqueId) {
        p.__uiUniqueId = "ui_" + index + "_" + Date.now() + "_" + Math.random().toString(36).slice(2);
      }
      return this.selectedIds.has(p.__uiUniqueId);
    });
    if (targets.length === 0) {
      Toast.show("请先勾选申请");
      return;
    }
    targets.forEach(item => {
      if (result === "agree") this.applyCardChange(item);
      // 临时重写一个唯一的 applyId，防止底层因为时间相同导致把同批次的也全删了
      item.applyId = "unique_" + Date.now() + "_" + Math.random().toString(36).slice(2);
      AuditCardModule.approveApply(item.applyId, result, "");
    });
    this.selectedIds.clear();
      Toast.show(`已批量${result === "agree" ? "同意" : "驳回"} ${targets.length} 条`);
    const box = this.panelEl && this.panelEl.firstElementChild;
    const body = box && box.children[1];
    if (body) this.renderPending(body);
  },

  applyCardChange(item) {
    const M = AuditCardModule;
    const findCard = (text) => {
      const all = M.getAllAuditCards();
      return all.find(c => c.content === text);
    };

    switch (item.action) {
      case "add": {
        const catId = item.targetCatId || "default";
        const existed = findCard(item.cardText);
        if (!existed) {
          M.addCardToCategory(catId, {
            title: item.cardText.slice(0, 10),
            content: item.cardText,
            side: "bot"
          });
        }
        break;
      }
      case "delete": {
        const hit = findCard(item.cardText);
        if (hit) M.deleteCard(hit.categoryId, hit.id);
        break;
      }
      case "disable": {
        const hit = findCard(item.cardText);
        if (hit) M.updateCard(hit.categoryId, hit.id, { isDisabled: true, disabledBy: item.applicant });
        break;
      }
      case "restore": {
        const hit = findCard(item.cardText);
        if (hit) M.updateCard(hit.categoryId, hit.id, { isDisabled: false, disabledBy: null });
        break;
      }
      case "move": {
        const hit = findCard(item.cardText);
        if (hit && item.targetCatId && hit.categoryId !== item.targetCatId) {
          M.moveCard(hit.id, hit.categoryId, item.targetCatId);
        }
        break;
      }
    }
  },

  // ========== Tab2 历史档案 ==========
     renderHistory(body) {
    if (!body || !body.isConnected) return;
    this._saveScroll("history");
    this._lastRenderAt = Date.now();
    const list = AuditCardModule.auditHistory || [];

    const bar = document.createElement("div");
    bar.style.cssText = `
      display:flex;gap:8px;padding:12px 0;align-items:center;
      flex-shrink:0;border-bottom:1px solid var(--color-border);
      position:sticky;top:0;background:var(--color-bg);z-index:1;
    `;
    const search = document.createElement("input");
    search.placeholder = "搜索申请人 / 文本 / 类型";
    search.value = this.searchKeyword;
    search.style = "flex:1;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;box-sizing:border-box;";
               let composingHistory = false;
    const applyHistorySearch = () => {
      const pos = search.selectionStart ?? search.value.length;
      this.searchKeyword = search.value;
      this.renderHistory(body);
      requestAnimationFrame(() => {
        const newSearch = body.querySelector('input[placeholder="搜索申请人 / 文本 / 类型"]');
        if (newSearch) {
          newSearch.focus();
          const len = Math.min(pos, newSearch.value.length);
          newSearch.setSelectionRange(len, len);
        }
      });
    };
    search.oninput = () => {
      if (composingHistory) return;
      if(this._historySearchTimer) clearTimeout(this._historySearchTimer);
      this._historySearchTimer = setTimeout(applyHistorySearch, 300);
    };
    search.addEventListener("compositionstart", ()=>{ composingHistory = true; });
    search.addEventListener("compositionend", ()=>{
      composingHistory = false;
      if(this._historySearchTimer) clearTimeout(this._historySearchTimer);
      this._historySearchTimer = setTimeout(applyHistorySearch, 300);
    });
    const clearBtn = document.createElement("button");
    clearBtn.textContent = "清空全部";
    clearBtn.style = "padding:8px 10px;border:none;border-radius:8px;background:#ff3b30;color:#fff;font-size:12px;cursor:pointer;touch-action:manipulation;";
    clearBtn.onclick = () => {
      if (!confirm("确定清空全部历史档案？此操作不可恢复")) return;
      AuditCardModule.auditHistory = [];
      AuditCardModule.saveToStorage();
      Toast.show("历史档案已清空");
      this.render(this.panelEl.firstElementChild);
    };

    bar.appendChild(search);
    bar.appendChild(clearBtn);

    const listWrap = document.createElement("div");
    listWrap.style.cssText = `
      flex:1;overflow-y:auto;min-height:0;padding:0;
      scrollbar-width:none;-ms-overflow-style:none;
    `;
    const styleHideScroll = document.createElement("style");
    styleHideScroll.textContent = `#scrollerHide::-webkit-scrollbar{display:none !important}`;
    listWrap.id = "scrollerHide";
    listWrap.appendChild(styleHideScroll);

     const kw = (this.searchKeyword || "").toLowerCase().trim();
    const filtered = list.filter(h => {
      if (!kw) return true;
      return [h.cardText, h.applicant, h.action, h.auditResult]
        .join(" ")
        .toLowerCase()
        .includes(kw);
    });

    if (filtered.length === 0) {
      listWrap.innerHTML = `<div style="text-align:center;padding:30px 0;color:var(--color-text-2);font-size:13px">暂无历史记录</div>`;
    } else {
  filtered.forEach(h => {
  const meta = ACTION_META[h.action] || { label: h.action, color: "#888" };
  const resultColor = h.auditResult === "agree" ? "var(--color-main)" : "#ff3b30";
  const M = AuditCardModule;
  // UI层动态替换申请人昵称，不修改原始存储历史数据
  let showApplicant = h.applicant || "我";
  if (h.applicant === "梦角") {
    showApplicant = M.getContactNick();
  } else if (h.applicant === "我") {
    showApplicant = M.getMyNick();
  }
  const row = document.createElement("div");
  row.style.cssText = `border:1px solid var(--color-border);border-radius:12px;padding:10px;margin-top:10px;box-sizing:border-box;`;
  row.innerHTML = `
    <div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;flex-wrap:wrap">
      <span style="padding:2px 8px;border-radius:999px;font-size:11px;color:#fff;background:${meta.color}">${meta.label}</span>
      <span style="padding:2px 8px;border-radius:999px;font-size:11px;color:#fff;background:${resultColor}">${h.auditResult === "agree" ? "同意" : "驳回"}</span>
      <span style="font-size:11px;color:var(--color-text-2);margin-left:auto">${showApplicant}</span>
    </div>
    <div style="font-size:13px;white-space:pre-wrap;word-break:break-all;">${h.cardText || "（无文本）"}</div>
    <div style="font-size:11px;color:var(--color-text-2);margin-top:6px">
      申请 ${new Date(h.applyTime).toLocaleString()} ｜ 完成 ${new Date(h.auditFinishTime).toLocaleString()}
    </div>
    ${h.auditRemark ? `<div style="font-size:11px;color:var(--color-text-2);margin-top:4px">备注：${h.auditRemark}</div>` : ""}
  `;
  listWrap.appendChild(row);
});
    }

    body.innerHTML = "";
    body.appendChild(bar);
    body.appendChild(listWrap);
    this._restoreScroll("history");
  },

  // ========== Tab3 字卡库【已改造媒体卡片DOM异步渲染】 ==========
              renderCardLib(body) {
    if (!body || !body.isConnected) return;
    this._saveScroll("cardlib");
    this._lastRenderAt = Date.now();
    // 释放上一轮渲染遗留的 blob objectURL，避免内存泄漏
    revokeAllObjectUrls();
    const M = AuditCardModule;
    const categories = M.getAuditCategories();
    
    // 【新增补丁】：自动修复历史遗留的重复分组 ID，避免无法删除或者移动错乱
    let hasDuplicateIds = false;
    const seenIds = new Set();
    categories.forEach(c => {
      if(seenIds.has(c.id) || !c.id) {
        c.id = "cat_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6);
        hasDuplicateIds = true;
      }
      seenIds.add(c.id);
    });
        if (hasDuplicateIds) M.saveToStorage();

    // 【新增补丁】：自动修复历史遗留的重复/空字卡 ID，避免全选少卡、跨分组错选
    let hasDupCardIds = false;
    const seenCardIds = new Set();
    let cardFixSeq = 0;
    categories.forEach(c => {
      if (Array.isArray(c.cards)) {
        c.cards.forEach(card => {
          if (!card.id || seenCardIds.has(card.id)) {
            card.id = "card_" + Date.now() + "_" + (++cardFixSeq) + "_" + Math.random().toString(36).slice(2, 8);
            hasDupCardIds = true;
          }
          seenCardIds.add(card.id);
        });
      }
    });
    if (hasDupCardIds) {
      this._selectedCards.clear();
      M.saveToStorage();
    }

     const kw = (this._cardSearch || "").trim();
    const selectedCards = this._selectedCards || new Set();

    const head = document.createElement("div");
    head.style.cssText = `
      padding:12px 0;flex-shrink:0;border-bottom:1px solid var(--color-border);
      display:flex;flex-direction:column;gap:8px;
    `;
    const searchInput = document.createElement("input");
    searchInput.placeholder = "搜索字卡内容...";
    searchInput.value = kw;
    searchInput.style.cssText = `
      width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);
      border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;
    `;
                let composingCardLib = false;
    const applyCardLibFilter = () => {
      this._applyCardLibFilter(body);
    };
    searchInput.oninput = () => {
      if (composingCardLib) return;
      this._cardSearch = searchInput.value;
      if(this._cardLibSearchTimer) clearTimeout(this._cardLibSearchTimer);
      this._cardLibSearchTimer = setTimeout(applyCardLibFilter, 120);
    };
    searchInput.addEventListener("compositionstart", ()=>{ composingCardLib = true; });
    searchInput.addEventListener("compositionend", ()=>{
      composingCardLib = false;
      this._cardSearch = searchInput.value;
      if(this._cardLibSearchTimer) clearTimeout(this._cardLibSearchTimer);
      this._cardLibSearchTimer = setTimeout(applyCardLibFilter, 120);
    });

    const textarea = document.createElement("textarea");
    textarea.rows = 3;
    textarea.placeholder = "逐行输入字卡，每行一条，可批量添加或提交审核";
    textarea.style.cssText = `
      width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);
      border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;resize:none;
    `;

    const opRow = document.createElement("div");
    opRow.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
       // 自定义下拉容器（对标一键去重按钮样式）
        const catSelectWrap = document.createElement("div");
   catSelectWrap.style.cssText = "position:relative;padding:4px 7px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg) !important;color:var(--color-text);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;height:32px;box-sizing:border-box;z-index:2;";
    const catSelect = document.createElement("select");
     catSelect.style.cssText = "position:absolute;inset:0;opacity:0;width:100%;height:100%;cursor:pointer;color:var(--color-text);background:var(--color-bg);";
    categories.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.name;
      catSelect.appendChild(opt);
    });
    const svgArrow = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
    const labelText = document.createElement("span");
    labelText.textContent = catSelect.options[0].textContent;
    // 下拉切换时更新显示文字
    catSelect.onchange = ()=>{
      labelText.textContent = catSelect.options[catSelect.selectedIndex].textContent;
    };
    catSelectWrap.appendChild(labelText);
    catSelectWrap.innerHTML += svgArrow;
    catSelectWrap.appendChild(catSelect);

    const batchAddBtn = document.createElement("button");
    batchAddBtn.textContent = "批量添加";
    batchAddBtn.style = "flex:1;padding:8px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    batchAddBtn.onclick = () => {
      const lines = textarea.value.split(/\r?\n/).map(s => s.trim()).filter(s => !!s);
      if (lines.length === 0) { Toast.show("请输入字卡内容"); return; }
      const catId = catSelect.value;
      lines.forEach(line => M.addCardToCategory(catId, { content: line }));
      Toast.show(`已添加 ${lines.length} 张字卡`);
      textarea.value = "";
      this.renderCardLib(body);
    };

    const submitAuditBtn = document.createElement("button");
    submitAuditBtn.textContent = "提交审核";
    submitAuditBtn.style = "flex:1;padding:8px;border:1px solid var(--color-main);border-radius:8px;background:transparent;color:var(--color-main);font-size:12px;cursor:pointer;";
    submitAuditBtn.onclick = () => {
      const lines = textarea.value.split(/\r?\n/).map(s => s.trim()).filter(s => !!s);
      if (lines.length === 0) { Toast.show("请输入字卡内容"); return; }
      lines.forEach(line => M.createPendingApply("add", { cardText: line, targetCatId: catSelect.value }, M.getMyNick()));
      Toast.show(`已提交 ${lines.length} 条审核申请`);
      textarea.value = "";
      this.renderCardLib(body);
    };

    opRow.appendChild(catSelectWrap);
    opRow.appendChild(batchAddBtn);
    opRow.appendChild(submitAuditBtn);
    head.appendChild(searchInput);
    head.appendChild(textarea);
    head.appendChild(opRow);

        const batchBar = document.createElement("div");
    batchBar.style.cssText = `
      display:flex;gap:6px;padding:10px 0;flex-wrap:wrap;align-items:center;
      font-size:12px;border-bottom:1px solid var(--color-border);flex-shrink:0;
      position:sticky;top:0;z-index:10;background:var(--color-bg);
    `;

    const allCheck = document.createElement("label");
allCheck.style.cssText = "display:flex;align-items:center;gap:4px;cursor:pointer;color:var(--color-text);";
    const allCheckInput = document.createElement("input");
    allCheckInput.type = "checkbox";
 const allCards = M.getAllAuditCards();
const filteredCards = kw
  ? allCards.filter(c => {
      const searchText = ((c.displayName || c.title || "") + " " + (c.content || "") + " " + (c.mediaType ? "媒体卡" : "")).toLowerCase();
      return searchText.includes(kw.toLowerCase());
    })
  : allCards;
const allFilteredSelected = filteredCards.length > 0 && filteredCards.every(c => this._selectedCards.has(c.id));
allCheckInput.checked = allFilteredSelected;
allCheckInput.onchange = () => {
  if (allCheckInput.checked) {
    filteredCards.forEach(c => this._selectedCards.add(c.id));
  } else {
    filteredCards.forEach(c => this._selectedCards.delete(c.id));
  }
  this.renderCardLib(body);
};

    allCheck.appendChild(allCheckInput);
    allCheck.appendChild(document.createTextNode("全选"));
        const dedupBtn = document.createElement("button");
    dedupBtn.textContent = "一键去重";
    dedupBtn.style = "padding:4px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;height:32px;box-sizing:border-box;display:flex;align-items:center;";
    dedupBtn.onclick = () => {
      if(categories.length === 0){ Toast.show("暂无分类"); return; }
      if(!confirm("确定执行【跨全部分类】字卡去重？\n会按字卡content内容全局查重，保留第一次出现的卡片，删除后续重复项。")) return;
      const allCards = M.getAllAuditCards();
      const seenContent = new Set();
      let removeCount = 0;
      // 遍历所有分类所有卡片，过滤重复content
      categories.forEach(cat=>{
        const newCards = [];
        cat.cards.forEach(card=>{
          if(!seenContent.has(card.content)){
            seenContent.add(card.content);
            newCards.push(card);
          }else{
            removeCount++;
          }
        });
        cat.cards = newCards;
      });
      M.saveToStorage();
      Toast.show(`跨分类去重完成，删除重复${removeCount}张，剩余${seenContent.size}张`);
    };

    const moveWrap = document.createElement("span");
    // 这里修改：gap统一4px，和外层工具栏保持一致
    moveWrap.style.cssText = "display:flex;gap:4px;align-items:center;";
    const moveSel = document.createElement("select");
categories.forEach((c, idx) => {
  const opt = document.createElement("option");
  opt.value = c.id;
  opt.textContent = c.name;
  // 强制把第一个选项标记为selected，消除浏览器默认选中异常
  if(idx === 0){
    opt.selected = true;
  }
  moveSel.appendChild(opt);
});
moveSel.style.cssText = "font-size:11px;color:var(--color-text);background:var(--color-bg) !important;padding:4px 6px;height:32px;box-sizing:border-box;border:1px solid var(--color-border);border-radius:6px;max-width:140px;display:flex;align-items:center;z-index:2;";

    const moveBtn = document.createElement("button");
    moveBtn.textContent = "批量转移";
    moveBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;height:32px;box-sizing:border-box;display:flex;align-items:center;";
    moveBtn.onclick = ()=>{
      const targetCat = moveSel.value;
      const selArr = Array.from(this._selectedCards);
      if(!selArr.length){Toast.show("请勾选字卡");return;}
      selArr.forEach(cardId=>{
        const info = allCards.find(x=>x.id===cardId);
        if(info && info.categoryId !== targetCat){ M.moveCard(cardId, info.categoryId, targetCat); }
      });
      this._selectedCards.clear();
      Toast.show(`已批量转移${selArr.length}张`);
      this.renderCardLib(body);
    };
   moveWrap.appendChild(moveSel);
   moveWrap.appendChild(moveBtn);

// ==========批量删除选中字卡按钮 =========
const batchDelCardsBtn = document.createElement("button");
batchDelCardsBtn.innerHTML = SVG_BATCH_DELETE + " 批量删除";
batchDelCardsBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;height:32px;box-sizing:border-box;display:flex;align-items:center;gap:4px;";
batchDelCardsBtn.onclick = async ()=>{  // 注意这里加了 async
  const selArr = Array.from(this._selectedCards);
  if(!selArr.length){
    Toast.show("请先勾选需要删除的字卡");
    return;
  }
  if(!confirm(`确定要批量删除选中的 ${selArr.length} 张字卡？删除后不可恢复！`)){
    return;
  }
  const M = AuditCardModule;
  const allCards = M.getAllAuditCards();
  
  // 先收集所有要删除的卡片信息，避免在删除过程中数组动态变化导致跳过
  const targetsToDelete = [];
  selArr.forEach(cardId=>{
    const info = allCards.find(x=>x.id===cardId);
    if(info){
      targetsToDelete.push({ catId: info.categoryId, cardId: info.id });
    }
  });

  // 逐个等待删除完成，防止并发导致数据覆盖
  for (let t of targetsToDelete) {
    await M.deleteCard(t.catId, t.cardId);
  }

  this._selectedCards.clear();
  Toast.show(`已批量删除 ${selArr.length} 张字卡`);
  this.renderCardLib(body);
};
// ✅ 管理分组按钮
const manageGroupBtn = document.createElement("button");
manageGroupBtn.innerHTML = "⚙ 管理分组";
manageGroupBtn.style = "padding:4px 8px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;height:32px;box-sizing:border-box;display:flex;align-items:center;margin-left:auto;";
manageGroupBtn.onclick = () => this.showManageGroupsModal(body);

batchBar.appendChild(allCheck);
batchBar.appendChild(dedupBtn);
batchBar.appendChild(moveWrap);
batchBar.appendChild(batchDelCardsBtn);
batchBar.appendChild(manageGroupBtn);

    const listWrap = document.createElement("div");
    listWrap.style.cssText = `
      flex:1;overflow-y:auto;min-height:0;padding:0;
      scrollbar-width:none;-ms-overflow-style:none;
    `;
    const styleHideScroll = document.createElement("style");
    styleHideScroll.textContent = `#scrollerHide::-webkit-scrollbar{display:none !important}`;
    listWrap.id = "scrollerHide";
    listWrap.appendChild(styleHideScroll);

    if (categories.length === 0) {
      listWrap.innerHTML = `<div style="text-align:center;padding:24px 0;color:var(--color-text-2);font-size:13px">暂无分类</div>`;
    } else {
              categories.forEach(cat => {
         const catEl = document.createElement("div");
        catEl.className = "audit-lib-cat";
        catEl.style.cssText = `
          border:1px solid var(--color-border);border-radius:12px;margin-bottom:10px;
        `;
            const catHead = document.createElement("div");
    catHead.style.cssText = `
      padding:8px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;
      background:var(--color-bg) !important;
      font-size:13px;font-weight:bold;color:var(--color-text);
      position:sticky;top:0;z-index:10;
    `;

        const expandBtn = document.createElement("span");
        expandBtn.textContent = cat.expanded ? "▼" : "▶";
        expandBtn.style.cssText = "cursor:pointer;font-size:11px;";
        expandBtn.onclick = () => {
          M.toggleCategoryExpand(cat.id);
          this.renderCardLib(body);
        };
        const catDisableCheck = document.createElement("input");
        catDisableCheck.type = "checkbox";
        catDisableCheck.checked = !cat.isDisabled;
        catDisableCheck.onchange = ()=>{
          M.toggleCategoryDisable(cat.id, !catDisableCheck.checked);
          this.renderCardLib(body);
        };

               //=====分类组内全选复选框 =====
        const groupCheck = document.createElement("input");
        groupCheck.type = "checkbox";
        groupCheck.dataset.catId = cat.id;
        // 本分组内，经过搜索过滤、页面上实际展示出来的卡片
const showCardsGroup = kw
  ? cat.cards.filter(c => {
      const searchText = ((c.displayName || c.title || "") + " " + (c.content || "") + " " + (c.mediaType ? "媒体卡" : "")).toLowerCase();
      return searchText.includes(kw.toLowerCase());
    })
  : [...cat.cards];
const allSelectedInGroup = showCardsGroup.length > 0 && showCardsGroup.every(c => this._selectedCards.has(c.id));
const someSelectedInGroup = showCardsGroup.some(c => this._selectedCards.has(c.id));
groupCheck.checked = allSelectedInGroup;
groupCheck.indeterminate = !allSelectedInGroup && someSelectedInGroup;

groupCheck.onchange = () => {
  // 只修改当前分组内、搜索匹配可见的卡片，绝对不碰其他分组
  if (groupCheck.checked) {
    showCardsGroup.forEach(c => this._selectedCards.add(c.id));
  } else {
    showCardsGroup.forEach(c => this._selectedCards.delete(c.id));
  }
  this.renderCardLib(body);
};

        const visibleInCat = showCardsGroup.length;
const catName = document.createElement("span");
catName.textContent = `${cat.name} (${visibleInCat})`;
catName.style.flex = "1";
        //=====整组状态切换按钮=====
               const groupToggleBtn = document.createElement("button");
const catGroupIsDisabled = cat.isDisabled;
groupToggleBtn.innerHTML = catGroupIsDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
groupToggleBtn.style = "padding:2px 5px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);cursor:pointer;" + (catGroupIsDisabled ? "color:#999;" : "color:var(--color-main);");
groupToggleBtn.onclick = ()=>{
  const newDisableState = !cat.isDisabled;
  M.toggleCategoryDisable(cat.id, newDisableState);
  if(newDisableState){
    Toast.show(`已禁用分组「${cat.name}」`);
  }else{
    Toast.show(`已启用分组「${cat.name}」`);
  }
  this.renderCardLib(body);
};

        const upBtn = document.createElement("button");
upBtn.textContent = "↑";
upBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;color:var(--color-main);";
upBtn.onclick = () => { M.moveCategorySort(cat.id, "up"); this.renderCardLib(body); };
const downBtn = document.createElement("button");
downBtn.textContent = "↓";
downBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;color:var(--color-main);";
downBtn.onclick = () => { M.moveCategorySort(cat.id, "down"); this.renderCardLib(body); };
const renameBtn = document.createElement("button");
renameBtn.innerHTML = SVG_PENCIL;
renameBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;color:var(--color-main);";
renameBtn.onclick = () => {
  const name = prompt("输入新名称", cat.name);
  if (name) { M.renameCategory(cat.id, name.trim()); this.renderCardLib(body); }
};
        const delBtn = document.createElement("button");
        delBtn.innerHTML = SVG_TRASH;
        delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;border-radius:4px;background:transparent;color:#ff3b30;font-size:11px;cursor:pointer;";
        delBtn.onclick = () => {
          if (cat.cards.length > 0) {
            this.showTransferModal(cat, categories, body);
          } else {
            if (confirm(`确定删除空分类「${cat.name}」？`)) {
              M.deleteCategory(cat.id, null);
              Toast.show("分类已删除");
              this.renderCardLib(body);
            }
          }
        };
        catHead.appendChild(expandBtn);
        catHead.appendChild(catDisableCheck);
        catHead.appendChild(groupCheck);
        catHead.appendChild(catName);
        catHead.appendChild(groupToggleBtn);
        catHead.appendChild(upBtn);
        catHead.appendChild(downBtn);
        catHead.appendChild(renameBtn);
        catHead.appendChild(delBtn);
        catEl.appendChild(catHead);

               if (cat.expanded) {
            const cardList = document.createElement("div");
          cardList.style.cssText = `padding:6px 10px;max‑height:320px;overflow‑y:auto;${cat.isDisabled ? "opacity:0.6;" : ""}`;

          if (cat.cards.length === 0) {
            cardList.innerHTML = `<div class="audit-lib-empty" style="text-align:center;padding:10px 0;color:var(--color-text-2);font-size:12px">该分类暂无匹配字卡</div>`;
          } else {
            cat.cards.forEach(card => {
            const cardEl = document.createElement("div");
cardEl.className = "audit-lib-card";
const searchText = ((card.displayName || card.title || "") + " " + (card.content || "") + " " + (card.mediaType ? "媒体卡" : "")).toLowerCase();
cardEl.dataset.searchText = searchText;
const hiddenBySearch = kw && !searchText.includes(kw.toLowerCase());
cardEl.style.cssText = `
  padding:8px;border:1px solid var(--color-border);border-radius:8px;margin-bottom:6px;
  ${card.isDisabled ? "opacity:0.6;background:var(--color-bg);" : ""}
  display:${hiddenBySearch ? "none" : "flex"} !important;
  flex-direction:row !important;
  flex-wrap:nowrap !important;
  align-items:center !important;
  justify-content:flex-start !important;
  gap:6px;
`;
const ck = document.createElement("input");
ck.type = "checkbox";
ck.style.cssText = "margin:0;flex-shrink:0;";
ck.checked = this._selectedCards.has(card.id);
ck.onchange = ()=>{
  if(ck.checked) this._selectedCards.add(card.id);
  else this._selectedCards.delete(card.id);
  const gCheckDom = catHead.querySelector('input[type="checkbox"][data-cat-id="'+cat.id+'"]');
  if(gCheckDom){
    const curShow = kw
      ? cat.cards.filter(c => {
          const searchText = ((c.displayName || c.title || "") + " " + (c.content || "") + " " + (c.mediaType ? "媒体卡" : "")).toLowerCase();
          return searchText.includes(kw.toLowerCase());
        })
      : [...cat.cards];
    const allSel = curShow.length>0 && curShow.every(c=>this._selectedCards.has(c.id));
    const someSel = curShow.some(c=>this._selectedCards.has(c.id));
    gCheckDom.checked = allSel;
    gCheckDom.indeterminate = !allSel && someSel;
  }
};

const textwrap = document.createElement("div");
textwrap.style.cssText = "flex:1 1 0%;min-width:0;overflow:hidden;display:flex;flex-direction:column;justify-content:center;";
              // =====================【改造点：媒体卡片DOM动态创建，异步加载media-idb】=====================
              if(card.mediaType === "image" || card.mediaType === "sticker"){
                const imgWrap = document.createElement("div");
                imgWrap.style.marginBottom = "4px";
                const img = document.createElement("img");
                img.style.maxWidth = "130px";
                img.style.maxHeight = "130px";
                img.style.objectFit = "contain";
                img.alt = "媒体图片";
                img.dataset.objUrl = "";
                (async ()=>{
                  let url = null;
                  const srcRef = card.content;
                  if(typeof srcRef === "string" && srcRef.startsWith("m_")){
                    const blob = await getMediaBlob(srcRef);
                    if(blob){
                      url = blobToObjectUrl(blob);
                      img.dataset.objUrl = url;
                    }
                  }else if(typeof srcRef === "string" && srcRef.startsWith("data:image/")){
                    url = srcRef;
                  }
                  if(url) img.src = url;
                })();
                imgWrap.appendChild(img);
                textwrap.appendChild(imgWrap);
              }else if(card.mediaType === "voice"){
                const audWrap = document.createElement("div");
                audWrap.style.marginBottom = "4px";
                const audio = document.createElement("audio");
                audio.controls = true;
                audio.style.width = "100%";
                audio.dataset.objUrl = "";
                (async ()=>{
                  let url = null;
                  const srcRef = card.content;
                  if(typeof srcRef === "string" && srcRef.startsWith("m_")){
                    const blob = await getMediaBlob(srcRef);
                    if(blob){
                      url = blobToObjectUrl(blob);
                      audio.dataset.objUrl = url;
                    }
                  }else if(typeof srcRef === "string" && srcRef.startsWith("data:")){
                    url = srcRef;
                  }
                  if(url) audio.src = url;
                })();
                audWrap.appendChild(audio);
                textwrap.appendChild(audWrap);
              }
              // =========================================================================================

              let badgeHtml = "";
              if (card.isDisabled) {
                const by = card.disabledBy;
                const isBoth = by && by !== M.getMyNick();
                const badgeText = isBoth ? "双方禁用" : "单方禁用";
                badgeHtml = `<span style="font-size:10px;padding:1px 4px;border-radius:4px;background:#ff3b30;color:#fff;white-space:nowrap;">${badgeText}</span>`;
              }
const groupDisabled = cat.isDisabled;
let finalLineThrough = (card.isDisabled || groupDisabled) ? 'text-decoration:line-through;' : '';
let extraGroupBadge = "";
if(groupDisabled && !card.isDisabled){
  extraGroupBadge = `<span style="font-size:10px;padding:1px 4px;border-radius:4px;background:#ff9500;color:#fff;margin-left:4px;white-space:nowrap;">分组禁用</span>`;
}
const textDiv = document.createElement("div");
textDiv.style.cssText = `display:flex;align-items:center;gap:4px;font-size:12px;color:var(--color-text-2);width:100%;min-width:0;overflow:hidden;white-space:nowrap;${finalLineThrough}`;
const contentSpan = document.createElement("span");
contentSpan.style.cssText = "overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:0 1 auto;min-width:0;";
contentSpan.textContent = card.content;
textDiv.appendChild(contentSpan);
if (badgeHtml || extraGroupBadge) {
  const badgeSpan = document.createElement("span");
  badgeSpan.style.cssText = "display:inline-flex;align-items:center;gap:4px;flex-shrink:0;";
  badgeSpan.innerHTML = `${badgeHtml}${extraGroupBadge}`;
  textDiv.appendChild(badgeSpan);
}
textwrap.appendChild(textDiv);

              // ========= 全部4个操作按钮：发送、编辑、启用/禁用、删除 =========
             const ops = document.createElement("div");
             ops.style.cssText = "display:flex;gap:4px;flex-shrink:0;align-items:center;";
                const sendBtn = document.createElement("button");
              sendBtn.innerHTML = SVG_SEND;
              sendBtn.style.cssText = "padding:4px 6px;border:none;border-radius:4px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
              sendBtn.onclick = () => {
                if (M.sendCardToChat(card)) Toast.show("已发送到聊天");
              };

              const editBtn = document.createElement("button");
editBtn.innerHTML = SVG_PENCIL;
editBtn.style.cssText = "padding:4px 6px;border:1px solid var(--color-main) !important;border-radius:4px;background:var(--color-bg);color:var(--color-main) !important;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
 editBtn.onclick = () => {
                const newText = prompt("编辑字卡内容：", card.content);
                if (newText && newText.trim()) {
                  M.updateCard(cat.id, card.id, { content: newText.trim() });
                  this.renderCardLib(body);
                }
              };

               const toggleDisableBtn = document.createElement("button");
              toggleDisableBtn.innerHTML = card.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
              toggleDisableBtn.style.cssText = "padding:4px 6px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;" + (card.isDisabled ? "color:#999;" : "color:var(--color-main);");
              toggleDisableBtn.onclick = () => {
                if (card.isDisabled) {
                  M.updateCard(cat.id, card.id, { isDisabled: false, disabledBy: null });
                } else {
                  M.updateCard(cat.id, card.id, { isDisabled: true, disabledBy: M.getMyNick() });
                }
                this.renderCardLib(body);
              };

              const delBtn = document.createElement("button");
             delBtn.innerHTML = SVG_TRASH;
              delBtn.style.cssText = "padding:3px 6px;border:none;border-radius:4px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;";
              delBtn.onclick = async () => {
                if(!confirm("确定删除这张字卡？")) return;
                await M.deleteCard(cat.id, card.id);
                Toast.show("已删除");
                this.renderCardLib(body);
              };

              ops.appendChild(sendBtn);
              ops.appendChild(editBtn);
              ops.appendChild(toggleDisableBtn);
              ops.appendChild(delBtn);

              cardEl.appendChild(ck);
              cardEl.appendChild(textwrap);
              cardEl.appendChild(ops);
              cardList.appendChild(cardEl);
                       });
                const emptyDiv = document.createElement("div");
                emptyDiv.className = "audit-lib-empty";
                emptyDiv.style.cssText = "display:none;text-align:center;padding:10px 0;color:var(--color-text-2);font-size:12px";
                emptyDiv.textContent = "该分类暂无匹配字卡";
                cardList.appendChild(emptyDiv);
              }
            catEl.appendChild(cardList);
        }
        listWrap.appendChild(catEl);
      });
    }
    body.innerHTML = "";
      body.appendChild(head);
    body.appendChild(batchBar);
    body.appendChild(listWrap);
    this._applyCardLibFilter(body);
    this._restoreScroll("cardlib");
  },

    _applyCardLibFilter(body) {
    if (!body) return;
    const listWrap = body.querySelector("#scrollerHide");
    if (!listWrap) return;
    const kw = (this._cardSearch || "").trim().toLowerCase();
    listWrap.querySelectorAll(".audit-lib-cat").forEach(catEl => {
      const cardEls = Array.from(catEl.querySelectorAll(".audit-lib-card"));
      let visibleCount = 0;
                cardEls.forEach(cardEl => {
            const text = cardEl.dataset.searchText || "";
            const show = !kw || text.includes(kw);
            cardEl.style.setProperty("display", show ? "flex" : "none", "important");
            if (show) visibleCount++;
          });
      const emptyEl = catEl.querySelector(".audit-lib-empty");
      if (emptyEl) {
        if (cardEls.length === 0) {
          emptyEl.style.display = "";
        } else {
          emptyEl.style.display = (kw && visibleCount === 0) ? "" : "none";
        }
      }
    });
  },
  // ✅ 管理分组模态框
    showManageGroupsModal(body) {
    const M = AuditCardModule;
    const self = this;
    const mask = document.createElement("div");
    mask.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100002;";
    const modal = document.createElement("div");
    modal.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:85%;max-width:480px;max-height:85vh;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.2);display:flex;flex-direction:column;";
    
    // 弹窗头部
    const header = document.createElement("div");
    header.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;";
    header.innerHTML = `<div style="font-weight:bold;font-size:15px;color:var(--color-text);">管理分组</div>`;
    const closeBtn = document.createElement("button");
    closeBtn.innerHTML = "×";
    closeBtn.style.cssText = "border:none;background:none;font-size:20px;cursor:pointer;color:var(--color-text-2);";
    closeBtn.onclick = () => mask.remove();
    header.appendChild(closeBtn);
    modal.appendChild(header);
    //分组搜索框
    const searchWrap = document.createElement("div");
    searchWrap.style.cssText = "margin-bottom:12px;";
    const searchInput = document.createElement("input");
    searchInput.placeholder = "🔍搜索分组名称";
    searchInput.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;";
    searchWrap.appendChild(searchInput);
    modal.appendChild(searchWrap);
    //批量操作按钮栏
    const batchOpWrap = document.createElement("div");
    batchOpWrap.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;";
    const batchEnableBtn = document.createElement("button");
    batchEnableBtn.innerHTML = SVG_EYE_OPEN + " 批量启用";
    batchEnableBtn.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
    batchEnableBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      const selectedIds = [];
      checkboxes.forEach(cb=>{
        if(cb.checked) selectedIds.push(cb.dataset.catid);
      });
      if(selectedIds.length === 0) return Toast.show("请先勾选分组");
      selectedIds.forEach(id=>{
        const cat = M.getAuditCategories().find(c=>c.id === id);
        if(cat) M.toggleCategoryDisable(cat.id, false);
      });
     Toast.show(`已批量启用 ${selectedIds.length} 个分组`);
renderGroupList(searchInput.value);
if (self.panelEl) self.render(self.panelEl.firstElementChild);
    };
    const batchDisableBtn = document.createElement("button");
    batchDisableBtn.innerHTML = SVG_EYE_CLOSED + " 批量禁用";
    batchDisableBtn.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
    batchDisableBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      const selectedIds = [];
      checkboxes.forEach(cb=>{
        if(cb.checked) selectedIds.push(cb.dataset.catid);
      });
      if(selectedIds.length === 0) return Toast.show("请先勾选分组");
      selectedIds.forEach(id=>{
        const cat = M.getAuditCategories().find(c=>c.id === id);
        if(cat) M.toggleCategoryDisable(cat.id, true);
      });
      Toast.show(`已批量禁用 ${selectedIds.length} 个分组`);
renderGroupList(searchInput.value);
if (self.panelEl) self.render(self.panelEl.firstElementChild);
    };
    const batchDelBtn = document.createElement("button");
    batchDelBtn.textContent = "批量删除选中";
    batchDelBtn.style.cssText = "padding:6px 8px;border:none;border-radius:6px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;";
    batchDelBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      const selectedIds = [];
      checkboxes.forEach(cb=>{
        if(cb.checked) selectedIds.push(cb.dataset.catid);
      });
      if(selectedIds.length ===0) return Toast.show("请先勾选分组");
      if(!confirm(`确定删除选中${selectedIds.length}个分组？非空分组会弹出转移字卡弹窗`)) return;
      selectedIds.forEach(id=>{
        const cat = M.getAuditCategories().find(c=>c.id === id);
        if(!cat) return;
        const catsAll = M.getAuditCategories();
        if(catsAll.length <= 1){
          Toast.show("至少保留一个分组，部分跳过");
          return;
        }
        if(cat.cards.length >0){
          mask.remove();
          self.showTransferModal(cat, catsAll, body, ()=>{
            renderGroupList(searchInput.value);
            if (self.panelEl) self.render(self.panelEl.firstElementChild);
          });
        }else{
          M.deleteCategory(cat.id,null);
        }
      });
      renderGroupList(searchInput.value);
      if (self.panelEl) self.render(self.panelEl.firstElementChild);
    };
    batchOpWrap.appendChild(batchEnableBtn);
    batchOpWrap.appendChild(batchDisableBtn);
    batchOpWrap.appendChild(batchDelBtn);
    modal.appendChild(batchOpWrap);
        // 分组列表容器
    const listContainer = document.createElement("div");
    listContainer.id = "manageGroupsScroller";
    listContainer.style.cssText = "flex:1;overflow-y:auto;margin-bottom:14px;min-height:120px;scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;";
    const styleHideManageScroll = document.createElement("style");
    styleHideManageScroll.textContent = `#manageGroupsScroller::-webkit-scrollbar{display:none !important;width:0 !important;height:0 !important;}`;
    modal.appendChild(styleHideManageScroll);
    
    // 渲染列表函数（支持搜索过滤）
    function renderGroupList(filterText="") {
      listContainer.innerHTML = "";
      const cats = M.getAuditCategories();
      const kw = filterText.toLowerCase().trim();
      cats.forEach(c => {
  if(kw && !c.name.toLowerCase().includes(kw)) return;
   const row = document.createElement("div");
 row.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--color-border);justify-content:space-between;" + (c.isDisabled ? "opacity:0.6;" : "");
  //分组勾选框
  const checkEl = document.createElement("input");
checkEl.type = "checkbox";
checkEl.className = "group-check";
checkEl.dataset.catid = c.id;
checkEl.style.cssText = "margin:0;flex-shrink:0;";
    const nameSpan = document.createElement("span");
  nameSpan.style.cssText = "font-size:13px;color:var(--color-text);flex:1;min-width:0;" + (c.isDisabled ? "text-decoration:line-through;" : "");
  const cardCountNum = Array.isArray(c.cards) ? c.cards.length : 0;
  nameSpan.textContent = `${c.name} (${cardCountNum})`;
        const btnWrap = document.createElement("div");
        btnWrap.style.cssText = "display:flex;gap:6px;";

      // 【新增：单行启用/禁用眼睛按钮】
      const toggleEyeBtn = document.createElement("button");
      toggleEyeBtn.innerHTML = c.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
      toggleEyeBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;" + (c.isDisabled ? "color:#999;" : "color:var(--color-main);");
      toggleEyeBtn.onclick = () => {
  const newDisableState = !c.isDisabled;
  M.toggleCategoryDisable(c.id, newDisableState);
  if(newDisableState){
    Toast.show(`已禁用分组「${c.name}」`);
  }else{
    Toast.show(`已启用分组「${c.name}」`);
  }
  renderGroupList(searchInput.value);
  if (self.panelEl) self.render(self.panelEl.firstElementChild);
};
        
      const upBtn = document.createElement("button");
upBtn.textContent = "↑";
upBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;color:var(--color-main);";
upBtn.onclick = () => {
  M.moveCategorySort(c.id, "up");
  renderGroupList(searchInput.value);
  if (self.panelEl) self.render(self.panelEl.firstElementChild);
};
const downBtn = document.createElement("button");
downBtn.textContent = "↓";
downBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;color:var(--color-main);";
downBtn.onclick = () => {
  M.moveCategorySort(c.id, "down");
  renderGroupList(searchInput.value);
  if (self.panelEl) self.render(self.panelEl.firstElementChild);
};
const renameGroupBtn = document.createElement("button");
renameGroupBtn.innerHTML = SVG_PENCIL;
renameGroupBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;color:var(--color-main);";

renameGroupBtn.onclick = () => {
  const newName = prompt("输入新的分组名称", c.name);
  if (newName && newName.trim()) {
    M.renameCategory(c.id, newName.trim());
    renderGroupList(searchInput.value);
    if (self.panelEl) self.render(self.panelEl.firstElementChild);
  }
};
const delBtn = document.createElement("button");
delBtn.innerHTML = SVG_TRASH;
delBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid #ff3b30;color:#ff3b30;background:transparent;border-radius:4px;cursor:pointer;";
delBtn.onclick = () => {
  const catsNow = M.getAuditCategories();
  if (catsNow.length <= 1) {
    Toast.show("至少保留一个分组");
    return;
  }
  if (c.cards.length > 0) {
    mask.remove();
    self.showTransferModal(c, catsNow, body, () => {
      renderGroupList(searchInput.value);
      if (self.panelEl) self.render(self.panelEl.firstElementChild);
    });
  } else {
    if (confirm(`确定删除空分组「${c.name}」？`)) {
      M.deleteCategory(c.id, null);
      renderGroupList(searchInput.value);
      if (self.panelEl) self.render(self.panelEl.firstElementChild);
    }
  }
};
// 先把眼睛按钮放进按钮组
btnWrap.appendChild(toggleEyeBtn);
btnWrap.appendChild(upBtn);
btnWrap.appendChild(downBtn);
btnWrap.appendChild(renameGroupBtn);
btnWrap.appendChild(delBtn);
        row.appendChild(checkEl);
        row.appendChild(nameSpan);
        row.appendChild(btnWrap);
        listContainer.appendChild(row);
      });
    }
    // 搜索框实时过滤
    searchInput.oninput = ()=>{
      renderGroupList(searchInput.value);
    };
    renderGroupList("");
    modal.appendChild(listContainer);
    //批量添加分组文本域 + 单行新增
    const batchAddWrap = document.createElement("div");
    batchAddWrap.style.cssText = "margin-top:8px;";
    const batchTextarea = document.createElement("textarea");
    batchTextarea.rows =4;
    batchTextarea.placeholder = "批量添加分组，每行输入一个分组名称";
    batchTextarea.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;resize:none;margin-bottom:8px;";
    const addRowWrap = document.createElement("div");
    addRowWrap.style.cssText = "display:flex;gap:8px;";
    const singleAddInput = document.createElement("input");
    singleAddInput.placeholder = "单个新分组名称";
    singleAddInput.style.cssText = "flex:1;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;";
       // 生成绝对不重复的随机 ID
    const generateUniqueId = () => "cat_" + Date.now() + "_" + Math.random().toString(36).substr(2, 6);

    const batchAddBtn = document.createElement("button");
    batchAddBtn.textContent = "批量解析新增";
    batchAddBtn.style.cssText = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    batchAddBtn.onclick = ()=>{
      const lines = batchTextarea.value.split(/\r?\n/).map(s=>s.trim()).filter(s=>!!s);
      if(lines.length ===0) return Toast.show("请输入分组名称，每行一个");
      let succCount =0;
      lines.forEach(name=>{
        if(!M.getAuditCategories().some(cat=>cat.name === name)){
          M.addCategory(name); // 恢复调用底层接口，确保底层数据被正常创建和持久化
          succCount++;
        }
      });
      
      // 【修复】：添加后立刻检查最新增加的分类，替换掉底层可能生成的重复 ID
      if (succCount > 0) {
        const catsNow = M.getAuditCategories();
        let checkCount = 0;
        for (let i = catsNow.length - 1; i >= 0 && checkCount < succCount; i--) {
          if (catsNow[i]) {
            catsNow[i].id = generateUniqueId();
            checkCount++;
          }
        }
        M.saveToStorage();
      }
      
      Toast.show(`解析完成，成功新增${succCount}个（已存在的自动跳过）`);
      batchTextarea.value = "";
      renderGroupList(searchInput.value);
      if (self.panelEl) self.render(self.panelEl.firstElementChild);
    };
    
    const singleAddBtn = document.createElement("button");
    singleAddBtn.textContent = "单个新增";
    singleAddBtn.style.cssText = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    singleAddBtn.onclick = ()=>{
      const name = singleAddInput.value.trim();
      if(!name) return Toast.show("请输入分组名称");
      if(M.getAuditCategories().some(cat=>cat.name === name)) return Toast.show("分组名称已存在");
      
      M.addCategory(name); // 恢复调用底层接口
      
      // 【修复】：替换掉底层刚才生成的重复 ID
      const catsNow = M.getAuditCategories();
      const newCat = catsNow[catsNow.length - 1];
      if (newCat && newCat.name === name) {
        newCat.id = generateUniqueId();
        M.saveToStorage();
      }
      
      singleAddInput.value = "";
      renderGroupList(searchInput.value);
      if (self.panelEl) self.render(self.panelEl.firstElementChild);
    };
    addRowWrap.appendChild(singleAddInput);
    addRowWrap.appendChild(singleAddBtn);
    addRowWrap.appendChild(batchAddBtn);
    batchAddWrap.appendChild(batchTextarea);
    batchAddWrap.appendChild(addRowWrap);
    modal.appendChild(batchAddWrap);
    mask.appendChild(modal);
    document.body.appendChild(mask);
    mask.onclick = (e) => { if (e.target === mask) mask.remove(); };
  },
  // 删除分类转移模态框
  showTransferModal(cat, categories, body, onSuccessCallback) {
    const mask = document.createElement("div");
    mask.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100001;";
    const modal = document.createElement("div");
    modal.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:80%;max-width:320px;box-shadow:0 4px 12px rgba(0,0,0,0.2);";
    modal.innerHTML = `<div style="font-weight:bold;margin-bottom:12px;color:var(--color-text);">转移字卡</div>
      <div style="font-size:13px;color:var(--color-text-2);margin-bottom:8px;">将「${cat.name}」中的 ${cat.cards.length} 张字卡转移到：</div>`;
    
    const sel = document.createElement("select");
sel.style.cssText = "width:100%;padding:8px;margin-bottom:16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);";
    categories.forEach(c => {
      if (c.id !== cat.id) {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        sel.appendChild(opt);
      }
    });
    modal.appendChild(sel);
    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:8px;justify-content:flex-end;";
    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "取消";
    cancelBtn.style.cssText = "padding:8px 16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;cursor:pointer;";
    cancelBtn.onclick = () => mask.remove();
    const confirmBtn = document.createElement("button");
    confirmBtn.textContent = "确认转移并删除";
    confirmBtn.style.cssText = "padding:8px 16px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:13px;cursor:pointer;";
    confirmBtn.onclick = () => {
      const targetCatId = sel.value;
      if (!targetCatId) return;
    
      AuditCardModule.deleteCategory(cat.id, targetCatId);
      Toast.show("分类已删除，字卡已转移");
      mask.remove();
      if (typeof onSuccessCallback === "function") onSuccessCallback();
      this.renderCardLib(body);
    };
    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(confirmBtn);
    modal.appendChild(btnRow);
    mask.appendChild(modal);
    document.body.appendChild(mask);
  },

  // ========== Tab4 设置【已升级：导出导入附带媒体附件】 ==========
        renderSettings(body) {
    if (!body || !body.isConnected) return;
    this._saveScroll("settings");
    body.innerHTML = "";
    const M = AuditCardModule;
    const cfg = M.auditConfig;
    const engine = cfg.dreamEngine;
    const float = cfg.floatBall;
    const sectionTitle = (text) => {
      const el = document.createElement("div");
      el.style.cssText = "font-weight:bold;font-size:13px;margin:14px 0 8px;color:var(--color-text);";
      el.textContent = text;
      return el;
    };
    const toggle = (label, checked, onChange) => {
  const wrap = document.createElement("label");
  wrap.style.cssText = "display:flex;align-items:center;gap:8px;padding:6px 0;font-size:13px;cursor:pointer;color:var(--color-text-2);";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.checked = checked;
  input.onchange = () => onChange(input.checked);
  wrap.appendChild(input);
  wrap.appendChild(document.createTextNode(label));
  return wrap;
};

    // 输入框右对齐布局
     const numberInputMinute = (label, secValue, onChangeSec) => {
  const wrap = document.createElement("div");
  wrap.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:6px 0;font-size:13px;";
  const span = document.createElement("span");
  span.style.cssText = "color:var(--color-text-2);";
  span.textContent = label;
  const input = document.createElement("input");
  input.type = "number";
  input.inputMode = "decimal";
  input.value = Math.round(secValue / 60);
  input.style.cssText = "width:42px;padding:4px 8px;border:1px solid var(--color-main);border-radius:6px;background:var(--color-bg);color:var(--color-main);font-size:12px;box-sizing:border-box;text-align:right;-webkit-appearance:none;-moz-appearance:textfield;appearance:textfield;";
  input.style.webkitAppearance = "none";
  input.style.MozAppearance = "textfield";
  input.style.appearance = "textfield";
  input.onchange = () => onChangeSec(Number(input.value)*60);
  wrap.appendChild(span);
  wrap.appendChild(input);
  return wrap;
};
  const numberInputRaw = (label, value, onChange) => {
  const wrap = document.createElement("div");
  wrap.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:6px 0;font-size:13px;";
  const span = document.createElement("span");
  span.style.cssText = "color:var(--color-text-2);";
  span.textContent = label;
  const input = document.createElement("input");
  input.type = "number";
  input.inputMode = "decimal";
  input.value = value;
  input.style.cssText = "width:42px;padding:4px 8px;border:1px solid var(--color-main);border-radius:6px;background:var(--color-bg);color:var(--color-main);font-size:12px;box-sizing:border-box;text-align:right;-webkit-appearance:none;-moz-appearance:textfield;appearance:textfield;";
  input.style.webkitAppearance = "none";
  input.style.MozAppearance = "textfield";
  input.style.appearance = "textfield";
  input.onchange = () => onChange(Number(input.value));
  wrap.appendChild(span);
  wrap.appendChild(input);
  return wrap;
};
    body.style.padding = "16px 18px";
    body.style.overflowY = "auto";
    body.style.minHeight = "0";
    body.style.scrollbarWidth = "none";
    body.style.msOverflowStyle = "none";
        const styleSetScroll = document.createElement("style");
    styleSetScroll.textContent = `#settingScroller::-webkit-scrollbar{display:none !important}`;
    body.id = "settingScroller";
    body.appendChild(styleSetScroll);
    if (!document.getElementById("audit-hide-number-spinner-style")) {
      const spinStyle = document.createElement("style");
      spinStyle.id = "audit-hide-number-spinner-style";
      spinStyle.textContent = `
        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none !important;
          margin: 0 !important;
          display: none !important;
        }
        input[type="number"] {
          -webkit-appearance: none !important;
          -moz-appearance: textfield !important;
          appearance: textfield !important;
        }
      `;
      document.head.appendChild(spinStyle);
    }

    // -------- 悬浮球设置 --------
    body.appendChild(sectionTitle("悬浮球"));
    body.appendChild(toggle("启用悬浮球", float.enable, v => {
      float.enable = v;
      M.saveToStorage();
      this.updateFloatBallStyle();
    }));
    const colorRow = document.createElement("div");
    colorRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:6px 0;font-size:13px;";
    colorRow.innerHTML = `<span style="color:var(--color-text-2)">悬浮球颜色</span>`;
    const colorWrap = document.createElement("div");
    colorWrap.style.cssText = "display:flex;align-items:center;gap:8px;";
    const colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.value = float.color;
    colorInput.style.cssText = "width:40px;height:28px;border:none;padding:0;cursor:pointer;";
      colorInput.oninput = () => {
      float.color = colorInput.value;
      this.updateFloatBallStyle();
    };
    colorInput.onchange = () => {
      M.saveToStorage();
    };
    const resetColorBtn = document.createElement("button");
resetColorBtn.textContent = "默认";
resetColorBtn.style = "padding:4px 8px;border:1px solid var(--color-main);border-radius:6px;background:transparent;color:var(--color-main);font-size:11px;cursor:pointer;";
 resetColorBtn.onclick = () => {
      float.color = "#7c68ee";
      colorInput.value = float.color;
      M.saveToStorage();
      this.updateFloatBallStyle();
    };
    colorWrap.appendChild(colorInput);
    colorWrap.appendChild(resetColorBtn);
    colorRow.appendChild(colorWrap);
    body.appendChild(colorRow);

    const sizeRow = document.createElement("div");
    sizeRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:6px 0;font-size:13px;";
    const sizeLabel = document.createElement("span");
    sizeLabel.style.cssText = "color:var(--color-text-2);";
    sizeLabel.textContent = `大小 ${float.size}px`;
    const sizeWrap = document.createElement("div");
    sizeWrap.style.cssText = "display:flex;align-items:center;gap:8px;";
    const sizeSlider = document.createElement("input");
    sizeSlider.type = "range";
    sizeSlider.min = 32;
    sizeSlider.max = 80;
    sizeSlider.value = float.size;
    sizeSlider.style.width = "100px";
    sizeSlider.style.touchAction = "manipulation";
    sizeSlider.oninput = () => {
      float.size = Number(sizeSlider.value);
      sizeLabel.textContent = `大小 ${float.size}px`;
      this.updateFloatBallStyle();
    };
    sizeSlider.onchange = () => {
      M.saveToStorage();
    };
    const resetSizeBtn = document.createElement("button");
resetSizeBtn.textContent = "默认";
resetSizeBtn.style = "padding:4px 8px;border:1px solid var(--color-main);border-radius:6px;background:transparent;color:var(--color-main);font-size:11px;cursor:pointer;";
resetSizeBtn.onclick = () => {
      float.size = 48;
      sizeSlider.value = 48;
      sizeLabel.textContent = `大小 48px`;
      M.saveToStorage();
      this.updateFloatBallStyle();
    };
    sizeWrap.appendChild(sizeSlider);
    sizeWrap.appendChild(resetSizeBtn);
    sizeRow.appendChild(sizeLabel);
    sizeRow.appendChild(sizeWrap);
    body.appendChild(sizeRow);

    const avatarRow = document.createElement("div");
    avatarRow.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:6px 0;font-size:13px;";
    avatarRow.innerHTML = `<span style="color:var(--color-text-2)">自定义头像</span>`;
    const avatarWrap = document.createElement("div");
    avatarWrap.style.cssText = "display:flex;align-items:center;gap:8px;";
    const avatarPreview = document.createElement("div");
    avatarPreview.style.cssText = `
      width:40px;height:40px;border-radius:50%;overflow:hidden;border:1px solid var(--color-border);
      background:#eee;
    `;
    if (float.avatarBase64) {
      avatarPreview.innerHTML = `<img src="${float.avatarBase64}" style="width:100%;height:100%;object-fit:cover;">`;
    }
    const uploadBtn = document.createElement("button");
    uploadBtn.textContent = "上传";
    uploadBtn.style = "padding:4px 8px;border:1px solid var(--color-main);border-radius:6px;background:transparent;color:var(--color-main);font-size:11px;cursor:pointer;";
        uploadBtn.onclick = () => {
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.onchange = async (ev) => {
        const file = ev.target.files[0];
        if (!file) { fileInput.remove(); return; }
        // ========== 圆形裁剪弹窗 ==========
        const reader = new FileReader();
        reader.onload = (e)=>{
          const img = new Image();
          img.onload = ()=>{
            const CANVAS = 220;
            const modal = document.createElement('div');
            modal.style.cssText = `position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;z-index:100003;`;
            modal.innerHTML = `
              <div style="background:#fff;border-radius:14px;padding:18px;width:340px;max-width:92vw;box-shadow:0 20px 40px rgba(0,0,0,.2);">
                <div style="font-weight:600;font-size:14px;margin-bottom:14px;text-align:center;color:#111827;">裁剪悬浮球头像（圆形）</div>
                <div style="position:relative;width:220px;height:220px;margin:0 auto 14px;background:#f3f4f6;overflow:hidden;">
                  <canvas width="${CANVAS}" height="${CANVAS}" style="display:block;width:220px;height:220px;"></canvas>
                  <div style="position:absolute;inset:0;pointer-events:none;box-shadow:0 0 0 2000px rgba(0,0,0,.35);border-radius:50%;"></div>
                </div>
                <div style="padding:0 10px;margin-bottom:14px;">
                  <input type="range" min="1" max="3" step="0.01" value="1" style="width:100%;">
                </div>
                <div style="display:flex;gap:8px;justify-content:center;">
                  <button class="cropper-cancel" style="padding:8px 14px;border-radius:8px;border:1px solid #d1d5db;background:#fff;cursor:pointer;">取消</button>
                  <button class="cropper-confirm" style="padding:8px 14px;border-radius:8px;border:none;background:#3b82f6;color:#fff;cursor:pointer;">确认</button>
                </div>
              </div>
            `;
            document.body.appendChild(modal);
            const canvasEl = modal.querySelector("canvas");
            const ctx = canvasEl.getContext("2d");
            const slider = modal.querySelector('input[type="range"]');
            let zoom = 1;
            let offsetX = 0, offsetY =0;
            let dragging = false, dsx=0,dsy=0,dox=0,doy=0;
            function draw(){
              ctx.clearRect(0,0,CANVAS,CANVAS);
              const minScale = Math.max(CANVAS/img.width, CANVAS/img.height);
              const scale = minScale * zoom;
              const drawW = img.width*scale;
              const drawH = img.height*scale;
              const dx = (CANVAS - drawW)/2 + offsetX;
              const dy = (CANVAS - drawH)/2 + offsetY;
              ctx.drawImage(img, dx, dy, drawW, drawH);
            }
            slider.oninput = ()=>{
              zoom = Number(slider.value); draw();
            };
            const startDrag = (pe)=>{
              const p = pe.touches ? pe.touches[0] : pe;
              dragging = true;
              dsx = p.clientX; dsy = p.clientY;
              dox = offsetX; doy = offsetY;
            };
            const moveDrag = (pe)=>{
              if(!dragging) return;
              const p = pe.touches ? pe.touches[0] : pe;
              offsetX = dox + (p.clientX - dsx);
              offsetY = doy + (p.clientY - dsy);
              draw();
              if(pe.cancelable && pe.touches) pe.preventDefault();
            };
            const endDrag = ()=>{ dragging = false; };
            canvasEl.addEventListener("mousedown", startDrag);
            canvasEl.addEventListener("touchstart", startDrag, {passive:true});
            document.addEventListener("mousemove", moveDrag);
            document.addEventListener("touchmove", moveDrag, {passive:false});
            document.addEventListener("mouseup", endDrag);
            document.addEventListener("touchend", endDrag);
            modal.querySelector(".cropper-cancel").onclick = ()=>{ modal.remove(); };
            modal.querySelector(".cropper-confirm").onclick = ()=>{
              const outSize = 192;
              const outCanvas = document.createElement("canvas");
              outCanvas.width = outSize; outCanvas.height = outSize;
              const octx = outCanvas.getContext("2d");
              octx.beginPath();
              octx.arc(outSize/2, outSize/2, outSize/2, 0, Math.PI*2);
              octx.clip();
              const scaleOut = outSize / CANVAS;
              const minScale = Math.max(CANVAS/img.width, CANVAS/img.height);
              const scale = minScale * zoom;
              const drawW = img.width*scale;
              const drawH = img.height*scale;
              const dx = (CANVAS - drawW)/2 + offsetX;
              const dy = (CANVAS - drawH)/2 + offsetY;
              octx.drawImage(img, dx*scaleOut, dy*scaleOut, drawW*scaleOut, drawH*scaleOut);
              float.avatarBase64 = outCanvas.toDataURL("image/png");
              M.saveToStorage();
              Toast.show("头像已更新");
              this.updateFloatBallStyle();
              this.renderSettings(body);
              modal.remove();
            };
            draw();
          };
          img.onerror = ()=>{ Toast.show("图片读取失败","#b91c1c"); };
          img.src = e.target.result;
        };
        reader.readAsDataURL(file);
        fileInput.remove();
      };
      fileInput.click();
    };
    const resetAvatarBtn = document.createElement("button");
resetAvatarBtn.textContent = "默认";
resetAvatarBtn.style = "padding:4px 8px;border:1px solid var(--color-main);border-radius:6px;background:transparent;color:var(--color-main);font-size:11px;cursor:pointer;";
 resetAvatarBtn.onclick = () => {
      float.avatarBase64 = "";
      M.saveToStorage();
      Toast.show("已恢复默认头像");
      this.updateFloatBallStyle();
      this.renderSettings(body);
    };
    avatarWrap.appendChild(avatarPreview);
    avatarWrap.appendChild(uploadBtn);
    avatarWrap.appendChild(resetAvatarBtn);
    avatarRow.appendChild(avatarWrap);
    body.appendChild(avatarRow);

    // -------- 梦角引擎 --------
    body.appendChild(sectionTitle("梦角拟人引擎"));
    body.appendChild(toggle("抓取聊天生成申请", engine.enableGrabChat, v => {
      engine.enableGrabChat = v;
      M.saveToStorage();
      M.restartEngineTimer();
    }));
    body.appendChild(toggle("混沌随机变更", engine.enableChaos, v => {
      engine.enableChaos = v;
      M.saveToStorage();
      M.restartEngineTimer();
    }));
    body.appendChild(toggle("主动发消息", engine.enableActiveSend, v => {
      engine.enableActiveSend = v;
      M.saveToStorage();
      M.restartEngineTimer();
    }));
    body.appendChild(sectionTitle("引擎参数"));
    body.appendChild(numberInputMinute("巡检周期(分)", engine.scanIntervalSec, v => { engine.scanIntervalSec = v; M.saveToStorage(); }));
    body.appendChild(numberInputRaw("基础触发概率", engine.baseProb, v => { engine.baseProb = v; M.saveToStorage(); }));
    body.appendChild(numberInputRaw("情绪命中概率", engine.emotionProb, v => { engine.emotionProb = v; M.saveToStorage(); }));
    body.appendChild(numberInputRaw("混沌操作概率", engine.chaosProb, v => { engine.chaosProb = v; M.saveToStorage(); }));
    body.appendChild(numberInputRaw("主动发送概率", engine.activeSendProb, v => { engine.activeSendProb = v; M.saveToStorage(); }));
    body.appendChild(numberInputRaw("主动发送冷却(分)", engine.activeSendCoolDownMs / 60000, v => {engine.activeSendCoolDownMs = v * 60000;M.saveToStorage();}));
    body.appendChild(numberInputRaw("待审上限(条)", engine.pendingMax, v => { engine.pendingMax = v; M.saveToStorage(); }));
    body.appendChild(numberInputRaw("冷却时间(分)", engine.applyCoolDownMs / 60000, v => {const val = Math.max(1, Number(v));engine.applyCoolDownMs = val * 60000;M.saveToStorage();}));
    // -------- 其他设置 --------
    body.appendChild(sectionTitle("通知与调试"));
    body.appendChild(toggle("浏览器通知", cfg.notification.enable, v => { cfg.notification.enable = v; M.saveToStorage(); }));
    body.appendChild(toggle("debug 日志", cfg.debug, v => { cfg.debug = v; M.saveToStorage(); }));

    body.appendChild(sectionTitle("数据导入导出（已增强：附带媒体附件）"));
    const tipEl = document.createElement("div");
    tipEl.style.cssText = "font-size:11px;color:var(--color-text-2);margin-bottom:8px;line-height:1.5;";
    tipEl.textContent = "✅ 增强模式：导出备份自动附带全部图片/语音媒体，跨设备导入可完整恢复；文件体积会随媒体数量增大。";
    body.appendChild(tipEl);

    const exportBtn = document.createElement("button");
    exportBtn.textContent = "导出 JSON（含媒体）";
    exportBtn.style = "width:100%;padding:10px;margin-bottom:8px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;touch-action:manipulation;";
    exportBtn.onclick = async () => {
      Toast.show("正在打包备份，包含媒体文件...");
      const data = {
        customCards: M.cardGroups.custom.list,
        auditReportCategories: M.cardGroups.auditReport.categories,
        pendingApply: M.pendingApply,
        auditHistory: M.auditHistory,
        auditConfig: M.auditConfig,
        exportTime: new Date().toISOString()
      };
      // 增强补丁：附加全部媒体base64
      data._mediaAttach = await exportAllMediaToBase64Map();

      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      a.href = url;
      a.download = `audit-backup-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
      Toast.show("导出完成！备份已包含全部图片语音媒体");
    };

    const importBtn = document.createElement("button");
    importBtn.textContent = "导入 JSON（自动恢复媒体）";
    importBtn.style = "width:100%;padding:10px;border:none;border-radius:8px;border:1px solid var(--color-border);background:transparent;color:var(--color-text);font-size:12px;cursor:pointer;touch-action:manipulation;";
    importBtn.onclick = () => {
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "application/json";
      fileInput.onchange = async () => {
        const file = fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const data = JSON.parse(reader.result);
          if (!data || typeof data !== "object") {
  Toast.show("备份文件无效");
  return;
}
            if (!confirm("导入将覆盖当前字卡、待审与历史数据，确定继续？\n新版本备份会自动恢复图片语音媒体。")) return;
            
            // 增强补丁：优先恢复媒体附件
            if (data._mediaAttach && typeof data._mediaAttach === "object") {
              Toast.show("正在恢复媒体文件，请稍候...");
              await importMediaBase64Map(data._mediaAttach);
              delete data._mediaAttach;
            }

            M.cardGroups.custom.list = data.customCards || [];
            M.cardGroups.auditReport.categories = Array.isArray(data.auditReportCategories)
  ? data.auditReportCategories
  : [
      { id: "default", name: "默认分类", sort: 0, isDisabled: false, expanded: true, cards: [] }
    ];
            M.pendingApply = data.pendingApply || [];
            M.auditHistory = data.auditHistory || [];
            if (data.auditConfig) M.auditConfig = { ...M.auditConfig, ...data.auditConfig };
            await M.saveToStorage();
Toast.show("导入成功，媒体附件已恢复");
// 导入完成后立刻刷新悬浮球样式（头像、颜色、大小）
this.updateFloatBallStyle();
this.render(this.panelEl.firstElementChild);
          } catch (e) {
            Toast.show("导入失败：文件格式错误");
            console.error(e);
          }
        };
        reader.readAsText(file);
        fileInput.remove();
      };
      fileInput.click();
    };
        body.appendChild(exportBtn);
    body.appendChild(importBtn);
    this._restoreScroll("settings");
  }
};

window.AuditPanelModule = AuditPanelModule;
AuditPanelModule.init();
export { AuditPanelModule };
