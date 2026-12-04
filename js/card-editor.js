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
  activeSubTab: null,
  activeSg: null,
  inSubgroupDetail: false,
  _cardSearch: "",
  _highlightCardId: null,
  _highlightCard: null,
  _selectedCards: new Set(),
   _currentInnerTabId: 'main',
  _innerSearchKeyword: "",
  _innerSelectedCards: new Set(),
  inInnerTabDetail: false,
  _innerActiveCategoryId: null,
  moduleMeta: [
    { subgroupId:"custom-global", name:"公用字卡", type:"A", desc:"公用字卡\n以后每个桌面的联系人都能使用" },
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
    const cid = contactId || window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    const group = M.cardGroups[tabKey];
    if(!group || !group.subgroups) return 0;
    let total = 0;
    group.subgroups.forEach(sg=>{
      total += this.getSubgroupCardCount(tabKey, sg.subgroupId, cid);
    })
    return total;
  },
      // 专属字卡：每个联系人一套独立的 innerMap（兼容旧 innerMap）
    _ensureContactInnerMap(sg, contactId) {
    if (!contactId) return sg.innerMap || [];
    if (!sg.innerMapByContact) sg.innerMapByContact = {};
    if (!sg.innerMapByContact[contactId]) {
      // 优先用已有联系人的结构做模板（空卡片）
      let template = Object.values(sg.innerMapByContact)[0];
      if (!template) {
        // 再退化到公用字卡的 tab 结构
        const globalSg = window.AuditCardModule?.cardGroups?.custom?.subgroups?.find(s => s.subgroupId === "custom-global");
        if (globalSg && globalSg.innerMap) template = globalSg.innerMap;
      }
      if (template) {
        sg.innerMapByContact[contactId] = template.map(tab => ({
          id: tab.id,
          name: tab.name,
          categories: (tab.categories || []).map(cat => ({
            id: cat.id,
            name: cat.name,
            expanded: cat.expanded !== false,
            isDisabled: !!cat.isDisabled,
            cards: []
          }))
        }));
      } else {
        sg.innerMapByContact[contactId] = [
          { id: "main", name: "主字卡", categories: [{ id: "inner_cat_" + Date.now(), name: "默认分类", expanded: true, isDisabled: false, cards: [] }] }
        ];
      }
    }
    return sg.innerMapByContact[contactId];
  },
    getSubgroupCardCount(tabKey, sgId, contactId) {
    const M = window.AuditCardModule;
    // 加上兜底，确保 cid 绝对有值
    const cid = contactId || window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    // 公用字卡 custom-global
    if(tabKey === "custom" && sgId === "custom-global"){
        const group = M.cardGroups[tabKey];
        const sg = group.subgroups.find(s=>s.subgroupId === sgId);
        if(!sg || !sg.innerMap) return 0;
        let total = 0;
        sg.innerMap.forEach(tab=>{
            if(tab.categories){
                tab.categories.forEach(cat=>{
                    total += cat.cards.length;
                })
            }
        })
        return total;
    }
       // 专属字卡 custom-contact
    if(tabKey === "custom" && sgId === "custom-contact"){
      const group = M.cardGroups[tabKey];
      const sg = group.subgroups.find(s=>s.subgroupId === sgId);
      if(!sg) return 0;
      // innerMap 已经是当前联系人独立的 tab 数组，里面的卡片都属于该联系人，直接统计数量即可
      const innerMap = cid ? this._ensureContactInnerMap(sg, cid) : (sg.innerMap || []);
      let total = 0;
      innerMap.forEach(tab=>{
          if(tab.categories){
              tab.categories.forEach(cat=>{
                  // 移除了多余的 contactId 过滤，使角标数量与内部列表完全一致
                  total += cat.cards.length;
              })
          }
      })
      return total;
    }
    // 其他普通 subgroup
    const list = M.getSubgroupCards(tabKey, sgId, cid);
    return list.length;
  },
  // ========== 搜索相关 ==========
  _searchEsc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  },
  _searchQnorm(s) {
    return String(s == null ? "" : s)
      .toLowerCase()
      .replace(/[，。！？、；：""''「」『』（）()【】《》·.,!?;:\-—_~`@#$%^&*+=|\\/\[\]{}]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  },
  _searchTerms(rawKw) {
    return this._searchQnorm(rawKw).split(/\s+/).filter(Boolean);
  },
  _searchRank(matchText, q) {
    if (!q) return -1;
    const strip = t => String(t || "").replace(/\s+/g, "");
    const a = strip(matchText), b = strip(q);
    if (!b) return -1;
    if (a === b) return 0;
    if (a.startsWith(b)) return 1;
    if (a.indexOf(b) >= 0) return 2;
    return -1;
  },
  _cardMatchParts(card) {
    const nameText = this._searchQnorm(card.displayName || card.title || "");
    const rawContent = String(card.content || "");
    const isMediaData = card.mediaType && ["sticker", "image", "voice"].includes(card.mediaType) && rawContent.startsWith("data:");
    const contentText = isMediaData ? "" : this._searchQnorm(rawContent);
    const displayText = card.displayName || card.title || (isMediaData ? "" : rawContent) || "";
    return { nameText, contentText, matchText: (nameText + " " + contentText).trim(), displayText };
  },
  _collectSearchableCards() {
    const M = window.AuditCardModule;
    const out = [];
    if (!M) return out;
    const contactId = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    const modName = { custom: "自定义字卡", system: "系统预设字卡", auditReport: "审核报告字卡" };
    ["custom", "system"].forEach(tabKey => {
      const group = M.cardGroups[tabKey];
      if (!group || !group.subgroups) return;
      group.subgroups.forEach(sg => {
        // 公用字卡 innerMap
        if (sg.subgroupId === "custom-global" && sg.innerMap) {
          sg.innerMap.forEach(tab => {
            (tab.categories || []).forEach(cat => {
              (cat.cards || []).forEach(card => {
                out.push({ card, loc: { tabKey, sgId: sg.subgroupId, innerTabId: tab.id, innerCatId: cat.id }, mod: modName[tabKey], catName: sg.name + " · " + tab.name });
              });
            });
          });
        } 
              // 专属字卡 innerMap
        else if (sg.subgroupId === "custom-contact") {
          const innerMap = contactId ? this._ensureContactInnerMap(sg, contactId) : (sg.innerMap || []);
          innerMap.forEach(tab => {
            (tab.categories || []).forEach(cat => {
              (cat.cards || []).forEach(card => {
                out.push({ card, loc: { tabKey, sgId: sg.subgroupId, innerTabId: tab.id, innerCatId: cat.id }, mod: modName[tabKey], catName: sg.name + " · 【专属】" + tab.name });
              });
            });
          });
        } 
        else {
          let list = [];
          try { list = M.getSubgroupCards(tabKey, sg.subgroupId, contactId) || []; } catch (e) {}
          list.forEach(card => {
            out.push({ card, loc: { tabKey, sgId: sg.subgroupId }, mod: modName[tabKey], catName: sg.name });
          });
        }
      });
    });
    // 审核报告字卡
    try {
      const cats = M.getAuditCategories() || [];
      cats.forEach(cat => {
        (cat.cards || []).forEach(card => {
          out.push({ card, loc: { tabKey: "auditReport", catId: cat.id }, mod: modName.auditReport, catName: cat.name });
        });
      });
    } catch (e) {}
    return out;
  },
  _renderTopSearchDropdown(kw, inputEl) {
    if (!inputEl) return;
    let panel = inputEl.parentElement.querySelector(".top-search-dropdown");
    if (!panel) {
      panel = document.createElement("div");
      panel.className = "top-search-dropdown";
      panel.style.cssText = "position:absolute;top:100%;left:0;right:0;margin-top:6px;max-height:60vh;overflow-y:auto;background:var(--color-bg);border:1px solid var(--color-border);border-radius:12px;box-shadow:0 6px 18px rgba(0,0,0,0.18);z-index:50;scrollbar-width:none;-ms-overflow-style:none;";
      inputEl.parentElement.appendChild(panel);
    }
           const rawKw = String(kw || "").trim();
        const terms = this._searchTerms(rawKw);
        if (!terms.length) { panel.hidden = true; panel.innerHTML = ""; return; }
    const q = terms.join(" ");
    const all = [];
    this._collectSearchableCards().forEach((item, index) => {
      const parts = this._cardMatchParts(item.card);
      const matchText = parts.matchText;
      const ok = terms.every(w => matchText.indexOf(w) >= 0);
      if (!ok) return;
      const rank = this._searchRank(matchText, q);
      if (rank < 0) return;
      all.push({ ...item, matchText, displayText: parts.displayText || matchText, rank, index });
    });
    all.sort((a, b) => a.rank - b.rank || a.index - b.index);
    const RANK_NAME = ["精确命中", "开头命中", "包含命中"];
    if (!all.length) {
      panel.hidden = false;
      panel.innerHTML = '<div style="padding:20px 12px;text-align:center;color:var(--color-text-2);font-size:13px;">没有找到含「' + this._searchEsc(rawKw) + '」的字卡</div>';
      return;
    }
    let html = '<div style="padding:10px 12px 6px;font-weight:bold;font-size:13px;color:var(--color-text);">找到 ' + all.length + ' 张含「' + this._searchEsc(rawKw) + '」的字卡</div>';
    for (let rk = 0; rk < 3; rk++) {
      const sec = all.filter(r => r.rank === rk);
      if (!sec.length) continue;
      html += '<div style="padding:8px 12px 4px;font-size:12px;color:var(--color-text-2);">' + RANK_NAME[rk] + ' ' + sec.length + ' 张</div>';
      sec.forEach((r, i) => {
        html += '<div class="top-search-row" data-idx="' + r.index + '" style="padding:10px 12px;cursor:pointer;border-top:1px solid var(--color-border);">'
          + '<div style="font-size:13px;color:var(--color-text);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;">' + this._searchEsc(r.displayText) + '</div>'
          + '<div style="font-size:11px;color:var(--color-text-2);margin-top:3px;">' + this._searchEsc(r.mod) + (r.catName ? ' · ' + this._searchEsc(r.catName) : '') + '</div>'
          + '</div>';
      });
    }
    panel.hidden = false;
    panel.innerHTML = html;
    panel.querySelectorAll(".top-search-row").forEach(row => {
      row.onclick = () => {
        const idx = Number(row.dataset.idx);
        const target = all.find(x => x.index === idx);
        if (target) this._jumpToCard(target);
      };
    });
  },
  _jumpToCard(item) {
    const loc = item.loc || {};
    this.activeTab = loc.tabKey;
    this._cardSearch = "";
    this._selectedCards.clear();
    if (loc.tabKey === "auditReport") {
      this.inSubgroupDetail = false;
      this.activeSubTab = null;
      this.inInnerTabDetail = false;
    } else {
      this.inSubgroupDetail = true;
      this.activeSubTab = loc.sgId;
      if (loc.innerTabId) {
        this.inInnerTabDetail = true;
        this._currentInnerTabId = loc.innerTabId;
        this._innerActiveCategoryId = loc.innerCatId || null;
      } else {
        this.inInnerTabDetail = false;
      }
    }
    this._highlightCardId = item.card && item.card.id != null ? item.card.id : null;
    this._highlightCard = item.card || null;
    this.render();
    this._focusHighlightCard();
  },
  _focusHighlightCard() {
    const targetId = this._highlightCardId;
    const targetCard = this._highlightCard;
    this._highlightCardId = null;
    this._highlightCard = null;
    if (!this.rootEl) return;
    if (!document.getElementById("mochi-search-flash-style")) {
      const st = document.createElement("style");
      st.id = "mochi-search-flash-style";
      st.textContent = "@keyframes mochiSearchFlash { 0%{outline:2px solid var(--color-main);outline-offset:2px;} 100%{outline:2px solid transparent;outline-offset:2px;} } .mochi-search-flash{animation:mochiSearchFlash 1.6s ease-out 2;}";
      document.head.appendChild(st);
    }
    let el = null;
    if (targetId != null) {
      const sel = '[data-card-id="' + String(targetId).replace(/"/g, '&quot;') + '"]';
      el = this.rootEl.querySelector(sel);
    }
    if (!el && targetCard) {
      const text = String(targetCard.displayName || targetCard.title || targetCard.content || "");
      if (text) {
        const candidates = Array.from(this.rootEl.querySelectorAll("div"));
        el = candidates.find(d => d.children.length <= 2 && d.textContent && d.textContent.indexOf(text) >= 0) || null;
      }
    }
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("mochi-search-flash");
      setTimeout(() => el.classList.remove("mochi-search-flash"), 3400);
    }
  },
  // ========== 导出导入 ==========
  _downloadJsonFile(data, filename) {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const objectUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.style.display = "none";
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => { URL.revokeObjectURL(objectUrl); }, 800);
  },
  showCustomCardExportModal() {
    const M = window.AuditCardModule;
    const self = this;
    const contactId = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    const mask = document.createElement("div");
    mask.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100003;";
    const modal = document.createElement("div");
    modal.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:88%;max-width:520px;max-height:85vh;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.2);display:flex;flex-direction:column;";
    const header = document.createElement("div");
    header.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;";
    header.innerHTML = `<div style="font-weight:bold;font-size:15px;color:var(--color-text);">自定义字卡 - 全量导出JSON</div>`;
    const closeBtn = document.createElement("button");
    closeBtn.innerHTML = "×";
    closeBtn.style.cssText = "border:none;background:none;font-size:20px;cursor:pointer;color:var(--color-text-2);";
    closeBtn.onclick = ()=>mask.remove();
    header.appendChild(closeBtn);
    modal.appendChild(header);
    const noteDom = document.createElement("div");
    noteDom.style.cssText = "font-size:12px;color:var(--color-text-2);margin-bottom:14px;line-height:1.5;border:1px dashed var(--color-border);padding:10px;border-radius:8px;";
    noteDom.innerText = `⚠注意：
• 【专属】模块导入会写入当前桌面联系人；来自别的桌面，请先切换对应联系人
• 文件不存在的模块，不会改动本地现有数据
• 文件包含【审核报告字卡】则处理；不含则不会改动审核报告页数据
• 整包替换：文件包含的模块会清空重写；追加合并：保留原有，按内容去重并入（推荐）`;
    modal.appendChild(noteDom);
    const radioWrap = document.createElement("div");
    radioWrap.style.cssText = "display:flex;flex-direction:column;gap:10px;margin-bottom:16px;";
    const optList = [
  {val:"publicChat", label:"①公用聊天字卡（不含互动功能字卡，含分组、停用开关）"},
  {val:"privateChat", label:"②专属聊天字卡（寻踪日常/今日情话/TA六类题库随本档，当前联系人）"},
  {val:"funGroup", label:"③互动功能字卡（单独导出，公用+专属两套，含停用开关）"},
  {val:"auditReport", label:"④审核报告字卡（审核报告页全部分类与字卡）"},
  {val:"fullAll", label:"⑤全量导出：以上①②③④全部内容"}
];
    let selectedVal = "fullAll";
    optList.forEach(opt=>{
      const item = document.createElement("label");
      item.style.cssText = "display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "exportRange";
      radio.value = opt.val;
      if(opt.val === selectedVal) radio.checked = true;
      radio.onchange = ()=>{ selectedVal = opt.val; };
      item.appendChild(radio);
      item.appendChild(document.createTextNode(opt.label));
      radioWrap.appendChild(item);
    });
    modal.appendChild(radioWrap);
    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:10px;justify-content:flex-end;";
    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "取消";
    cancelBtn.style.cssText = "padding:8px 16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);cursor:pointer;";
    cancelBtn.onclick = ()=>mask.remove();
    const okBtn = document.createElement("button");
    okBtn.textContent = "确认导出";
    okBtn.style.cssText = "padding:8px 16px;border:none;border-radius:8px;background:var(--color-main);color:#fff;cursor:pointer;";
    okBtn.onclick = ()=>{
      mask.remove();
      const rawSubgroups = JSON.parse(JSON.stringify(M.cardGroups.custom.subgroups));
      const exportPayload = {};
      const sgGlobal = rawSubgroups.find(s=>s.subgroupId === "custom-global");
          // 专属字卡：只导出当前联系人的独立 innerMap，不会污染其他联系人
      const sgContactOriginal = M.cardGroups.custom.subgroups.find(s=>s.subgroupId === "custom-contact");
      let sgContactFiltered = null;
      if (sgContactOriginal) {
        const contactInnerMap = contactId ? this._ensureContactInnerMap(sgContactOriginal, contactId) : (sgContactOriginal.innerMap || []);
                sgContactFiltered = {
          subgroupId: sgContactOriginal.subgroupId,
          name: sgContactOriginal.name,
          innerMap: JSON.parse(JSON.stringify(contactInnerMap)),
          innerMapByContact: sgContactOriginal.innerMapByContact ? JSON.parse(JSON.stringify(sgContactOriginal.innerMapByContact)) : null,
          list: Array.isArray(sgContactOriginal.list) ? JSON.parse(JSON.stringify(sgContactOriginal.list.filter(c => c.contactId === contactId))) : []
        };
      }

      const sgFunGlobal = rawSubgroups.find(s=>s.subgroupId === "custom-fun-global");
      const sgFunContact = rawSubgroups.find(s=>s.subgroupId === "custom-fun-contact");
      const sgFunContactFiltered = sgFunContact ? {...sgFunContact, list: sgFunContact.list.filter(c=>c.contactId === contactId)} : null;
      const traceSg = rawSubgroups.find(s=>s.subgroupId === "custom-trace");
      const loveSg = rawSubgroups.find(s=>s.subgroupId === "custom-love-words");
      const askOpenSg = rawSubgroups.find(s=>s.subgroupId === "custom-ask-open");
      const askChoiceSg = rawSubgroups.find(s=>s.subgroupId === "custom-ask-choice");
      const curiousSg = rawSubgroups.find(s=>s.subgroupId === "custom-curious");
      const complainSg = rawSubgroups.find(s=>s.subgroupId === "custom-complain");
      const checkSg = rawSubgroups.find(s=>s.subgroupId === "custom-check");
      const inviteSg = rawSubgroups.find(s=>s.subgroupId === "custom-invite");
      const auditReportCategoriesCopy = JSON.parse(JSON.stringify(M.cardGroups.auditReport.categories));
      switch(selectedVal){
        case "publicChat":
          exportPayload.publicChat = sgGlobal;
          break;
        case "privateChat":
          exportPayload.privateChat = sgContactFiltered;
          exportPayload.trace = traceSg;
          exportPayload.loveWords = loveSg;
          exportPayload.askOpen = askOpenSg;
          exportPayload.askChoice = askChoiceSg;
          exportPayload.curious = curiousSg;
          exportPayload.complain = complainSg;
          exportPayload.check = checkSg;
          exportPayload.invite = inviteSg;
          break;
        case "funGroup":
          exportPayload.funGlobal = sgFunGlobal;
          exportPayload.funContact = sgFunContactFiltered;
          break;
        case "auditReport":
          exportPayload.auditReportCategories = auditReportCategoriesCopy;
          break;
        case "fullAll":
        default:
          exportPayload.publicChat = sgGlobal;
          exportPayload.privateChat = sgContactFiltered;
          exportPayload.funGlobal = sgFunGlobal;
          exportPayload.funContact = sgFunContactFiltered;
          exportPayload.trace = traceSg;
          exportPayload.loveWords = loveSg;
          exportPayload.askOpen = askOpenSg;
          exportPayload.askChoice = askChoiceSg;
          exportPayload.curious = curiousSg;
          exportPayload.complain = complainSg;
          exportPayload.check = checkSg;
          exportPayload.invite = inviteSg;
          exportPayload.auditReportCategories = auditReportCategoriesCopy;
          break;
      }
      exportPayload.exportMeta = { exportAt:Date.now(), contactId: contactId };
      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
      self._downloadJsonFile(exportPayload, `自定义字卡_${selectedVal}_${dateStr}.json`);
      Toast.show("导出完成，已开始下载JSON文件");
    };
    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(okBtn);
    modal.appendChild(btnRow);
    mask.appendChild(modal);
    document.body.appendChild(mask);
    mask.onclick = e=>{if(e.target === mask) mask.remove();};
  },
  showCustomCardImportModal() {
    const M = window.AuditCardModule;
    const self = this;
    const contactId = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    const mask = document.createElement("div");
    mask.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100003;";
    const modal = document.createElement("div");
    modal.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:88%;max-width:520px;max-height:85vh;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.2);display:flex;flex-direction:column;";
    const header = document.createElement("div");
    header.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;";
    header.innerHTML = `<div style="font-weight:bold;font-size:15px;color:var(--color-text);">自定义字卡 - 导入JSON文件</div>`;
    const closeBtn = document.createElement("button");
    closeBtn.innerHTML = "×";
    closeBtn.style.cssText = "border:none;background:none;font-size:20px;cursor:pointer;color:var(--color-text-2);";
    closeBtn.onclick = ()=>mask.remove();
    header.appendChild(closeBtn);
    modal.appendChild(header);
    const noteDom = document.createElement("div");
    noteDom.style.cssText = "font-size:12px;color:var(--color-text-2);margin-bottom:14px;line-height:1.5;border:1px dashed var(--color-border);padding:10px;border-radius:8px;";
    noteDom.innerText = `⚠注意：
• 【专属】模块导入会写入当前桌面联系人；来自别的桌面，请先切换对应联系人
• 文件不存在的模块，不会改动本地现有数据
• 文件包含【审核报告字卡】则处理；不含则不会改动审核报告页数据
• 整包替换：文件包含的模块会清空重写；追加合并：保留原有，按内容去重并入（推荐）`;
    modal.appendChild(noteDom);
    const radioWrap = document.createElement("div");
    radioWrap.style.cssText = "display:flex;flex-direction:column;gap:10px;margin-bottom:16px;";
    const optList = [
      {val:"appendMerge", label:"①追加合并：保留现有字卡，按内容去重并入（推荐）"},
      {val:"replaceAll", label:"②整包替换：文件内模块全部清空重写，未包含模块不受影响"}
    ];
    let importMode = "appendMerge";
    optList.forEach(opt=>{
      const item = document.createElement("label");
      item.style.cssText = "display:flex;align-items:center;gap:6px;font-size:13px;cursor:pointer;";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "importMode";
      radio.value = opt.val;
      if(opt.val === importMode) radio.checked = true;
      radio.onchange = ()=>{ importMode = opt.val; };
      item.appendChild(radio);
      item.appendChild(document.createTextNode(opt.label));
      radioWrap.appendChild(item);
    });
    modal.appendChild(radioWrap);
    const fileTip = document.createElement("div");
    fileTip.style.cssText = "margin-bottom:14px;font-size:13px;color:var(--color-text);";
    fileTip.textContent = "请选择导出生成的自定义字卡JSON文件：";
    modal.appendChild(fileTip);
    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = ".json";
    fileInput.style.cssText = "margin-bottom:16px;";
    modal.appendChild(fileInput);
    const btnRow = document.createElement("div");
    btnRow.style.cssText = "display:flex;gap:10px;justify-content:flex-end;";
    const cancelBtn = document.createElement("button");
    cancelBtn.textContent = "取消";
    cancelBtn.style.cssText = "padding:8px 16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);cursor:pointer;";
    cancelBtn.onclick = ()=>mask.remove();
    const okBtn = document.createElement("button");
    okBtn.textContent = "开始导入";
    okBtn.style.cssText = "padding:8px 16px;border:none;border-radius:8px;background:var(--color-main);color:#fff;cursor:pointer;";
    okBtn.onclick = async ()=>{
      const file = fileInput.files[0];
      if(!file) return Toast.show("请选择JSON文件");
      mask.remove();
      let importData;
      try{
        const txt = await file.text();
        importData = JSON.parse(txt);
      }catch(e){
        console.error(e);
        return Toast.show("JSON解析失败，请检查文件");
      }
      const subgroups = M.cardGroups.custom.subgroups;
      const getSg = (sid)=> subgroups.find(s=>s.subgroupId === sid);
      const processCardList = (localList, incomingList, mode, targetContactId)=>{
        if(mode === "replaceAll"){
          return incomingList.map(item=>{
            if(item.scope === "contact") item.contactId = targetContactId;
            return item;
          });
        }else{
          const existSet = new Set(localList.map(c=>c.content));
          const addItems = incomingList.filter(card=>!existSet.has(card.content)).map(item=>{
            if(item.scope === "contact") item.contactId = targetContactId;
            return item;
          });
          return [...localList, ...addItems];
        }
      };
      // 公用聊天字卡
      if(importData.publicChat){
        const localSg = getSg("custom-global");
        if(localSg) {
          if(importMode === "replaceAll"){
            localSg.innerMap = JSON.parse(JSON.stringify(importData.publicChat.innerMap));
          }else{
            Toast.show("公用字卡innerMap分类结构采用整段覆盖（追加模式下，分类结构直接使用导入文件）");
            localSg.innerMap = JSON.parse(JSON.stringify(importData.publicChat.innerMap));
          }
        }
      }
           // 专属聊天字卡（写入当前联系人的独立 innerMap，不污染其他联系人）
      if(importData.privateChat){
        const localSg = getSg("custom-contact");
        if(localSg && contactId) {
          const targetInnerMap = this._ensureContactInnerMap(localSg, contactId);
          // 新格式 innerMap
          if (importData.privateChat.innerMap && Array.isArray(importData.privateChat.innerMap)) {
            if (importMode === "replaceAll") {
              const newInnerMap = JSON.parse(JSON.stringify(importData.privateChat.innerMap));
              newInnerMap.forEach(tab => {
                if (tab.categories) {
                  tab.categories.forEach(cat => {
                    cat.cards.forEach(card => card.contactId = contactId);
                  });
                }
              });
              // 只替换当前联系人的那套 tab 数组
              localSg.innerMapByContact[contactId] = newInnerMap;
            } else {
              importData.privateChat.innerMap.forEach(importTab => {
                const localTab = targetInnerMap.find(t => t.id === importTab.id);
                if (!localTab) {
                  const newTab = JSON.parse(JSON.stringify(importTab));
                  newTab.categories.forEach(cat => cat.cards.forEach(card => card.contactId = contactId));
                  targetInnerMap.push(newTab);
                } else {
                  importTab.categories.forEach(importCat => {
                    const localCat = localTab.categories.find(c => c.id === importCat.id);
                    if (!localCat) {
                      const newCat = JSON.parse(JSON.stringify(importCat));
                      newCat.cards.forEach(card => card.contactId = contactId);
                      localTab.categories.push(newCat);
                    } else {
                      const existContent = new Set(localCat.cards.map(c => c.content));
                      importCat.cards.forEach(card => {
                        if (!existContent.has(card.content)) {
                          const newCard = JSON.parse(JSON.stringify(card));
                          newCard.contactId = contactId;
                          localCat.cards.push(newCard);
                        }
                      });
                    }
                  });
                }
              });
            }
          } 
          // 旧格式 list（兼容）
          else if (importData.privateChat.list) {
            localSg.list = processCardList(localSg.list || [], importData.privateChat.list ?? [], importMode, contactId);
          }
        }
      }
            // 导入恢复全量联系人 innerMapByContact
      if(importData.privateChat?.innerMapByContact){
        const localSg = getSg("custom-contact");
        if(localSg && contactId){
          if(!localSg.innerMapByContact) localSg.innerMapByContact = {};
          Object.assign(localSg.innerMapByContact, JSON.parse(JSON.stringify(importData.privateChat.innerMapByContact)));
        }
      }
      // 互动功能公用
      if(importData.funGlobal){
        const localSg = getSg("custom-fun-global");
        if(localSg) localSg.list = processCardList(localSg.list, importData.funGlobal.list ?? [], importMode, null);
      }
      // 互动功能专属
      if(importData.funContact){
        const localSg = getSg("custom-fun-contact");
        if(localSg) localSg.list = processCardList(localSg.list, importData.funContact.list ?? [], importMode, contactId);
      }
      // 寻踪日常
      if(importData.trace){
        const localSg = getSg("custom-trace");
        if(localSg) localSg.list = processCardList(localSg.list, importData.trace.list ?? [], importMode, null);
      }
      //今日情话
      if(importData.loveWords){
        const localSg = getSg("custom-love-words");
        if(localSg) localSg.list = processCardList(localSg.list, importData.loveWords.list ?? [], importMode, null);
      }
      //TA询问
      if(importData.askOpen){
        const localSg = getSg("custom-ask-open");
        if(localSg) localSg.list = processCardList(localSg.list, importData.askOpen.list ?? [], importMode, null);
      }
      //TA小问题
      if(importData.askChoice){
        const localSg = getSg("custom-ask-choice");
        if(localSg) localSg.list = processCardList(localSg.list, importData.askChoice.list ?? [], importMode, null);
      }
      //TA好奇
      if(importData.curious){
        const localSg = getSg("custom-curious");
        if(localSg) localSg.list = processCardList(localSg.list, importData.curious.list ?? [], importMode, null);
      }
      //TA吐槽
      if(importData.complain){
        const localSg = getSg("custom-complain");
        if(localSg) localSg.list = processCardList(localSg.list, importData.complain.list ?? [], importMode, null);
      }
      //TA查岗
      if(importData.check){
        const localSg = getSg("custom-check");
        if(localSg) localSg.list = processCardList(localSg.list, importData.check.list ?? [], importMode, null);
      }
      //TA邀请
      if(importData.invite){
        const localSg = getSg("custom-invite");
        if(localSg) localSg.list = processCardList(localSg.list, importData.invite.list ?? [], importMode, null);
      }
      // 审核报告字卡
      if(importData.auditReportCategories && Array.isArray(importData.auditReportCategories)){
        const localAuditCats = M.cardGroups.auditReport.categories;
        if(importMode === "replaceAll"){
          M.cardGroups.auditReport.categories = JSON.parse(JSON.stringify(importData.auditReportCategories));
        }else{
          importData.auditReportCategories.forEach(importCat=>{
            const existLocalCat = localAuditCats.find(lc=>lc.id === importCat.id);
            if(!existLocalCat){
              localAuditCats.push(JSON.parse(JSON.stringify(importCat)));
            }else{
              const existContentSet = new Set(existLocalCat.cards.map(c=>c.content));
              const newCards = importCat.cards.filter(card=>!existContentSet.has(card.content));
              existLocalCat.cards.push(...JSON.parse(JSON.stringify(newCards)));
              existLocalCat.expanded = importCat.expanded;
              existLocalCat.isDisabled = importCat.isDisabled;
            }
          });
        }
      }
      M.saveToStorage();
      Toast.show("导入完成，页面刷新渲染");
      self.render();
    };
    btnRow.appendChild(cancelBtn);
    btnRow.appendChild(okBtn);
    modal.appendChild(btnRow);
    mask.appendChild(modal);
    document.body.appendChild(mask);
    mask.onclick = e=>{if(e.target === mask) mask.remove();};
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
    // 批量操作栏
    const batchOpWrap = document.createElement("div");
    batchOpWrap.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;";
    const batchEnableBtn = document.createElement("button");
    batchEnableBtn.innerHTML = SVG_EYE_OPEN + " 批量启用";
    batchEnableBtn.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
    batchEnableBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      const selectedIds = [];
      checkboxes.forEach(cb=>{ if(cb.checked) selectedIds.push(cb.dataset.catid); });
      if(selectedIds.length === 0) return Toast.show("请先勾选分组");
      selectedIds.forEach(id=>{
        const cat = M.getAuditCategories().find(c=>c.id === id);
        if(cat) M.toggleCategoryDisable(cat.id, false);
      });
      Toast.show(`已批量启用 ${selectedIds.length} 个分组`);
      renderGroupList(searchInput.value);
    };
    const batchDisableBtn = document.createElement("button");
    batchDisableBtn.innerHTML = SVG_EYE_CLOSED + " 批量禁用";
    batchDisableBtn.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
    batchDisableBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      const selectedIds = [];
      checkboxes.forEach(cb=>{ if(cb.checked) selectedIds.push(cb.dataset.catid); });
      if(selectedIds.length === 0) return Toast.show("请先勾选分组");
      selectedIds.forEach(id=>{
        const cat = M.getAuditCategories().find(c=>c.id === id);
        if(cat) M.toggleCategoryDisable(cat.id, true);
      });
      Toast.show(`已批量禁用 ${selectedIds.length} 个分组`);
      renderGroupList(searchInput.value);
    };
    const batchDelBtn = document.createElement("button");
    batchDelBtn.textContent = "批量删除选中";
    batchDelBtn.style.cssText = "padding:6px 8px;border:none;border-radius:6px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;";
    batchDelBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      const selectedIds = [];
      checkboxes.forEach(cb=>{ if(cb.checked) selectedIds.push(cb.dataset.catid); });
      if(selectedIds.length ===0) return Toast.show("请先勾选分组");
      if(!confirm(`确定删除选中${selectedIds.length}个分组？非空分组会弹出转移字卡弹窗`)) return;
      selectedIds.forEach(id=>{
        const cat = M.getAuditCategories().find(c=>c.id === id);
        if(!cat) return;
        const catsAll = M.getAuditCategories();
        if(catsAll.length <= 1){ Toast.show("至少保留一个分组，部分跳过"); return; }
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
    batchOpWrap.appendChild(batchEnableBtn); batchOpWrap.appendChild(batchDisableBtn); batchOpWrap.appendChild(batchDelBtn);
    modal.appendChild(batchOpWrap);
    const listContainer = document.createElement("div");
    listContainer.style.cssText = "flex:1;overflow-y:auto;margin-bottom:14px;min-height:120px;";
    
    const renderGroupList = (filterText="") => {
      listContainer.innerHTML = "";
      const cats = M.getAuditCategories();
      const kw = filterText.toLowerCase().trim();
      cats.forEach((c, idx) => {
        if (kw && !c.name.toLowerCase().includes(kw)) return;
        const row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--color-border);" + (c.isDisabled ? "opacity:0.6;" : "");
        
        const checkEl = document.createElement("input"); checkEl.type = "checkbox"; checkEl.className = "group-check"; checkEl.dataset.catid = c.id;
        const nameSpan = document.createElement("span");
        nameSpan.style.cssText = "font-size:13px;color:var(--color-text);flex:1;" + (c.isDisabled ? "text-decoration:line-through;" : "");
        nameSpan.textContent = c.name;
        const btnWrap = document.createElement("div");
        btnWrap.style.cssText = "display:flex;gap:6px;align-items:center;";
        const eyeBtn = document.createElement("button");
        eyeBtn.innerHTML = c.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
        eyeBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;background:var(--color-bg);display:flex;align-items:center;" + (c.isDisabled ? "color:#999;" : "color:var(--color-main);");
        eyeBtn.onclick = () => { c.isDisabled = !c.isDisabled; M.saveToStorage(); renderGroupList(searchInput.value); };
        const upBtn = document.createElement("button"); upBtn.textContent = "↑"; upBtn.style = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;";
        upBtn.onclick = () => { if (idx > 0) { [cats[idx], cats[idx-1]] = [cats[idx-1], cats[idx]]; M.saveToStorage(); renderGroupList(searchInput.value); } };
        const downBtn = document.createElement("button"); downBtn.textContent = "↓"; downBtn.style = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;";
        downBtn.onclick = () => { if (idx < cats.length - 1) { [cats[idx], cats[idx+1]] = [cats[idx+1], cats[idx]]; M.saveToStorage(); renderGroupList(searchInput.value); } };
        const editBtn = document.createElement("button"); editBtn.innerHTML = SVG_PENCIL; editBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;display:flex;align-items:center;";
        editBtn.onclick = () => { const n = prompt("输入新的分组名称", c.name); if (n && n.trim()) { c.name = n.trim(); M.saveToStorage(); renderGroupList(searchInput.value); } };
        const delBtn = document.createElement("button"); delBtn.innerHTML = SVG_TRASH; delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;color:#ff3b30;border-radius:4px;cursor:pointer;display:flex;align-items:center;";
        delBtn.onclick = () => {
          if (cats.length <= 1) return Toast.show("至少保留一个分组");
          if (c.cards.length > 0) return Toast.show("该分组下存在字卡，无法直接删除");
          if (confirm(`确定删除空分组「${c.name}」？`)) { M.deleteCategory(c.id, null); renderGroupList(searchInput.value); }
        };
        btnWrap.appendChild(eyeBtn); btnWrap.appendChild(upBtn); btnWrap.appendChild(downBtn); btnWrap.appendChild(editBtn); btnWrap.appendChild(delBtn);
        row.appendChild(checkEl); row.appendChild(nameSpan); row.appendChild(btnWrap);
        listContainer.appendChild(row);
      });
    };
    
    searchInput.oninput = () => renderGroupList(searchInput.value);
    renderGroupList("");
    modal.appendChild(listContainer);
    // 底部新增
    const batchAddWrap = document.createElement("div");
    batchAddWrap.style.cssText = "margin-top:8px;";
    const batchTextarea = document.createElement("textarea");
    batchTextarea.rows = 2; batchTextarea.placeholder = "批量添加分组，每行输入一个分组名称";
    batchTextarea.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;resize:none;margin-bottom:8px;";
    const addRowWrap = document.createElement("div"); addRowWrap.style.cssText = "display:flex;gap:8px;";
    const singleAddInput = document.createElement("input"); singleAddInput.placeholder = "单个新分组名称"; singleAddInput.style.cssText = "flex:1;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;";
    
    const singleAddBtn = document.createElement("button"); singleAddBtn.textContent = "单个新增"; singleAddBtn.style = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    singleAddBtn.onclick = () => {
      const name = singleAddInput.value.trim();
      if(!name) return Toast.show("请输入分组名称");
      if(M.getAuditCategories().some(g => g.name === name)) return Toast.show("名称已存在");
      M.addCategory(name);
      singleAddInput.value = ""; renderGroupList(searchInput.value);
    };
    const batchAddBtn = document.createElement("button"); batchAddBtn.textContent = "批量解析新增"; batchAddBtn.style = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    batchAddBtn.onclick = () => {
      const lines = batchTextarea.value.split(/\r?\n/).map(s=>s.trim()).filter(s=>!!s);
      if(lines.length ===0) return Toast.show("请输入分组名称");
      let succ = 0;
      lines.forEach(name => { if(!M.getAuditCategories().some(g => g.name === name)) { M.addCategory(name); succ++; } });
      batchTextarea.value = ""; M.saveToStorage(); renderGroupList(searchInput.value); Toast.show(`成功新增 ${succ} 个分组`);
    };
    addRowWrap.appendChild(singleAddInput); addRowWrap.appendChild(singleAddBtn); addRowWrap.appendChild(batchAddBtn);
    batchAddWrap.appendChild(batchTextarea); batchAddWrap.appendChild(addRowWrap);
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
  // ====== 公用字卡渲染 ======
  renderCustomGlobalEditor(wrap, group, M) {
    const globalSg = group.subgroups.find(sg => sg.subgroupId === 'custom-global');
    if (!globalSg || !globalSg.innerMap) return;
    if (this.inInnerTabDetail) {
        this.renderInnerTabDetail(wrap, globalSg, M);
        return;
    }
    const backBtn = document.createElement("button");
    backBtn.textContent = "← 返回分组列表";
    backBtn.style.cssText = "margin-bottom:12px;padding:4px 8px;background:transparent;border:none;color:var(--color-main);cursor:pointer;text-align:left";
    backBtn.onclick = ()=>{
      this.inSubgroupDetail = false;
      this.render();
    };
    wrap.appendChild(backBtn);
    const listWrap = document.createElement("div");
    listWrap.style.cssText = "display:flex;flex-direction:column;gap:10px;margin-top:10px;";
    globalSg.innerMap.forEach(tab => {
      const cardItem = document.createElement("div");
      cardItem.style.cssText = `
        border:1px solid var(--color-border);border-radius:var(--radius-card);
        padding:14px;display:flex;align-items:center;justify-content:space-between;
        cursor:pointer;background:var(--color-bg);
      `;
      let totalCards = 0;
      if (tab.categories) {
        tab.categories.forEach(c => totalCards += c.cards.length);
      }
      cardItem.innerHTML = `
        <div>
          <div style="font-weight:bold;color:var(--color-text);font-size:15px;">${tab.name}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <div style="padding:2px 8px;border-radius:99px;background:var(--color-main);color:#fff;font-size:11px">${totalCards}</div>
          <span style="color:var(--color-text-2);">▶</span>
        </div>
      `;
      cardItem.onclick = () => {
        this._currentInnerTabId = tab.id;
        this.inInnerTabDetail = true;
        this._innerActiveCategoryId = tab.categories[0]?.id || null;
        this._innerSelectedCards.clear();
        this.render();
      };
      listWrap.appendChild(cardItem);
    });
    wrap.appendChild(listWrap);
  },
  // ====== 专属字卡渲染 ======
   renderCustomContactEditor(wrap, group, M) {
    const contactSg = group.subgroups.find(sg => sg.subgroupId === 'custom-contact');
    if (!contactSg) return;
    const contactId = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    // 当前联系人独立的 innerMap（每个联系人一套 tab 数组）
    const innerMap = contactId ? this._ensureContactInnerMap(contactSg, contactId) : (contactSg.innerMap || []);

    if (this.inInnerTabDetail) {
        this.renderInnerTabDetail(wrap, contactSg, M, contactId);
        return;
    }
    const backBtn = document.createElement("button");
    backBtn.textContent = "← 返回分组列表";
    backBtn.style.cssText = "margin-bottom:12px;padding:4px 8px;background:transparent;border:none;color:var(--color-main);cursor:pointer;text-align:left";
    backBtn.onclick = ()=>{
      this.inSubgroupDetail = false;
      this.render();
    };
    wrap.appendChild(backBtn);

    const listWrap = document.createElement("div");
    listWrap.style.cssText = "display:flex;flex-direction:column;gap:10px;margin-top:10px;";

    innerMap.forEach(tab => {
      const cardItem = document.createElement("div");
      cardItem.style.cssText = `
        border:1px solid var(--color-border);border-radius:var(--radius-card);
        padding:14px;display:flex;align-items:center;justify-content:space-between;
        cursor:pointer;background:var(--color-bg);
      `;
      let totalCards = 0;
      if (tab.categories) {
        tab.categories.forEach(c => {
          totalCards += c.cards.length;
        });
      }
      cardItem.innerHTML = `
        <div>
          <div style="font-weight:bold;color:var(--color-text);font-size:15px;">【专属】${tab.name}</div>
        </div>
        <div style="display:flex;align-items:center;gap:8px;">
          <div style="padding:2px 8px;border-radius:99px;background:var(--color-main);color:#fff;font-size:11px">${totalCards}</div>
          <span style="color:var(--color-text-2);">▶</span>
        </div>
      `;
      cardItem.onclick = () => {
        this._currentInnerTabId = tab.id;
        this.inInnerTabDetail = true;
        this._innerActiveCategoryId = tab.categories[0]?.id || null;
        this._innerSelectedCards.clear();
        this.render();
      };
      listWrap.appendChild(cardItem);
    });
    wrap.appendChild(listWrap);
  },
  // ====== 通用 Tab 详情页渲染 ======
  renderInnerTabDetail(wrap, sg, M, contactId = null) {
    const isContactSg = sg.subgroupId === "custom-contact";
    // 专属字卡：取当前联系人独立的 innerMap；其他模块不变
    const innerMap = (isContactSg && contactId)
      ? this._ensureContactInnerMap(sg, contactId)
      : (sg.innerMap || []);
    const currentGroup = innerMap.find(g => g.id === this._currentInnerTabId);
    if (!currentGroup || !currentGroup.categories) return;
    const cats = currentGroup.categories;
    // 顶部返回
    const topBar = document.createElement("div");
    topBar.style.cssText = "display:flex;align-items:center;gap:10px;margin-bottom:12px;";
    const backBtn = document.createElement("button");
    backBtn.innerHTML = "← 返回分类列表";
    backBtn.style.cssText = "padding:4px 8px;background:transparent;border:none;color:var(--color-main);cursor:pointer;";
    backBtn.onclick = () => {
        this.inInnerTabDetail = false;
        this.render();
    };
    const title = document.createElement("span");
    title.style.cssText = "font-weight:bold;font-size:15px;color:var(--color-text);";
    title.textContent = (isContactSg ? "【专属】" : "") + currentGroup.name;
    topBar.appendChild(backBtn); topBar.appendChild(title);
    wrap.appendChild(topBar);
    // 搜索框
    const searchInput = document.createElement("input");
    searchInput.placeholder = "搜索字卡内容...";
    searchInput.id = "inner-tab-search-input"; 
    searchInput.value = this._innerSearchKeyword || "";
    searchInput.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;margin-bottom:8px;";
    
        let composing = false;
    let searchTimer = null;
    const applyInnerSearch = () => {
        this._innerSearchKeyword = searchInput.value;
        this.render();
        setTimeout(() => {
            const newSearch = document.getElementById("inner-tab-search-input");
            if (newSearch) {
                newSearch.focus();
                const len = newSearch.value.length;
                newSearch.setSelectionRange(len, len);
            }
        }, 0);
    };
    const handleInnerSearch = () => {
        // 中文输入法组合中：不重建 DOM，等待 compositionend
        if (composing) return;
        this._innerSearchKeyword = searchInput.value; // 先同步值（不重建）
        clearTimeout(searchTimer);
        searchTimer = setTimeout(applyInnerSearch, 280); // 防抖 280ms 后再重建
    };
    searchInput.addEventListener("compositionstart", () => { composing = true; });
    searchInput.addEventListener("compositionend", () => {
        composing = false;
        clearTimeout(searchTimer);
        applyInnerSearch();
    });
    searchInput.addEventListener("input", handleInnerSearch);
    wrap.appendChild(searchInput);
    // 录入控件
    const tabId = currentGroup.id;
    let inputEl = null;
    let fileInput = null;
    let isMediaTab = false;
    if(["main","kaomoji","dream","pat","emoji"].includes(tabId)){
        inputEl = document.createElement("textarea");
        inputEl.rows = 3;
        if(tabId === "emoji"){
            inputEl.placeholder = "逐行输入emoji表情，每行一个，批量添加";
        }else{
            inputEl.placeholder = "逐行输入字卡，每行一条，可批量添加或提交审核";
        }
        inputEl.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;resize:none;margin-bottom:8px;";
        wrap.appendChild(inputEl);
    }else if(["sticker","image"].includes(tabId)){
        isMediaTab = true;
        const tipDom = document.createElement("div");
        tipDom.style.cssText = "font-size:12px;color:var(--color-text-2);margin-bottom:8px;";
        tipDom.textContent = tabId === "sticker" ? "批量选择表情包图片，多选导入，表情包小尺寸展示" : "批量选择图片，多选导入，图片将以大尺寸展示适合照片细节";
        wrap.appendChild(tipDom);
        fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "image/*";
        fileInput.multiple = true;
        fileInput.style.cssText = "display:none;";
        const fileBtn = document.createElement("button");
        fileBtn.textContent = "选择文件";
        fileBtn.style.cssText = "padding:6px 12px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;margin-bottom:8px;";
        fileBtn.onclick = ()=> fileInput.click();
        const fileCountTip = document.createElement("div");
        fileCountTip.style.cssText = "font-size:12px;color:var(--color-text-2);margin-bottom:8px;";
        fileCountTip.textContent = "已选择 0 个文件";
        fileInput.onchange = () => {
            const cnt = fileInput.files ? fileInput.files.length : 0;
            fileCountTip.textContent = `已选择 ${cnt} 个文件`;
        };
        wrap.appendChild(fileBtn);
        wrap.appendChild(fileCountTip);
        wrap.appendChild(fileInput);
    }else if(tabId === "voice"){
        isMediaTab = true;
        const tipDom = document.createElement("div");
        tipDom.style.cssText = "font-size:12px;color:var(--color-text-2);margin-bottom:8px;";
        tipDom.textContent = "批量选择音频文件导入；导入后弹窗编辑每条音频的显示名称";
        wrap.appendChild(tipDom);
        fileInput = document.createElement("input");
        fileInput.type = "file";
        fileInput.accept = "audio/*";
        fileInput.multiple = true;
        fileInput.style.cssText = "display:none;";
        const fileBtn = document.createElement("button");
        fileBtn.textContent = "选择文件";
        fileBtn.style.cssText = "padding:6px 12px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;margin-bottom:8px;";
        fileBtn.onclick = ()=> fileInput.click();
        const fileCountTip = document.createElement("div");
        fileCountTip.style.cssText = "font-size:12px;color:var(--color-text-2);margin-bottom:8px;";
        fileCountTip.textContent = "已选择 0 个文件";
        fileInput.onchange = () => {
            const cnt = fileInput.files ? fileInput.files.length : 0;
            fileCountTip.textContent = `已选择 ${cnt} 个文件`;
        };
        wrap.appendChild(fileBtn);
        wrap.appendChild(fileCountTip);
        wrap.appendChild(fileInput);
    }
    // 操作行1
    const opRow1 = document.createElement("div");
    opRow1.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;";
    const catSelect1 = document.createElement("select");
    cats.forEach(c => {
        const opt = document.createElement("option"); opt.value = c.id; opt.textContent = c.name;
        if (c.id === this._innerActiveCategoryId) opt.selected = true;
        catSelect1.appendChild(opt);
    });
    catSelect1.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;";
    const batchAddBtn = document.createElement("button");
    batchAddBtn.textContent = "批量添加";
    batchAddBtn.style = "flex:1;padding:8px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    batchAddBtn.onclick = async () => {
        const targetCat = cats.find(c => c.id === catSelect1.value);
        if(!targetCat) return;
        if(!isMediaTab){
            const lines = inputEl.value.split(/\r?\n/).map(s => s.trim()).filter(s => !!s);
            if (lines.length === 0) return Toast.show("请输入内容");
            const mediaType = tabId === "emoji" ? "emoji" : "text";
            lines.forEach(line => {
                const newCard = {
                    id: Date.now() + Math.floor(Math.random()*1000),
                    title: line.slice(0,10),
                    content: line,
                    side: "bot",
                    isDisabled: false,
                    mediaType: mediaType
                };
                if (contactId) newCard.contactId = contactId;
                targetCat.cards.push(newCard);
            });
            M.saveToStorage();
            Toast.show(`已添加 ${lines.length} 张字卡`);
            inputEl.value = "";
            this.render();
        }else{
            if(!fileInput || !fileInput.files || fileInput.files.length ===0){
                return Toast.show("请选择文件");
            }
            const fileList = Array.from(fileInput.files);
            if(tabId === "voice"){
                const nameList = [];
                for(const f of fileList){
                    const editName = prompt(`音频文件：${f.name}\n请输入显示名称`, f.name);
                    if(editName !== null){
                        nameList.push({file:f, showName:editName.trim()||f.name});
                    }
                }
                if(nameList.length === 0) return;
                for(const item of nameList){
                    const base64 = await new Promise((res)=>{
                        const reader = new FileReader();
                        reader.onload = e=>res(e.target.result);
                        reader.readAsDataURL(item.file);
                    });
                    const newCard = {
                        id: Date.now()+Math.floor(Math.random()*1000),
                        title: item.showName.slice(0,12),
                        content: base64,
                        side:"bot",
                        isDisabled:false,
                        mediaType:"voice",
                        displayName: item.showName
                    };
                    if (contactId) newCard.contactId = contactId;
                    targetCat.cards.push(newCard);
                }
                M.saveToStorage();
                Toast.show(`导入音频 ${nameList.length} 条`);
                fileInput.value = "";
                this.render();
            }else{
                for(const f of fileList){
                    const base64 = await new Promise((res)=>{
                        const reader = new FileReader();
                        reader.onload = e=>res(e.target.result);
                        reader.readAsDataURL(f);
                    });
                    const newCard = {
                        id: Date.now()+Math.floor(Math.random()*1000),
                        title: f.name.slice(0,12),
                        content: base64,
                        side:"bot",
                        isDisabled:false,
                        mediaType: tabId
                    };
                    if (contactId) newCard.contactId = contactId;
                    targetCat.cards.push(newCard);
                }
                M.saveToStorage();
                Toast.show(`导入文件 ${fileList.length} 条`);
                fileInput.value = "";
                this.render();
            }
        }
    };
    const submitAuditBtn = document.createElement("button");
    submitAuditBtn.textContent = "提交审核";
    submitAuditBtn.style = "flex:1;padding:8px;border:1px solid var(--color-main);border-radius:8px;background:transparent;color:var(--color-main);font-size:12px;cursor:pointer;";
    submitAuditBtn.onclick = () => {
        if(isMediaTab){
            return Toast.show("媒体（图片/表情包/语音）暂不支持提交审核");
        }
        const lines = inputEl.value.split(/\r?\n/).map(s => s.trim()).filter(s => !!s);
        if (lines.length === 0) return Toast.show("请输入字卡内容");
        lines.forEach(line => M.createPendingApply("add", { cardText: line, targetCatId: catSelect1.value }, M.getMyNick()));
        Toast.show(`已提交 ${lines.length} 条审核申请`);
        inputEl.value = "";
        this.render();
    };
    opRow1.appendChild(catSelect1);
    opRow1.appendChild(batchAddBtn);
    opRow1.appendChild(submitAuditBtn);
    wrap.appendChild(opRow1);
    // 操作行2 批量工具栏
    const batchBar = document.createElement("div");
    batchBar.style.cssText = "display:flex;gap:6px;padding:10px 0;flex-wrap:wrap;align-items:center;font-size:12px;border-bottom:1px solid var(--color-border);margin-bottom:10px;position:sticky;top:0;z-index:10;background:var(--color-bg);";
    const allCheck = document.createElement("label");
    allCheck.style.cssText = "display:flex;align-items:center;gap:4px;cursor:pointer;";
    const allCheckInput = document.createElement("input"); allCheckInput.type = "checkbox";
    
    const kw = (this._innerSearchKeyword || "").toLowerCase();
    // 获取所有展示的卡片（按contactId过滤 + 关键词过滤）
    let showCardsAll = [];
    cats.forEach(c => {
        let cCards = c.cards;
        if (contactId) cCards = cCards.filter(card => card.contactId === contactId);
        if (kw) cCards = cCards.filter(card => {
          const searchText = kw.toLowerCase();
          const nameText = (card.displayName || card.title || "").toLowerCase();
          const contentText = (card.content || "").toLowerCase();
          return nameText.includes(searchText) || contentText.includes(searchText);
        });
        showCardsAll.push(...cCards);
    });
    allCheckInput.checked = showCardsAll.length > 0 && showCardsAll.every(c => this._innerSelectedCards.has(c.id));
    allCheckInput.onchange = () => {
        if (allCheckInput.checked) showCardsAll.forEach(c => this._innerSelectedCards.add(c.id));
        else this._innerSelectedCards.clear();
        this.render();
    };
    allCheck.appendChild(allCheckInput); allCheck.appendChild(document.createTextNode("全选"));
    const dedupBtn = document.createElement("button");
    dedupBtn.textContent = "一键去重";
    dedupBtn.style = "padding:5px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;";
    dedupBtn.onclick = () => {
        const catNameList = cats.map((c,idx)=>`${idx}: ${c.name}`).join("\n");
        const inputVal = prompt(`选择需要去重的分类序号:\n${catNameList}`,"0");
        if(inputVal === null) return;
        const selIdx = Number(inputVal);
        if(Number.isNaN(selIdx) || selIdx < 0 || selIdx >= cats.length) return Toast.show("输入序号无效");
        const tCat = cats[selIdx];
        const map = new Set();
        tCat.cards = tCat.cards.filter(c => { if (map.has(c.content)) return false; map.add(c.content); return true; });
        M.saveToStorage(); Toast.show(`去重完成【${tCat.name}】，剩余 ${tCat.cards.length} 张`); this.render();
    };
    const moveWrap = document.createElement("span");
    moveWrap.style.cssText = "display:flex;gap:4px;align-items:center;";
    const moveSel = document.createElement("select");
    cats.forEach(c => { const opt = document.createElement("option"); opt.value = c.id; opt.textContent = c.name; moveSel.appendChild(opt); });
    moveSel.style.fontSize = "11px";
    const moveBtn = document.createElement("button");
    moveBtn.textContent = "批量转移";
    moveBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;";
    moveBtn.onclick = () => {
        const destCat = cats.find(c => c.id === moveSel.value);
        if (!destCat) return;
        const selArr = Array.from(this._innerSelectedCards);
        if (!selArr.length) return Toast.show("请勾选字卡");
        let movedCount = 0;
        cats.forEach(c => {
            if (c.id === destCat.id) return;
            const movingCards = c.cards.filter(card => selArr.includes(card.id));
            if(movingCards.length > 0) {
                c.cards = c.cards.filter(card => !selArr.includes(card.id));
                destCat.cards.push(...movingCards);
                movedCount += movingCards.length;
            }
        });
        this._innerSelectedCards.clear();
        M.saveToStorage(); Toast.show(`已转移 ${movedCount} 张`); this.render();
    };
    moveWrap.appendChild(moveSel); moveWrap.appendChild(moveBtn);
    const batchDelBtn = document.createElement("button");
    batchDelBtn.innerHTML = SVG_BATCH_DELETE + " 批量删除";
    batchDelBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
    batchDelBtn.onclick = () => {
        const selArr = Array.from(this._innerSelectedCards);
        if (!selArr.length) return Toast.show("请勾选字卡");
        if (!confirm(`确定删除选中的 ${selArr.length} 张字卡？`)) return;
        cats.forEach(c => {
            c.cards = c.cards.filter(card => !selArr.includes(card.id));
        });
        this._innerSelectedCards.clear();
        M.saveToStorage(); Toast.show("已删除"); this.render();
    };
    const importJsonBtn = document.createElement("button");
    importJsonBtn.textContent = "JSON导入";
    importJsonBtn.style = "padding:5px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;";
    importJsonBtn.onclick = async ()=>{
        const fileInp = document.createElement("input");
        fileInp.type="file";
        fileInp.accept=".json";
        fileInp.onchange=async (ev)=>{
          const f = ev.target.files[0];
          if(!f) return;
          try{
            const text = await f.text();
            const importData = JSON.parse(text);
            const targetCat = cats.find(c => c.id === catSelect1.value);
            if(!targetCat) return Toast.show("未选中目标分类");
            if(Array.isArray(importData) && importData.length>0 && importData[0].content){
              let addCount = 0;
              importData.forEach(item=>{
                if(item.content){
                  const newCard = {
                    id: Date.now()+Math.random()*1000,
                    title: item.title??item.content.slice(0,10),
                    content: item.content,
                    side: item.side??"bot",
                    isDisabled: !!item.isDisabled
                  };
                  if (contactId) newCard.contactId = contactId;
                  targetCat.cards.push(newCard);
                  addCount++;
                }
              });
              M.saveToStorage();
              Toast.show(`导入成功，追加${addCount}张字卡`);
              this.render();
            }
            else if(Array.isArray(importData) && importData.length>0 && importData[0].cards){
              let catAdd = 0;
              let cardAdd = 0;
              importData.forEach(importCat=>{
                if(!importCat.name || !Array.isArray(importCat.cards)) return;
                let existCat = cats.find(c=>c.name === importCat.name);
                if(!existCat){
                  existCat = {
                    id:"inner_cat_"+Date.now()+Math.random(),
                    name:importCat.name,
                    expanded:true,
                    isDisabled:!!importCat.isDisabled,
                    cards:[]
                  };
                  cats.push(existCat);
                  catAdd++;
                }
                importCat.cards.forEach(card=>{
                  if(card.content){
                    const newCard = {
                      id: Date.now()+Math.random()*1000,
                      title: card.title??card.content.slice(0,10),
                      content: card.content,
                      side: card.side??"bot",
                      isDisabled:!!card.isDisabled
                    };
                    if (contactId) newCard.contactId = contactId;
                    existCat.cards.push(newCard);
                    cardAdd++;
                  }
                });
              });
              M.saveToStorage();
              Toast.show(`导入完成：新增${catAdd}个分组，追加${cardAdd}张字卡`);
              this.render();
            }else{
              Toast.show("JSON格式不识别，请确认文件格式");
            }
          }catch(e){
            console.error(e);
            Toast.show("JSON文件解析失败");
          }
        };
        fileInp.click();
    };
    const exportFullJsonBtn = document.createElement("button");
    exportFullJsonBtn.textContent = "导出全部(含分组)";
    exportFullJsonBtn.style = "padding:5px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;";
    exportFullJsonBtn.onclick = ()=>{
      const exportObj = JSON.parse(JSON.stringify(currentGroup));
      const blob = new Blob([JSON.stringify(exportObj,null,2)], {type:"application/json"});
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = objectUrl;
      a.download = `${currentGroup.name}_完整备份.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(()=>{ URL.revokeObjectURL(objectUrl); },800);
    };
    const manageBtn = document.createElement("button");
    manageBtn.innerHTML = "⚙ 管理分组";
    manageBtn.style = "padding:5px 8px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;margin-left:auto;";
    manageBtn.onclick = () => this.showInnerGroupsModal(currentGroup, M);
    batchBar.appendChild(allCheck);
    batchBar.appendChild(dedupBtn);
    batchBar.appendChild(moveWrap);
    batchBar.appendChild(batchDelBtn);
    batchBar.appendChild(importJsonBtn);
    batchBar.appendChild(exportFullJsonBtn);
    batchBar.appendChild(manageBtn);
    wrap.appendChild(batchBar);
    // 分类与字卡列表
    const listWrap = document.createElement("div");
    listWrap.style.cssText = `flex:1;overflow-y:auto;min-height:0;padding:10px 0;scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;`;
    const hideScrollStyle = document.createElement('style');
    hideScrollStyle.textContent = `
#innerTabListWrap::-webkit-scrollbar{display:none;width:0;height:0;}
`;
    if(!document.querySelector('#innerTabScrollStyle')){
        hideScrollStyle.id = 'innerTabScrollStyle';
        document.head.appendChild(hideScrollStyle);
    }
    listWrap.id = "innerTabListWrap";
    if (cats.length === 0) {
      listWrap.innerHTML = `<div style="text-align:center;padding:30px 0;color:var(--color-text-2);font-size:13px">暂无分类</div>`;
    } else {
      cats.forEach(cat => {
        const catEl = document.createElement("div");
        catEl.style.cssText = `border:1px solid var(--color-border);border-radius:12px;margin-bottom:10px;overflow:hidden;`;
        
        const catHead = document.createElement("div");
        catHead.style.cssText = `padding:8px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:color-mix(in srgb, var(--color-main) 8%, transparent);font-size:13px;font-weight:bold;color:var(--color-text);`;
        
        const expandBtn = document.createElement("span");
        expandBtn.textContent = cat.expanded ? "▼" : "▶";
        expandBtn.style.cssText = "cursor:pointer;font-size:11px;width:14px;";
        expandBtn.onclick = () => { cat.expanded = !cat.expanded; M.saveToStorage(); this.render(); };
        const catDisableCheck = document.createElement("input");
        catDisableCheck.type = "checkbox";
        catDisableCheck.checked = !cat.isDisabled;
        catDisableCheck.onchange = () => { cat.isDisabled = !catDisableCheck.checked; M.saveToStorage(); this.render(); };
        const groupCheck = document.createElement("input");
        groupCheck.type = "checkbox";
        let baseCards = cat.cards;
        if (contactId) baseCards = baseCards.filter(card => card.contactId === contactId);
        const showCardsGroup = kw ? baseCards.filter(c => {
          const searchText = kw.toLowerCase();
          const nameText = (c.displayName || c.title || "").toLowerCase();
          const contentText = (c.content || "").toLowerCase();
          return nameText.includes(searchText) || contentText.includes(searchText);
        }) : baseCards;
        const allSelectedInGroup = showCardsGroup.length > 0 && showCardsGroup.every(c => this._innerSelectedCards.has(c.id));
        const someSelectedInGroup = showCardsGroup.some(c => this._innerSelectedCards.has(c.id));
        groupCheck.checked = allSelectedInGroup;
        groupCheck.indeterminate = !allSelectedInGroup && someSelectedInGroup;
        groupCheck.onchange = () => {
          if(groupCheck.checked) showCardsGroup.forEach(c => this._innerSelectedCards.add(c.id));
          else showCardsGroup.forEach(c => this._innerSelectedCards.delete(c.id));
          this.render();
        };
        const catName = document.createElement("span");
        catName.textContent = `${cat.name} (${cat.cards.length})`;
        catName.style.flex = "1";
        const groupToggleBtn = document.createElement("button");
        groupToggleBtn.innerHTML = cat.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
        groupToggleBtn.style = "padding:2px 5px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);cursor:pointer;" + (cat.isDisabled ? "color:#999;" : "color:var(--color-main);");
        groupToggleBtn.onclick = () => { cat.isDisabled = !cat.isDisabled; M.saveToStorage(); this.render(); };
        const upBtn = document.createElement("button"); upBtn.textContent = "↑"; upBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;";
        upBtn.onclick = () => {
          const idx = cats.indexOf(cat); if(idx > 0) { [cats[idx], cats[idx-1]] = [cats[idx-1], cats[idx]]; M.saveToStorage(); this.render(); }
        };
        const downBtn = document.createElement("button"); downBtn.textContent = "↓"; downBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;";
        downBtn.onclick = () => {
          const idx = cats.indexOf(cat); if(idx < cats.length - 1) { [cats[idx], cats[idx+1]] = [cats[idx+1], cats[idx]]; M.saveToStorage(); this.render(); }
        };
        const renameBtn = document.createElement("button"); renameBtn.innerHTML = SVG_PENCIL; renameBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;";
        renameBtn.onclick = () => { const n = prompt("输入新名称", cat.name); if(n && n.trim()) { cat.name = n.trim(); M.saveToStorage(); this.render(); } };
        const delBtn = document.createElement("button"); delBtn.innerHTML = SVG_TRASH; delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;border-radius:4px;background:transparent;color:#ff3b30;font-size:11px;cursor:pointer;display:flex;align-items:center;";
        delBtn.onclick = () => {
          if(cats.length <= 1) return Toast.show("至少保留一个分类");
          if(cat.cards.length > 0) return Toast.show("该分类下存在字卡，请先转移或删除");
          if(confirm(`确定删除空分类「${cat.name}」？`)) {
            currentGroup.categories = cats.filter(c => c.id !== cat.id);
            M.saveToStorage(); this.render();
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
        // 卡片列表
        if (cat.expanded) {
          const cardList = document.createElement("div");
          cardList.style.cssText = `padding:6px 10px;${cat.isDisabled ? "opacity:0.6;" : ""}`;
          const showCards = kw ? baseCards.filter(c => {
            const searchText = kw.toLowerCase();
            const nameText = (c.displayName || c.title || "").toLowerCase();
            const contentText = (c.content || "").toLowerCase();
            return nameText.includes(searchText) || contentText.includes(searchText);
          }) : baseCards;
          
          if (kw && showCards.length === 0) {
              return;
          }
          if (showCards.length === 0) {
            cardList.innerHTML = `<div style="text-align:center;padding:10px 0;color:var(--color-text-2);font-size:12px">该分类暂无匹配字卡</div>`;
          } else {
            showCards.forEach(card => {
              const cardEl = document.createElement("div");
              cardEl.style.cssText = `padding:8px;border:1px solid var(--color-border);border-radius:8px;margin-bottom:6px;${card.isDisabled ? "opacity:0.6;background:var(--color-bg);" : ""}display:flex;align-items:center;gap:6px;`;
              
              const ck = document.createElement("input"); ck.type = "checkbox";
              ck.checked = this._innerSelectedCards.has(card.id);
              ck.onchange = () => {
                if(ck.checked) this._innerSelectedCards.add(card.id);
                else this._innerSelectedCards.delete(card.id);
                const allSel = showCards.every(c => this._innerSelectedCards.has(c.id));
                const someSel = showCards.some(c => this._innerSelectedCards.has(c.id));
                groupCheck.checked = allSel; groupCheck.indeterminate = !allSel && someSel;
              };
              const text = document.createElement("div");
              text.style.cssText = "flex:1;min-width:0;" + (card.isDisabled || cat.isDisabled ? "opacity:0.6;" : "");
              if(!card.mediaType || card.mediaType === "text" || card.mediaType === "emoji"){
                  text.style.cssText += "font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;";
                  text.textContent = card.content;
             }else if(card.mediaType === "sticker"){
              const name = card.displayName || card.title || "";
              text.innerHTML = `
              <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;" class="sticker-card-rename" data-card-id="${card.id}">
                <img src="${card.content}" style="width:80px;height:80px;object-fit:contain;border-radius:6px;" alt="表情包">
                <div style="font-size:11px;color:var(--color-text-2);max-width:80px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;">${name}</div>
              </div>
              `;
           }else if(card.mediaType === "image"){
              const name = card.displayName || card.title || "";
              text.innerHTML = `
              <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;" class="image-card-rename" data-card-id="${card.id}">
                <img src="${card.content}" style="max-width:100%;max-height:220px;object-fit:contain;border-radius:6px;" alt="图片">
                <div style="font-size:11px;color:var(--color-text-2);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;">${name}</div>
              </div>
              `;
              }else if(card.mediaType === "voice"){
              const name = card.displayName || card.title || "";
              text.innerHTML = `
              <div style="display:flex;align-items:center;gap:10px;width:100%;" class="voice-card-rename" data-card-id="${card.id}">
                <div class="voice-play-icon" style="width:36px;height:36px;flex-shrink:0;border-radius:8px;background:var(--color-bg-2);display:flex;align-items:center;justify-content:center;cursor:pointer;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                </div>
                <div style="flex:1;min-width:0;font-size:13px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${name}</div>
                <audio controls preload="metadata" src="${card.content}" style="width:130px;height:32px;flex-shrink:0;" class="voice-audio-tag">
              </div>
              `;
            }
              // 操作按钮组
              const ops = document.createElement("div");
              ops.style.cssText = "display:flex;gap:4px;";
              const sendBtn = document.createElement("button"); sendBtn.innerHTML = SVG_SEND; sendBtn.style.cssText = "padding:4px 6px;border:none;border-radius:4px;background:var(--color-main);color:#fff;cursor:pointer;display:flex;align-items:center;";
              sendBtn.onclick = () => { if (M.sendCardToChat(card)) Toast.show("已发送到聊天"); };
              const toggleDisableBtn = document.createElement("button"); toggleDisableBtn.innerHTML = card.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
              toggleDisableBtn.style.cssText = "padding:4px 6px;display:flex;align-items:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);cursor:pointer;" + (card.isDisabled ? "color:#999;" : "color:var(--color-main);");
              toggleDisableBtn.onclick = () => { card.isDisabled = !card.isDisabled; M.saveToStorage(); this.render(); };
              const delBtnCard = document.createElement("button"); delBtnCard.innerHTML = SVG_TRASH; delBtnCard.style.cssText = "padding:4px 6px;border:none;border-radius:4px;background:#ff3b30;color:#fff;cursor:pointer;display:flex;align-items:center;";
              delBtnCard.onclick = () => { if(confirm("确定删除这张字卡？")) { cat.cards = cat.cards.filter(c => c.id !== card.id); this._innerSelectedCards.delete(card.id); M.saveToStorage(); this.render(); } };
              ops.appendChild(sendBtn);
              if(!["voice","sticker","image"].includes(tabId)){
                  const editBtn = document.createElement("button");
                  editBtn.innerHTML = SVG_PENCIL;
                  editBtn.style.cssText = "padding:4px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);color:var(--color-text);cursor:pointer;display:flex;align-items:center;";
                  editBtn.onclick = () => {
                      const nt = prompt("编辑字卡内容：", card.content);
                      if(nt && nt.trim()) {
                          card.content = nt.trim();
                          M.saveToStorage();
                          this.render();
                      }
                  };
                  ops.appendChild(editBtn);
              }
              ops.appendChild(toggleDisableBtn);
              ops.appendChild(delBtnCard);
              cardEl.appendChild(ck); cardEl.appendChild(text); cardEl.appendChild(ops);
              // 重命名弹窗
              const stickerRenameDom = cardEl.querySelector('.sticker-card-rename');
              const voiceRenameDom = cardEl.querySelector('.voice-card-rename');
              const imageRenameDom = cardEl.querySelector('.image-card-rename');
              const audioDom = cardEl.querySelector('.voice-audio-tag');
              const playIconDom = cardEl.querySelector('.voice-play-icon');
              if (audioDom) {
                  audioDom.onclick = (e) => e.stopPropagation();
                  audioDom.onerror = () => Toast.show("音频加载失败，请检查格式");
              }
              if (playIconDom) {
                  playIconDom.onclick = (e) => {
                      e.stopPropagation();
                      if (audioDom) {
                          if (audioDom.paused) {
                              audioDom.play().catch(err => {
                                  console.error(err);
                                  Toast.show("播放失败，请检查浏览器是否限制了音频播放");
                              });
                          } else {
                              audioDom.pause();
                          }
                      }
                  };
              }
              const openRenameModal = ()=>{
                const mask = document.createElement("div");
                mask.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100005;";
                const modal = document.createElement("div");
                modal.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:85%;max-width:420px;box-shadow:0 4px 12px rgba(0,0,0,0.2);";
                modal.innerHTML = `
                  <div style="font-weight:bold;font-size:15px;margin-bottom:14px;color:var(--color-text);">编辑名称</div>
                  <input id="rename-input" placeholder="给这张图起个名字，之后可搜索；留空=不参与搜索" value="${card.displayName||''}" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;margin-bottom:16px;">
                  <div style="display:flex;gap:10px;justify-content:flex-end;">
                    <button id="rename-cancel" style="padding:8px 16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);cursor:pointer;">取消</button>
                    <button id="rename-ok" style="padding:8px 16px;border:none;border-radius:8px;background:var(--color-main);color:#fff;cursor:pointer;">确定</button>
                  </div>
                `;
                mask.appendChild(modal);
                document.body.appendChild(mask);
                mask.onclick = e=>{ if(e.target === mask) mask.remove(); };
                modal.querySelector('#rename-cancel').onclick = ()=>mask.remove();
                modal.querySelector('#rename-ok').onclick = ()=>{
                  const newName = modal.querySelector('#rename-input').value.trim();
                  card.displayName = newName;
                  M.saveToStorage();
                  mask.remove();
                  this.render();
                  Toast.show("名称已保存");
                };
              };
              if(stickerRenameDom) stickerRenameDom.onclick = openRenameModal;
              if(voiceRenameDom) voiceRenameDom.onclick = openRenameModal;
              if(imageRenameDom) imageRenameDom.onclick = openRenameModal;
              cardList.appendChild(cardEl);
            });
          }
          catEl.appendChild(cardList);
        }
        listWrap.appendChild(catEl);
      });
    }
    wrap.appendChild(listWrap);
  },
  // ====== 管理内部分组弹窗 ======
  showInnerGroupsModal(currentGroup, M) {
    const self = this;
    const mask = document.createElement("div");
    mask.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100002;";
    const modal = document.createElement("div");
    modal.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:85%;max-width:480px;max-height:85vh;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.2);display:flex;flex-direction:column;";
    
    const header = document.createElement("div");
    header.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;";
    header.innerHTML = `<div style="font-weight:bold;font-size:15px;color:var(--color-text);">管理分组 - ${currentGroup.name}</div>`;
    const closeBtn = document.createElement("button");
    closeBtn.innerHTML = "×"; closeBtn.style.cssText = "border:none;background:none;font-size:20px;cursor:pointer;color:var(--color-text-2);";
    closeBtn.onclick = () => { mask.remove(); self.render(); };
    header.appendChild(closeBtn); modal.appendChild(header);
    const searchWrap = document.createElement("div");
    searchWrap.style.cssText = "margin-bottom:12px;";
    const searchInput = document.createElement("input");
    searchInput.placeholder = "🔍搜索分组名称";
    searchInput.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;";
    searchWrap.appendChild(searchInput); modal.appendChild(searchWrap);
    // 批量操作栏
    const batchOpWrap = document.createElement("div");
    batchOpWrap.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;";
    
    const batchEnableBtn = document.createElement("button");
    batchEnableBtn.innerHTML = SVG_EYE_OPEN + " 批量启用";
    batchEnableBtn.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
    batchEnableBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      let count = 0;
      checkboxes.forEach(cb=>{ if(cb.checked) { const c = currentGroup.categories.find(x=>x.id===cb.dataset.catid); if(c){ c.isDisabled = false; count++; } } });
      if(count === 0) return Toast.show("请先勾选分组");
      M.saveToStorage(); renderGroupList(searchInput.value);
    };
    const batchDisableBtn = document.createElement("button");
    batchDisableBtn.innerHTML = SVG_EYE_CLOSED + " 批量禁用";
    batchDisableBtn.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
    batchDisableBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      let count = 0;
      checkboxes.forEach(cb=>{ if(cb.checked) { const c = currentGroup.categories.find(x=>x.id===cb.dataset.catid); if(c){ c.isDisabled = true; count++; } } });
      if(count === 0) return Toast.show("请先勾选分组");
      M.saveToStorage(); renderGroupList(searchInput.value);
    };
    const batchDelBtn = document.createElement("button");
    batchDelBtn.textContent = "批量删除选中";
    batchDelBtn.style.cssText = "padding:6px 8px;border:none;border-radius:6px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;";
    batchDelBtn.onclick = ()=>{
      const checkboxes = listContainer.querySelectorAll(".group-check");
      const selectedIds = [];
      checkboxes.forEach(cb=>{ if(cb.checked) selectedIds.push(cb.dataset.catid); });
      if(selectedIds.length ===0) return Toast.show("请先勾选分组");
      if(!confirm(`确定删除选中${selectedIds.length}个分组？非空分组会被跳过`)) return;
      let skipCount = 0;
      selectedIds.forEach(id => {
        if (currentGroup.categories.length <= 1) return;
        const c = currentGroup.categories.find(x=>x.id===id);
        if (c) {
          if (c.cards.length > 0) skipCount++;
          else currentGroup.categories = currentGroup.categories.filter(x=>x.id!==id);
        }
      });
      if(skipCount > 0) Toast.show(`成功删除，但有 ${skipCount} 个非空分组被跳过`);
      else Toast.show("已批量删除");
      M.saveToStorage(); renderGroupList(searchInput.value);
    };
    batchOpWrap.appendChild(batchEnableBtn); batchOpWrap.appendChild(batchDisableBtn); batchOpWrap.appendChild(batchDelBtn);
    modal.appendChild(batchOpWrap);
    const listContainer = document.createElement("div");
    listContainer.style.cssText = "flex:1;overflow-y:auto;margin-bottom:14px;min-height:120px;";
    const renderGroupList = (filterText="") => {
      listContainer.innerHTML = "";
      const kw = filterText.toLowerCase().trim();
      currentGroup.categories.forEach((g, idx) => {
        if (kw && !g.name.toLowerCase().includes(kw)) return;
        const row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--color-border);" + (g.isDisabled ? "opacity:0.6;" : "");
        
        const checkEl = document.createElement("input"); checkEl.type = "checkbox"; checkEl.className = "group-check"; checkEl.dataset.catid = g.id;
        const nameSpan = document.createElement("span");
        nameSpan.style.cssText = "font-size:13px;color:var(--color-text);flex:1;" + (g.isDisabled ? "text-decoration:line-through;" : "");
        nameSpan.textContent = g.name;
        const btnWrap = document.createElement("div");
        btnWrap.style.cssText = "display:flex;gap:6px;align-items:center;";
        const eyeBtn = document.createElement("button");
        eyeBtn.innerHTML = g.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
        eyeBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;background:var(--color-bg);display:flex;align-items:center;" + (g.isDisabled ? "color:#999;" : "color:var(--color-main);");
        eyeBtn.onclick = () => { g.isDisabled = !g.isDisabled; M.saveToStorage(); renderGroupList(searchInput.value); };
        const upBtn = document.createElement("button"); upBtn.textContent = "↑"; upBtn.style = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;";
        upBtn.onclick = () => { if (idx > 0) { [currentGroup.categories[idx], currentGroup.categories[idx-1]] = [currentGroup.categories[idx-1], currentGroup.categories[idx]]; M.saveToStorage(); renderGroupList(searchInput.value); } };
        
        const downBtn = document.createElement("button"); downBtn.textContent = "↓"; downBtn.style = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;";
        downBtn.onclick = () => { if (idx < currentGroup.categories.length - 1) { [currentGroup.categories[idx], currentGroup.categories[idx+1]] = [currentGroup.categories[idx+1], currentGroup.categories[idx]]; M.saveToStorage(); renderGroupList(searchInput.value); } };
        
        const editBtn = document.createElement("button"); editBtn.innerHTML = SVG_PENCIL; editBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;display:flex;align-items:center;";
        editBtn.onclick = () => { const n = prompt("输入新的分组名称", g.name); if (n && n.trim()) { g.name = n.trim(); M.saveToStorage(); renderGroupList(searchInput.value); } };
        
        const delBtn = document.createElement("button"); delBtn.innerHTML = SVG_TRASH; delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;color:#ff3b30;border-radius:4px;cursor:pointer;display:flex;align-items:center;";
        delBtn.onclick = () => {
          if (currentGroup.categories.length <= 1) return Toast.show("至少保留一个分组");
          if (g.cards.length > 0) return Toast.show("该分组下存在字卡，无法直接删除");
          if (confirm(`确定删除空分组「${g.name}」？`)) { currentGroup.categories = currentGroup.categories.filter(item => item.id !== g.id); M.saveToStorage(); renderGroupList(searchInput.value); }
        };
        btnWrap.appendChild(eyeBtn); btnWrap.appendChild(upBtn); btnWrap.appendChild(downBtn); btnWrap.appendChild(editBtn); btnWrap.appendChild(delBtn);
        row.appendChild(checkEl); row.appendChild(nameSpan); row.appendChild(btnWrap);
        listContainer.appendChild(row);
      });
    };
    
    searchInput.oninput = () => renderGroupList(searchInput.value);
    renderGroupList("");
    modal.appendChild(listContainer);
    // 底部新增
    const batchAddWrap = document.createElement("div");
    batchAddWrap.style.cssText = "margin-top:8px;";
    const batchTextarea = document.createElement("textarea");
    batchTextarea.rows = 2; batchTextarea.placeholder = "批量添加分组，每行输入一个分组名称";
    batchTextarea.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;resize:none;margin-bottom:8px;";
    const addRowWrap = document.createElement("div"); addRowWrap.style.cssText = "display:flex;gap:8px;";
    const singleAddInput = document.createElement("input"); singleAddInput.placeholder = "单个新分组名称"; singleAddInput.style.cssText = "flex:1;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;";
    
    const singleAddBtn = document.createElement("button"); singleAddBtn.textContent = "单个新增"; singleAddBtn.style = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    singleAddBtn.onclick = () => {
      const name = singleAddInput.value.trim();
      if(!name) return Toast.show("请输入分组名称");
      if(currentGroup.categories.some(g => g.name === name)) return Toast.show("名称已存在");
      currentGroup.categories.push({ id: "inner_cat_" + Date.now(), name: name, expanded: true, isDisabled: false, cards: [] });
      singleAddInput.value = ""; M.saveToStorage(); renderGroupList(searchInput.value);
    };
    const batchAddBtn = document.createElement("button"); batchAddBtn.textContent = "批量解析新增"; batchAddBtn.style = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    batchAddBtn.onclick = () => {
      const lines = batchTextarea.value.split(/\r?\n/).map(s=>s.trim()).filter(s=>!!s);
      if(lines.length ===0) return Toast.show("请输入分组名称");
      let succ = 0;
      lines.forEach(name => { if(!currentGroup.categories.some(g => g.name === name)) { currentGroup.categories.push({ id: "inner_cat_" + Date.now() + Math.random(), name: name, expanded: true, isDisabled: false, cards: [] }); succ++; } });
      batchTextarea.value = ""; M.saveToStorage(); renderGroupList(searchInput.value); Toast.show(`成功新增 ${succ} 个分组`);
    };
    addRowWrap.appendChild(singleAddInput); addRowWrap.appendChild(singleAddBtn); addRowWrap.appendChild(batchAddBtn);
    batchAddWrap.appendChild(batchTextarea); batchAddWrap.appendChild(addRowWrap);
    modal.appendChild(batchAddWrap);
    mask.appendChild(modal);
    document.body.appendChild(mask);
    mask.onclick = (e) => { if (e.target === mask) { mask.remove(); self.render(); } };
  },
   // 首次启动：把老 innerMap 按 contactId 拆分到 innerMapByContact
   _migrateContactData() {
    const M = window.AuditCardModule;
    if (!M || !M.cardGroups || !M.cardGroups.custom) return;
    const sg = M.cardGroups.custom.subgroups.find(s => s.subgroupId === "custom-contact");
     if (!sg) return;
    // 已有完整 innerMapByContact 则跳过，不覆盖数据
    if(sg.innerMapByContact && Object.keys(sg.innerMapByContact).length>0) return;
    
    const old = sg.innerMap || [];
    const currentCid = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    if (!currentCid) return; // 没拿到当前联系人时不执行迁移，避免数据错乱

    const contactIds = new Set();
    old.forEach(tab => (tab.categories || []).forEach(cat => (cat.cards || []).forEach(c => { 
       if (c.contactId) contactIds.add(c.contactId); 
       else contactIds.add(currentCid); // 如果老卡没带 contactId，归给当前联系人防止丢失
    })));
    if (contactIds.size === 0) contactIds.add(currentCid);

    const map = {};
    contactIds.forEach(cid => {
      map[cid] = old.map(tab => ({
        id: tab.id,
        name: tab.name,
        categories: (tab.categories || []).map(cat => ({
          id: cat.id,
          name: cat.name,
          expanded: cat.expanded !== false,
          isDisabled: !!cat.isDisabled,
          // 过滤卡片：包含该联系人的，或者没有ID的老卡片
          cards: (cat.cards || []).filter(c => c.contactId === cid || (!c.contactId && cid === currentCid)).map(c => ({ ...c, contactId: cid }))
        }))
      }));
    });
    sg.innerMapByContact = map;
    try { M.saveToStorage(); } catch (e) {}
  },
  init(containerSelector) {
    this.rootEl = document.querySelector(containerSelector);
    if (!this.rootEl) {
      console.error("字卡编辑容器找不到", containerSelector);
      return;
    }
    this._migrateContactData();
    this.render();
    EventBus.on("themeChange", () => this.render());
    EventBus.on("my-audit-data-updated", () => this.render());

    // 1. 尝试监听全局常见的联系人切换事件，确保切换时页面自动刷新
    const contactEvents = ["contactChange", "contact-change", "activeSessionChange", "active-session-change", "sessionChange", "session-change", "switchContact", "switch-contact"];
    contactEvents.forEach(evt => {
      EventBus.on(evt, () => {
        if (!this.inSubgroupDetail) this.render();
      });
    });

    // 2. 保底机制：如果框架没有抛出事件，通过轻量轮询监控当前联系人是否变化
    let lastCid = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    setInterval(() => {
      if (document.hidden) return; // 页面在后台时不处理，节省性能
      const currentCid = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
            if (currentCid !== lastCid) {
        lastCid = currentCid;
        // 切换联系人时校验恢复专属字卡结构
        this._migrateContactData();
        // 只有在外层列表时才自动重绘，防止覆盖用户正在内部二级页面编辑的输入框内容
        if (!this.inSubgroupDetail) {
          this.render();
        }
      }
    }, 500);
  },
  render() {
    if (!this.rootEl || !window.AuditCardModule) return;
        this.rootEl.style.display = "flex";
    this.rootEl.style.flexDirection = "column";
    this.rootEl.style.height = "100%";
    this.rootEl.style.minHeight = "0";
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
        wrap.style.display = "flex";
        wrap.style.flexDirection = "column";
        wrap.style.flex = "1";
        wrap.style.minHeight = "0";
        wrap.style.width = "100%";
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
        tabHtml += `
        <div style="position:relative;">
            <input id="top-main-search" placeholder="搜索全部字卡标题/内容（自定义 / 系统预设 / 审核报告）..." value="${this._cardSearch||""}"
            style="width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg);color:var(--color-text);font-size:13px;">
        </div>`;
        tabHtml += `</div>`;
        wrap.innerHTML = tabHtml;
                          const topSearch = wrap.querySelector("#top-main-search");
        if(topSearch){
            topSearch.oninput = () => {
                this._cardSearch = topSearch.value; 
                this._renderTopSearchDropdown(this._cardSearch, topSearch);
            };
            topSearch.onkeydown = (e) => {
                if (e.key === "Escape") {
                    topSearch.value = "";
                    this._cardSearch = "";
                    const panel = document.querySelector(".top-search-dropdown");
                    if(panel){ panel.hidden = true; panel.innerHTML = ""; }
                    topSearch.blur();
                }
            };
            if (!this._topSearchDocBound) {
                this._topSearchDocBound = true;
                document.addEventListener("click", (e) => {
                    const panel = document.querySelector(".top-search-dropdown");
                    if (panel && !panel.contains(e.target) && !(e.target && e.target.closest && e.target.closest("#top-main-search"))) {
                        panel.hidden = true;
                        panel.innerHTML = "";
                    }
                });
            }
            this._renderTopSearchDropdown(this._cardSearch, topSearch);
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
      head.style.cssText = `padding:12px 0;flex-shrink:0;flex-grow:0;border-bottom:1px solid var(--color-border);display:flex;flex-direction:column;gap:8px;background:var(--color-bg);`;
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
      batchBar.style.cssText = `display:flex;gap:6px;padding:10px 0;flex-wrap:wrap;align-items:center;font-size:12px;border-bottom:1px solid var(--color-border);flex-shrink:0;flex-grow:0;background:var(--color-bg);position:relative;z-index:11;`;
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
  const opt = document.createElement("option");
  opt.value = c.id;
  opt.textContent = c.name;
  moveSel.appendChild(opt);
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
  const M = window.AuditCardModule;
  const allCards = M.getAllAuditCards();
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
const manageGroupBtn = document.createElement("button");
manageGroupBtn.innerHTML = "⚙ 管理分组";
manageGroupBtn.style = "padding:5px 8px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;margin-left:auto;";
manageGroupBtn.onclick = () => this.showManageGroupsModal();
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
          catHead.style.cssText = `padding:8px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:color-mix(in srgb, var(--color-main) 8%, transparent);font-size:13px;font-weight:bold;color:var(--color-text);`;
          const expandBtn = document.createElement("span");
          expandBtn.textContent = cat.expanded ? "▼" : "▶";
          expandBtn.style.cssText = "cursor:pointer;font-size:11px;";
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
          const showCardsGroup = kw ? cat.cards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase())) : cat.cards;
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
groupToggleBtn.style = "padding:2px 5px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);cursor:pointer;" + (catGroupIsDisabled ? "color:#999;" : "color:var(--color-main);");
groupToggleBtn.onclick = ()=>{
  M.toggleCategoryDisable(cat.id, !cat.isDisabled);
  Toast.show(cat.isDisabled ? `已启用分组「${cat.name}」` : `已禁用分组「${cat.name}」`);
  this.render();
};
          const upBtn = document.createElement("button");
          upBtn.textContent = "↑";
          upBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;";
          upBtn.onclick = () => { M.moveCategorySort(cat.id, "up"); this.render(); };
          const downBtn = document.createElement("button");
          downBtn.textContent = "↓";
          downBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;";
          downBtn.onclick = () => { M.moveCategorySort(cat.id, "down"); this.render(); };
          const renameBtn = document.createElement("button");
          renameBtn.innerHTML = SVG_PENCIL;
          renameBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
          renameBtn.onclick = () => {
            const name = prompt("输入新名称", cat.name);
            if (name) { M.renameCategory(cat.id, name.trim()); this.render(); }
          };
          const delBtn = document.createElement("button");
          delBtn.innerHTML = SVG_TRASH;
          delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;border-radius:4px;background:transparent;color:#ff3b30;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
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
              cardList.innerHTML = `<div style="text-align:center;padding:10px 0;color:var(--color-text-2);font-size:12px">该分类暂无匹配字卡</div>`;
            } else {
              showCards.forEach(card => {
                const cardEl = document.createElement("div");
                cardEl.style.cssText = `padding:8px;border:1px solid var(--color-border);border-radius:8px;margin-bottom:6px;${card.isDisabled ? "opacity:0.6;background:var(--color-bg);" : ""}display:flex;align-items:flex-start;gap:6px;`;
                const ck = document.createElement("input");
                ck.type = "checkbox";
                ck.style.cssText = "margin-top:2px";
                ck.checked = this._selectedCards.has(card.id);
                ck.onchange = ()=>{
                  if(ck.checked) this._selectedCards.add(card.id);
                  else this._selectedCards.delete(card.id);
                  const gCheckDom = catHead.querySelector('input[type="checkbox"][data-cat-id="'+cat.id+'"]');
                  if(gCheckDom){
                    const curShow = kw ? cat.cards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase())) : cat.cards;
                    const allSel = curShow.length>0 && curShow.every(c=>this._selectedCards.has(c.id));
                    const someSel = curShow.some(c=>this._selectedCards.has(c.id));
                    gCheckDom.checked = allSel;
                    gCheckDom.indeterminate = !allSel && someSel;
                  }
                };
                const textwrap = document.createElement("div");
                textwrap.style.cssText = "flex:1;min-width:0;";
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
textwrap.innerHTML = `
  <div style="font-size:12px;color:var(--color-text-2);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;${finalLineThrough}">
    ${card.content}
  </div>
  <div style="text-align:right;margin-top:3px;">
    ${badgeHtml}${extraGroupBadge}
  </div>
`;
                const ops = document.createElement("div");
                ops.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;";
                const sendBtn = document.createElement("button");
                sendBtn.innerHTML = SVG_SEND;
                sendBtn.style.cssText = "padding:4px 6px;border:none;border-radius:4px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
                sendBtn.onclick = () => {
                  if (M.sendCardToChat(card)) Toast.show("已发送到聊天");
                };
                const editBtn = document.createElement("button");
                editBtn.innerHTML = SVG_PENCIL;
                editBtn.style.cssText = "padding:3px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
                editBtn.onclick = () => {
                  const newText = prompt("编辑字卡内容：", card.content);
                  if (newText && newText.trim()) {
                    M.updateCard(cat.id, card.id, { content: newText.trim() });
                    this.render();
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
                  this.render();
                };
                const delBtnCard = document.createElement("button");
                delBtnCard.innerHTML = SVG_TRASH;
                delBtnCard.style.cssText = "padding:3px 6px;border:none;border-radius:4px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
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
        scrollWrap.className = "panel-scroll";
        scrollWrap.style.cssText = `
          flex:1;
          min-height:0;
          overflow-y:auto;
          scrollbar-width:none;
          -ms-overflow-style:none;
        `;
        const stylePanelScroll = document.createElement('style');
        stylePanelScroll.textContent = `.panel-scroll::-webkit-scrollbar { display:none !important; }`;
        scrollWrap.appendChild(stylePanelScroll);
                const kw = (this._cardSearch || "").trim().toLowerCase();
        group.subgroups.forEach(sg=>{
          // 1. 获取当前联系人的实际卡片列表（用于搜索过滤）
          let sgCardList = [];
          if (sg.subgroupId === "custom-global" && sg.innerMap) {
              sg.innerMap.forEach(tab => {
                  if (tab.categories) {
                      tab.categories.forEach(cat => sgCardList.push(...cat.cards));
                  }
              });
          } else if (sg.subgroupId === "custom-contact") {
              const innerMap = contactId ? this._ensureContactInnerMap(sg, contactId) : (sg.innerMap || []);
              innerMap.forEach(tab => {
                  if (tab.categories) {
                      tab.categories.forEach(cat => sgCardList.push(...cat.cards));
                  }
              });
          } else {
              sgCardList = M.getSubgroupCards(this.activeTab, sg.subgroupId, contactId) || [];
          }
          
          // 2. 执行搜索过滤
          if(kw){
            sgCardList = sgCardList.filter(card=>{
              const t = (card.displayName || card.title || "").toLowerCase();
              const c = (card.content || "").toLowerCase();
              return t.includes(kw) || c.includes(kw);
            })
          }
          
          // 3. 计算最终数量：有搜索词用过滤后的，没搜索词直接调用我们之前修好的统一统计方法
          const sgCount = kw ? sgCardList.length : this.getSubgroupCardCount(this.activeTab, sg.subgroupId, contactId);    
          if(kw && sgCount <= 0) return;
          const cardItem = document.createElement("div");
          const isGroupOff = !!sg.isGroupDisabled;
          cardItem.style.cssText = `
            border:1px solid var(--color-border);
            border-radius:var(--radius-card);
            padding:14px;
            margin-bottom:10px;
            display:flex;
            align-items:center;
            justify-content:space-between;
            cursor:pointer;
            background:var(--color-bg);
            ${isGroupOff ? "opacity:0.6;" : ""}
          `;
          let groupSwitchHtml = "";
          if(this.activeTab === "system"){
            const groupOff = !!sg.isGroupDisabled;
            groupSwitchHtml = `<button data-sg-toggle="${sg.subgroupId}" style="margin-left:8px;padding:2px 6px;font-size:10px;border-radius:4px;border:none;background:${groupOff ? "#ff9500" : "var(--color-main)"};color:#fff;cursor:pointer">${groupOff ? "整组启用":"整组停用"}</button>`;
          }
          cardItem.innerHTML = `
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <div>
                <div style="font-weight:bold;color:var(--color-text)">${sg.name}</div>
                <div style="font-size:12px;color:var(--color-text-2);margin-top:3px">
                  ${sg.scope === "global" ? "全局公用，所有联系人可用" : "仅当前联系人专属"}
                </div>
              </div>
              ${groupSwitchHtml}
            </div>
            <div style="padding:2px 8px;border-radius:99px;background:var(--color-main);color:#fff;font-size:11px">${sgCount}</div>
          `;
          cardItem.onclick = ()=>{
            this.activeSubTab = sg.subgroupId;
            this.inSubgroupDetail = true;
            this.render();
          };
        scrollWrap.appendChild(cardItem);
        })
        // 自定义字卡导出导入
if(this.activeTab === "custom"){
  const exportImportWrap = document.createElement("div");
  exportImportWrap.style.cssText = "margin-top:16px;display:flex;flex-direction:column;gap:10px;";
  const exportCard = document.createElement("div");
  exportCard.style.cssText = "border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;display:flex;align-items:center;justify-content:space-between;background:var(--color-bg);gap:12px;";
  exportCard.innerHTML = `
    <div style="flex:1;">
      <div style="font-weight:bold;font-size:14px;color:var(--color-text);">📤自定义字卡全量导出JSON</div>
      <div style="font-size:12px;color:var(--color-text-2);margin-top:4px;line-height:1.4;">支持四档导出范围；导出≠设置页整包备份</div>
    </div>
    <button style="width:90px;padding:6px 0;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;flex-shrink:0;">打开导出</button>
  `;
  exportCard.querySelector("button").onclick = ()=> this.showCustomCardExportModal();
  const importCard = document.createElement("div");
  importCard.style.cssText = "border:1px solid var(--color-border);border-radius:var(--radius-card);padding:14px;display:flex;align-items:center;justify-content:space-between;background:var(--color-bg);gap:12px;";
  importCard.innerHTML = `
    <div style="flex:1;">
      <div style="font-weight:bold;font-size:14px;color:var(--color-text);">📥自定义字卡全量导入JSON</div>
      <div style="font-size:12px;color:var(--color-text-2);margin-top:4px;line-height:1.4;">追加合并/整包替换；专属数据请切换到目标联系人再导入</div>
    </div>
    <button style="width:90px;padding:6px 0;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;flex-shrink:0;">打开导入</button>
  `;
  importCard.querySelector("button").onclick = ()=> this.showCustomCardImportModal();
  exportImportWrap.appendChild(exportCard);
  exportImportWrap.appendChild(importCard);
  scrollWrap.appendChild(exportImportWrap);
}
        wrap.appendChild(scrollWrap);
        if(this.activeTab === "system"){
          scrollWrap.querySelectorAll('[data-sg-toggle]').forEach(btn=>{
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
            } else if (this.activeTab === "custom" && this.activeSubTab === "custom-global") {
        // 公用字卡
        this.renderCustomGlobalEditor(wrap, group, M);
      } else if (this.activeTab === "custom" && this.activeSubTab === "custom-contact") {
        // 专属字卡
        this.renderCustomContactEditor(wrap, group, M);
      }else {
        const activeSg = group.subgroups.find(sg=>sg.subgroupId === this.activeSubTab);
        const sgCardList = M.getSubgroupCards(this.activeTab, this.activeSubTab, contactId);
        const meta = this.getModuleMeta(activeSg.subgroupId);
        const backBtn = document.createElement("button");
        backBtn.textContent = "← 返回分组列表";
        backBtn.style.cssText = "margin-bottom:12px;padding:4px 8px;background:transparent;border:none;color:var(--color-main);cursor:pointer;text-align:left";
        backBtn.onclick = ()=>{
          this.inSubgroupDetail = false;
          this.render();
        };
        wrap.appendChild(backBtn);
        if(isSystemGroup){
          const sysTip = document.createElement("div");
          sysTip.style.cssText = "border:1px dashed var(--color-border);border-radius:var(--radius-card);padding:12px;margin-bottom:12px;color:var(--color-text-2);font-size:13px;";
          sysTip.innerText = "说明：本站「系统预设字卡」均为内置话术，按分类展示，可逐张开启或关闭；分组右上角可整组开关。";
          wrap.appendChild(sysTip);
        }else{
          const tipDiv = document.createElement("div");
          tipDiv.style.cssText = "border:1px dashed var(--color-border);border-radius:var(--radius-card);padding:12px;margin-bottom:12px;color:var(--color-text-2);font-size:13px;";
          const scopeText = activeSg.scope === "global" ? "🔹权限：全局公用，所有联系人可用" : "🔹权限：仅当前联系人专属";
          tipDiv.innerText = meta.desc ? `${scopeText}\n${meta.desc}` : scopeText;
          wrap.appendChild(tipDiv);
        }
        const listWrap = document.createElement("div");
        listWrap.className = "panel-scroll";
        listWrap.style.cssText = "flex:1;min-height:0;";
        listWrap.innerHTML = `<div style="font-weight:bold;margin-bottom:8px;color:var(--color-text)">${activeSg.name}（${sgCardList.length}条）</div>`;
        if(sgCardList.length === 0){
          listWrap.innerHTML += `<div style="color:var(--color-text-2);font-size:13px">暂无字卡</div>`;
        }else{
          sgCardList.forEach(card=>{
            const item = document.createElement("div");
            const groupDisabled = !!activeSg.isGroupDisabled;
            const cardDisabled = !!card.isDisabled;
            item.style.cssText = `border:1px solid var(--color-border);border-radius:var(--radius-card);padding:10px;margin-bottom:8px;${(groupDisabled || cardDisabled) ? "opacity:0.6;" : ""}`;
            let cardToggleBtn = "";
            if(isSystemGroup){
              const cardDisabled = !!card.isDisabled;
              cardToggleBtn = `<button data-card-toggle="${card.id}" style="padding:3px 6px;font-size:12px;border:none;border-radius:4px;background:${cardDisabled ? "#ff9500":"var(--color-main)"};color:#fff">${cardDisabled?"启用":"禁用"}</button>`;
            }
            item.innerHTML = `
              <div style="font-weight:bold;color:var(--color-main)">${card.title||"无标题"}</div>
              <div style="font-size:13px;color:var(--color-text-2);margin:4px 0;white-space:pre-wrap">${card.content}</div>
              <div style="display:flex;gap:6px;margin-top:6px">
                <button data-send-id="${card.id}" style="padding:3px 6px;font-size:12px;background:var(--color-main);color:#fff;border:none;border-radius:4px">发送</button>
                ${cardToggleBtn}
                ${!isSystemGroup ? `<button data-del-id="${card.id}" style="padding:3px 6px;font-size:12px;background:#e53935;color:#fff;border:none;border-radius:4px;display:flex;align-items:center;justify-content:center">${SVG_TRASH}</button>`:""}
              </div>
            `;
            listWrap.appendChild(item);
          })
        }
        wrap.appendChild(listWrap);
      }
    }
    this.rootEl.appendChild(wrap);
    wrap.querySelectorAll('[data-tab-key]').forEach(btn=>{
      btn.onclick = ()=>{
        this.activeTab = btn.dataset.tabKey;
        this.inSubgroupDetail = false;
        this.activeSubTab = null;
        this._cardSearch = "";
        if(this.activeTab === "auditReport"){
            this._selectedCards.clear();
        }
        this.render();
      }
    })
    if(this.activeTab !== "auditReport" && this.inSubgroupDetail){
      const M = window.AuditCardModule;
      const group = M.cardGroups[this.activeTab];
      const activeSg = group.subgroups.find(sg=>sg.subgroupId === this.activeSubTab);
      const contactId = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
      const sgCardList = M.getSubgroupCards(this.activeTab, this.activeSubTab, contactId);
      const isSystemGroup = this.activeTab === "system";
      if(!isSystemGroup){
        const addBtn = document.getElementById("btn-add-new");
        const expBtn = document.getElementById("btn-export-custom");
        const impBtn = document.getElementById("btn-import-custom");
        if(addBtn){
          addBtn.onclick = ()=>{
            const title = document.getElementById("in-card-title").value.trim();
            const content = document.getElementById("in-card-content").value.trim();
            if(!content){ Toast.show("内容不能为空"); return; }
            M.addCardToSubgroup(this.activeTab, this.activeSubTab, {title, content, side:"bot"}, contactId);
            this.render();
          }
        }
        if(expBtn){
          expBtn.onclick = async ()=>{
            const json = M.exportCustomCardJson(contactId);
            const blob = new Blob([JSON.stringify(json,null,2)], {type:"application/json"});
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            const now = new Date();
            const dateStr = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
            a.download = `自定义字卡备份-${dateStr}.json`;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(a.href);
            Toast.show("导出完成");
          }
        }
        if(impBtn){
          impBtn.onclick = ()=>{
            const input = document.createElement('input');
            input.type="file";
            input.accept=".json";
            input.onchange = async (ev)=>{
              const file = ev.target.files[0];
              if(!file) return;
              const txt = await file.text();
              try{
                const obj = JSON.parse(txt);
                const ok = M.importCustomCardJson(obj, contactId);
                if(ok){ Toast.show("导入完成"); this.render(); }
                else { Toast.show("导入失败，文件格式错误"); }
              }catch(e){ Toast.show("JSON解析失败"); }
            }
            input.click();
          }
        }
      }
      wrap.querySelectorAll('[data-send-id]').forEach(btn=>{
        btn.onclick = ()=>{
          const cid = Number(btn.dataset.sendId);
          const found = sgCardList.find(x=>x.id === cid);
          if(found){
            M.sendCardToChat(found);
          }
        }
      })
      wrap.querySelectorAll('[data-card-toggle]').forEach(btn=>{
        btn.onclick = ()=>{
          const cid = Number(btn.dataset.cardToggle);
          const found = sgCardList.find(x=>x.id === cid);
          const newState = !found.isDisabled;
          M.setSubgroupCardDisable(this.activeTab, this.activeSubTab, cid, newState);
          Toast.show(newState ? "卡片已禁用":"卡片已启用");
          this.render();
        }
      })
      wrap.querySelectorAll('[data-del-id]').forEach(btn=>{
        btn.onclick = (e)=>{
          const cid = Number(e.target.dataset.delId);
          M.deleteCardFromSubgroup(this.activeTab, this.activeSubTab, cid);
          Toast.show("已删除");
          this.render();
        }
      })
    }
  }
};

/**
 * IndexedDB存储层（兼容原有Store接口，业务代码无需改动）
 * 自动迁移 localStorage 旧数据，解决5MB空间上限问题
 */
const DB_NAME = "chatAppDB";
const DB_VERSION = 1;
const STORE_NAME = "kvStore";
let dbInstance = null;
let memoryCache = {};
let migrateDone = false;

// 初始化数据库
async function initDB() {
  return new Promise((resolve, reject) => {
    if (dbInstance) {
      return resolve(dbInstance);
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    req.onsuccess = (e) => {
      dbInstance = e.target.result;
      resolve(dbInstance);
    };
    req.onerror = (e) => {
      reject(e.target.error);
    };
  });
}

// 从IDB读取单条
async function idbGet(key) {
  const db = await initDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const store = tx.objectStore(STORE_NAME);
    const req = store.get(key);
    req.onsuccess = () => {
      resolve(req.result ? req.result.value : null);
    };
    req.onerror = () => resolve(null);
  });
}

// IDB写入【真正等待事务完成】
async function idbSet(key, value) {
  const db = await initDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.put({ key, value });
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}

// IDB删除key
async function idbRemove(key) {
  const db = await initDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.delete(key);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}

// IDB清空全部
async function idbClearAll() {
  const db = await initDB();
  return new Promise((resolve) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    store.clear();
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => resolve(false);
  });
}

/**
 * 自动迁移：把 localStorage 全部键值迁移进 IndexedDB
 */
async function migrateLocalStorageToIDB() {
  if (migrateDone) return;
  try {
    if (!window.localStorage) {
      migrateDone = true;
      return;
    }
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) {
      keys.push(localStorage.key(i));
    }
    for (const k of keys) {
      const raw = localStorage.getItem(k);
      let val;
      try {
        val = JSON.parse(raw);
      } catch {
        val = raw;
      }
      await idbSet(k, val);
      memoryCache[k] = val;
    }
  } catch (e) {
    console.warn("localStorage迁移发生异常", e);
  }
  migrateDone = true;
}

// 启动初始化迁移，后台执行不阻塞页面渲染
(async function bootstrapMigrate() {
  await migrateLocalStorageToIDB();
})();

export const Store = {
  /**
   * 读取数据【对外接口完全不变，上层代码无需改动】
   * @param {string} key
   * @param {any} defaultValue
   * @returns {any}
   */
  get(key, defaultValue = null) {
    // 优先返回内存缓存，模拟同步行为，兼容旧业务
    if (Object.prototype.hasOwnProperty.call(memoryCache, key)) {
      const v = memoryCache[key];
      return v === null ? defaultValue : v;
    }
    // 同步读不到，后台异步去IDB拉取更新缓存；本次返回默认兜底
    (async () => {
      const val = await idbGet(key);
      memoryCache[key] = val;
    })();
    // 兜底降级读取旧localStorage
    try {
      const raw = localStorage.getItem(key);
      if(raw !== null){
        const parsed = JSON.parse(raw);
        memoryCache[key] = parsed;
        return parsed;
      }
    } catch(err) {
      // ignore
    }
    return defaultValue;
  },

  /**
   * 原有同步set，不等待IDB完成，旧业务继续使用
   * @param {string} key
   * @param {any} value
   * @returns {boolean}
   */
  set(key, value) {
    memoryCache[key] = value;
    // 后台异步写入IndexedDB，不阻塞UI逻辑
    (async () => {
      await idbSet(key, value);
    })();
    try {
      const raw = JSON.stringify(value);
      localStorage.setItem(key, raw);
    } catch(err) {
      console.warn(`localStorage写入超限，仅使用IndexedDB存储 key=${key}`);
    }
    return true;
  },

  /**
   * ✅新增：关键业务【等待IndexedDB写入完成再返回】，头像/昵称修改业务使用
   * @param {string} key
   * @param {any} value
   * @returns {Promise<boolean>}
   */
  async setAsync(key, value) {
    memoryCache[key] = value;
    let localOk = true;
    try {
      const raw = JSON.stringify(value);
      localStorage.setItem(key, raw);
    } catch(err) {
      localOk = false;
      console.warn(`localStorage写入超限，仅使用IndexedDB存储 key=${key}`);
    }
    const idbOk = await idbSet(key, value);
    return idbOk || localOk;
  },

  /**
   * 删除一条
   * @param {string} key
   */
  remove(key) {
    delete memoryCache[key];
    (async () => {
      await idbRemove(key);
    })();
    try {
      localStorage.removeItem(key);
    } catch (e) { /* ignore */ }
  },

  /**
   * 清空全部存储
   */
  clearAll() {
    memoryCache = {};
    (async () => {
      await idbClearAll();
    })();
    try {
      localStorage.clear();
    } catch (e) { /* ignore */ }
  }
};

import { Toast } from './core/toast.js';
import { EventBus } from './core/context.js';
import { Store } from './core/store.js';
const AuditCardModule = {
        cardGroups: {
        custom: {
  name: "自定义字卡",
  subgroups: [
    { subgroupId:"custom-global", name:"公用字卡", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-contact", name:"专属字卡", scope:"contact", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-fun-global", name:"其他互动功能字卡·公用", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-fun-contact", name:"其他互动功能字卡·专属", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-trace", name:"寻踪日常·我的添加", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-love-words", name:"今日情话·我的添加", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-ask-open", name:"TA的询问·我的添加", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-ask-choice", name:"TA的小问题·我的添加", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-curious", name:"TA的好奇·我的添加", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-complain", name:"TA的吐槽·我的添加", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-check", name:"TA的查岗·我的添加", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"custom-invite", name:"TA的邀请·我的添加", scope:"global", isGroupDisabled:false, list:[] }
  ],
  list: []
},
system: {
  name: "系统预设字卡",
  subgroups: [
    { subgroupId:"sys-chat-default", name:"默认聊天字卡", scope:"global", isGroupDisabled:false, list:[
      { id: "sys-1", title: "温柔提示", content: "我一直在，慢慢来就好。", side: "bot", isDisabled: false },
      { id: "sys-2", title: "简短回应", content: "我看到你的心意了。", side: "bot", isDisabled: false }
    ]},
    { subgroupId:"sys-chat-dict", name:"聊天默认字卡·词典", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-fun", name:"其他互动功能字卡", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-cross-check", name:"联系人跨桌面查岗", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-emotion", name:"聊天情绪字卡", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-ta-mood", name:"TA的心情", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-connect", name:"聊天回应字卡", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-trace", name:"寻踪日常字卡", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-daily-love", name:"桌面今日情话", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-location", name:"TA在身边位置卡", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-ask-open", name:"TA的询问", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-ask-choice", name:"TA的小问题", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-curious", name:"TA的好奇", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-complain", name:"TA的吐槽", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-check", name:"TA的查岗", scope:"global", isGroupDisabled:false, list:[] },
    { subgroupId:"sys-invite", name:"TA的邀请", scope:"global", isGroupDisabled:false, list:[] }
  ],
  list: []
},
    auditReport: {
      name: "审核报告字卡",
      categories: [
        { id: "default", name: "默认分类", sort: 0, isDisabled: false, expanded: true, cards: [] }
      ]
    }
  },
  _saveDebounceTimer: null,
  pendingApply: [],
  auditHistory: [],
  auditConfig: {
    floatBall: { enable: true, size: 48, color: "#7c68ee", avatarBase64: "", posX: null, posY: null },
        dreamEngine: {
      enableGrabChat: true,
      enableChaos: true,
      enableActiveSend: true,
      scanIntervalSec: 1800,
      baseProb: 0.05,
      emotionProb: 0.30,
      chaosProb: 0.02,
      activeSendProb: 0.3,
      pendingMax: 20,
      applyCoolDownMs: 60000,
      activeSendCoolDownMs: 120000,
      dreamNick: "梦角"
    },
    notification: { enable: true, permissionDenied: false },
    debug: false
  },
    engineRunning: false,
  engineTimerId: null,
  lastActiveSendTs: 0,
    emotionWords: ["喜欢", "爱", "想你", "开心"],
  hasImportOriginPresetCards: false,
  // ========== 工具方法 ==========
  getContactNick() {
    return window.ChatModule?.activeContactInfo?.name || this.auditConfig.dreamEngine.dreamNick || "梦角";
  },
  getMyNick() {
    return window.ChatModule?.activeContactInfo?.myNick || "我";
  },
  // 获取默认 innerMap 8分类结构
  _getDefaultInnerMap() {
    const defCats = (tabId) => [{ id: "default_" + tabId, name: "默认分类", expanded: true, isDisabled: false, cards: [] }];
    return [
      { id: "main", name: "主字卡", categories: defCats("main") },
      { id: "kaomoji", name: "颜文字", categories: defCats("kaomoji") },
      { id: "emoji", name: "emoji", categories: defCats("emoji") },
      { id: "sticker", name: "表情包", categories: defCats("sticker") },
      { id: "image", name: "图片", categories: defCats("image") },
      { id: "pat", name: "拍一拍", categories: defCats("pat") },
      { id: "voice", name: "语音", categories: defCats("voice") },
      { id: "dream", name: "梦角自由造句", categories: defCats("dream") }
    ];
  },
  // ========== 持久化加载，兼容旧存储 ==========
      loadFromStorage() {
    // 优先从 Store 内存缓存读取（IndexedDB），兜底读旧 localStorage
    let data = Store.get("mochi_audit_v2", null);
    if (!data) {
      // 兜底：读取旧 localStorage 数据，兼容老用户
      try {
        const raw = localStorage.getItem("mochi_audit_v2");
        if (raw) data = JSON.parse(raw);
      } catch (e) { console.warn("audit读取旧localStorage失败", e); }
    }

    if (data) {
      try {
        this.cardGroups.custom.list = data?.customCards ?? [];
        this.hasImportOriginPresetCards = !!data?.hasImportOriginPresetCards;
        if(Array.isArray(data?.customSubgroups)){
          this.cardGroups.custom.subgroups = data.customSubgroups;
          
          // 恢复专属字卡 innerMapByContact
          const contactSg = this.cardGroups.custom.subgroups.find(s => s.subgroupId === 'custom-contact');
          if (contactSg) {
            const savedMap = data.customSubgroups.find(x=>x.subgroupId === "custom-contact")?.innerMapByContact;
            contactSg.innerMapByContact = savedMap ?? null;
          }

          // 处理公用字卡 custom-global
          const globalSg = this.cardGroups.custom.subgroups.find(s => s.subgroupId === 'custom-global');
          if (globalSg && (!globalSg.innerMap || !Array.isArray(globalSg.innerMap))) {
            globalSg.innerMap = this._getDefaultInnerMap();
            if (Array.isArray(globalSg.list) && globalSg.list.length > 0) {
              const mainTab = globalSg.innerMap.find(t => t.id === 'main');
              if (mainTab?.categories?.[0]) {
                mainTab.categories[0].cards.push(...globalSg.list);
              }
            }
          } else if (globalSg && globalSg.innerMap) {
            globalSg.innerMap.forEach(tab => {
              if (!tab.categories) {
                tab.categories = [{ id: "default_" + tab.id, name: "默认分类", expanded: true, isDisabled: false, cards: tab.list || [] }];
                delete tab.list;
              }
            });
          }
          // 处理专属字卡 custom-contact
          if (contactSg && (!contactSg.innerMap || !Array.isArray(contactSg.innerMap))) {
            contactSg.innerMap = this._getDefaultInnerMap();
            if (Array.isArray(contactSg.list) && contactSg.list.length > 0) {
              const mainTab = contactSg.innerMap.find(t => t.id === 'main');
              if (mainTab?.categories?.[0]) {
                mainTab.categories[0].cards.push(...contactSg.list);
              }
            }
          } else if (contactSg && contactSg.innerMap) {
            contactSg.innerMap.forEach(tab => {
              if (!tab.categories) {
                tab.categories = [{ id: "default_" + tab.id, name: "默认分类", expanded: true, isDisabled: false, cards: tab.list || [] }];
                delete tab.list;
              }
            });
          }
        }
        if(Array.isArray(data?.systemSubgroups)){
          this.cardGroups.system.subgroups = data.systemSubgroups;
        }
        this.cardGroups.auditReport.categories = data?.auditReportCategories ?? [{ id: "default", name: "默认分类", sort: 0, isDisabled: false, expanded: true, cards: [] }];
        if (data?.auditReportCards && Array.isArray(data.auditReportCards) && data.auditReportCards.length > 0) {
          const defaultCat = this.cardGroups.auditReport.categories.find(c => c.id === "default");
          if (defaultCat && defaultCat.cards.length === 0) defaultCat.cards = data.auditReportCards;
        }
        this.pendingApply = data?.pendingApply ?? [];
        this.auditHistory = data?.auditHistory ?? [];
        this.auditConfig = { ...this.auditConfig, ...(data?.auditConfig ?? {}) };
      } catch (e) { console.warn("audit读取存储失败", e); }
    }else{
      this.hasImportOriginPresetCards = false;
    }
  },
      async saveToStorage() {
    try {
      // 深度拷贝，附加 innerMapByContact
      const customSubgroupsCopy = JSON.parse(JSON.stringify(this.cardGroups.custom.subgroups));
      const contactSgIdx = customSubgroupsCopy.findIndex(sg=> sg.subgroupId === "custom-contact");
      if(contactSgIdx > -1){
        customSubgroupsCopy[contactSgIdx].innerMapByContact = this.cardGroups.custom.subgroups[contactSgIdx].innerMapByContact ?? null;
      }

      const payload = {
        customCards: this.cardGroups.custom.list,
        customSubgroups: customSubgroupsCopy,
        systemSubgroups: this.cardGroups.system.subgroups,
        auditReportCategories: this.cardGroups.auditReport.categories,
        pendingApply: this.pendingApply,
        auditHistory: this.auditHistory,
        auditConfig: this.auditConfig,
        hasImportOriginPresetCards: this.hasImportOriginPresetCards
      };

      // 写入 IndexedDB（内存缓存同步更新，后台异步落盘）
      await Store.setAsync("mochi_audit_v2", payload);
      EventBus.emit("my-audit-data-updated", { pendingCount: this.pendingApply.length });
    } catch(err) {
      console.error("字卡存储失败", err);
      Toast.show("字卡保存失败：" + (err.message || "未知错误"));
    }
  },

  debounceSave(){
    if(this._saveDebounceTimer){
      clearTimeout(this._saveDebounceTimer);
    }
    this._saveDebounceTimer = setTimeout(()=>{
      this.saveToStorage();
    }, 120);
  },
  // ========== 分类操作API ==========
  getAuditCategories() { return [...this.cardGroups.auditReport.categories].sort((a, b) => a.sort - b.sort); },
  getAuditCategoryById(catId) { return this.cardGroups.auditReport.categories.find(c => c.id === catId); },
  addCategory(name) {
    const cat = { id: "cat_" + Date.now(), name: name.trim() || "新分类", sort: this.cardGroups.auditReport.categories.length, isDisabled: false, expanded: true, cards: [] };
    this.cardGroups.auditReport.categories.push(cat);
    this.debounceSave();
    return cat;
  },
  renameCategory(catId, name) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    cat.name = name.trim();
    this.debounceSave();
  },
  toggleCategoryDisable(catId, disabled) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    cat.isDisabled = disabled;
    this.debounceSave();
  },
  toggleCategoryExpand(catId) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    cat.expanded = !cat.expanded;
    this.debounceSave();
  },
  moveCategorySort(catId, direction) {
    const list = this.cardGroups.auditReport.categories;
    const idx = list.findIndex(c => c.id === catId);
    if (idx === -1) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
    list.forEach((c, i) => c.sort = i);
    this.debounceSave();
  },
  deleteCategory(catId, targetCatId) {
    const list = this.cardGroups.auditReport.categories;
    if (list.length <= 1) {
      Toast.show("至少保留一个分类");
      return false;
    }
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return false;
    if (cat.cards.length > 0) {
      if (!targetCatId) {
        Toast.show("该分类下存在字卡，请选择目标分类迁移卡片");
        return false;
      }
      const target = this.getAuditCategoryById(targetCatId);
      if (!target || catId === targetCatId) {
        Toast.show("请选择有效目标分类");
        return false;
      }
      target.cards.push(...cat.cards);
    }
    const idx = list.findIndex(c => c.id === catId);
    list.splice(idx, 1);
    list.forEach((c, i) => c.sort = i);
    this.debounceSave();
    return true;
  },
  // ========== 字卡操作 ==========
  addCardToCategory(catId, cardData) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return null;
    const card = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      title: cardData.title || cardData.content.slice(0, 10),
      content: cardData.content,
      side: cardData.side || "bot",
      isDisabled: !!cardData.isDisabled,
      disabledBy: cardData.disabledBy || null
    };
    cat.cards.push(card);
    this.debounceSave();
    return card;
  },
  updateCard(catId, cardId, patch) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    const card = cat.cards.find(c => c.id === cardId);
    if (!card) return;
    Object.assign(card, patch);
    this.debounceSave();
  },
  deleteCard(catId, cardId) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    const idx = cat.cards.findIndex(c => c.id === cardId);
    if (idx > -1) cat.cards.splice(idx, 1);
    this.debounceSave();
  },
  moveCard(cardId, fromCatId, toCatId) {
    const from = this.getAuditCategoryById(fromCatId);
    const to = this.getAuditCategoryById(toCatId);
    if (!from || !to || fromCatId === toCatId) return;
    const idx = from.cards.findIndex(c => c.id === cardId);
    if (idx === -1) return;
    const [card] = from.cards.splice(idx, 1);
    to.cards.push(card);
    this.debounceSave();
  },
  deduplicateCategory(catId) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return 0;
    const map = new Map();
    cat.cards = cat.cards.filter(card => {
      if (map.has(card.content)) return false;
      map.set(card.content, true);
      return true;
    });
    this.debounceSave();
    return map.size;
  },
  getAllAuditCards() {
    const all = [];
    this.cardGroups.auditReport.categories.forEach(cat => {
      cat.cards.forEach(card => all.push({ ...card, categoryId: cat.id, categoryName: cat.name }));
    });
    return all;
  },
  getAuditCardCount() {
    return this.cardGroups.auditReport.categories.reduce((sum, cat) => sum + cat.cards.length, 0);
  },
   getEnabledCardList(groupKey, activeContactId=null) {
    const g = this.cardGroups[groupKey];
    if (!g) return [];
    if (groupKey === "auditReport") {
      const all = [];
      g.categories.forEach(cat => {
        if (!cat.isDisabled) {
          cat.cards.forEach(card => {
            if (!card.isDisabled) all.push(card);
          });
        }
      });
      return all;
    }
    if(g.subgroups){
      let out = [];
      g.subgroups.forEach(sg=>{
        if(sg.isGroupDisabled === true) return;
        // 有innerMap的分组从innerMap取
        if (sg.innerMap && Array.isArray(sg.innerMap)) {
          sg.innerMap.forEach(tab => {
            if (tab.categories) {
              tab.categories.forEach(cat => {
                cat.cards.forEach(card => {
                  if (card.isDisabled) return;
                  if (sg.scope === "global") {
                    out.push(card);
                  } else if (sg.scope === "contact" && activeContactId && card.contactId === activeContactId) {
                    out.push(card);
                  }
                });
              });
            }
          });
        } else {
          sg.list.forEach(card=>{
            if(card.isDisabled) return;
            if(sg.scope === "global"){
              out.push(card);
            }else if(sg.scope === "contact" && activeContactId && card.contactId === activeContactId){
              out.push(card);
            }
          })
        }
      })
      return out;
    }
    return g.list.filter(item => !item.isDisabled);
  },
  // 转换预设字卡
  _convertOriginPresetCards(rawData){
    const outSubgroups = [];
    let sgIdSeq = 0;
    Object.keys(rawData).forEach(topKey=>{
      const groupList = rawData[topKey];
      if(!Array.isArray(groupList)) return;
      groupList.forEach(([groupName,cardTexts])=>{
        if(!Array.isArray(cardTexts)) return;
        const list = cardTexts.map((txt,idx)=>{
          return {
            id:`sys‑import‑${sgIdSeq}_${idx}`,
            title: txt.length>12 ? txt.slice(0,12):txt,
            content:txt,
            side:"bot",
            isDisabled:false
          }
        });
        outSubgroups.push({
          subgroupId:`sys‑import‑${topKey}_${sgIdSeq++}`,
          name:`【${topKey}】${groupName}`,
          scope:"global",
          isGroupDisabled:false,
          list
        })
      })
    })
    return outSubgroups;
  },
  // 获取指定子分组全部卡片
  getSubgroupCards(groupKey, subgroupId, contactId=null){
    const g = this.cardGroups[groupKey];
    if(!g || !g.subgroups) return [];
    const sg = g.subgroups.find(s=>s.subgroupId === subgroupId);
    if(!sg) return [];
    // 有 innerMap 的分组优先从 innerMap 取
    if (sg.innerMap && Array.isArray(sg.innerMap)) {
      let allCards = [];
      sg.innerMap.forEach(tab => {
        if (tab.categories) {
          tab.categories.forEach(cat => {
            allCards.push(...cat.cards);
          });
        }
      });
      if (sg.scope === "contact" && contactId) {
        return allCards.filter(c => c.contactId === contactId);
      }
      return allCards;
    }
    if(sg.scope === "global") return sg.list;
    if(contactId){
      return sg.list.filter(c=>c.contactId === contactId);
    }
    return [];
  },
  // 添加字卡到子分组
  addCardToSubgroup(groupKey, subgroupId, cardItem, contactId=null){
    const g = this.cardGroups[groupKey];
    if(!g || !g.subgroups) return null;
    const sg = g.subgroups.find(s=>s.subgroupId === subgroupId);
    if(!sg) return null;
        const newCard = {
      id: Date.now() + Math.floor(Math.random()*1000),
      title: cardItem.title || cardItem.content.slice(0,10),
      content: cardItem.content,
      side: cardItem.side ?? "bot",
      isDisabled: !!cardItem.isDisabled,
      disabledBy: cardItem.disabledBy || null,
      ...((sg.scope === "contact") ? {contactId} : {})
    };
    sg.list.push(newCard);
    this.debounceSave();
    return newCard;
  },
  // 删除子分组内卡片
  deleteCardFromSubgroup(groupKey, subgroupId, cardId){
    const g = this.cardGroups[groupKey];
    if(!g || !g.subgroups) return;
    const sg = g.subgroups.find(s=>s.subgroupId === subgroupId);
    if(!sg) return;
        const idx = sg.list.findIndex(c=>c.id === cardId);
    if(idx > -1) sg.list.splice(idx,1);
    this.debounceSave();
  },
 // 设置子分组整组启用/禁用
  setSubgroupGroupDisable(groupKey, subgroupId, isDisable) {
    const g = this.cardGroups[groupKey];
    if(!g || !g.subgroups) return;
    const sg = g.subgroups.find(s=>s.subgroupId === subgroupId);
    if(!sg) return;
    sg.isGroupDisabled = !!isDisable;
    this.debounceSave();
  },
  // 修改单张卡片启用禁用状态
  setSubgroupCardDisable(groupKey, subgroupId, cardId, isDisable) {
    const g = this.cardGroups[groupKey];
    if(!g || !g.subgroups) return;
    const sg = g.subgroups.find(s=>s.subgroupId === subgroupId);
    if(!sg) return;
    const card = sg.list.find(c=>c.id === cardId);
    if(!card) return;
    card.isDisabled = !!isDisable;
    this.debounceSave();
  },
     
   // 自定义字卡导出
    exportCustomCardJson(currentContactId){
    const g = this.cardGroups.custom;
    const out = { subgroups:[], _meta:{exportAt:new Date().toISOString(), contactId:currentContactId}};
    g.subgroups.forEach(sg=>{
      let items;
      if(sg.scope === "global"){
        items = [...sg.list];
        // 包含 innerMap 数据
        if (sg.innerMap) items.innerMap = JSON.parse(JSON.stringify(sg.innerMap));
      }else{
        items = sg.list.filter(c=>c.contactId === currentContactId);
        // 包含 innerMap 数据并过滤联系人
        if (sg.innerMap) {
          const innerMapCopy = JSON.parse(JSON.stringify(sg.innerMap));
          innerMapCopy.forEach(tab => {
            if (tab.categories) {
              tab.categories.forEach(cat => {
                cat.cards = cat.cards.filter(c => c.contactId === currentContactId);
              });
            }
          });
          items.innerMap = innerMapCopy;
        }
      }
      out.subgroups.push({subgroupId:sg.subgroupId, name:sg.name, scope:sg.scope, list:items});
    })
    return out;
  },
  // 导入自定义字卡json
  importCustomCardJson(jsonObj, targetContactId){
    const g = this.cardGroups.custom;
    if(!jsonObj || !Array.isArray(jsonObj.subgroups)) return false;
    jsonObj.subgroups.forEach(importSg=>{
      const localSg = g.subgroups.find(s=>s.subgroupId === importSg.subgroupId);
      if(!localSg) return;
      // 处理 list
      importSg.list.forEach(card=>{
        const newId = Date.now()+Math.random()*1000;
        const newCard = {...card, id:newId};
        if(localSg.scope === "contact"){
          newCard.contactId = targetContactId;
        }
        localSg.list.push(newCard);
      });
      // 处理 innerMap
      if (importSg.list?.innerMap && Array.isArray(importSg.list.innerMap)) {
        if (!localSg.innerMap) localSg.innerMap = this._getDefaultInnerMap();
        importSg.list.innerMap.forEach(importTab => {
          const localTab = localSg.innerMap.find(t => t.id === importTab.id);
          if (!localTab) {
            localSg.innerMap.push(JSON.parse(JSON.stringify(importTab)));
          } else {
            importTab.categories.forEach(importCat => {
              const localCat = localTab.categories.find(c => c.id === importCat.id);
              if (!localCat) {
                localTab.categories.push(JSON.parse(JSON.stringify(importCat)));
              } else {
                importCat.cards.forEach(card => {
                  const newCard = {...card, id: Date.now()+Math.random()*1000};
                  if (localSg.scope === "contact") newCard.contactId = targetContactId;
                  localCat.cards.push(newCard);
                });
              }
            });
          }
        });
      }
    })
    this.debounceSave();
    return true;
  },
  drawRandomCard(groupKey = "auditReport") {
    const list = this.getEnabledCardList(groupKey);
    if (list.length === 0) { Toast.show("该分类暂无可用字卡"); return null; }
    return list[Math.floor(Math.random() * list.length)];
  },
    sendCardToChat(card) {
    if (!card) return false;
    const { mediaType, content, displayName, title, side } = card;
    // 文本 / emoji 走 sendAuditCard
    if (!mediaType || mediaType === "text" || mediaType === "emoji") {
        if (window.sendAuditCard) {
            window.sendAuditCard(String(content || ""), side);
            return true;
        } else {
            Toast.show("聊天注入接口未就绪");
            return false;
        }
    }
    // image / sticker / voice 媒体卡片，走 sendMediaCard
    else if (mediaType === "sticker" || mediaType === "image" || mediaType === "voice") {
        if (window.ChatModule && typeof window.ChatModule.sendMediaCard === "function") {
            window.ChatModule.sendMediaCard(card, side ?? "user");
            return true;
        } else {
            Toast.show("聊天媒体发送接口未就绪");
            return false;
        }
    }
    return false;
  },
  // =========【媒体字卡读取API】==========
  getPublicMediaCards(){
  const sg = this.cardGroups.custom.subgroups.find(s=>s.subgroupId === "custom‑global");
    if(!sg || !sg.innerMap) return [];
    let out = [];
    sg.innerMap.forEach(tab=>{
      if(["sticker","voice","image"].includes(tab.id) && tab.categories){
        tab.categories.forEach(cat=>{
          cat.cards.forEach(card=>{
            if((card.mediaType === "sticker" || card.mediaType === "voice" || card.mediaType === "image") && !card.isDisabled){
              out.push(card);
            }
          })
        })
      }
    })
    return out;
  },
  getContactFunMediaCards(contactId){
    const sg = this.cardGroups.custom.subgroups.find(s=>s.subgroupId === "custom‑fun‑contact");
    if(!sg || !Array.isArray(sg.list)) return [];
    return sg.list.filter(card=>{
      return (card.mediaType === "sticker" || card.mediaType === "voice")
        && !card.isDisabled
        && card.contactId === contactId;
    })
  },
  getMyContactMediaCards(contactId){
    const sg = this.cardGroups.custom.subgroups.find(s=>s.subgroupId === "custom-contact");
    if(!sg) return [];
    // 优先从 innerMap 取（新结构）
    if (sg.innerMap && Array.isArray(sg.innerMap)) {
      let out = [];
      sg.innerMap.forEach(tab=>{
        if(["sticker","voice","image"].includes(tab.id) && tab.categories){
          tab.categories.forEach(cat=>{
            cat.cards.forEach(card=>{
              if((card.mediaType === "sticker" || card.mediaType === "voice" || card.mediaType === "image") 
                && !card.isDisabled 
                && card.contactId === contactId){
                out.push(card);
              }
            })
          })
        }
      })
      return out;
    }
    // 兼容旧 list 结构
    if (Array.isArray(sg.list)) {
      return sg.list.filter(card=>{
        return (card.mediaType === "sticker" || card.mediaType === "voice")
          && !card.isDisabled
          && card.contactId === contactId;
      })
    }
    return [];
  },
  drawAndSend(groupKey = "auditReport") {
    const card = this.drawRandomCard(groupKey);
    if (card) this.sendCardToChat(card);
    return card;
  },
  addCard(groupKey, cardItem) {
    if (groupKey === "system") { Toast.show("系统预设分组不可修改"); return false; }
    if (groupKey === "auditReport") return this.addCardToCategory("default", cardItem);
    const g = this.cardGroups[groupKey];
    if (!g) return false;
    const newCard = { id: Date.now(), title: cardItem.title || "字卡", content: cardItem.content, side: cardItem.side ?? "bot", isDisabled: cardItem.isDisabled ?? false };
    g.list.push(newCard); this.debounceSave();
    return newCard;
  },
  // ========== 待审申请 ==========
      createPendingApply(action, payload, applicant) {
    if (this.pendingApply.length >= this.auditConfig.dreamEngine.pendingMax) {
      if (this.auditConfig.debug) console.log("[createPendingApply]pending队列已满，放弃生成申请");
      return null;
    }
    const now = Date.now();
    const isCool = this.pendingApply.some(ap => ap.action === action && ap.cardText === payload.cardText && (now - ap.lastApplyTime) < this.auditConfig.dreamEngine.applyCoolDownMs);
    if (isCool) {
      if(this.auditConfig.debug) console.log("[createPendingApply]冷却限制，跳过",payload.cardText);
      return null;
    }
    const applyItem = {
      applyId: String(now),
      action,
      cardText: payload.cardText ?? "",
      sourceGroupId: payload.sourceGroupId ?? "",
      targetGroupId: payload.targetGroupId ?? "",
      sourceCatId: payload.sourceCatId ?? "",
      targetCatId: payload.targetCatId ?? "",
      applicant,
      lastApplyTime: now,
      remark: ""
    };
    this.pendingApply.push(applyItem);
    if(this.auditConfig.debug) console.log("[createPendingApply]✅成功新增待审申请", applyItem);
    this.debounceSave();
    return applyItem;
  },
  approveApply(applyId, result, remark = "") {
    const idx = this.pendingApply.findIndex(p => p.applyId === applyId);
    if (idx === -1) return false;
    const item = this.pendingApply[idx];
    const historyRecord = {
      action: item.action,
      cardText: item.cardText,
      applicant: item.applicant,
      applyTime: item.lastApplyTime,
      auditFinishTime: Date.now(),
      auditResult: result,
      auditRemark: remark
    };
    this.auditHistory.unshift(historyRecord);
    if (this.auditHistory.length > 100) this.auditHistory = this.auditHistory.slice(0, 100);
    this.pendingApply.splice(idx, 1);
    this.debounceSave();
    return true;
  },
  clearAllPendingApply() {
    this.pendingApply = [];
    this.debounceSave();
    console.log("[Audit] 已清空全部待审申请");
  },
  approveOneApply() {
    if (this.pendingApply.length) this.approveApply(this.pendingApply[0].applyId, "agree", "测试通过");
  },
  rejectOneApply() {
    if (this.pendingApply.length) this.approveApply(this.pendingApply[0].applyId, "reject", "测试驳回");
  },
  // ========== 梦角引擎 ==========
    scanChatAndGenApply(chatMsgList) {
    const cfg = this.auditConfig.dreamEngine;
    if (!cfg.enableGrabChat) {
      if(this.auditConfig.debug) console.log("[scanChat] 跳过：抓取聊天开关关闭");
      return;
    }
    const now = Date.now();
    const userRecentMsg = chatMsgList.filter(m => m.role === "user" && (now - m.time) < 15 * 60 * 1000 && m.content.length >= 5 && m.content.length <= 35);
    if(this.auditConfig.debug) console.log("[scanChat] 用户近期消息数量：", userRecentMsg.length);
    if (userRecentMsg.length === 0){
      if(this.auditConfig.debug) console.log("[scanChat] 没有符合条件用户消息");
      return;
    }
    const latestUserMsg = userRecentMsg[userRecentMsg.length - 1];
    let prob = cfg.baseProb;
    if (this.emotionWords.some(w => latestUserMsg.content.includes(w))) prob = cfg.emotionProb;
    if(this.auditConfig.debug) console.log("[scanChat]最新消息：",latestUserMsg.content," 本次判定概率：",prob);
    if (Math.random() < prob) {
      if(this.auditConfig.debug) console.log("[scanChat]✅命中概率，生成待审申请");
      const enabledCats = this.getAuditCategories().filter(c => !c.isDisabled);
      const targetCat = enabledCats.length > 0 ? enabledCats[Math.floor(Math.random() * enabledCats.length)] : this.getAuditCategories()[0];
      this.createPendingApply("add", { cardText: latestUserMsg.content, targetCatId: targetCat?.id }, this.getContactNick());
    }else{
      if(this.auditConfig.debug) console.log("[scanChat]❌未命中随机概率，不生成申请");
    }
  },
    runChaosOperate() {
    const cfg = this.auditConfig.dreamEngine;
    if (!cfg.enableChaos) {
      if(this.auditConfig.debug) console.log("[chaosOperate] 混沌开关关闭");
      return;
    }
    const r = Math.random();
    if(this.auditConfig.debug) console.log("[chaosOperate] 混沌随机值：", r, "设定概率：", cfg.chaosProb);
    if (r < cfg.chaosProb) {
      if(this.auditConfig.debug) console.log("[chaosOperate] ✅命中混沌概率，执行变更");
      const ops = ["delete", "disable", "move"];
      const action = ops[Math.floor(Math.random() * ops.length)];
      const allCards = this.getAllAuditCards().filter(c => !c.isDisabled && !this.getAuditCategoryById(c.categoryId)?.isDisabled);
      if (allCards.length === 0) {
        if(this.auditConfig.debug) console.log("[chaosOperate] 没有可用字卡，跳过");
        return;
      }
      const card = allCards[Math.floor(Math.random() * allCards.length)];
      const payload = { cardText: card.content, sourceCatId: card.categoryId };
      if (action === "move") {
        const otherCats = this.getAuditCategories().filter(c => c.id !== card.categoryId && !c.isDisabled);
        if (otherCats.length === 0) {
          if(this.auditConfig.debug) console.log("[chaosOperate] 没有可迁移目标分类，跳过");
          return;
        }
        payload.targetCatId = otherCats[Math.floor(Math.random() * otherCats.length)].id;
      }
      this.createPendingApply(action, payload, this.getContactNick());
    }else{
      if(this.auditConfig.debug) console.log("[chaosOperate] ❌未命中混沌概率");
    }
  },
      runActiveSend() {
    const cfg = this.auditConfig.dreamEngine;
    if (!cfg.enableActiveSend) {
      if(this.auditConfig.debug) console.log("[activeSend] 主动消息开关关闭");
      return;
    }
    const now = Date.now();
    if(now - this.lastActiveSendTs < cfg.activeSendCoolDownMs){
      const remain = Math.ceil((cfg.activeSendCoolDownMs - (now - this.lastActiveSendTs)) /1000);
      if(this.auditConfig.debug) console.log(`[activeSend] ⏳冷却中，还剩${remain}秒`);
      return;
    }
    const r = Math.random();
    if(this.auditConfig.debug) console.log("[activeSend] 主动发送随机值：", r, "设定概率：", cfg.activeSendProb);
    if(r >= cfg.activeSendProb){
      if(this.auditConfig.debug) console.log("[activeSend] ❌未命中主动发送概率");
      return;
    }
    const card = this.drawRandomCard("auditReport");
    if(!card){
      if(this.auditConfig.debug) console.log("[activeSend] ❌无可用字卡，不发送");
      return;
    }
    if(this.auditConfig.debug) console.log("[activeSend] ✅命中概率，发送字卡：", card.content);
    const ok = this.sendCardToChat(card);
    if(ok){
      this.lastActiveSendTs = now;
    }
  },
    async engineTick(chatMsgList) {
    if (this.engineRunning) return;
    this.engineRunning = true;
    try {
      try { this.scanChatAndGenApply(chatMsgList); } catch (e) { if(this.auditConfig.debug) console.error("[engineTick] scanChatAndGenApply异常", e); }
      try { this.runChaosOperate(); } catch (e) { if(this.auditConfig.debug) console.error("[engineTick] runChaosOperate异常", e); }
      try { this.runActiveSend(); } catch (e) { if(this.auditConfig.debug) console.error("[engineTick] runActiveSend异常", e); }
    } finally {
      this.engineRunning = false;
    }
  },
      init() {
    this.loadFromStorage();
    // =====运行时兜底=====
        if(!this.cardGroups.custom.subgroups || !Array.isArray(this.cardGroups.custom.subgroups)){
       this.cardGroups.custom.subgroups = [
        { subgroupId:"custom-global", name:"公用字卡", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-contact", name:"专属字卡", scope:"contact", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-fun-global", name:"其他互动功能字卡·公用", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-fun-contact", name:"其他互动功能字卡·专属", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-trace", name:"寻踪日常·我的添加", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-love-words", name:"今日情话·我的添加", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-ask-open", name:"TA的询问·我的添加", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-ask-choice", name:"TA的小问题·我的添加", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-curious", name:"TA的好奇·我的添加", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-complain", name:"TA的吐槽·我的添加", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-check", name:"TA的查岗·我的添加", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"custom-invite", name:"TA的邀请·我的添加", scope:"global", isGroupDisabled:false, list:[] }
      ];
    }
    // 兜底遍历
    this.cardGroups.custom.subgroups.forEach(sg=>{
      if(sg.isGroupDisabled === undefined) sg.isGroupDisabled = false;
      // 公用字卡 innerMap 兜底
      if (sg.subgroupId === 'custom-global' && (!sg.innerMap || !Array.isArray(sg.innerMap))) {
        sg.innerMap = this._getDefaultInnerMap();
      } else if (sg.subgroupId === 'custom-global' && sg.innerMap) {
        sg.innerMap.forEach(tab => {
          if (!tab.categories) {
            tab.categories = [{ id: "default_" + tab.id, name: "默认分类", expanded: true, isDisabled: false, cards: tab.list || [] }];
            delete tab.list;
          }
        });
      }
      // 专属字卡 innerMap 兜底
      if (sg.subgroupId === 'custom-contact' && (!sg.innerMap || !Array.isArray(sg.innerMap))) {
        sg.innerMap = this._getDefaultInnerMap();
      } else if (sg.subgroupId === 'custom-contact' && sg.innerMap) {
        sg.innerMap.forEach(tab => {
          if (!tab.categories) {
            tab.categories = [{ id: "default_" + tab.id, name: "默认分类", expanded: true, isDisabled: false, cards: tab.list || [] }];
            delete tab.list;
          }
        });
      }
    });
    if(!this.cardGroups.system.subgroups || !Array.isArray(this.cardGroups.system.subgroups)){
      this.cardGroups.system.subgroups = [
        { subgroupId:"sys-chat-default", name:"默认聊天字卡", scope:"global", isGroupDisabled:false, list:[
          { id: "sys-1", title: "温柔提示", content: "我一直在，慢慢来就好。", side: "bot", isDisabled: false },
          { id: "sys-2", title: "简短回应", content: "我看到你的心意了。", side: "bot", isDisabled: false }
        ]},
        { subgroupId:"sys-chat-dict", name:"聊天默认字卡·词典", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-fun", name:"其他互动功能字卡", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-cross-check", name:"联系人跨桌面查岗", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-emotion", name:"聊天情绪字卡", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-ta-mood", name:"TA的心情", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-connect", name:"聊天回应字卡", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-trace", name:"寻踪日常字卡", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-daily-love", name:"桌面今日情话", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-location", name:"TA在身边位置卡", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-ask-open", name:"TA的询问", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-ask-choice", name:"TA的小问题", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-curious", name:"TA的好奇", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-complain", name:"TA的吐槽", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-check", name:"TA的查岗", scope:"global", isGroupDisabled:false, list:[] },
        { subgroupId:"sys-invite", name:"TA的邀请", scope:"global", isGroupDisabled:false, list:[] }
      ];
    }
    this.cardGroups.system.subgroups.forEach(sg=>{
      if(sg.isGroupDisabled === undefined) sg.isGroupDisabled = false;
    });
     // =====兜底结束=====
    // 首次导入预设字卡
    if(!this.hasImportOriginPresetCards && window.PRESET_RAW_CARD_DATA){
      console.log("首次启动：导入外部预设字卡数据");
      const importSgs = this._convertOriginPresetCards(window.PRESET_RAW_CARD_DATA);
      this.cardGroups.system.subgroups = this.cardGroups.system.subgroups.filter(sg=> !sg.subgroupId.startsWith("sys‑import‑"));
      this.cardGroups.system.subgroups = this.cardGroups.system.subgroups.concat(importSgs);
      this.hasImportOriginPresetCards = true;
      this.saveToStorage();
    }
    console.log("AuditCardModule 数据层初始化完成");
    this.restartEngineTimer();
  },
  // 重启引擎定时器
  restartEngineTimer() {
    if(this.engineTimerId !== null){
      clearInterval(this.engineTimerId);
      this.engineTimerId = null;
    }
    const cfg = this.auditConfig.dreamEngine;
    if(!cfg.enableGrabChat && !cfg.enableChaos && !cfg.enableActiveSend){
      if(this.auditConfig.debug) console.log("[Audit引擎]全部引擎开关关闭，停止定时器");
      return;
    }
    const intervalMs = cfg.scanIntervalSec * 1000;
    this.engineTimerId = setInterval(()=>{
      const chatMsgList = window.ChatModule?.messageList ?? [];
      if(this.auditConfig.debug){
        console.log("[Audit引擎]定时tick触发", "消息条数:", chatMsgList.length);
      }
      this.engineTick(chatMsgList);
    }, intervalMs);
    if(this.auditConfig.debug) console.log(`[Audit引擎]定时器已启动，间隔${cfg.scanIntervalSec}秒`);
  },
};
window.AuditCardModule = AuditCardModule;
AuditCardModule.init();
export { AuditCardModule };

import { ThemeManager } from './core/css-theme.js';
import { Toast } from './core/toast.js';
import { Store } from './core/store.js';
import { EventBus } from './core/context.js';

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
          for (const k of keys) {
            if (k === '_backupMeta') continue;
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
📤导出选项说明：<br/>
• <b>完整备份</b>：全部数据（含音乐/图片/语音），文件最大，超过约120.0 MB时新设备可能导不回来。<br/>
• <b>不含音乐</b>：跳过本地上传歌曲；其余全部保留。<br/>
• <b>仅聊天记录</b>：只要聊天——各桌面联系人（含默认桌面）与群聊的记录，消息引用的图片语音一并带走；设置/字卡/朋友圈/音乐不进文件。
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
