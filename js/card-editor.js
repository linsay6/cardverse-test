import { EventBus } from './core/context.js';
import { Toast } from './core/toast.js';
import { Store } from './core/store.js';
import { saveMediaBlob, getMediaBlob, blobToObjectUrl, removeMedia, dataUrlToBlob } from './core/media-idb.js';

// 判断引用是否为独立媒体库的 mediaId
function _isMediaId(ref) {
  return typeof ref === "string" && ref.startsWith("m_");
}
// 把 mediaId 解析成可直接给 img.src / audio.src 使用的地址；老 dataURL 原样返回
async function _resolveMediaUrl(ref) {
  if (!ref) return "";
  // 未来云端图片http/https链接直接返回，不读取IndexedDB
  if (ref.startsWith("http://") || ref.startsWith("https://")) {
    return ref;
  }
  if (_isMediaId(ref)) {
    const blob = await getMediaBlob(ref);
    if (blob) return blobToObjectUrl(blob);
    console.warn("_resolveMediaUrl 找不到媒体资源 mediaId=", ref);
    return "";
  }
  return ref;
}

// 导入老备份时，若 content 仍是 base64 dataURL，自动转存独立媒体库并返回 mediaId；其余原样返回
async function _importResolveContent(content) {
  if (typeof content !== "string") return content;
  if (content.startsWith("data:")) {
    try {
      const blob = dataUrlToBlob(content);
      return await saveMediaBlob(blob);
    } catch (e) {
      console.warn("导入 dataURL 转媒体失败", e);
      return content;
    }
  }
  if (_isMediaId(content)) {
    // 导入 mediaId，校验当前媒体库是否存在
    const blob = await getMediaBlob(content);
    if (!blob) {
      console.warn("导入 mediaId 但是媒体库找不到对应资源，id =", content);
    }
    return content;
  }
  return content;
}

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
  // 搜索缓存，优化加载速度
  _cachedSearchCards: null,
  _cacheSearchContactId: null,
  _innerSearchKeyword: "",
    _innerSelectedCards: new Set(),
  inInnerTabDetail: false,
  _innerActiveCategoryId: null,
  // ✅新增保存滚动位置，修复操作后跳回顶部
    _scrollMemory:{
    key:"",
    value:0
  },
  _lastRenderAt: 0,
  _suppressEventRenderUntil: 0,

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
          { id: "main", name: "主字卡", categories: [{ id: "inner_cat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8), name: "默认分类", expanded: true, isDisabled: false, cards: [] }] }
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
        // 先判断是否已经存在，只在不存在的时候才初始化，避免反复生成结构
    let innerMap;
    if(cid && sg.innerMapByContact && sg.innerMapByContact[cid]){
      innerMap = sg.innerMapByContact[cid];
    }else{
      innerMap = this._ensureContactInnerMap(sg, cid);
    }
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
       // ✅ 本地保存数据，同时短时间屏蔽自身触发的 my-audit-data-updated 重绘，避免媒体卡片重建闪烁
  _saveLocalNoRerender() {
    const M = window.AuditCardModule;
    this._suppressEventRenderUntil = Date.now() + 150;
    if (M && typeof M.saveToStorage === "function") {
      M.saveToStorage();
    }
  },

  // ✅ 获取主题背景对应的实色 rgb，避免 var(--color-bg) 半透明透字
  _getSolidBgColor() {
    const tmp = document.createElement("div");
    tmp.style.cssText = "position:fixed;left:-9999px;top:-9999px;visibility:hidden;pointer-events:none;background:var(--color-bg);";
    document.body.appendChild(tmp);
    const computed = getComputedStyle(tmp).backgroundColor;
    tmp.remove();
    const m = computed && computed.match(/rgba?\(([^)]+)\)/);
    if (m) {
      const parts = m[1].split(",").map(s => s.trim());
      if (parts.length >= 3) return `rgb(${parts[0]}, ${parts[1]}, ${parts[2]})`;
    }
    return computed || "#ffffff";
  },

    // ✅ 统一查找当前真正滚动容器
  _getActiveScrollEl() {
    const root = this.rootEl;
    if (!root) return null;
    return (
      root.querySelector("#innerTabListWrap") ||
      root.querySelector("#scrollerHide") ||
      root.querySelector("#settingScroller") ||
      root.querySelector('[style*="overflow-y:auto"]') ||
      root
    );
  },

  // ✅保存滚动位置
  _saveScrollMemory(key){
    const scrollEl = this._getActiveScrollEl();
    if(scrollEl){
      this._scrollMemory.key = key;
      this._scrollMemory.value = scrollEl.scrollTop || 0;
    }
  },

  // ✅恢复滚动位置，渲染完成后执行（同步先恢复一次，避免第一帧闪动震动）
  _restoreScrollMemory(key){
    if(this._scrollMemory.key !== key) return;
    const restore = () => {
      const scrollEl = this._getActiveScrollEl();
      if (scrollEl && typeof this._scrollMemory.value === "number") {
        scrollEl.scrollTop = this._scrollMemory.value;
      }
    };
    restore();
    requestAnimationFrame(() => {
      restore();
      requestAnimationFrame(restore);
    });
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
    const isMediaData = card.mediaType && ["sticker", "image", "voice"].includes(card.mediaType) && (rawContent.startsWith("data:") || _isMediaId(rawContent));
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
                // 每次搜索都全新浅拷贝，强制读取最新内存数据，修复编辑后搜索读旧数据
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
            out.push({ card: JSON.parse(JSON.stringify(card)), loc: { tabKey, sgId: sg.subgroupId }, mod: modName[tabKey], catName: sg.name });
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
    const contactId = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    // 每次搜索都重新收集字卡，避免编辑字卡后仍读取旧缓存
    this._cachedSearchCards = this._collectSearchableCards();
    this._cacheSearchContactId = contactId;
    this._cachedSearchCards.forEach((item, index) => {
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
      const sgContactOriginal = M.cardGroups.custom.subgroups.find(s=>s.subgroupId === "custom-contact");
      let sgContactFiltered = null;
      if (sgContactOriginal) {
                sgContactFiltered = {
          subgroupId: sgContactOriginal.subgroupId,
          name: sgContactOriginal.name,
          // innerMap保留原始公用兜底字段，不再只截取当前联系人
          innerMap: JSON.parse(JSON.stringify(sgContactOriginal.innerMap || [])),
          // ✅导出完整全部联系人innerMapByContact，不再裁剪
          innerMapByContact: sgContactOriginal.innerMapByContact ? JSON.parse(JSON.stringify(sgContactOriginal.innerMapByContact)) : null,
          // list字段导出全部，不要过滤contactId；list是旧版兼容字段
          list: Array.isArray(sgContactOriginal.list) ? JSON.parse(JSON.stringify(sgContactOriginal.list)) : []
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
        // ===== 导出涉及联系人的基本信息，供导入端同步创建联系人 =====
      try {
        const _contactList = Store.get("contactList", []) || [];
        const _involvedIds = new Set();
        if (contactId) _involvedIds.add(contactId);
        if (exportPayload.privateChat?.innerMapByContact) {
          Object.keys(exportPayload.privateChat.innerMapByContact).forEach(id => _involvedIds.add(id));
        }
        ["funContact","trace","loveWords","askOpen","askChoice","curious","complain","check","invite"].forEach(k => {
          const sg = exportPayload[k];
          if (sg && Array.isArray(sg.list)) {
            sg.list.forEach(c => { if (c && c.contactId) _involvedIds.add(c.contactId); });
          }
        });
        exportPayload.contacts = Array.from(_involvedIds).map(id => {
          const c = _contactList.find(x => x.id === id);
          return c
            ? { id: c.id, name: c.name || "", myNick: c.myNick || "我", avatar: c.avatar || "", myAvatar: c.myAvatar || "" }
            : { id, name: "" };
        });
      } catch (e) {
        console.warn("导出联系人信息失败（不影响字卡导出）", e);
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
• ✅【全量导出】会包含**全部联系人**的专属字卡数据(innerMapByContact完整保存)
• 【专属】模块导入：innerMapByContact会恢复全部联系人；list旧格式会写入当前桌面联系人；来自别的桌面，请先切换对应联系人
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
    fileInput.style.cssText = "display:none;";
    const fileBtn = document.createElement("button");
    fileBtn.textContent = "选择文件";
    fileBtn.style.cssText = "padding:6px 12px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;margin-bottom:8px;";
    fileBtn.onclick = ()=> fileInput.click();
    const fileCountTip = document.createElement("div");
    fileCountTip.style.cssText = "font-size:12px;color:var(--color-text-2);margin-bottom:16px;";
    fileCountTip.textContent = "已选择 0 个文件";
    fileInput.onchange = () => {
        const cnt = fileInput.files ? fileInput.files.length : 0;
        fileCountTip.textContent = `已选择 ${cnt} 个文件`;
    };
    modal.appendChild(fileBtn);
    modal.appendChild(fileCountTip);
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

        // ==========【导入备份JSON时，先同步联系人：本地不存在→新建；本地已存在但名字为空→用导入包补全】==========
      (function collectImportContactIds(){
        window.__CARD_IMPORT_CONTACT_IDS__ = new Set();
      })();
      {
        const _importContactIdSet = window.__CARD_IMPORT_CONTACT_IDS__;
        // 1) innerMapByContact 里的 contactId
        if (importData.privateChat?.innerMapByContact && typeof importData.privateChat.innerMapByContact === "object") {
          Object.keys(importData.privateChat.innerMapByContact).forEach(id => _importContactIdSet.add(id));
        }
        // 2) 各模块 list 里的 contactId（专属聊天字卡之外的六类题库、寻踪日常、今日情话等也是按联系人存的）
        ["privateChat","funContact","trace","loveWords","askOpen","askChoice","curious","complain","check","invite"].forEach(k => {
          const sg = importData[k];
          if (sg && Array.isArray(sg.list)) {
            sg.list.forEach(c => { if (c && c.contactId) _importContactIdSet.add(c.contactId); });
          }
        });
        // 3) 当前桌面联系人
        if (contactId) _importContactIdSet.add(contactId);

        if (_importContactIdSet.size > 0) {
          const contactList = Store.get("contactList", []) || [];
          const existIdSet = new Set(contactList.map(c => c.id));
          // 导入包里的联系人信息快照（新版本导出才带 contacts 字段；老版本没有）
          const importContactsMap = {};
          if (Array.isArray(importData.contacts)) {
            importData.contacts.forEach(c => { if (c && c.id) importContactsMap[c.id] = c; });
          }
          let newContactCount = 0;
          let namePatchedCount = 0;
          for (const cid of _importContactIdSet) {
            const ic = importContactsMap[cid] || {};
            if (!existIdSet.has(cid)) {
              contactList.push({
                id: cid,
                // 有导入包里的名字就用它；没有才退化到默认名
                name: (ic.name && ic.name.trim()) ? ic.name.trim() : `导入联系人‑${cid}`,
                myNick: ic.myNick || "我",
                avatar: ic.avatar || "",
                myAvatar: ic.myAvatar || "",
                taAvatarPool: [],
                myAvatarPool: [],
                taNickPool: [],
                myNickPool: [],
                taAvatarRandom: { enable:false, minHour:2, maxHour:6, lastTriggerTs:0 },
                myAvatarRandom: { enable:false, minHour:2, maxHour:6, lastTriggerTs:0 },
                taNickRandom:   { enable:false, minHour:2, maxHour:6, lastTriggerTs:0 },
                myNickRandom:   { enable:false, minHour:2, maxHour:6, lastTriggerTs:0 },
                taApplyIntervalHours: 4,
                pendingApplyList: []
              });
              existIdSet.add(cid);
              newContactCount++;
            } else if (ic.name && ic.name.trim()) {
              // 已存在联系人：本地名字为空 → 用导入包里的名字补全
              const local = contactList.find(c => c.id === cid);
              if (local && !local.name) { local.name = ic.name.trim(); namePatchedCount++; }
            }
          }
                   if (newContactCount > 0 || namePatchedCount > 0) {
            await Store.setAsync("contactList", contactList);
            
            // ✅ 最关键的一行：通知 setting.js 立即刷新联系人列表
            EventBus.emit("contactInfoChange"); 
            
            if (newContactCount > 0) {
              Toast.show(`已从备份自动创建 ${newContactCount} 个联系人，并同步字卡数据，请前往联系人列表查看`);
            } else {
              Toast.show(`已为 ${namePatchedCount} 个已有联系人补全名字`);
            }
          }
        }
      }
      // ==========联系人同步结束，往下原有字卡合并逻辑保持原样==========

      const subgroups = M.cardGroups.custom.subgroups;
      const getSg = (sid)=> subgroups.find(s=>s.subgroupId === sid);
      // 下面是你原本的processCardList、privateChat导入等全部原有代码，完全不改动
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
          // 预先保证当前联系人结构存在，不存在就自动新建一套空模板
          this._ensureContactInnerMap(localSg, contactId);
          const targetInnerMap = localSg.innerMapByContact[contactId];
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
        if(localSg){
          if(!localSg.innerMapByContact) localSg.innerMapByContact = {};
          // 合并导入包里全部联系人；如果导入包不带当前联系人，保留本地原有
          Object.assign(localSg.innerMapByContact, JSON.parse(JSON.stringify(importData.privateChat.innerMapByContact)));
          // 合并之后，再次兜底：保证当前活跃联系人一定存在结构，防止合并后被覆盖丢失
          if (contactId) {
            this._ensureContactInnerMap(localSg, contactId);
          }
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
    listContainer.id = "cardEditorManageGroupsScroller";
    listContainer.style.cssText = "flex:1;overflow-y:auto;margin-bottom:14px;min-height:120px;scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;";
    const hideManageGroupScrollStyle = document.createElement("style");
    hideManageGroupScrollStyle.textContent = `#cardEditorManageGroupsScroller::-webkit-scrollbar{display:none !important;width:0 !important;height:0 !important;}`;
    modal.appendChild(hideManageGroupScrollStyle);
    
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
       const upBtn = document.createElement("button"); upBtn.textContent = "↑"; upBtn.style = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;background:var(--color-bg);color:var(--color-main);";
upBtn.onclick = () => { M.moveCategorySort(c.id, "up"); renderGroupList(searchInput.value); };
const downBtn = document.createElement("button"); downBtn.textContent = "↓"; downBtn.style = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;background:var(--color-bg);color:var(--color-main);";
downBtn.onclick = () => { M.moveCategorySort(c.id, "down"); renderGroupList(searchInput.value); };
const editBtn = document.createElement("button"); editBtn.innerHTML = SVG_PENCIL; editBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;display:flex;align-items:center;background:var(--color-bg);color:var(--color-main);";

editBtn.onclick = () => { const n = prompt("输入新的分组名称", c.name); if (n && n.trim()) { c.name = n.trim(); M.saveToStorage(); renderGroupList(searchInput.value); } };
const delBtn = document.createElement("button"); delBtn.innerHTML = SVG_TRASH; delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;color:#ff3b30;border-radius:4px;cursor:pointer;display:flex;align-items:center;background:var(--color-bg);";
        delBtn.onclick = () => {
  if (cats.length <= 1) return Toast.show("至少保留一个分组");
  if (c.cards.length > 0) {
    self.showTransferModal(c, cats, () => {
      renderGroupList(searchInput.value);
      self.render();
    });
    mask.remove();
    return;
  }
  if (confirm(`确定删除空分组「${c.name}」？`)) {
    M.deleteCategory(c.id, null);
    renderGroupList(searchInput.value);
  }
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
      const _allCats = M.getAuditCategories();
      if(_allCats.some(g => g.name === name)) return Toast.show("名称已存在");
      // 统一走 M.addCategory，保证写进内部真实状态
      if (typeof M.addCategory === "function") {
        M.addCategory(name);
      } else {
        _allCats.push({ id: "inner_cat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8), name: name, expanded: true, isDisabled: false, cards: [] });
      }
      singleAddInput.value = ""; M.saveToStorage(); renderGroupList(searchInput.value);
    };
    const batchAddBtn = document.createElement("button"); batchAddBtn.textContent = "批量解析新增"; batchAddBtn.style = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
        batchAddBtn.onclick = () => {
      const lines = batchTextarea.value.split(/\r?\n/).map(s=>s.trim()).filter(s=>!!s);
      if(lines.length ===0) return Toast.show("请输入分组名称");
      let succ = 0;
      const allCats = M.getAuditCategories();
      const existIds = new Set(allCats.map(g => g.id));
      const genUniqueId = () => {
        let nid;
        do { nid = "cat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8); }
        while (existIds.has(nid));
        existIds.add(nid);
        return nid;
      };
      lines.forEach(name => {
        if (allCats.some(g => g.name === name)) return;
        // 统一走 addCategory，但如果它生成的 id 重复则丢弃，自己塞唯一 id
        if (typeof M.addCategory === "function") {
          const beforeCount = allCats.length;
          try { M.addCategory(name); } catch(e) {}
          const newCats = M.getAuditCategories();
          if (newCats.length > beforeCount) {
            const added = newCats[newCats.length - 1];
            if (!added.id || existIds.has(added.id)) {
              added.id = genUniqueId();
            } else {
              existIds.add(added.id);
            }
            succ++;
          }
        } else {
          allCats.push({ id: genUniqueId(), name, expanded: true, isDisabled: false, cards: [] });
          succ++;
        }
      });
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

    // 用本地数组记录每个 option 对应的目标分类对象；
    // 确认时通过 selectedIndex 精确定位，避免 sel.value 在某些浏览器/环境不同步导致拿到错误 id
    const targetCatList = [];
    categories.forEach(c => {
      if (c.id !== cat.id) {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = c.name;
        sel.appendChild(opt);
        targetCatList.push(c);
      }
    });
    // appendChild 完成后再设置初始选中项（修复 sel.value 停留默认第一项的 bug）
    if (targetCatList.length > 0) {
      sel.value = targetCatList[0].id;
    }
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
      // 关键修复：用 selectedIndex 从 targetCatList 中取目标对象，不依赖 sel.value
      const idx = sel.selectedIndex;
      if (idx < 0 || idx >= targetCatList.length) return;
      const targetCat = targetCatList[idx];
      if (!targetCat || !targetCat.id) return;
      M.deleteCategory(cat.id, targetCat.id);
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
          <div style="font-weight:bold;color:var(--color-text-2);font-size:15px;">${tab.name}</div>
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
          <div style="font-weight:bold;color:var(--color-text-2);font-size:15px;">【专属】${tab.name}</div>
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
    const solidBg = this._getSolidBgColor();

    // 【新增补丁】：自动修复重复或空字卡ID，解决全选少卡、单分组全选串到其他分组
    let hasDupCardIds = false;
    const seenCardIds = new Set();
    let cardFixSeq = 0;
    cats.forEach(cat => {
      if (Array.isArray(cat.cards)) {
        cat.cards.forEach(card => {
          if (!card.id || seenCardIds.has(card.id)) {
            card.id = "card_" + Date.now() + "_" + (++cardFixSeq) + "_" + Math.random().toString(36).slice(2, 8);
            hasDupCardIds = true;
          }
          seenCardIds.add(card.id);
        });
      }
    });
    if (hasDupCardIds) {
      this._innerSelectedCards.clear();
      M.saveToStorage();
    }
    // 顶部返回
        const topBar = document.createElement("div");
topBar.style.cssText = `
display:flex;align-items:center;gap:10px;margin-bottom:12px;
position:sticky;
top:0;
z-index:20;
background:${solidBg};
padding:8px 0;
`;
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
        const pos = searchInput.selectionStart ?? searchInput.value.length;
        this._innerSearchKeyword = searchInput.value;
        this.render();
        requestAnimationFrame(() => {
            const newSearch = document.getElementById("inner-tab-search-input");
            if (newSearch) {
                newSearch.focus();
                const len = Math.min(pos, newSearch.value.length);
                newSearch.setSelectionRange(len, len);
            }
        });
    };
    const handleInnerSearch = () => {
        // 中文输入法组合中：不重建 DOM，等待 compositionend
        if (composing) return;
        this._innerSearchKeyword = searchInput.value; // 先同步值（不重建）
        clearTimeout(searchTimer);
      searchTimer = setTimeout(applyInnerSearch, 320);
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
                    id: "card_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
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
                    // 音频直接存原始 Blob 到独立媒体库，卡片只保存 mediaId，不再写 base64
                    const mediaId = await saveMediaBlob(item.file);
                                        const newCard = {
                        id: "card_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
                        title: item.showName.slice(0,12),
                        content: mediaId,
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
                    // 图片直接存 Blob 到独立媒体库，卡片只保存 mediaId，不再写 base64
                    const mediaId = await saveMediaBlob(f);
                                        const newCard = {
                        id: "card_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
                        title: f.name.slice(0,12),
                        content: mediaId,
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
    opRow1.appendChild(catSelect1);
    opRow1.appendChild(batchAddBtn);
    wrap.appendChild(opRow1);
    // 操作行2 批量工具栏
        const batchBar = document.createElement("div");
        batchBar.style.cssText = `display:flex;gap:6px;padding:10px 0;flex-wrap:wrap;align-items:center;font-size:12px;border-bottom:1px solid var(--color-border);margin-bottom:0;position:sticky;top:42px;z-index:19;background:${solidBg};`;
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
        if (allCheckInput.checked) {
            showCardsAll.forEach(c => this._innerSelectedCards.add(c.id));
        } else {
            showCardsAll.forEach(c => this._innerSelectedCards.delete(c.id));
        }
        if (listWrap) {
            // 同步下面每张卡片的勾选框（用 String 比较，兼容旧数字ID）
            listWrap.querySelectorAll(".inner-tab-card-ck").forEach(dom => {
                const cardObj = showCardsAll.find(c => String(c.id) === dom.dataset.cardId);
                dom.checked = cardObj ? this._innerSelectedCards.has(cardObj.id) : false;
            });
            // 同步每个分组头的勾选框
            listWrap.querySelectorAll(".inner-tab-group-ck").forEach(gdom => {
                const catObj = cats.find(x => String(x.id) === gdom.dataset.catId);
                if (catObj) {
                    let baseC = catObj.cards || [];
                    if (contactId) baseC = baseC.filter(card => card.contactId === contactId);
                    const showC = kw ? baseC.filter(c => {
                        const st = kw.toLowerCase();
                        const nt = (c.displayName || c.title || "").toLowerCase();
                        const ct = (c.content || "").toLowerCase();
                        return nt.includes(st) || ct.includes(st);
                    }) : baseC;
                    const allSel = showC.length > 0 && showC.every(c => this._innerSelectedCards.has(c.id));
                    const someSel = showC.some(c => this._innerSelectedCards.has(c.id));
                    gdom.checked = allSel;
                    gdom.indeterminate = !allSel && someSel;
                }
            });
        }
    };
    allCheck.appendChild(allCheckInput); allCheck.appendChild(document.createTextNode("全选"));
        const dedupBtn = document.createElement("button");
    dedupBtn.textContent = "一键去重";
    dedupBtn.style = "padding:5px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;";
    dedupBtn.onclick = () => {
        if (!confirm("确定在当前 Tab 下【跨全部分类】去重？\n专属字卡会按联系人隔离查重，公用字卡全局合并查重，保留最先出现的卡片。")) return;
        const isContactSg = sg.subgroupId === "custom-contact";
        // key: 公用用固定标记；专属用 contactId
        const seen = new Map();
        let removedCount = 0;
        cats.forEach(cat => {
            const newCards = [];
            cat.cards.forEach(card => {
                const key = isContactSg ? (card.contactId ?? "unknown") : "global";
                const contentKey = card.content;
                if (!seen.has(key)) seen.set(key, new Set());
                const setForKey = seen.get(key);
                if (setForKey.has(contentKey)) {
                    removedCount++;
                } else {
                    setForKey.add(contentKey);
                    newCards.push(card);
                }
            });
            cat.cards = newCards;
        });
        M.saveToStorage();
        Toast.show(`跨分类去重完成，移除重复 ${removedCount} 张`);
        this.render();
    };
    const moveWrap = document.createElement("span");
    moveWrap.style.cssText = "display:flex;gap:4px;align-items:center;";
        const moveSel = document.createElement("select");
    cats.forEach((c, idx) => {
      const opt = document.createElement("option");
      opt.value = c.id;
      opt.textContent = c.name;
      if(idx === 0){
        opt.selected = true;
      }
      moveSel.appendChild(opt);
    });
    moveSel.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;";

    const moveBtn = document.createElement("button");
    moveBtn.textContent = "批量转移";
    moveBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;";
      moveBtn.onclick = () => {
        // 改用 selectedIndex 获取，彻底避免因为 ID 重复导致找错分组
        const selectedIdx = moveSel.selectedIndex;
        if (selectedIdx < 0 || selectedIdx >= cats.length) return;
        const destCat = cats[selectedIdx];
        if (!destCat) return;
        
        const selArr = Array.from(this._innerSelectedCards);
        if (!selArr.length) return Toast.show("请勾选字卡");
        let movedCount = 0;
        cats.forEach(c => {
            // 改用对象引用比较，防止 ID 重复时判断失误
            if (c === destCat) return; 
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
              for(const item of importData){
                if(item.content){
                  const resolvedContent = await _importResolveContent(item.content);
                                   const newCard = {
                    id: "card_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
                    title: item.title??resolvedContent.slice(0,10),
                    content: resolvedContent,
                    side: item.side??"bot",
                    isDisabled: !!item.isDisabled,
                    mediaType: item.mediaType || "text",
                    displayName: item.displayName || ""
                  };
                  if (contactId) newCard.contactId = contactId;
                  targetCat.cards.push(newCard);
                  addCount++;
                }
              }
              M.saveToStorage();
              Toast.show(`导入成功，追加${addCount}张字卡`);
              this.render();
            }
            else if(Array.isArray(importData) && importData.length>0 && importData[0].cards){
              let catAdd = 0;
              let cardAdd = 0;
              for(const importCat of importData){
                if(!importCat.name || !Array.isArray(importCat.cards)) continue;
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
                for(const card of importCat.cards){
                  if(card.content){
                    const resolvedContent = await _importResolveContent(card.content);
                                        const newCard = {
                      id: "card_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
                      title: card.title??resolvedContent.slice(0,10),
                      content: resolvedContent,
                      side: card.side??"bot",
                      isDisabled:!!card.isDisabled,
                      mediaType: card.mediaType || "text",
                      displayName: card.displayName || ""
                    };
                    if (contactId) newCard.contactId = contactId;
                    existCat.cards.push(newCard);
                    cardAdd++;
                  }
                }
              }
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
     listWrap.style.cssText = `flex:1;overflow-y:auto;min-height:0;padding:0;scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;overflow-anchor:none;`;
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
        catEl.style.cssText = `border:1px solid var(--color-border);border-radius:12px;margin-bottom:10px;`;
        
        const catHead = document.createElement("div");
                catHead.style.cssText = `padding:8px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:${solidBg};font-size:13px;font-weight:bold;color:var(--color-text);position:sticky;top:0;z-index:18;border-radius:12px 12px 0 0;border-bottom:1px solid var(--color-border);`;
        
        const expandBtn = document.createElement("span");
        expandBtn.textContent = cat.expanded ? "▼" : "▶";
        expandBtn.style.cssText = "cursor:pointer;font-size:11px;width:14px;";
             expandBtn.onclick = () => {
          cat.expanded = !cat.expanded;
          expandBtn.textContent = cat.expanded ? "▼" : "▶";
          if (catEl._cardList) catEl._cardList.style.display = cat.expanded ? "" : "none";
          this._saveLocalNoRerender();
        };
               const catDisableCheck = document.createElement("input");
        catDisableCheck.type = "checkbox";
        catDisableCheck.checked = !cat.isDisabled;
        catDisableCheck.onchange = () => {
          cat.isDisabled = !catDisableCheck.checked;
          groupToggleBtn.innerHTML = cat.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
          groupToggleBtn.style.color = cat.isDisabled ? "#999" : "var(--color-main)";
          if (catEl._cardList) catEl._cardList.style.opacity = cat.isDisabled ? "0.6" : "";
          catEl.querySelectorAll(".inner-tab-card").forEach(cardDom => {
            const cid = cardDom.dataset.cardId;
            const cObj = cat.cards.find(x => String(x.id) === cid);
            const isDis = !!(cObj && cObj.isDisabled) || cat.isDisabled;
            cardDom.style.opacity = isDis ? "0.6" : "";
            const txtDom = cardDom.querySelector(".inner-card-text");
            if (txtDom) txtDom.style.textDecoration = isDis ? "line-through" : "";
          });
          this._saveLocalNoRerender();
        };
        const groupCheck = document.createElement("input");
        groupCheck.type = "checkbox";
        groupCheck.className = "inner-tab-group-ck";
        groupCheck.dataset.catId = String(cat.id);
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
          // 同步本组内每张卡片勾选框
          catEl.querySelectorAll(".inner-tab-card-ck").forEach(dom => {
            const cardObj = showCardsGroup.find(c => String(c.id) === dom.dataset.cardId);
            dom.checked = cardObj ? this._innerSelectedCards.has(cardObj.id) : false;
          });
          // 同步顶部全选状态
          if (allCheckInput) {
            const allSelAll = showCardsAll.length > 0 && showCardsAll.every(c => this._innerSelectedCards.has(c.id));
            const someSelAll = showCardsAll.some(c => this._innerSelectedCards.has(c.id));
            allCheckInput.checked = allSelAll;
            allCheckInput.indeterminate = !allSelAll && someSelAll;
          }
        };
        const catName = document.createElement("span");
        catName.textContent = `${cat.name} (${cat.cards.length})`;
        catName.style.flex = "1";
        const groupToggleBtn = document.createElement("button");
        groupToggleBtn.innerHTML = cat.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
        groupToggleBtn.style = "padding:2px 5px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);cursor:pointer;" + (cat.isDisabled ? "color:#999;" : "color:var(--color-main);");
               groupToggleBtn.onclick = () => {
          cat.isDisabled = !cat.isDisabled;
          catDisableCheck.checked = !cat.isDisabled;
          groupToggleBtn.innerHTML = cat.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
          groupToggleBtn.style.color = cat.isDisabled ? "#999" : "var(--color-main)";
          if (catEl._cardList) catEl._cardList.style.opacity = cat.isDisabled ? "0.6" : "";
          catEl.querySelectorAll(".inner-tab-card").forEach(cardDom => {
            const cid = cardDom.dataset.cardId;
            const cObj = cat.cards.find(x => String(x.id) === cid);
            const isDis = !!(cObj && cObj.isDisabled) || cat.isDisabled;
            cardDom.style.opacity = isDis ? "0.6" : "";
            const txtDom = cardDom.querySelector(".inner-card-text");
            if (txtDom) txtDom.style.textDecoration = isDis ? "line-through" : "";
          });
          this._saveLocalNoRerender();
        };
        const upBtn = document.createElement("button"); upBtn.textContent = "↑"; upBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;color:var(--color-main);";
upBtn.onclick = () => {
  const idx = cats.indexOf(cat);
  if (idx > 0) {
    [cats[idx], cats[idx-1]] = [cats[idx-1], cats[idx]];
    if (catEl.parentNode) catEl.parentNode.insertBefore(catEl, catEl.previousElementSibling);
    this._saveLocalNoRerender();
  }
};
const downBtn = document.createElement("button"); downBtn.textContent = "↓"; downBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;color:var(--color-main);";
downBtn.onclick = () => {
  const idx = cats.indexOf(cat);
  if (idx < cats.length - 1) {
    [cats[idx], cats[idx+1]] = [cats[idx+1], cats[idx]];
    if (catEl.parentNode && catEl.nextElementSibling) catEl.parentNode.insertBefore(catEl.nextElementSibling, catEl);
    this._saveLocalNoRerender();
  }
};
const renameBtn = document.createElement("button"); renameBtn.innerHTML = SVG_PENCIL; renameBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;color:var(--color-main);";
              renameBtn.onclick = () => {
          const n = prompt("输入新名称", cat.name);
          if (n && n.trim()) {
            cat.name = n.trim();
            catName.textContent = `${cat.name} (${cat.cards.length})`;
            this._saveLocalNoRerender();
          }
        };
        const delBtn = document.createElement("button"); delBtn.innerHTML = SVG_TRASH; delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;border-radius:4px;background:transparent;color:#ff3b30;font-size:11px;cursor:pointer;display:flex;align-items:center;";
           delBtn.onclick = () => {
  if(cats.length <= 1) return Toast.show("至少保留一个分类");
  if(cat.cards.length === 0){
    if(confirm(`确定删除空分类「${cat.name}」？`)) {
      const idx = cats.findIndex(c => c.id === cat.id);
      if (idx >= 0) cats.splice(idx, 1);
      catEl.remove();
      this._saveLocalNoRerender();
    }
    return;
  }
  // 有字卡，弹出转移弹窗
  const maskTr = document.createElement("div");
  maskTr.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100005;";
  const modalTr = document.createElement("div");
  modalTr.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:80%;max-width:340px;box-shadow:0 4px 12px rgba(0,0,0,0.2);";
  modalTr.innerHTML = `
<div style="font-weight:bold;margin-bottom:12px;color:var(--color-text);">转移字卡</div>
<div style="font-size:13px;color:var(--color-text-2);margin-bottom:8px;">将「${cat.name}」中的 ${cat.cards.length} 张字卡转移到：</div>
  `;
  const selTr = document.createElement("select");
  selTr.style.cssText = "width:100%;padding:8px;margin-bottom:16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);";
  cats.forEach(otherCat=>{
    if(otherCat.id !== cat.id){
      const opt = document.createElement("option");
      opt.value = otherCat.id;
      opt.textContent = otherCat.name;
      selTr.appendChild(opt);
    }
  });
  modalTr.appendChild(selTr);
  const btnRowTr = document.createElement("div");
  btnRowTr.style.cssText = "display:flex;gap:8px;justify-content:flex-end;";
  const cancelTrBtn = document.createElement("button");
  cancelTrBtn.textContent = "取消";
  cancelTrBtn.style.cssText = "padding:8px 16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;cursor:pointer;";
  cancelTrBtn.onclick = ()=>{ maskTr.remove(); };
  const confirmTrBtn = document.createElement("button");
  confirmTrBtn.textContent = "确认转移并删除";
  confirmTrBtn.style.cssText = "padding:8px 16px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:13px;cursor:pointer;";
  confirmTrBtn.onclick = ()=>{
    const targetId = selTr.value;
    if(!targetId) return;
    const targetCat = cats.find(x=>x.id === targetId);
    if(!targetCat) return;
    targetCat.cards.push(...cat.cards);
    const idx = cats.findIndex(c => c.id === cat.id);
    if (idx >= 0) cats.splice(idx, 1);
    // 就地移动卡片 DOM 到目标分组，避免整页重建造成媒体闪烁
    const targetCatEl = Array.from(listWrap.children).find(el => {
      const chk = el.querySelector(`input.inner-tab-group-ck[data-cat-id="${targetId}"]`);
      return !!chk;
    });
    if (targetCatEl && targetCatEl._cardList) {
      const targetCardList = targetCatEl._cardList;
      Array.from(catEl.querySelectorAll(".inner-tab-card")).forEach(cDom => {
        targetCardList.appendChild(cDom);
      });
      if (targetCatEl._catNameEl) {
        targetCatEl._catNameEl.textContent = `${targetCat.name} (${targetCat.cards.length})`;
      }
    }
    catEl.remove();
    this._saveLocalNoRerender();
    Toast.show("分类已删除，字卡已转移");
    maskTr.remove();
  };
  btnRowTr.appendChild(cancelTrBtn);
  btnRowTr.appendChild(confirmTrBtn);
  modalTr.appendChild(btnRowTr);
  maskTr.appendChild(modalTr);
  document.body.appendChild(maskTr);
  maskTr.onclick = e=>{ if(e.target === maskTr) maskTr.remove(); };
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
               // 卡片列表（始终创建，用 display 控制显隐，展开/折叠不重建媒体 DOM）
        const cardList = document.createElement("div");
        cardList.className = "inner-cat-cardlist";
        cardList.style.cssText = `padding:6px 10px;${cat.isDisabled ? "opacity:0.6;" : ""};display:${cat.expanded ? "" : "none"};`;
        catEl._cardList = cardList;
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
          cardList.innerHTML = `<div class="inner-empty-msg" style="text-align:center;padding:10px 0;color:var(--color-text-2);font-size:12px">该分类暂无匹配字卡</div>`;
        } else {
          showCards.forEach(card => {
                           const cardEl = document.createElement("div");
              cardEl.className = "inner-tab-card";
              cardEl.dataset.cardId = String(card.id);
              cardEl.style.cssText = `padding:8px;border:1px solid var(--color-border);border-radius:8px;margin-bottom:6px;${card.isDisabled ? "opacity:0.6;background:var(--color-bg);" : ""}display:flex;align-items:center;gap:6px;`;
              
              const ck = document.createElement("input");
              ck.type = "checkbox";
              ck.className = "inner-tab-card-ck";
              ck.dataset.cardId = String(card.id);
              ck.checked = this._innerSelectedCards.has(card.id);
              ck.onchange = () => {
                if(ck.checked) this._innerSelectedCards.add(card.id);
                else this._innerSelectedCards.delete(card.id);
                const allSel = showCards.every(c => this._innerSelectedCards.has(c.id));
                const someSel = showCards.some(c => this._innerSelectedCards.has(c.id));
                groupCheck.checked = allSel; groupCheck.indeterminate = !allSel && someSel;
                if (allCheckInput) {
                  const allSelAll = showCardsAll.length > 0 && showCardsAll.every(c => this._innerSelectedCards.has(c.id));
                  const someSelAll = showCardsAll.some(c => this._innerSelectedCards.has(c.id));
                  allCheckInput.checked = allSelAll;
                  allCheckInput.indeterminate = !allSelAll && someSelAll;
                }
              };
              const text = document.createElement("div");
              text.style.cssText = "flex:1;min-width:0;" + (card.isDisabled || cat.isDisabled ? "opacity:0.6;" : "");
                            if(!card.mediaType || card.mediaType === "text" || card.mediaType === "emoji"){
                  text.style.cssText += "font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--color-text-2);";
                  text.className = "inner-card-text";
                  text.textContent = card.content;
             }else if(card.mediaType === "sticker"){
              const name = card.displayName || card.title || "";
                            text.innerHTML = `
              <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;cursor:pointer;" class="sticker-card-rename" data-card-id="${card.id}">
                <img class="card-media-img" style="width:80px;height:80px;object-fit:contain;border-radius:6px;opacity:0;transition:opacity .12s;" alt="表情包">
                <div class="inner-card-name" style="font-size:11px;color:var(--color-text-2);max-width:80px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;">${name}</div>
              </div>
              `;
              const stickerImg = text.querySelector(".card-media-img");
              if (stickerImg) {
                _resolveMediaUrl(card.content).then(url => {
                  if (url) {
                    stickerImg.onload = () => {
                      stickerImg.style.opacity = "1";
                      const scroller = document.getElementById("innerTabListWrap");
                      const saved = this._lastCapturedScrollState && this._lastCapturedScrollState.innerTops && this._lastCapturedScrollState.innerTops[0];
                      if (scroller && saved != null) scroller.scrollTop = saved;
                    };
                    stickerImg.onerror = () => { stickerImg.style.opacity = "0"; };
                    stickerImg.src = url;
                  }
                });
              }
           }else if(card.mediaType === "image"){
              const name = card.displayName || card.title || "";
                           text.innerHTML = `
              <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:6px;cursor:pointer;" class="image-card-rename" data-card-id="${card.id}">
              <img class="card-media-img" style="max-width:100%;max-height:220px;min-height:120px;object-fit:contain;border-radius:6px;opacity:0;transition:opacity .12s;" alt="图片">
                <div class="inner-card-name" style="font-size:11px;color:var(--color-text-2);max-width:100%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:center;">${name}</div>
              </div>
              `;
              const imageImg = text.querySelector(".card-media-img");
              if (imageImg) {
                _resolveMediaUrl(card.content).then(url => {
                  if (url) {
                    imageImg.onload = () => {
                      imageImg.style.opacity = "1";
                      const scroller = document.getElementById("innerTabListWrap");
                      const saved = this._lastCapturedScrollState && this._lastCapturedScrollState.innerTops && this._lastCapturedScrollState.innerTops[0];
                      if (scroller && saved != null) scroller.scrollTop = saved;
                    };
                    imageImg.onerror = () => { imageImg.style.opacity = "0"; };
                    imageImg.src = url;
                  }
                });
              }
              }else if(card.mediaType === "voice"){
              const name = card.displayName || card.title || "";
                           text.innerHTML = `
              <div style="display:flex;align-items:center;gap:10px;width:100%;" class="voice-card-rename" data-card-id="${card.id}">
                <div class="voice-play-icon" style="width:36px;height:36px;flex-shrink:0;border-radius:8px;background:var(--color-bg-2);display:flex;align-items:center;justify-content:center;cursor:pointer;">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
                </div>
                <div class="inner-card-name" style="flex:1;min-width:0;font-size:13px;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${name}</div>
                <audio controls preload="metadata" style="width:130px;height:32px;flex-shrink:0;opacity:0;transition:opacity .12s;" class="voice-audio-tag">
              </div>
              `;
                         const audioDomInText = text.querySelector(".voice-audio-tag");
              if (audioDomInText) {
                _resolveMediaUrl(card.content).then(url => {
                  if (url) {
                    const showAudio = () => {
                      audioDomInText.style.opacity = "1";
                      const scroller = document.getElementById("innerTabListWrap");
                      const saved = this._lastCapturedScrollState && this._lastCapturedScrollState.innerTops && this._lastCapturedScrollState.innerTops[0];
                      if (scroller && saved != null) scroller.scrollTop = saved;
                    };
                    audioDomInText.onloadedmetadata = showAudio;
                    audioDomInText.oncanplay = showAudio;
                    audioDomInText.onerror = () => { audioDomInText.style.opacity = "1"; };
                    audioDomInText.src = url;
                  }
                });
              }
              // 操作按钮组
              const ops = document.createElement("div");
              ops.style.cssText = "display:flex;gap:4px;";
              const sendBtn = document.createElement("button"); sendBtn.innerHTML = SVG_SEND; sendBtn.style.cssText = "padding:4px 6px;border:none;border-radius:4px;background:var(--color-main);color:#fff;cursor:pointer;display:flex;align-items:center;";
              sendBtn.onclick = () => { if (M.sendCardToChat(card)) Toast.show("已发送到聊天"); };
              const toggleDisableBtn = document.createElement("button"); toggleDisableBtn.innerHTML = card.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
              toggleDisableBtn.style.cssText = "padding:4px 6px;display:flex;align-items:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);cursor:pointer;" + (card.isDisabled ? "color:#999;" : "color:var(--color-main);");
                            toggleDisableBtn.onclick = () => {
                card.isDisabled = !card.isDisabled;
                toggleDisableBtn.innerHTML = card.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
                toggleDisableBtn.style.color = card.isDisabled ? "#999" : "var(--color-main)";
                const isDis = card.isDisabled || cat.isDisabled;
                cardEl.style.opacity = isDis ? "0.6" : "";
                cardEl.style.background = card.isDisabled ? "var(--color-bg)" : "";
                const txtDom = cardEl.querySelector(".inner-card-text");
                if (txtDom) txtDom.style.textDecoration = isDis ? "line-through" : "";
                this._saveLocalNoRerender();
              };
              const delBtnCard = document.createElement("button"); delBtnCard.innerHTML = SVG_TRASH; delBtnCard.style.cssText = "padding:4px 6px;border:none;border-radius:4px;background:#ff3b30;color:#fff;cursor:pointer;display:flex;align-items:center;";
                            delBtnCard.onclick = async () => {
                if (!confirm("确定删除这张字卡？")) return;
                if (_isMediaId(card.content)) await removeMedia(card.content);
                const delIdx = cat.cards.findIndex(c => c.id === card.id);
                if (delIdx >= 0) cat.cards.splice(delIdx, 1);
                const showIdx = showCardsAll.findIndex(c => c.id === card.id);
                if (showIdx >= 0) showCardsAll.splice(showIdx, 1);
                this._innerSelectedCards.delete(card.id);
                cardEl.remove();
                catName.textContent = `${cat.name} (${cat.cards.length})`;
                const curShow = kw ? baseCards.filter(c => {
                  const searchText = kw.toLowerCase();
                  const nameText = (c.displayName || c.title || "").toLowerCase();
                  const contentText = (c.content || "").toLowerCase();
                  return nameText.includes(searchText) || contentText.includes(searchText);
                }) : baseCards;
                const allSel = curShow.length > 0 && curShow.every(c => this._innerSelectedCards.has(c.id));
                const someSel = curShow.some(c => this._innerSelectedCards.has(c.id));
                groupCheck.checked = allSel;
                groupCheck.indeterminate = !allSel && someSel;
                if (allCheckInput) {
                  const allSelAll = showCardsAll.length > 0 && showCardsAll.every(c => this._innerSelectedCards.has(c.id));
                  const someSelAll = showCardsAll.some(c => this._innerSelectedCards.has(c.id));
                  allCheckInput.checked = allSelAll;
                  allCheckInput.indeterminate = !allSelAll && someSelAll;
                }
                this._saveLocalNoRerender();
              };
              ops.appendChild(sendBtn);
              if(!["voice","sticker","image"].includes(tabId)){
                  const editBtn = document.createElement("button");
editBtn.innerHTML = SVG_PENCIL;
editBtn.style.cssText = "padding:4px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);color:var(--color-main);cursor:pointer;display:flex;align-items:center;";
                                   editBtn.onclick = () => {
                      const nt = prompt("编辑字卡内容：", card.content);
                      if(nt && nt.trim()) {
                          card.content = nt.trim();
                          const txtDom = cardEl.querySelector(".inner-card-text");
                          if (txtDom) txtDom.textContent = card.content;
                          this._saveLocalNoRerender();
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
                           const audioDomInCard = cardEl.querySelector('.voice-audio-tag');
              const playIconDom = cardEl.querySelector('.voice-play-icon');
              if (audioDomInCard) {
                  audioDomInCard.onclick = (e) => e.stopPropagation();
                  audioDomInCard.onerror = () => Toast.show("音频加载失败，请检查格式");
              }
              if (playIconDom) {
                  playIconDom.onclick = (e) => {
                      e.stopPropagation();
                      if (audioDomInCard) {
                          if (audioDomInCard.paused) {
                              audioDomInCard.play().catch(err => {
                                  console.error(err);
                                  Toast.show("播放失败，请检查浏览器是否限制了音频播放");
                              });
                          } else {
                              audioDomInCard.pause();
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
                  const nameDom = cardEl.querySelector(".inner-card-name");
                  if (nameDom) nameDom.textContent = newName;
                  mask.remove();
                  this._saveLocalNoRerender();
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
        catEl._catNameEl = catName;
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
    batchDelBtn.onclick = async ()=>{
  const checkboxes = listContainer.querySelectorAll(".group-check");
  const selectedIds = [];
  checkboxes.forEach(cb=>{ if(cb.checked) selectedIds.push(cb.dataset.catid); });
  if(selectedIds.length ===0) return Toast.show("请先勾选分组");
  if(!confirm(`确定删除选中${selectedIds.length}个分组？非空分组会弹出转移字卡窗口`)) return;
  for(const id of selectedIds) {
    if (currentGroup.categories.length <= 1) {
      Toast.show("至少保留一个分类，跳过一项");
      continue;
    }
    const c = currentGroup.categories.find(x=>x.id===id);
    if (!c) continue;
    if (c.cards.length === 0) {
      currentGroup.categories = currentGroup.categories.filter(x=>x.id!==id);
      continue;
    }
    // 非空分组，弹出转移弹窗
    const maskTr = document.createElement("div");
    maskTr.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100005;";
    const modalTr = document.createElement("div");
    modalTr.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:80%;max-width:340px;box-shadow:0 4px 12px rgba(0,0,0,0.2);";
    modalTr.innerHTML = `
<div style="font-weight:bold;margin-bottom:12px;color:var(--color-text);">转移字卡</div>
<div style="font-size:13px;color:var(--color-text-2);margin-bottom:8px;">将「${c.name}」中的 ${c.cards.length} 张字卡转移到：</div>
  `;
    const selTr = document.createElement("select");
    selTr.style.cssText = "width:100%;padding:8px;margin-bottom:16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);";
    currentGroup.categories.forEach(otherCat=>{
      if(otherCat.id !== c.id){
        const opt = document.createElement("option");
        opt.value = otherCat.id;
        opt.textContent = otherCat.name;
        selTr.appendChild(opt);
      }
    });
    modalTr.appendChild(selTr);
    const btnRowTr = document.createElement("div");
    btnRowTr.style.cssText = "display:flex;gap:8px;justify-content:flex-end;";
    const cancelTrBtn = document.createElement("button");
    cancelTrBtn.textContent = "取消";
    cancelTrBtn.style.cssText = "padding:8px 16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;cursor:pointer;";
    cancelTrBtn.onclick = ()=>{ maskTr.remove(); };
    const confirmTrBtn = document.createElement("button");
    confirmTrBtn.textContent = "确认转移并删除";
    confirmTrBtn.style.cssText = "padding:8px 16px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:13px;cursor:pointer;";
    confirmTrBtn.onclick = ()=>{
      const targetId = selTr.value;
      if(!targetId) return;
      const targetCat = currentGroup.categories.find(x=>x.id === targetId);
      if(!targetCat) return;
      targetCat.cards.push(...c.cards);
      currentGroup.categories = currentGroup.categories.filter(item => item.id !== c.id);
      M.saveToStorage();
      Toast.show("分类已删除，字卡已转移");
      maskTr.remove();
      renderGroupList(searchInput.value);
      self.render();
    };
    btnRowTr.appendChild(cancelTrBtn);
    btnRowTr.appendChild(confirmTrBtn);
    modalTr.appendChild(btnRowTr);
    maskTr.appendChild(modalTr);
    document.body.appendChild(maskTr);
    maskTr.onclick = e=>{ if(e.target === maskTr) maskTr.remove(); };
    // 等待用户操作完这个弹窗，再处理下一个
        const ok = await new Promise(resolve => {
      let confirmed = false;
      confirmTrBtn.addEventListener("click", ()=>{ confirmed = true; });
      maskTr.addEventListener("remove", ()=>{
        resolve(confirmed);
      });
      const oldRemove = maskTr.remove.bind(maskTr);
      maskTr.remove = function(){
        oldRemove();
        maskTr.dispatchEvent(new Event("remove"));
      }
    });
    // 如果是取消（遮罩/取消按钮），跳过当前这个分类，不继续处理

    if(!ok) {
      renderGroupList(searchInput.value);
      self.render();
      return;
    }
  }
  M.saveToStorage();
  renderGroupList(searchInput.value);
  self.render();
};
    batchOpWrap.appendChild(batchEnableBtn); batchOpWrap.appendChild(batchDisableBtn); batchOpWrap.appendChild(batchDelBtn);
    modal.appendChild(batchOpWrap);
        const listContainer = document.createElement("div");
    listContainer.id = "cardEditorInnerGroupsScroller";
    listContainer.style.cssText = "flex:1;overflow-y:auto;margin-bottom:14px;min-height:120px;scrollbar-width:none;-ms-overflow-style:none;-webkit-overflow-scrolling:touch;";
    const hideInnerGroupScrollStyle = document.createElement("style");
    hideInnerGroupScrollStyle.textContent = `#cardEditorInnerGroupsScroller::-webkit-scrollbar{display:none !important;width:0 !important;height:0 !important;}`;
    modal.appendChild(hideInnerGroupScrollStyle);
    const renderGroupList = (filterText="") => {
      listContainer.innerHTML = "";
      const kw = filterText.toLowerCase().trim();
      currentGroup.categories.forEach((g, idx) => {
        if (kw && !g.name.toLowerCase().includes(kw)) return;
        const row = document.createElement("div");
        row.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--color-border);" + (g.isDisabled ? "opacity:0.6;" : "");
        
        const checkEl = document.createElement("input"); checkEl.type = "checkbox"; checkEl.className = "group-check"; checkEl.dataset.catid = g.id;
        const nameSpan = document.createElement("span");
nameSpan.style.cssText = "font-size:13px;color:var(--color-text);flex:1;display:flex;gap:6px;align-items:center;" + (g.isDisabled ? "text-decoration:line-through;" : "");
const cardCount = (g.cards && Array.isArray(g.cards)) ? g.cards.length : 0;
nameSpan.innerHTML = `${g.name}<span style="font-size:11px;opacity:0.7;">(${cardCount})</span>`;
        const btnWrap = document.createElement("div");
        btnWrap.style.cssText = "display:flex;gap:6px;align-items:center;";
        const eyeBtn = document.createElement("button");
        eyeBtn.innerHTML = g.isDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
        eyeBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;background:var(--color-bg);display:flex;align-items:center;" + (g.isDisabled ? "color:#999;" : "color:var(--color-main);");
        eyeBtn.onclick = () => { g.isDisabled = !g.isDisabled; M.saveToStorage(); renderGroupList(searchInput.value); };
        const upBtn = document.createElement("button"); upBtn.textContent = "↑"; upBtn.style = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;background:var(--color-bg);color:var(--color-main);";
upBtn.onclick = () => { if (idx > 0) { [currentGroup.categories[idx], currentGroup.categories[idx-1]] = [currentGroup.categories[idx-1], currentGroup.categories[idx]]; M.saveToStorage(); renderGroupList(searchInput.value); } };

const downBtn = document.createElement("button"); downBtn.textContent = "↓"; downBtn.style = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;background:var(--color-bg);color:var(--color-main);";
downBtn.onclick = () => { if (idx < currentGroup.categories.length - 1) { [currentGroup.categories[idx], currentGroup.categories[idx+1]] = [currentGroup.categories[idx+1], currentGroup.categories[idx]]; M.saveToStorage(); renderGroupList(searchInput.value); } };

const editBtn = document.createElement("button"); editBtn.innerHTML = SVG_PENCIL; editBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;cursor:pointer;display:flex;align-items:center;background:var(--color-bg);color:var(--color-main);";

editBtn.onclick = () => { const n = prompt("输入新的分组名称", g.name); if (n && n.trim()) { g.name = n.trim(); M.saveToStorage(); renderGroupList(searchInput.value); } };

const delBtn = document.createElement("button"); delBtn.innerHTML = SVG_TRASH; delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;color:#ff3b30;border-radius:4px;cursor:pointer;display:flex;align-items:center;background:var(--color-bg);";
        delBtn.onclick = () => {
  if (currentGroup.categories.length <= 1) return Toast.show("至少保留一个分组");
  // 空分类：原有确认删除逻辑不变
  if(g.cards.length === 0){
    if (confirm(`确定删除空分组「${g.name}」？`)) {
      currentGroup.categories = currentGroup.categories.filter(item => item.id !== g.id);
      M.saveToStorage();
      renderGroupList(searchInput.value);
    }
    return;
  }
  // 有字卡：弹出转移弹窗（仿照 showTransferModal，针对 innerTab 的 currentGroup.categories）
  const maskTr = document.createElement("div");
  maskTr.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,0.45);display:flex;align-items:center;justify-content:center;z-index:100005;";
  const modalTr = document.createElement("div");
  modalTr.style.cssText = "background:var(--color-bg);border-radius:14px;padding:20px;width:80%;max-width:340px;box-shadow:0 4px 12px rgba(0,0,0,0.2);";
  modalTr.innerHTML = `
<div style="font-weight:bold;margin-bottom:12px;color:var(--color-text);">转移字卡</div>
<div style="font-size:13px;color:var(--color-text-2);margin-bottom:8px;">将「${g.name}」中的 ${g.cards.length} 张字卡转移到：</div>
  `;
   const selTr = document.createElement("select");
  selTr.style.cssText = "width:100%;padding:8px;margin-bottom:16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);";
  const targetCatListTr = [];
  currentGroup.categories.forEach(otherCat=>{
    if(otherCat.id !== g.id){
      const opt = document.createElement("option");
      opt.value = otherCat.id;
      opt.textContent = otherCat.name;
      selTr.appendChild(opt);
      targetCatListTr.push(otherCat);
    }
  });
  if (targetCatListTr.length > 0) selTr.value = targetCatListTr[0].id;
  modalTr.appendChild(selTr);
  const btnRowTr = document.createElement("div");
  btnRowTr.style.cssText = "display:flex;gap:8px;justify-content:flex-end;";
  const cancelTrBtn = document.createElement("button");
  cancelTrBtn.textContent = "取消";
  cancelTrBtn.style.cssText = "padding:8px 16px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;cursor:pointer;";
  cancelTrBtn.onclick = ()=>{ maskTr.remove(); };
  const confirmTrBtn = document.createElement("button");
  confirmTrBtn.textContent = "确认转移并删除";
  confirmTrBtn.style.cssText = "padding:8px 16px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:13px;cursor:pointer;";
 confirmTrBtn.onclick = ()=>{
    const idxTr = selTr.selectedIndex;
    if (idxTr < 0 || idxTr >= targetCatListTr.length) return;
    const targetCat = targetCatListTr[idxTr];
    if(!targetCat) return;
    targetCat.cards.push(...g.cards);
    // 用对象引用过滤，防止 id 重复时误删
    currentGroup.categories = currentGroup.categories.filter(item => item !== g);
    M.saveToStorage();
    Toast.show("分类已删除，字卡已转移");
    maskTr.remove();
    renderGroupList(searchInput.value);
    self.render();
  };
  btnRowTr.appendChild(cancelTrBtn);
  btnRowTr.appendChild(confirmTrBtn);
  modalTr.appendChild(btnRowTr);
  maskTr.appendChild(modalTr);
  document.body.appendChild(maskTr);
  maskTr.onclick = e=>{ if(e.target === maskTr) maskTr.remove(); };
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
      currentGroup.categories.push({ id: "inner_cat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8), name: name, expanded: true, isDisabled: false, cards: [] });
      singleAddInput.value = ""; M.saveToStorage(); renderGroupList(searchInput.value);
    };
    const batchAddBtn = document.createElement("button"); batchAddBtn.textContent = "批量解析新增"; batchAddBtn.style = "padding:8px 12px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;";
    batchAddBtn.onclick = () => {
      const lines = batchTextarea.value.split(/\r?\n/).map(s=>s.trim()).filter(s=>!!s);
      if(lines.length ===0) return Toast.show("请输入分组名称");
      let succ = 0;
          lines.forEach(name => { if(!currentGroup.categories.some(g => g.name === name)) { currentGroup.categories.push({ id: "inner_cat_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8), name: name, expanded: true, isDisabled: false, cards: [] }); succ++; } });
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
    const currentCid = window.GLOBAL_CONTEXT?.activeSessionId || Store.get("activeContactId");
    if (!currentCid) return;

    // 如果已经存在 innerMapByContact，只兜底：保证当前活跃联系人一定有结构，不再全量重写
    if(sg.innerMapByContact && Object.keys(sg.innerMapByContact).length>0) {
      this._ensureContactInnerMap(sg, currentCid);
      return;
    }
    
    const old = sg.innerMap || [];

    const contactIds = new Set();
    old.forEach(tab => (tab.categories || []).forEach(cat => (cat.cards || []).forEach(c => { 
       if (c.contactId) contactIds.add(c.contactId); 
       else contactIds.add(currentCid);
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
    EventBus.on("my-audit-data-updated", () => {
      if (this._suppressEventRenderUntil && Date.now() < this._suppressEventRenderUntil) return;
      if (this._lastRenderInvokeAt && (Date.now() - this._lastRenderInvokeAt) < 50) return;
      this._lastRenderInvokeAt = Date.now();
      this.render();
    });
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
    }, 1200);
  },
    _captureScrollState() {
    const state = { rootTop: this.rootEl ? this.rootEl.scrollTop : 0, innerTops: [] };
    if (this.rootEl) {
      this.rootEl.querySelectorAll(".panel-scroll, #innerTabListWrap, #scrollerHide").forEach(el => {
        state.innerTops.push(el.scrollTop);
      });
    }
    this._lastCapturedScrollState = state;
    return state;
  },
    _restoreScrollState(state, renderTs) {
    if (!this.rootEl || !state || !renderTs) return;
    const restore = () => {
      if (!this.rootEl || this._lastRenderAt !== renderTs) return;
      this.rootEl.scrollTop = state.rootTop || 0;
      const els = this.rootEl.querySelectorAll(".panel-scroll, #innerTabListWrap, #scrollerHide");
      els.forEach((el, i) => {
        if (state.innerTops[i] != null) el.scrollTop = state.innerTops[i];
      });
    };
    restore();
    requestAnimationFrame(() => {
      restore();
      requestAnimationFrame(restore);
    });
    setTimeout(restore, 60);
    setTimeout(restore, 180);
  },
       render() {
    if (!this.rootEl || !this.rootEl.isConnected || !window.AuditCardModule) return;
    const _nowInvoke = Date.now();
    if (this._lastRenderInvokeAt && (_nowInvoke - this._lastRenderInvokeAt) < 50) return;
    this._lastRenderInvokeAt = _nowInvoke;
    const renderTs = Date.now();
    if (this._lastRenderInvokeAt && (_invokeNow - this._lastRenderInvokeAt) < 50) {
      return;
    }
    this._lastRenderInvokeAt = _invokeNow;
    const renderTs = Date.now();
    this._lastRenderAt = renderTs;
    const _scrollState = this._captureScrollState();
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
        if(this.activeTab !== "auditReport"){
          tabHtml += `
          <div style="position:relative;">
              <input id="top-main-search" placeholder="搜索全部字卡标题/内容（自定义 / 系统预设 / 审核报告）..." value="${this._cardSearch||""}"
              style="width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:var(--radius-btn);background:var(--color-bg);color:var(--color-text);font-size:13px;">
          </div>`;
        }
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
      const _solidBg = this._getSolidBgColor();
      // 【修复重复/空字卡ID】
      let _hasDupId = false;
      const _seenCardIds = new Set();
      let _fixSeq = 0;
      categories.forEach(cat => {
        (cat.cards || []).forEach(card => {
          if (!card.id || _seenCardIds.has(card.id)) {
            card.id = "card_" + Date.now() + "_" + (++_fixSeq) + "_" + Math.random().toString(36).slice(2, 8);
            _hasDupId = true;
          }
          _seenCardIds.add(card.id);
        });
      });
      if (_hasDupId) {
        this._selectedCards.clear();
        M.saveToStorage();
      }
      const kw = this._cardSearch || "";
      const selectedCards = this._selectedCards || new Set();
      const head = document.createElement("div");
      head.style.cssText = `padding:12px 0;flex-shrink:0;flex-grow:0;border-bottom:1px solid var(--color-border);display:flex;flex-direction:column;gap:8px;background:${_solidBg};`;
    const searchInput = document.createElement("input");
searchInput.placeholder = "搜索字卡内容...";
searchInput.value = kw;
searchInput.style.cssText = `width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;`;
let composingAudit = false;
let auditSearchTimer = null;
const applyAuditSearch = () => {
    const pos = searchInput.selectionStart ?? searchInput.value.length;
    this._cardSearch = searchInput.value;
    this.render();
    requestAnimationFrame(() => {
        const newSearch = document.getElementById("audit-report-search-input");
        if (newSearch) {
            newSearch.focus();
            const len = Math.min(pos, newSearch.value.length);
            newSearch.setSelectionRange(len, len);
        }
    });
};
const handleAuditSearch = () => {
    if (composingAudit) return;
    this._cardSearch = searchInput.value;
    clearTimeout(auditSearchTimer);
    auditSearchTimer = setTimeout(applyAuditSearch, 280);
};
searchInput.id = "audit-report-search-input";
searchInput.addEventListener("compositionstart", () => { composingAudit = true; });
searchInput.addEventListener("compositionend", () => {
    composingAudit = false;
    clearTimeout(auditSearchTimer);
    applyAuditSearch();
});
searchInput.addEventListener("input", handleAuditSearch);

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
         batchBar.style.cssText = `display:flex;gap:6px;padding:10px 0;flex-wrap:wrap;align-items:center;font-size:12px;border-bottom:1px solid var(--color-border);flex-shrink:0;flex-grow:0;background:${_solidBg};position:sticky;top:0;z-index:11;`;
     const allCheck = document.createElement("label");
allCheck.style.cssText = "display:flex;align-items:center;gap:4px;cursor:pointer;";
const allCheckInput = document.createElement("input");
allCheckInput.type = "checkbox";
const allCards = M.getAllAuditCards();
const filteredCards = kw ? allCards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase())) : allCards;
allCheckInput.checked = filteredCards.length > 0 && filteredCards.every(c => this._selectedCards.has(c.id));
allCheckInput.onchange = () => {
  if (allCheckInput.checked) {
    filteredCards.forEach(c => this._selectedCards.add(c.id));
  } else {
    filteredCards.forEach(c => this._selectedCards.delete(c.id));
  }
  if (listWrap) {
    // 同步下面每张卡片勾选框
    listWrap.querySelectorAll(".audit-card-ck").forEach(dom => {
      const cardObj = filteredCards.find(c => String(c.id) === dom.dataset.cardId);
      dom.checked = cardObj ? this._selectedCards.has(cardObj.id) : false;
    });
    // 同步每个分组头勾选框
    listWrap.querySelectorAll(".audit-group-ck").forEach(gdom => {
      const catObj = categories.find(x => String(x.id) === gdom.dataset.catId);
      if (catObj) {
        const showC = kw ? catObj.cards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase())) : catObj.cards;
        const allSel = showC.length > 0 && showC.every(c => this._selectedCards.has(c.id));
        const someSel = showC.some(c => this._selectedCards.has(c.id));
        gdom.checked = allSel;
        gdom.indeterminate = !allSel && someSel;
      }
    });
  }
};

allCheck.appendChild(allCheckInput);
allCheck.appendChild(document.createTextNode("全选"));
const dedupBtn = document.createElement("button");
dedupBtn.textContent = "一键去重";
dedupBtn.style = "padding:5px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;";
dedupBtn.onclick = () => {
  if(categories.length === 0){ Toast.show("暂无分类"); return; }
  if(!confirm("确定执行【跨全部分类】字卡去重？\n会按字卡content内容全局查重，保留第一次出现的卡片，删除后续重复项。")) return;
  const allCards = M.getAllAuditCards();
  const seenContent = new Set();
  let removeCount = 0;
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
  this.render();
};
const moveWrap = document.createElement("span");
moveWrap.style.cssText = "display:flex;gap:4px;align-items:center;";
const moveSel = document.createElement("select");
categories.forEach((c, idx) => {
  const opt = document.createElement("option");
  opt.value = c.id;
  opt.textContent = c.name;
  if(idx === 0){
    opt.selected = true;
  }
  moveSel.appendChild(opt);
});
moveSel.style.cssText = "padding:6px 8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;";

const moveBtn = document.createElement("button");
moveBtn.textContent = "批量转移";
moveBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;";
moveBtn.onclick = ()=>{
  // 用 selectedIndex + categories 直接取对象引用，
  // 彻底避免 moveSel.value 在 id 重复或特殊浏览器环境下返回错误 id
  const idx = moveSel.selectedIndex;
  if (idx < 0 || idx >= categories.length) return;
  const targetCat = categories[idx];
  if (!targetCat) return;

  const selArr = Array.from(this._selectedCards);
  if(!selArr.length){Toast.show("请勾选字卡");return;}

  let movedCount = 0;
  categories.forEach(cat => {
    // 用对象引用比较，即使两个分组 id 相同也不会误判
    if (cat === targetCat) return;
    const movingCards = cat.cards.filter(card => selArr.includes(card.id));
    if(movingCards.length > 0) {
      cat.cards = cat.cards.filter(card => !selArr.includes(card.id));
      targetCat.cards.push(...movingCards);
      movedCount += movingCards.length;
    }
  });
  M.saveToStorage();
  this._selectedCards.clear();
  Toast.show(`已批量转移${movedCount}张`);
  this.render();
};
moveWrap.appendChild(moveSel);
moveWrap.appendChild(moveBtn);
// ========== 新增：定义批量删除按钮 batchDelCardsBtn ==========
const batchDelCardsBtn = document.createElement("button");
batchDelCardsBtn.innerHTML = SVG_BATCH_DELETE + " 批量删除";
batchDelCardsBtn.style = "padding:4px 7px;border:none;border-radius:6px;background:#ff3b30;color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;gap:4px;";
batchDelCardsBtn.onclick = async ()=>{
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
  const toDelete = selArr.map(cardId => allCards.find(x => x.id === cardId)).filter(Boolean);

  let deleteCount = 0;
  // 顺序逐个 await，等上一张删完再处理下一张，防止数组索引错乱
  for(const info of toDelete){
    if(!info) continue;
    if(_isMediaId(info.content)) await removeMedia(info.content);
    await M.deleteCard(info.categoryId, info.id);
    deleteCount++;
  }
  this._selectedCards.clear();
  Toast.show(`已批量删除 ${deleteCount} 张字卡`);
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
          listWrap.style.cssText = `flex:1;overflow-y:auto;min-height:0;padding:0;scrollbar-width:none;-ms-overflow-style:none;overflow-anchor:none;`;
      const styleHideScroll = document.createElement("style");
      styleHideScroll.textContent = `#scrollerHide::-webkit-scrollbar{display:none !important}`;
      listWrap.id = "scrollerHide";
      listWrap.appendChild(styleHideScroll);
      if (categories.length === 0) {
        listWrap.innerHTML = `<div style="text-align:center;padding:24px 0;color:var(--color-text-2);font-size:13px">暂无分类</div>`;
      } else {
        categories.forEach(cat => {
                   const catEl = document.createElement("div");
          catEl.style.cssText = `border:1px solid var(--color-border);border-radius:12px;margin-bottom:10px;`;
          const catHead = document.createElement("div");
          catHead.style.cssText = `padding:8px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;background:${_solidBg};font-size:13px;font-weight:bold;color:var(--color-text);position:sticky;top:0;z-index:18;border-radius:12px 12px 0 0;border-bottom:1px solid var(--color-border);`;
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
          groupCheck.className = "audit-group-ck";
          groupCheck.dataset.catId = String(cat.id);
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
            // 同步本组内每张卡片勾选框
            catEl.querySelectorAll(".audit-card-ck").forEach(dom => {
              const cardObj = showCardsGroup.find(c => String(c.id) === dom.dataset.cardId);
              dom.checked = cardObj ? this._selectedCards.has(cardObj.id) : false;
            });
            // 同步顶部全选状态
            if (allCheckInput) {
              const allSelAll = filteredCards.length > 0 && filteredCards.every(c => this._selectedCards.has(c.id));
              const someSelAll = filteredCards.some(c => this._selectedCards.has(c.id));
              allCheckInput.checked = allSelAll;
              allCheckInput.indeterminate = !allSelAll && someSelAll;
            }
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
upBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;color:var(--color-main);";
upBtn.onclick = () => { M.moveCategorySort(cat.id, "up"); this.render(); };
const downBtn = document.createElement("button");
downBtn.textContent = "↓";
downBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;color:var(--color-main);";
downBtn.onclick = () => { M.moveCategorySort(cat.id, "down"); this.render(); };
const renameBtn = document.createElement("button");
renameBtn.innerHTML = SVG_PENCIL;
renameBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;color:var(--color-main);";

          renameBtn.onclick = () => {
            const name = prompt("输入新名称", cat.name);
            if (name) { M.renameCategory(cat.id, name.trim()); this.render(); }
          };
          const delBtn = document.createElement("button");
          delBtn.innerHTML = SVG_TRASH;
          delBtn.style = "padding:2px 6px;border:1px solid #ff3b30;border-radius:4px;background:transparent;color:#ff3b30;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
          delBtn.onclick = () => {
  if (categories.length <= 1) return Toast.show("至少保留一个分组");
  if (cat.cards.length > 0) {
    this.showTransferModal(cat, categories, () => {
      this.render();
    });
    return;
  }
  if (!confirm(`确定删除空分类「${cat.name}」？`)) return;
  if(!M.deleteCategory(cat.id,null)) return;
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
                ck.className = "audit-card-ck";
                ck.dataset.cardId = String(card.id);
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
                  if (allCheckInput) {
                    const allSelAll = filteredCards.length > 0 && filteredCards.every(c => this._selectedCards.has(c.id));
                    const someSelAll = filteredCards.some(c => this._selectedCards.has(c.id));
                    allCheckInput.checked = allSelAll;
                    allCheckInput.indeterminate = !allSelAll && someSelAll;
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
// 媒体卡 content 存的是 mediaId，列表展示用名称，避免把 ID 文字露出
const _isMediaCard = card.mediaType && ["sticker","image","voice"].includes(card.mediaType);
const _displayText = _isMediaCard ? (card.displayName || card.title || "媒体卡") : (card.content || "");
textwrap.innerHTML = `
  <div style="font-size:12px;color:var(--color-text-2);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;${finalLineThrough}">
    ${_displayText}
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
editBtn.style.cssText = "padding:3px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);color:var(--color-main);font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
                editBtn.onclick = () => {
                  if (_isMediaCard) { Toast.show("媒体卡只能重命名，不能编辑媒体内容"); return; }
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
                delBtnCard.onclick = async () => {
                  if(!confirm("确定删除这张字卡？")) return;
                  if (_isMediaId(card.content)) await removeMedia(card.content);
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
          overflow-anchor:none;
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
                <div style="font-weight:bold;color:var(--color-text-2)">${sg.name}</div>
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
            const _isMediaCard = card.mediaType && ["sticker","image","voice"].includes(card.mediaType);
            const _displayText = _isMediaCard ? (card.displayName || card.title || "媒体卡") : (card.content || "");
            item.innerHTML = `
              <div style="font-weight:bold;color:var(--color-main)">${card.title||"无标题"}</div>
              <div style="font-size:13px;color:var(--color-text-2);margin:4px 0;white-space:pre-wrap">${_displayText}</div>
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
    // 强制 layout 后再同步恢复一次滚动，消除清空-重建造成的“先跳到顶部再回来”的震动
    try { void this.rootEl.offsetHeight; } catch(e) {}
    if (this._lastRenderAt === renderTs) {
      this.rootEl.scrollTop = _scrollState.rootTop || 0;
      const _els = this.rootEl.querySelectorAll(".panel-scroll, #innerTabListWrap, #scrollerHide");
      _els.forEach((el, i) => {
        if (_scrollState.innerTops[i] != null) el.scrollTop = _scrollState.innerTops[i];
      });
    }
    requestAnimationFrame(()=>{
        this._restoreScrollState(_scrollState, renderTs);
    });

      wrap.querySelectorAll('[data-tab-key]').forEach(btn=>{
      btn.onclick = ()=>{
        this.activeTab = btn.dataset.tabKey;
        this.inSubgroupDetail = false;
        this.activeSubTab = null;
        this._cardSearch = "";
        // 切换标签页清空搜索缓存
        this._cachedSearchCards = null;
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
        btn.onclick = async (e)=>{
          const cid = Number(e.target.dataset.delId);
          const found = sgCardList.find(x=>x.id === cid);
          if(found && _isMediaId(found.content)) await removeMedia(found.content);
          M.deleteCardFromSubgroup(this.activeTab, this.activeSubTab, cid);
          Toast.show("已删除");
          this.render();
        }
      })
    }
  }
};
