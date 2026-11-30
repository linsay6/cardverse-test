import { EventBus } from './core/context.js';
import { Toast } from './core/toast.js';
import { Store } from './core/store.js';

const SVG_TRASH = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"></path><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>`;
const SVG_PENCIL = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"></path><path d="m15 6 4 4"></path></svg>`;
const SVG_EYE_OPEN = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>`;
const SVG_EYE_CLOSED = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>`;
const SVG_SEND = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>`;
const SVG_BATCH_DELETE = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;

export const CardEditorModule = {
  rootEl: null,
  activeTab: "custom",
  activeSubgroupId: null,
  inSubgroupDetail: false,
  activeGlobalSub: null,
  globalSubList:[
    {sgId:"custom-global-main",label:"主字卡"},
    {sgId:"custom-global-kaomoji",label:"颜文字"},
    {sgId:"custom-global-emoji",label:"emoji"},
    {sgId:"custom-global-sticker",label:"表情包"},
    {sgId:"custom-global-img",label:"图片"},
    {sgId:"custom-global-pat",label:"拍一拍"},
    {sgId:"custom-global-voice",label:"语音"},
    {sgId:"custom-global-free",label:"梦角自由造句"},
  ],
  _cardSearch: "",
  _selectedCards: new Set(),

  moduleMeta: [
    { subgroupId:"custom-global", name:"公用字卡", type:"A", desc:"公用字卡总入口，点击进入选择子分类" },
    { subgroupId:"custom-global-main", name:"主字卡", type:"A", desc:"公用‑主字卡，普通对话话术，所有联系人可用" },
    { subgroupId:"custom-global-kaomoji", name:"颜文字", type:"A", desc:"公用‑颜文字，各种(๑•̀ㅂ•́)و✧颜文字" },
    { subgroupId:"custom-global-emoji", name:"emoji", type:"A", desc:"公用‑emoji表情符号" },
    { subgroupId:"custom-global-sticker", name:"表情包", type:"A", desc:"公用‑表情包，存储表情包url地址" },
    { subgroupId:"custom-global-img", name:"图片", type:"A", desc:"公用‑图片，图片链接地址" },
    { subgroupId:"custom-global-pat", name:"拍一拍", type:"A", desc:"公用‑拍一拍，拍一拍触发文案" },
    { subgroupId:"custom-global-voice", name:"语音", type:"A", desc:"公用‑语音，语音资源链接" },
    { subgroupId:"custom-global-free", name:"梦角自由造句", type:"A", desc:"公用‑梦角自由造句，供AI自由输出参考句" },

    { subgroupId:"custom-contact", name:"专属字卡", type:"A", desc:"专属字卡\n只有当前桌面绑定的联系人才能使用" },
    { subgroupId:"custom-fun-global", name:"其他互动功能字卡·公用", type:"A", desc:"其他互动功能字卡·公用\n添加的功能字卡 · 每个桌面的联系人都能使用" },
    { subgroupId:"custom-fun-contact", name:"其他互动功能字卡·专属", type:"A", desc:"其他互动功能字卡·专属\n添加的功能字卡 · 只有当前桌面的联系人能使用" },
    { subgroupId:"custom-trace", name:"寻踪日常·我的添加", type:"B", desc:"寻踪日常·我的添加\n你添加的地点/做的事/说的话" },
    { subgroupId:"custom-love-words", name:"今日情话·我的添加", type:"C", desc:"今日情话·我的添加\n你添加的桌面每日情话" },
    { subgroupId:"custom-ask-open", name:"TA的询问·我的添加", type:"D", desc:"TA的询问·我的添加\n你添加的开放式提问" },
    { subgroupId:"custom-ask-choice", name:"TA的小问题·我的添加", type:"E", desc:"TA的小问题·我的添加\n你添加的选择题" },
    { subgroupId:"custom-curious", name:"TA的好奇·我的添加", type:"A", desc:"TA的好奇·我的添加\n你添加的好奇提问" },
    { subgroupId:"custom-complain", name:"TA的吐槽·我的添加", type:"A", desc:"TA的吐槽·我的添加\n你添加的吐槽字卡" },
    { subgroupId:"custom-check", name:"TA的查岗·我的添加", type:"A", desc:"TA的查岗·我的添加\n你添加的查岗问题" },
    { subgroupId:"custom-invite", name:"TA的邀请·我的添加", type:"A", desc:"TA的邀请·我的添加\n你添加的邀请话术" }
  ],

  getModuleMeta(sgId){
    return this.moduleMeta.find(m=>m.subgroupId === sgId) ?? {type:"A",desc:""};
  },

  getTabTotalCardCount(tabKey, contactId) {
    const M = window.AuditCardModule;
    const group = M.cardGroups[tabKey];
    if(!group || !group.subgroups) return 0;
    let total = 0;
    group.subgroups.forEach(sg=>{
      if(sg.scope === "global"){
        total += sg.list.length;
      }else if(contactId){
        total += sg.list.filter(c=>c.contactId === contactId).length;
      }
    })
    return total;
  },

  getSubgroupCardCount(tabKey, sgId, contactId) {
    const M = window.AuditCardModule;
    const list = M.getSubgroupCards(tabKey, sgId, contactId);
    return list.length;
  },

  showManageGroupsModal() {
    const M = window.AuditCardModule;
    const self = this;
    const mask = document.createElement("div");
    mask.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100002;";
    const modal = document.createElement("div");
    modal.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:85%;max-width:480px;max-height:85vh;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.2);display:flex;flex-direction:column;";

    const header = document.createElement("div");
    header.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;";
    header.innerHTML = `<div style="font-weight:bold;font-size:15px;color:var(--color-text);">管理分组</div>`;
    const closeBtn = document.createElement("button");
    closeBtn.innerHTML = "×";
    closeBtn.style.cssText = "border:none;background:none;font-size:20px;cursor:pointer;color:var(--color-text-2);";
    closeBtn.onclick = () => mask.remove();
    header.appendChild(closeBtn);
    modal.appendChild(header);

    const searchWrap = document.createElement("div");
    searchWrap.style.cssText = "margin-bottom:12px;";
    const searchInput = document.createElement("input");
    searchInput.placeholder = "🔍搜索分组名称";
    searchInput.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;";
    searchWrap.appendChild(searchInput);
    modal.appendChild(searchWrap);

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
      self.render();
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
      self.render();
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
          self.showTransferModal(cat, catsAll, ()=>{
            renderGroupList();
            self.render();
          });
        }else{
          M.deleteCategory(cat.id,null);
        }
      });
      renderGroupList();
      self.render();
    };

    batchOpWrap.appendChild(batchEnableBtn);
    batchOpWrap.appendChild(batchDisableBtn);
    batchOpWrap.appendChild(batchDelBtn);
    modal.appendChild(batchOpWrap);

    const listContainer = document.createElement("div");
    listContainer.style.cssText = "flex:1;overflow-y:auto;margin-bottom:14px;min-height:120px;";

    function renderGroupList(filterText="") {
      listContainer.innerHTML = "";
      const cats = M.getAuditCategories();
      const kw = filterText.toLowerCase().trim();
      cats.forEach(c => {
        if(kw && !c.name.toLowerCase().includes(kw)) return;
        const row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--color-border);" + (c.isDisabled ? "opacity:0.6;" : "");

        const checkEl = document.createElement("input");
        checkEl.type = "checkbox";
        checkEl.className = "group-check";
        checkEl.dataset.catid = c.id;
        checkEl.style.cssText = "margin:0;";

        const nameSpan = document.createElement("span");
        nameSpan.style.cssText = "font-size:13px;color:var(--color-text);flex:1;" + (c.isDisabled ? "text-decoration:line-through;" : "");
        nameSpan.textContent = c.name;

        const btnWrap = document.createElement("div");
        btnWrap.style.cssText = "display:flex;gap:6px;";

        const upBtn = document.createElement("button");
        upBtn.textContent = "↑";
        upBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
        upBtn.onclick = () => {
          M.moveCategorySort(c.id, "up");
          renderGroupList(searchInput.value);
          self.render();
        };

        const downBtn = document.createElement("button");
        downBtn.textContent = "↓";
        downBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
        downBtn.onclick = () => {
          M.moveCategorySort(c.id, "down");
          renderGroupList(searchInput.value);
          self.render();
        };

        const renameGroupBtn = document.createElement("button");
        renameGroupBtn.innerHTML = SVG_PENCIL;
        renameGroupBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
        renameGroupBtn.onclick = () => {
          const newName = prompt("输入新的分组名称", c.name);
          if (newName && newName.trim()) {
            M.renameCategory(c.id, newName.trim());
            renderGroupList(searchInput.value);
            self.render();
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
            self.showTransferModal(c, catsNow, () => {
              renderGroupList(searchInput.value);
              self.render();
            });
          } else {
            if (confirm(`确定删除空分组「${c.name}」？`)) {
              M.deleteCategory(c.id, null);
              renderGroupList(searchInput.value);
              self.render();
            }
          }
        };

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

    searchInput.oninput = ()=>{
      renderGroupList(searchInput.value);
    };
    renderGroupList("");
    modal.appendChild(listContainer);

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
    const batchAddBtn = document.createElement("button");
    batchAddBtn.textContent = "批量解析新增";
    batchAddBtn.style.cssText = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    batchAddBtn.onclick = ()=>{
      const lines = batchTextarea.value.split(/\r?\n/).map(s=>s.trim()).filter(s=>!!s);
      if(lines.length ===0) return Toast.show("请输入分组名称，每行一个");
      let succCount =0;
      lines.forEach(name=>{
        const exists = M.getAuditCategories().some(cat=>cat.name === name);
        if(!exists){
          M.addCategory(name);
          succCount++;
        }
      });
      Toast.show(`解析完成，成功新增${succCount}个（已存在的自动跳过）`);
      batchTextarea.value = "";
      renderGroupList(searchInput.value);
      self.render();
    };

    const singleAddBtn = document.createElement("button");
    singleAddBtn.textContent = "单个新增";
    singleAddBtn.style.cssText = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    singleAddBtn.onclick = ()=>{
      const name = singleAddInput.value.trim();
      if(!name) return Toast.show("请输入分组名称");
      if(M.getAuditCategories().some(cat=>cat.name === name)) return Toast.show("分组名称已存在");
      M.addCategory(name);
      singleAddInput.value = "";
      renderGroupList(searchInput.value);
      self.render();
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

  showTransferModal(cat, categories, onSuccessCallback) {
    const M = window.AuditCardModule;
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
      M.deleteCategory(cat.id, targetCatId);
      Toast.show("分类已删除，字卡已转移");
      mask.remove();
      if (typeof onSuccessCallback === "function") onSuccessCallback();
      this.render();
    };

    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(confirmBtn);
    modal.appendChild(btnRow);
    mask.appendChild(modal);
    document.body.appendChild(mask);
  },

  init(containerSelector) {
    this.rootEl = document.querySelector(containerSelector);
    if (!this.rootEl) {
      console.error("字卡编辑容器找不到", containerSelector);
      return;
    }
    const M = window.AuditCardModule;
    const customGroup = M.cardGroups.custom;
    this.globalSubList.forEach(sub=>{
      const exist = customGroup.subgroups.find(sg=>sg.subgroupId === sub.sgId);
      if(!exist){
        customGroup.subgroups.push({
          subgroupId: sub.sgId,
          name: sub.label,
          scope:"global",
          isGroupDisabled:false,
          list:[]
        });
      }
    });
    M.saveToStorage();

    this.render();
    EventBus.on("themeChange", () => this.render());
    EventBus.on("my-audit-data-updated", () => this.render());
  },

  render() {
    if (!this.rootEl || !window.AuditCardModule) return;
    this.rootEl.style.overflowY = "auto";
    this.rootEl.style.scrollbarWidth = "none";
    this.rootEl.style.msOverflowStyle = "none";
    if(!document.getElementById("hide-scrollbar-style")) {
      const style = document.createElement("style");
      style.id = "hide-scrollbar-style";
      style.innerHTML = `#tab-card::-webkit-scrollbar { display: none !important; }`;
      document.head.appendChild(style);
    }
    this.rootEl.innerHTML = "";
    const wrap = document.createElement('div');
    wrap.style.padding = "14px";

    if(!this.inSubgroupDetail){
      const tabKeys = ["custom", "system", "auditReport"];
      const tabNames = {
        custom: "自定义字卡",
        system: "系统预设字卡",
        auditReport: "审核报告字卡"
      };
      const contactId = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
      let tabHtml = `
      <div style="position:sticky;position:-webkit-sticky;top:-14px;margin:-14px -14px 14px -14px;padding:14px;background:var(--color-bg);z-index:10;box-shadow:0 2px 6px rgba(0,0,0,0.06);">
          <div style="display:flex;gap:6px;margin-bottom:14px;justify-content:center;flex-shrink:0;">`;
      tabKeys.forEach(k=>{
        const active = this.activeTab === k
          ? "background:var(--color-main);color:#fff"
          : "background:var(--color-bg);color:var(--color-text);border:1px solid var(--color-border)";
        let badge = "";
        if(k === "custom" || k === "system"){
          const count = this.getTabTotalCardCount(k, contactId);
          badge = `<span style="margin-left:6px;padding:1px 6px;border-radius:99px;background:rgba(255,255,255,0.25);font-size:11px">${count}</span>`;
        }else if(k === "auditReport"){
          const count = window.AuditCardModule.getAuditCardCount();
          badge = `<span style="margin-left:6px;padding:1px 6px;border-radius:99px;background:rgba(255,255,255,0.25);font-size:11px">${count}</span>`;
        }
        tabHtml += `<button data-tab-key="${k}" style="padding:6px 10px;border-radius:99px;border:none;${active};display:flex;align-items:center">${tabNames[k]}${badge}</button>`;
      })
      tabHtml += `</div>`;
      if(this.activeTab !== "auditReport"){
          tabHtml += `
          <input id="top-main-search" placeholder="搜索当前分类下所有字卡标题/内容..." value="${this._cardSearch||""}"
          style="width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg);color:var(--color-text);font-size:13px;">`;
      }
      tabHtml += `</div>`;
      wrap.innerHTML = tabHtml;

      const topSearch = wrap.querySelector("#top-main-search");
      if(topSearch){
          topSearch.oninput = ()=>{
              this._cardSearch = topSearch.value.trim();
              this.render();
          }
      }
    }else{
      wrap.innerHTML = "";
    }

    const M = window.AuditCardModule;

    if(this.activeTab === "auditReport"){
      const categories = M.getAuditCategories();
      const kw = this._cardSearch || "";
      const selectedCards = this._selectedCards || new Set();

      const head = document.createElement("div");
      head.style.cssText = `padding:12px 0;flex-shrink:0;border-bottom:1px solid var(--color-border);display:flex;flex-direction:column;gap:8px;`;
      const searchInput = document.createElement("input");
      searchInput.placeholder = "搜索字卡内容...";
      searchInput.value = kw;
      searchInput.style.cssText = `width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;`;
      searchInput.oninput = () => {
          this._cardSearch = searchInput.value.trim();
          this.render();
      };

      const textarea = document.createElement("textarea");
      textarea.rows = 3;
      textarea.placeholder = "逐行输入字卡，每行一条，可批量添加或提交审核";
      textarea.style.cssText = `width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;resize:none;`;

      const opRow = document.createElement("div");
      opRow.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
      const catSelect = document.createElement("select");
      categories.forEach(c => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        catSelect.appendChild(opt);
      });
      catSelect.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;";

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
        this.render();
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
        this.render();
      };
      opRow.appendChild(catSelect);
      opRow.appendChild(batchAddBtn);
      opRow.appendChild(submitAuditBtn);
      head.appendChild(searchInput);
      head.appendChild(textarea);
      head.appendChild(opRow);

      const batchBar = document.createElement("div");
      batchBar.style.cssText = `display:flex;gap:6px;padding:10px 0;flex-wrap:wrap;align-items:center;font-size:12px;border-bottom:1px solid var(--color-border);flex-shrink:0;`;
      const allCheck = document.createElement("label");
      allCheck.style.cssText = "display:flex;align-items:center;gap:4px;cursor:pointer;";
      const allCheckInput = document.createElement("input");
      allCheckInput.type = "checkbox";
      const allCards = M.getAllAuditCards();
      const filteredCards = kw ? allCards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase())) : allCards;
      allCheckInput.checked = filteredCards.length > 0 && filteredCards.every(c => this._selectedCards.has(c.id));
      allCheckInput.onchange = () => {
        if (allCheckInput.checked) filteredCards.forEach(c => this._selectedCards.add(c.id));
        else this._selectedCards.clear();
        this.render();
      };
      allCheck.appendChild(allCheckInput);
      allCheck.appendChild(document.createTextNode("全选"));

      const dedupBtn = document.createElement("button");
      dedupBtn.textContent = "一键去重";
      dedupBtn.style = "padding:5px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;";
      dedupBtn.onclick = () => {
        if(categories.length === 0){ Toast.show("暂无分类"); return; }
        const catNameList = categories.map((c,idx)=>`${idx}: ${c.name}`).join("\n");
        const inputVal = prompt(`选择需要去重的分类序号:\n${catNameList}`,"0");
        if(inputVal === null) return;
        const selIdx = Number(inputVal);
        if(Number.isNaN(selIdx) || selIdx < 0 || selIdx >= categories.length){ Toast.show("输入序号无效"); return; }
        const targetCat = categories[selIdx];
        const count = M.deduplicateCategory(targetCat.id);
        Toast.show(`去重完成【${targetCat.name}】，剩余 ${count} 张`);
        this.render();
      };

      const moveWrap = document.createElement("span");
      moveWrap.style.cssText = "display:flex;gap:4px;align-items:center;";
      const moveSel = document.createElement("select");
      categories.forEach(c => {
        const opt = document.createElement("option"); opt.value = c.id; opt.textContent = c.name; moveSel.appendChild(opt);
      });
      moveSel.style.fontSize = "11px";
      const moveBtn = document.createElement("button");
      moveBtn.textContent = "批量转移";
      moveBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;";
      moveBtn.onclick = ()=>{
        const targetCat = moveSel.value;
        const selArr = Array.from(this._selectedCards);
        if(!selArr.length){Toast.show("请勾选字卡");return;}
        selArr.forEach(cardId=>{
          const info = allCards.find(x=>x.id===cardId);
          if(info && info.categoryId !== targetCat){
            M.moveCard(cardId, info.categoryId, targetCat);
          }
        });
        this._selectedCards.clear();
        Toast.show(`已批量转移${selArr.length}张`);
        this.render();
      };
      moveWrap.appendChild(moveSel);
      moveWrap.appendChild(moveBtn);

      const batchDelCardsBtn = document.createElement("button");
      batchDelCardsBtn.innerHTML = SVG_BATCH_DELETE + " 批量删除";
      batchDelCardsBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
      batchDelCardsBtn.onclick = ()=>{
        const selArr = Array.from(this._selectedCards);
if(!selArr.length){
  Toast.show("请先勾选需要删除的字卡");
  return;
}
if(!confirm(`确定要批量删除选中的 ${selArr.length} 张字卡？删除后不可恢复！`)){
  return;
}
selArr.forEach(cardId=>{
  const info = allCards.find(x=>x.id===cardId);
  if(info){
    M.deleteCard(info.categoryId, info.id);
  }
});
this._selectedCards.clear();
Toast.show(`已批量删除 ${selArr.length} 张字卡`);
this.render();
};
batchBar.appendChild(allCheck);
batchBar.appendChild(dedupBtn);
batchBar.appendChild(moveWrap);
batchBar.appendChild(batchDelCardsBtn);
batchBar.appendChild(manageGroupBtn);

const listWrap = document.createElement("div");
listWrap.style.cssText = `flex:1;overflow-y:auto;min-height:0;padding:0;scrollbar-width:none;-ms-overflow-style:none;`;
const styleHideScroll = document.createElement("style");
styleHideScroll.textContent = `#scrollerHide::-webkit-scrollbar{display:none !important}`;
listWrap.id = "scrollerHide";
listWrap.appendChild(styleHideScroll);

if (categories.length === 0) {
  listWrap.innerHTML = `<div style="text-align:center;padding:24px 0;color:var(--color-text-2);font-size:13px">暂无分类</div>`;
} else {
  categories.forEach(cat => {
    const catEl = document.createElement("div");
    catEl.style.cssText = `border:1px solid var(--color-border);border-radius:12px;margin-bottom:10px;overflow:hidden;`;
    const catHead = document.createElement("div");
    catHead.style.cssText = `padding:8px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:color‑mix(in srgb, var(--color‑main) 8%, transparent);font‑size:13px;font‑weight:bold;color:var(--color‑text);`;
    const expandBtn = document.createElement("span");
    expandBtn.textContent = cat.expanded ? "▼" : "▶";
    expandBtn.style.cssText = "cursor:pointer;font‑size:11px;";
    expandBtn.onclick = () => {
      M.toggleCategoryExpand(cat.id);
      this.render();
    };
    const catDisableCheck = document.createElement("input");
    catDisableCheck.type = "checkbox";
    catDisableCheck.checked = !cat.isDisabled;
    catDisableCheck.onchange = ()=>{
      M.toggleCategoryDisable(cat.id, !catDisableCheck.checked);
      this.render();
    };

    const groupCheck = document.createElement("input");
    groupCheck.type = "checkbox";
    groupCheck.dataset.catId = cat.id;
    const showCardsGroup = kw
      ? cat.cards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase()))
      : cat.cards;
    const allSelectedInGroup = showCardsGroup.length>0 && showCardsGroup.every(c=>this._selectedCards.has(c.id));
    const someSelectedInGroup = showCardsGroup.some(c=>this._selectedCards.has(c.id));
    groupCheck.checked = allSelectedInGroup;
    groupCheck.indeterminate = !allSelectedInGroup && someSelectedInGroup;
    groupCheck.onchange = ()=>{
      if(groupCheck.checked){
        showCardsGroup.forEach(c=>this._selectedCards.add(c.id));
      }else{
        showCardsGroup.forEach(c=>this._selectedCards.delete(c.id));
      }
      this.render();
    };

    const catName = document.createElement("span");
    catName.textContent = `${cat.name} (${cat.cards.length})`;
    catName.style.flex = "1";

    const groupToggleBtn = document.createElement("button");
    const catGroupIsDisabled = cat.isDisabled;
    groupToggleBtn.innerHTML = catGroupIsDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
    groupToggleBtn.style = "padding:2px 5px;display:flex;align‑items:center;justify‑content:center;border:1px solid var(--color‑border);border‑radius:4px;background:var(--color‑bg);cursor:pointer;" + (catGroupIsDisabled ? "color:#999;" : "color:var(--color‑main);");
    groupToggleBtn.onclick = ()=>{
      M.toggleCategoryDisable(cat.id, !cat.isDisabled);
      Toast.show(cat.isDisabled ? `已启用分组「${cat.name}」` : `已禁用分组「${cat.name}」`);
      this.render();
    };

    const upBtn = document.createElement("button");
    upBtn.textContent = "↑";
    upBtn.style = "padding:2px 6px;border:1px solid var(--color‑border);border‑radius:4px;background:var(--color‑bg);font‑size:11px;cursor:pointer;";
    upBtn.onclick = () => { M.moveCategorySort(cat.id, "up"); this.render(); };
    const downBtn = document.createElement("button");
    downBtn.textContent = "↓";
    downBtn.style = "padding:2px 6px;border:1px solid var(--color‑border);border‑radius:4px;background:var(--color‑bg);font‑size:11px;cursor:pointer;";
    downBtn.onclick = () => { M.moveCategorySort(cat.id, "down"); this.render(); };
    const renameBtn = document.createElement("button");
    renameBtn.innerHTML = SVG_PENCIL;
    renameBtn.style = "padding:2px 6px;border:1px solid var(--color‑border);border‑radius:4px;background:var(--color‑bg);font‑size:11px;cursor:pointer;display:flex;align‑items:center;justify‑content:center;";
    renameBtn.onclick = () => {
      const name = prompt("输入新名称", cat.name);
      if (name) { M.renameCategory(cat.id, name.trim()); this.render(); }
    };
    const delBtn = document.createElement("button");
    delBtn.innerHTML = SVG_TRASH;
    delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;border‑radius:4px;background:transparent;color:#ff3b30;font‑size:11px;cursor:pointer;display:flex;align‑items:center;justify‑content:center;";
    delBtn.onclick = () => {
      if (cat.cards.length > 0) {
        const targetCatId = prompt(`分类【${cat.name}】存在字卡，请输入要迁移目标分类ID\n可选ID：${categories.filter(x=>x.id!==cat.id).map(i=>i.id).join(",")}`,"");
        if(!targetCatId) return;
        if(!M.deleteCategory(cat.id, targetCatId)) return;
      } else {
        if (!confirm(`确定删除空分类「${cat.name}」？`)) return;
        if(!M.deleteCategory(cat.id,null)) return;
      }
      Toast.show("分类已删除");
      this.render();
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
      cardList.style.cssText = `padding:6px 10px;${cat.isDisabled ? "opacity:0.6;" : ""}`;
      const showCards = kw ? cat.cards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase())) : cat.cards;
      if (showCards.length === 0) {
        cardList.innerHTML = `<div style="text‑align:center;padding:10px 0;color:var(--color‑text‑2);font‑size:12px">该分类暂无匹配字卡</div>`;
      } else {
        showCards.forEach(card => {
          const cardEl = document.createElement("div");
          cardEl.style.cssText = `padding:8px;border:1px solid var(--color‑border);border‑radius:8px;margin‑bottom:6px;${card.isDisabled ? "opacity:0.6;background:var(--color‑bg);" : ""}display:flex;align‑items:flex‑start;gap:6px;`;
          const ck = document.createElement("input");
          ck.type = "checkbox";
          ck.style.cssText = "margin‑top:2px";
          ck.checked = this._selectedCards.has(card.id);
          ck.onchange = ()=>{
            if(ck.checked) this._selectedCards.add(card.id);
            else this._selectedCards.delete(card.id);
            const gCheckDom = catHead.querySelector('input[type="checkbox"][data‑cat‑id="'+cat.id+'"]');
            if(gCheckDom){
              const curShow = kw
                ? cat.cards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase()))
                : cat.cards;
              const allSel = curShow.length>0 && curShow.every(c=>this._selectedCards.has(c.id));
              const someSel = curShow.some(c=>this._selectedCards.has(c.id));
              gCheckDom.checked = allSel;
              gCheckDom.indeterminate = !allSel && someSel;
            }
          };

          const textwrap = document.createElement("div");
          textwrap.style.cssText = "flex:1;min‑width:0;";
          let badgeHtml = "";
          if (card.isDisabled) {
            const by = card.disabledBy;
            const isBoth = by && by !== M.getMyNick();
            const badgeText = isBoth ? "双方禁用" : "单方禁用";
            badgeHtml = `<span style="font‑size:10px;padding:1px 4px;border‑radius:4px;background:#ff3b30;color:#fff;white‑space:nowrap;">${badgeText}</span>`;
          }
          const groupDisabled = cat.isDisabled;
          let finalLineThrough = (card.isDisabled || groupDisabled) ? 'text‑decoration:line‑through;' : '';
          let extraGroupBadge = "";
          if(groupDisabled && !card.isDisabled){
            extraGroupBadge = `<span style="font‑size:10px;padding:1px 4px;border‑radius:4px;background:#ff9500;color:#fff;margin‑left:4px;white‑space:nowrap;">分组禁用</span>`;
          }

          textwrap.innerHTML = `
            <div style="font‑size:12px;color:var(--color‑text‑2);overflow:hidden;white‑space:nowrap;text‑overflow:ellipsis;${finalLineThrough}">
              ${card.content}
            </div>
            <div style="text‑align:right;margin‑top:3px;">
              ${badgeHtml}${extraGroupBadge}
            </div>
          `;

          const ops = document.createElement("div");
          ops.style.cssText = "display:flex;gap:4px;flex‑wrap:wrap;";
          const sendBtn = document.createElement("button");
          sendBtn.innerHTML = SVG_SEND;
          sendBtn.style.cssText = "padding:4px 6px;border:none;border‑radius:4px;background:var(--color‑main);color:#fff;font‑size:11px;cursor:pointer;display:flex;align‑items:center;justify‑content:center;";
          sendBtn.onclick = () => {
            if (M.sendCardToChat(card)) Toast.show("已发送到聊天");
          };

          const editBtn = document.createElement("button");
          editBtn.innerHTML = SVG_PENCIL;
          editBtn.style.cssText = "padding:3px 6px;border:1px solid var(--color‑border);border‑radius:4px;background:var(--color‑bg);color:var(--color‑text);font‑size:11px;cursor:pointer;";
          editBtn.onclick = () => {
            const newText = prompt("编辑字卡内容：", card.content);
            if (newText && newText.trim()) {
              M.updateCard(cat.id, card.id, { content: newText.trim() });
              this.render();
            }
          };

          const toggleDisableBtn = document.createElement("button");
          toggleDisableBtn.innerHTML = card.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
          toggleDisableBtn.style.cssText = "padding:4px 6px;display:flex;align‑items:center;justify‑content:center;border:1px solid var(--color‑border);border‑radius:4px;background:var(--color‑bg);font‑size:11px;cursor:pointer;" + (card.isDisabled ? "color:#999;" : "color:var(--color‑main);");
          toggleDisableBtn.onclick = () => {
            if (card.isDisabled) {
              M.updateCard(cat.id, card.id, { isDisabled: false, disabledBy: null });
            } else {
              M.updateCard(cat.id, card.id, { isDisabled: true, disabledBy: M.getMyNick() });
            }
            this.render();
          };

          const delBtnCard = document.createElement("button");
          delBtnCard.innerHTML = SVG_TRASH;
          delBtnCard.style.cssText = "padding:3px 6px;border:none;border‑radius:4px;background:#ff3b30;color:#fff;font‑size:11px;cursor:pointer;display:flex;align‑items:center;justify‑content:center;";
          delBtnCard.onclick = () => {
            if(!confirm("确定删除这张字卡？")) return;
            M.deleteCard(cat.id, card.id);
            this.render();
          };

          ops.appendChild(sendBtn);
          ops.appendChild(editBtn);
          ops.appendChild(toggleDisableBtn);
          ops.appendChild(delBtnCard);

          cardEl.appendChild(ck);
          cardEl.appendChild(textwrap);
          cardEl.appendChild(ops);
          cardList.appendChild(cardEl);
        });
      }
      catEl.appendChild(cardList);
    }
    listWrap.appendChild(catEl);
  });
}
wrap.appendChild(head);
wrap.appendChild(batchBar);
wrap.appendChild(listWrap);

} else if(this.activeTab === "custom" || this.activeTab === "system") {
  const group = M.cardGroups[this.activeTab];
  const contactId = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
  const isSystemGroup = this.activeTab === "system";

  if(!this.inSubgroupDetail){
    const scrollWrap = document.createElement("div");
    scrollWrap.className = "panel‑scroll";
    scrollWrap.style.cssText = `flex:1;min‑height:0;overflow‑y:auto;scrollbar‑width:none;‑ms‑overflow‑style:none;`;
    const stylePanelScroll = document.createElement('style');
    stylePanelScroll.textContent = `.panel‑scroll::-webkit‑scrollbar { display:none !important; }`;
    scrollWrap.appendChild(stylePanelScroll);
    const kw = (this._cardSearch || "").toLowerCase();
    group.subgroups.forEach(sg=>{
      let sgCardList = M.getSubgroupCards(this.activeTab, sg.subgroupId, contactId);
      if(kw){
        sgCardList = sgCardList.filter(card=>{
          const t = (card.title || "").toLowerCase();
          const c = (card.content || "").toLowerCase();
          return t.includes(kw) || c.includes(kw);
        })
      }
      const sgCount = sgCardList.length;
      if(kw && sgCount <= 0) return;

      const cardItem = document.createElement("div");
      const isGroupOff = !!sg.isGroupDisabled;
      cardItem.style.cssText = `border:1px solid var(--color‑border);border‑radius:var(--radius‑card);padding:14px;margin‑bottom:10px;display:flex;align‑items:center;justify‑content:space‑between;cursor:pointer;background:var(--color‑bg);${isGroupOff ? "opacity:0.6;" : ""}`;
      let groupSwitchHtml = "";
      if(this.activeTab === "system"){
        const groupOff = !!sg.isGroupDisabled;
        groupSwitchHtml = `<button data‑sg‑toggle="${sg.subgroupId}" style="margin‑left:8px;padding:2px 6px;font‑size:10px;border‑radius:4px;border:none;background:${groupOff ? "#ff9500" : "var(--color‑main)"};color:#fff;cursor:pointer">${groupOff ? "整组启用":"整组停用"}</button>`;
      }

      cardItem.innerHTML = `
        <div style="display:flex;align‑items:center;gap:6px;flex‑wrap:wrap;">
          <div>
            <div style="font‑weight:bold;color:var(--color‑text)">${sg.name}</div>
            <div style="font‑size:12px;color:var(--color‑text‑2);margin‑top:3px">
              ${sg.scope === "global" ? "全局公用，所有联系人可用" : "仅当前联系人专属"}
            </div>
          </div>
          ${groupSwitchHtml}
        </div>
        <div style="padding:2px 8px;border‑radius:99px;background:var(--color‑main);color:#fff;font‑size:11px">${sgCount}</div>
      `;
      cardItem.onclick = ()=>{
        this.activeSubgroupId = sg.subgroupId;
        this.inSubgroupDetail = true;
        this.activeGlobalSub = null;
        this.render();
      };
      scrollWrap.appendChild(cardItem);
    })
    wrap.appendChild(scrollWrap);
    if(this.activeTab === "system"){
      scrollWrap.querySelectorAll('[data‑sg‑toggle]').forEach(btn=>{
        btn.onclick = (e)=>{
          e.stopPropagation();
          const sgId = btn.dataset.sgToggle;
          const sgObj = group.subgroups.find(s=>s.subgroupId === sgId);
          const newOff = !sgObj.isGroupDisabled;
          M.setSubgroupGroupDisable(this.activeTab, sgId, newOff);
          Toast.show(newOff ? "已整组停用":"已整组启用");
          this.render();
        }
      })
    }
  }else {
    const activeSg = group.subgroups.find(sg=>sg.subgroupId === this.activeSubgroupId);
    if(this.activeSubgroupId === "custom‑global" && !this.activeGlobalSub){
      wrap.innerHTML = "";
      const backBtn = document.createElement("button");
      backBtn.textContent = "← 返回分组列表";
      backBtn.style.cssText = "margin‑bottom:12px;padding:4px 8px;background:transparent;border:none;color:var(--color‑main);cursor:pointer;text‑align:left";
      backBtn.onclick = ()=>{
        this.inSubgroupDetail = false;
        this.activeSubgroupId = null;
        this.render();
      };
      wrap.appendChild(backBtn);

      const tabBar = document.createElement("div");
      tabBar.style.cssText = "display:flex;flex‑wrap:wrap;gap:6px;margin‑bottom:14px;";
      this.globalSubList.forEach(sub=>{
        const tabBtn = document.createElement("button");
        tabBtn.textContent = sub.label;
        tabBtn.style.cssText = "padding:6px 10px;border‑radius:8px;border:1px solid var(--color‑border);background:var(--color‑bg);cursor:pointer;font‑size:12px;";
        tabBtn.onclick = ()=>{
          this.activeGlobalSub = sub.sgId;
          this.render();
        };
        tabBar.appendChild(tabBtn);
      });
      wrap.appendChild(tabBar);

      const tipDiv = document.createElement("div");
      tipDiv.style.cssText = "border:1px dashed var(--color‑border);border‑radius:var(--radius‑card);padding:12px;margin‑bottom:12px;color:var(--color‑text‑2);font‑size:13px;";
      tipDiv.innerText = "请点击上方标签，进入对应类型字卡管理页面。每个分类支持批量添加、编辑删除，支持JSON导入导出备份。";
      wrap.appendChild(tipDiv);
    }else{
      let realSubgroupId = this.activeSubgroupId;
      if(this.activeGlobalSub){
        realSubgroupId = this.activeGlobalSub;
      }
      const realSg = group.subgroups.find(sg=>sg.subgroupId === realSubgroupId);
      const sgCardList = M.getSubgroupCards(this.activeTab, realSubgroupId, contactId);
      const meta = this.getModuleMeta(realSubgroupId);

      const backBtn = document.createElement("button");
      backBtn.textContent = this.activeGlobalSub ? "← 返回公用字卡分类选择" : "← 返回分组列表";
      backBtn.style.cssText = "margin‑bottom:12px;padding:4px 8px;background:transparent;border:none;color:var(--color‑main);cursor:pointer;text‑align:left";
      backBtn.onclick = ()=>{
        if(this.activeGlobalSub){
          this.activeGlobalSub = null;
        }else{
          this.inSubgroupDetail = false;
          this.activeSubgroupId = null;
        }
        this.render();
      };
      wrap.appendChild(backBtn);

      const tipDiv = document.createElement("div");
      tipDiv.style.cssText = "border:1px dashed var(--color‑border);border‑radius:var(--radius‑card);padding:12px;margin‑bottom:12px;color:var(--color‑text‑2);font‑size:13px;";
      tipDiv.innerText = meta.desc??"";
      wrap.appendChild(tipDiv);

      const textarea = document.createElement("textarea");
      textarea.rows = 3;
      textarea.placeholder = "逐行输入字卡，每行一条，批量新增";
      textarea.style.cssText = "width:100%;box‑sizing:border‑box;padding:8px;border:1px solid var(--color‑border);border‑radius:8px;background:var(--color‑bg);color:var(--color‑text);font‑size:12px;resize:none;margin‑bottom:8px;";

      const opRow = document.createElement("div");
      opRow.style.cssText = "display:flex;gap:8px;flex‑wrap:wrap;margin‑bottom:10px;";

      const batchAddBtn = document.createElement("button");
      batchAddBtn.textContent = "批量添加";
      batchAddBtn.style.cssText = "padding:7px 10px;border:none;border‑radius:8px;background:var(--color‑main);color:#fff;font‑size:12px;cursor:pointer;";
      batchAddBtn.onclick = ()=>{
        const lines = textarea.value.split(/\r?\n/).map(s=>s.trim()).filter(s=>!!s);
        if(lines.length===0){Toast.show("请输入内容");return;}
        lines.forEach(line=>{
          M.addCardToSubgroup(this.activeTab, realSubgroupId, {title:line.slice(0,12), content:line, side:"bot"}, contactId);
        });
        Toast.show(`批量新增${lines.length}条`);
        textarea.value="";
        this.render();
      };

      const importJsonBtn = document.createElement("button");
      importJsonBtn.textContent = "📥导入JSON";
      importJsonBtn.style.cssText = "padding:7px 10px;border:1px solid var(--color‑border);border‑radius:8px;background:var(--color‑bg);color:var(--color‑text);font‑size:12px;cursor:pointer;";
      importJsonBtn.onclick = async ()=>{
        const fileInput = document.createElement("input");
        fileInput.type="file";
        fileInput.accept=".json";
        fileInput.onchange = async (ev)=>{
          const file = ev.target.files[0];
          if(!file){fileInput.remove();return;}
          try{
            const text = await file.text();
            const arr = JSON.parse(text);
            if(!Array.isArray(arr)){Toast.show("JSON格式错误，必须是数组");return;}
            let succ =0;
            arr.forEach(item=>{
              const content = (typeof item === "string")? item : (item.content||"");
              if(!content) return;
              M.addCardToSubgroup(this.activeTab, realSubgroupId, {title:content.slice(0,12), content, side:"bot"}, contactId);
              succ++;
            });
            Toast.show(`导入成功${succ}条字卡`);
            this.render();
          }catch(e){
            Toast.show("解析JSON失败："+e.message);
          }
          fileInput.remove();
        };
        fileInput.click();
      };

      const exportJsonBtn = document.createElement("button");
      exportJsonBtn.textContent = "📤导出JSON";
      exportJsonBtn.style.cssText = "padding:7px 10px;border:1px solid var(--color‑border);border‑radius:8px;background:var(--color‑bg);color:var(--color‑text);font‑size:12px;cursor:pointer;";
      exportJsonBtn.onclick = ()=>{
        const list = M.getSubgroupCards(this.activeTab, realSubgroupId, contactId);
        const exportArr = list.map(c=>({title:c.title, content:c.content, side:c.side}));
        const jsonStr = JSON.stringify(exportArr,null,2);
        const blob = new Blob([jsonStr],{type:"application/json"});
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href=url;
        a.download = `${realSubgroupId}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        Toast.show("已导出JSON文件");
      };

      opRow.appendChild(batchAddBtn);
      opRow.appendChild(importJsonBtn);
      opRow.appendChild(exportJsonBtn);

      wrap.appendChild(textarea);
      wrap.appendChild(opRow);

      const listWrap = document.createElement("div");
      listWrap.style.cssText = "flex:1;min‑height:0;overflow‑y:auto;";
      listWrap.className = "panel‑scroll";
      const stylePanelScroll = document.createElement('style');
      stylePanelScroll.textContent = `.panel‑scroll::-webkit‑scrollbar { display:none !important; }`;
      listWrap.appendChild(stylePanelScroll);

      if(sgCardList.length ===0){
        listWrap.innerHTML = `<div style="text‑align:center;padding:20px 0;color:var(--color‑text‑2);">该分类暂无字卡</div>`;
      }else{
        sgCardList.forEach(card=>{
          const item = document.createElement("div");
          const groupDisabled = !!realSg.isGroupDisabled;
          const cardDisabled = !!card.isDisabled;
          item.style.cssText = `border:1px solid var(--color‑border);border‑radius:var(--radius‑card);padding:10px;margin‑bottom:8px;${(groupDisabled || cardDisabled) ? "opacity:0.6;" : ""}`;
          item.innerHTML = `
            <div style="font‑weight:bold;color:var(--color‑main)">${card.title||"无标题"}</div>
            <div style="font‑size:13px;color:var(--color‑text‑2);margin:4px 0;white‑space:pre‑wrap;word‑break:break‑all;">${card.content}</div>
            <div style="display:flex;gap:6px;margin‑top:6px">
              <button data‑send‑id="${card.id}" style="padding:3px 6px;font‑size:12px;background:var(--color‑main);color:#fff;border:none;border‑radius:4px">发送</button>
              <button data‑edit‑id="${card.id}" style="padding:3px 6px;font‑size:12px;border:1px solid var(--color‑border);border‑radius:4px;background:var(--color‑bg);cursor:pointer">编辑</button>
              <button data‑del‑id="${card.id}" style="padding:3px 6px;font‑size:12px;background:#e53935;color:#fff;border:none;border‑radius:4px">删除</button>
            </div>
          `;
          listWrap.appendChild(item);
        });
      }
      wrap.appendChild(listWrap);

      wrap.querySelectorAll('[data‑send‑id]').forEach(btn=>{
        btn.onclick = ()=>{
          const cid = Number(btn.dataset.sendId);
          const found = sgCardList.find(x=>x.id === cid);
          if(found){
            M.sendCardToChat(found);
          }
        };
      });
      wrap.querySelectorAll('[data‑edit‑id]').forEach(btn=>{
        btn.onclick = ()=>{
          const cid = Number(btn.dataset.editId);
          const found = sgCardList.find(x=>x.id === cid);
          const newTitle = prompt("修改标题", found.title||"");
          const newContent = prompt("修改内容", found.content||"");
          if(newContent !== null){
            M.updateSubgroupCard(this.activeTab, realSubgroupId, cid, {title:newTitle||"", content:newContent});
            this.render();
          }
        };
      });
      wrap.querySelectorAll('[data‑del‑id]').forEach(btn=>{
        btn.onclick = ()=>{
          const cid = Number(btn.dataset.delId);
          if(!confirm("确定删除这条字卡？")) return;
          M.deleteCardFromSubgroup(this.activeTab, realSubgroupId, cid);
          this.render();
        };
      });
    }
  }

  this.rootEl.appendChild(wrap);

  wrap.querySelectorAll('[data‑tab‑key]').forEach(btn=>{
    btn.onclick = ()=>{
      this.activeTab = btn.dataset.tabKey;
      this.inSubgroupDetail = false;
      this.activeGlobalSub = null;
      this._selectedCards.clear();
      this.render();
    };
  });
},

};

