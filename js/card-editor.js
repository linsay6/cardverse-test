import { Toast } from './core/toast.js';
import { EventBus } from './core/context.js';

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
      activeSendProb: 0.3, // 主动发送独立概率，默认0.3
      pendingMax: 20,
      applyCoolDownMs: 60000,
      activeSendCoolDownMs: 120000, // 主动发送冷却，默认2分钟
      dreamNick: "梦角"
    },
    notification: { enable: true, permissionDenied: false },
    debug: false
  },
    engineRunning: false,
  engineTimerId: null, // 新增：引擎定时器ID
  lastActiveSendTs: 0, // 记录上一次主动发消息时间戳，用于冷却
    emotionWords: ["喜欢", "爱", "想你", "开心"],
  hasImportOriginPresetCards: false,
  // ========== 来自DS版本新增工具方法 ==========
  getContactNick() {
    return window.ChatModule?.activeContactInfo?.name || this.auditConfig.dreamEngine.dreamNick || "梦角";
  },
  getMyNick() {
    return window.ChatModule?.activeContactInfo?.myNick || "我";
  },

  // ========== 持久化加载，兼容旧存储 ==========
      loadFromStorage() {
    const raw = localStorage.getItem("mochi_audit_v2");
    let data = null;
    if (raw) {
      try {
        data = JSON.parse(raw);
        this.cardGroups.custom.list = data?.customCards ?? [];
        // 读取是否已经导入原作者预设字卡标记
        this.hasImportOriginPresetCards = !!data?.hasImportOriginPresetCards;

        if(Array.isArray(data?.customSubgroups)){
          this.cardGroups.custom.subgroups = data.customSubgroups;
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
      } catch (e) { console.warn("audit读取本地存储失败", e); }
    }else{
      // 本地存储为空，标记为未导入
      this.hasImportOriginPresetCards = false;
    }
  },
      saveToStorage() {
        localStorage.setItem("mochi_audit_v2", JSON.stringify({
      customCards: this.cardGroups.custom.list,
      customSubgroups: this.cardGroups.custom.subgroups,
      systemSubgroups: this.cardGroups.system.subgroups,
      auditReportCategories: this.cardGroups.auditReport.categories,
      pendingApply: this.pendingApply,
      auditHistory: this.auditHistory,
      auditConfig: this.auditConfig,
      hasImportOriginPresetCards: this.hasImportOriginPresetCards
    }));
    EventBus.emit("my-audit-data-updated", { pendingCount: this.pendingApply.length });
  },

  // ========== 分类操作API ==========
  getAuditCategories() { return [...this.cardGroups.auditReport.categories].sort((a, b) => a.sort - b.sort); },
  getAuditCategoryById(catId) { return this.cardGroups.auditReport.categories.find(c => c.id === catId); },

  addCategory(name) {
    const cat = { id: "cat_" + Date.now(), name: name.trim() || "新分类", sort: this.cardGroups.auditReport.categories.length, isDisabled: false, expanded: true, cards: [] };
    this.cardGroups.auditReport.categories.push(cat);
    this.saveToStorage();
    return cat;
  },

  renameCategory(catId, name) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    cat.name = name.trim();
    this.saveToStorage();
  },

  toggleCategoryDisable(catId, disabled) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    cat.isDisabled = disabled;
    this.saveToStorage();
  },

  toggleCategoryExpand(catId) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    cat.expanded = !cat.expanded;
    this.saveToStorage();
  },

  moveCategorySort(catId, direction) {
    const list = this.cardGroups.auditReport.categories;
    const idx = list.findIndex(c => c.id === catId);
    if (idx === -1) return;
    const targetIdx = direction === "up" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    [list[idx], list[targetIdx]] = [list[targetIdx], list[idx]];
    list.forEach((c, i) => c.sort = i);
    this.saveToStorage();
  },

  /**
   * 合并优化后的deleteCategory：
   * - 分类无卡片：targetCatId 可省略，直接删除
   * - 分类有卡片：必须传入有效的 targetCatId，迁移卡片后删除
   */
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
    this.saveToStorage();
    return true;
  },

  // ========== 字卡操作 ==========
  addCardToCategory(catId, cardData) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return null;
    // 使用DS版本ID生成策略，避免短时间ID重复
    const card = {
      id: Date.now() + Math.floor(Math.random() * 1000),
      title: cardData.title || cardData.content.slice(0, 10),
      content: cardData.content,
      side: cardData.side || "bot",
      isDisabled: !!cardData.isDisabled,
      disabledBy: cardData.disabledBy || null
    };
    cat.cards.push(card);
    this.saveToStorage();
    return card;
  },

  updateCard(catId, cardId, patch) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    const card = cat.cards.find(c => c.id === cardId);
    if (!card) return;
    Object.assign(card, patch);
    this.saveToStorage();
  },

  deleteCard(catId, cardId) {
    const cat = this.getAuditCategoryById(catId);
    if (!cat) return;
    const idx = cat.cards.findIndex(c => c.id === cardId);
    if (idx > -1) cat.cards.splice(idx, 1);
    this.saveToStorage();
  },

  moveCard(cardId, fromCatId, toCatId) {
    const from = this.getAuditCategoryById(fromCatId);
    const to = this.getAuditCategoryById(toCatId);
    if (!from || !to || fromCatId === toCatId) return;
    const idx = from.cards.findIndex(c => c.id === cardId);
    if (idx === -1) return;
    const [card] = from.cards.splice(idx, 1);
    to.cards.push(card);
    this.saveToStorage();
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
    this.saveToStorage();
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
    // 有子分组的情况 custom / system
    if(g.subgroups){
      let out = [];
      g.subgroups.forEach(sg=>{
        // ✅整组被禁用，直接跳过该分组全部卡片
        if(sg.isGroupDisabled === true) return;
        sg.list.forEach(card=>{
          if(card.isDisabled) return;
          if(sg.scope === "global"){
            out.push(card);
          }else if(sg.scope === "contact" && activeContactId && card.contactId === activeContactId){
            out.push(card);
          }
        })
      })
      return out;
    }
    return g.list.filter(item => !item.isDisabled);
  },
   // 转换外部全局 PRESET_RAW_CARD_DATA 为 system.subgroups 子分组数组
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
    if(sg.scope === "global") return sg.list;
    if(contactId){
      return sg.list.filter(c=>c.contactId === contactId);
    }
    return [];
  },

  // 添加字卡到子分组，scope=contact时必须传入contactId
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
    this.saveToStorage();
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
    this.saveToStorage();
  },
 // 设置子分组整组启用/禁用
  setSubgroupGroupDisable(groupKey, subgroupId, isDisable) {
    const g = this.cardGroups[groupKey];
    if(!g || !g.subgroups) return;
    const sg = g.subgroups.find(s=>s.subgroupId === subgroupId);
    if(!sg) return;
    sg.isGroupDisabled = !!isDisable;
    this.saveToStorage();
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
    this.saveToStorage();
  },
     
   // 自定义字卡：全量导出（公用全部+当前联系人专属）
    exportCustomCardJson(currentContactId){
    const g = this.cardGroups.custom;
    const out = { subgroups:[], _meta:{exportAt:new Date().toISOString(), contactId:currentContactId}};
    g.subgroups.forEach(sg=>{
      let items;
      if(sg.scope === "global"){
        items = [...sg.list];
      }else{
        items = sg.list.filter(c=>c.contactId === currentContactId);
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
      importSg.list.forEach(card=>{
        const newId = Date.now()+Math.random()*1000;
        const newCard = {...card, id:newId};
        if(localSg.scope === "contact"){
          newCard.contactId = targetContactId;
        }
        localSg.list.push(newCard);
      })
    })
    this.saveToStorage();
    return true;
  },

  drawRandomCard(groupKey = "auditReport") {
    const list = this.getEnabledCardList(groupKey);
    if (list.length === 0) { Toast.show("该分类暂无可用字卡"); return null; }
    return list[Math.floor(Math.random() * list.length)];
  },

  sendCardToChat(card) {
    if (!window.sendAuditCard) { Toast.show("聊天注入接口未就绪"); return false; }
    window.sendAuditCard(card.content, card.side);
    return true;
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
    g.list.push(newCard); this.saveToStorage();
    return newCard;
  },

  // ========== 待审申请，保留原版全部字段 sourceGroupId / targetGroupId ==========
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
    this.saveToStorage();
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
    this.saveToStorage();
    return true;
  },

  clearAllPendingApply() {
    this.pendingApply = [];
    this.saveToStorage();
    console.log("[Audit] 已清空全部待审申请");
  },

  approveOneApply() {
    if (this.pendingApply.length) this.approveApply(this.pendingApply[0].applyId, "agree", "测试通过");
  },
  rejectOneApply() {
    if (this.pendingApply.length) this.approveApply(this.pendingApply[0].applyId, "reject", "测试驳回");
  },

  // ========== 梦角引擎：使用DS的增强实现 ==========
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
    // 冷却校验
    if(now - this.lastActiveSendTs < cfg.activeSendCoolDownMs){
      const remain = Math.ceil((cfg.activeSendCoolDownMs - (now - this.lastActiveSendTs)) /1000);
      if(this.auditConfig.debug) console.log(`[activeSend] ⏳冷却中，还剩${remain}秒`);
      return;
    }
    // 主动发送独立概率判定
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
      this.lastActiveSendTs = now; // 发送成功才更新冷却时间戳
    }
  },

    async engineTick(chatMsgList) {
    if (this.engineRunning) return;
    this.engineRunning = true;
    try {
      try {
        this.scanChatAndGenApply(chatMsgList);
      } catch (e) {
        if(this.auditConfig.debug) console.error("[engineTick] scanChatAndGenApply异常", e);
      }
      try {
        this.runChaosOperate();
      } catch (e) {
        if(this.auditConfig.debug) console.error("[engineTick] runChaosOperate异常", e);
      }
      try {
        this.runActiveSend();
      } catch (e) {
        if(this.auditConfig.debug) console.error("[engineTick] runActiveSend异常", e);
      }
    } finally {
      this.engineRunning = false;
    }
  },

      init() {
    this.loadFromStorage();

    // =====运行时兜底，防止旧存储把 subgroups 冲成 undefined=====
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
    // 兜底遍历，老数据没有isGroupDisabled自动补false
    this.cardGroups.custom.subgroups.forEach(sg=>{
      if(sg.isGroupDisabled === undefined) sg.isGroupDisabled = false;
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
    // 兜底遍历，老数据没有isGroupDisabled自动补false
    this.cardGroups.system.subgroups.forEach(sg=>{
      if(sg.isGroupDisabled === undefined) sg.isGroupDisabled = false;
    });
     // =====兜底结束=====
    // 页面初始化，仅第一次执行导入内置预设字卡
    if(!this.hasImportOriginPresetCards && window.PRESET_RAW_CARD_DATA){
      console.log("首次启动：导入外部预设字卡数据");
      const importSgs = this._convertOriginPresetCards(window.PRESET_RAW_CARD_DATA);
      // 清理之前导入的预设分组，避免多次导入重复叠加
      this.cardGroups.system.subgroups = this.cardGroups.system.subgroups.filter(sg=> !sg.subgroupId.startsWith("sys‑import‑"));
      this.cardGroups.system.subgroups = this.cardGroups.system.subgroups.concat(importSgs);
      this.hasImportOriginPresetCards = true;
      this.saveToStorage();
    }
    console.log("AuditCardModule 数据层初始化完成");
    this.restartEngineTimer();

  },

  // 新增：重启/管理引擎定时器
  restartEngineTimer() {
    // 先清除旧定时器
    if(this.engineTimerId !== null){
      clearInterval(this.engineTimerId);
      this.engineTimerId = null;
    }
    const cfg = this.auditConfig.dreamEngine;
    // 如果全部引擎功能关闭，直接不启动定时器
    if(!cfg.enableGrabChat && !cfg.enableChaos && !cfg.enableActiveSend){
      if(this.auditConfig.debug) console.log("[Audit引擎]全部引擎开关关闭，停止定时器");
      return;
    }
    // 按照配置的scanIntervalSec秒数定时执行
       // 按照配置的scanIntervalSec【秒】转成毫秒
    const intervalMs = cfg.scanIntervalSec * 1000;
    this.engineTimerId = setInterval(()=>{
      // 尝试从全局ChatModule拿聊天消息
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
import { DesktopModule } from './desktop.js';
import { CardEditorModule } from './card-editor.js';
import { ChatModule } from './chat.js';
import { SettingModule } from './setting.js';
import { AuditCardModule } from './audit.js';
import { AuditPanelModule } from './audit-panel.js';
import { ModalAvatarNick } from './modal-avatar-nick.js';
window.$Toast = Toast;
window.$Theme = ThemeManager;
// 挂载ChatModule到全局，供头像昵称互动模块调用系统通知
window.ChatModule = ChatModule;
// Tab 切换管理
const TabManager = {
  tabs: [
    { key: "desktop", selector: "#tab-desktop", module: DesktopModule },
    { key: "card", selector: "#tab-card", module: CardEditorModule },
    { key: "chat", selector: "#tab-chat", module: ChatModule },
    { key: "setting", selector: "#tab-setting", module: SettingModule }
  ],
  activeKey: "desktop",
  init() {
    this.tabs.forEach(tabItem => {
      tabItem.module.init(tabItem.selector);
    });
    this.bindTabClick();
    this.switchTab(this.activeKey);
  },
  bindTabClick() {
    document.querySelectorAll(".tab-btn").forEach(btn => {
      btn.onclick = () => {
        const targetKey = btn.dataset.tab;
        this.switchTab(targetKey);
      };
    });
  },
  switchTab(key) {
    this.activeKey = key;
    // 隐藏所有面板
    this.tabs.forEach(tabItem => {
      const el = document.querySelector(tabItem.selector);
      if(el) el.style.display = "none";
    });
    // 显示当前面板
    const activeTab = this.tabs.find(t => t.key === key);
    if(activeTab){
      const el = document.querySelector(activeTab.selector);
      if(el) el.style.display = "block";
    }
    // Tab按钮高亮
    document.querySelectorAll(".tab-btn").forEach(btn => {
      if(btn.dataset.tab === key){
        btn.style.background = "var(--color-main)";
        btn.style.color = "#fff";
      }else{
        btn.style.background = "var(--color-bg)";
        btn.style.color = "var(--color-text)";
      }
    });
  }
};
window.TabManager = TabManager;
async function bootstrap() {
  console.log("应用开始初始化");
  ThemeManager.load();
  TabManager.init();
  // ✅新增：初始化审核弹窗面板
  AuditPanelModule.init();
  // 新增：启动头像昵称后台轮换轮询定时器（30秒扫描一次全部联系人）
  ModalAvatarNick.startBackgroundRotate();
  console.log("所有模块初始化完成");
  Toast.show("初始化完成");
}
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", bootstrap);
} else {
  bootstrap();
}

import { Toast } from './core/toast.js';
import { EventBus } from './core/context.js';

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
      // 弹窗面板存在则刷新弹窗页面
      if (window.AuditPanelModule.panelEl) {
        window.AuditPanelModule.render(window.AuditPanelModule.panelEl.firstElementChild);
      }
      // ✅ 直接调用自身的更新角标方法，确保同步更新
      this.updateBadge();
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
      background:${cfg.color || "#7c68ee"};
      display:flex;align-items:center;justify-content:center;
      color:#fff;font-weight:bold;cursor:pointer;
      user-select:none;overflow:hidden;box-shadow:0 4px 12px rgba(0,0,0,0.15);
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
      ball.innerHTML += `<img src="${cfg.avatarBase64}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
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
    ball.style.background = cfg.color || "#7c68ee";
    const oldImg = ball.querySelector("img");
    const oldSvg = ball.querySelector("svg");
    if(oldImg) oldImg.remove();
    if(oldSvg) oldSvg.remove();

    if(cfg.avatarBase64){
      ball.insertAdjacentHTML("beforeend",`<img src="${cfg.avatarBase64}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`);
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
    checkAll.style.cssText = `font-size:12px;display:flex;align-items:center;gap:4px;cursor:pointer;`;
    const checkInput = document.createElement("input");
    checkInput.type = "checkbox";
    checkInput.checked = list.length > 0 && this.selectedIds.size === list.length;
    checkInput.onchange = () => {
      if (checkInput.checked) list.forEach(p => this.selectedIds.add(p.applyId));
      else this.selectedIds.clear();
      this.render(this.panelEl.firstElementChild);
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
      list.forEach(item => {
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
        check.checked = this.selectedIds.has(item.applyId);
        check.onchange = () => {
          if (check.checked) this.selectedIds.add(item.applyId);
          else this.selectedIds.delete(item.applyId);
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
  },

  singleApprove(item, result, remark) {
    if (result === "agree") this.applyCardChange(item);
    AuditCardModule.approveApply(item.applyId, result, remark || "");
    this.selectedIds.delete(item.applyId);
    Toast.show(result === "agree" ? "已同意" : "已驳回");
    this.render(this.panelEl.firstElementChild);
  },

  batchApprove(result) {
    const list = AuditCardModule.pendingApply || [];
    const targets = list.filter(p => this.selectedIds.has(p.applyId));
    if (targets.length === 0) {
      Toast.show("请先勾选申请");
      return;
    }
    targets.forEach(item => {
      if (result === "agree") this.applyCardChange(item);
      AuditCardModule.approveApply(item.applyId, result, "");
    });
    this.selectedIds.clear();
    Toast.show(`已批量${result === "agree" ? "同意" : "驳回"} ${targets.length} 条`);
    this.render(this.panelEl.firstElementChild);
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
    search.oninput = () => {
      this.searchKeyword = search.value.trim();
      this.renderHistory(body);
    };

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

    const kw = this.searchKeyword.toLowerCase();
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
  },

  // ========== Tab3 字卡库 ==========
  renderCardLib(body) {
    const M = AuditCardModule;
    const categories = M.getAuditCategories();
    const kw = this._cardSearch || "";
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
    searchInput.oninput = () => {
      this._cardSearch = searchInput.value.trim();
      this.renderCardLib(body);
    };

    const textarea = document.createElement("textarea");
    textarea.rows = 3;
    textarea.placeholder = "逐行输入字卡，每行一条，可批量添加或提交审核";
    textarea.style.cssText = `
      width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);
      border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;resize:none;
    `;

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

    opRow.appendChild(catSelect);
    opRow.appendChild(batchAddBtn);
    opRow.appendChild(submitAuditBtn);

    head.appendChild(searchInput);
    head.appendChild(textarea);
    head.appendChild(opRow);

    const batchBar = document.createElement("div");
    batchBar.style.cssText = `
      display:flex;gap:6px;padding:10px 0;flex-wrap:wrap;align-items:center;
      font-size:12px;border-bottom:1px solid var(--color-border);flex-shrink:0;
    `;
    const allCheck = document.createElement("label");
    allCheck.style.cssText = "display:flex;align-items:center;gap:4px;cursor:pointer;";
    const allCheckInput = document.createElement("input");
    allCheckInput.type = "checkbox";
    const allCards = M.getAllAuditCards();
    const filteredCards = kw
      ? allCards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase()))
      : allCards;
    allCheckInput.checked = filteredCards.length > 0 && filteredCards.every(c => this._selectedCards.has(c.id));
    allCheckInput.onchange = () => {
      if (allCheckInput.checked) filteredCards.forEach(c => this._selectedCards.add(c.id));
      else this._selectedCards.clear();
      this.renderCardLib(body);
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
      this.renderCardLib(body);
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
        if(info && info.categoryId !== targetCat){ M.moveCard(cardId, info.categoryId, targetCat); }
      });
      this._selectedCards.clear();
      Toast.show(`已批量转移${selArr.length}张`);
      this.renderCardLib(body);
    };
   moveWrap.appendChild(moveSel);
moveWrap.appendChild(moveBtn);

// ==========新增：批量删除选中字卡按钮 =========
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
  const M = AuditCardModule;
  const allCards = M.getAllAuditCards();
  selArr.forEach(cardId=>{
    const info = allCards.find(x=>x.id===cardId);
    if(info){
      M.deleteCard(info.categoryId, info.id);
    }
  });
  this._selectedCards.clear();
  Toast.show(`已批量删除 ${selArr.length} 张字卡`);
  this.renderCardLib(body);
};
// ✅ 新增管理分组按钮，替换原来的新建分类
const manageGroupBtn = document.createElement("button");
manageGroupBtn.innerHTML = "⚙ 管理分组";
manageGroupBtn.style = "padding:5px 8px;border:none;border-radius:6px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;margin-left:auto;";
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
        catEl.style.cssText = `
          border:1px solid var(--color-border);border-radius:12px;margin-bottom:10px;overflow:hidden;
        `;
        const catHead = document.createElement("div");
        catHead.style.cssText = `
          padding:8px 10px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;
          background:color-mix(in srgb, var(--color-main) 8%, transparent);
          font-size:13px;font-weight:bold;color:var(--color-text);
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

        //=====【新增】分类组内全选复选框 =====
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
          this.renderCardLib(body);
        };

        const catName = document.createElement("span");
        catName.textContent = `${cat.name} (${cat.cards.length})`;
        catName.style.flex = "1";

        //=====【整组状态切换按钮：自动切换整组禁用 / 整组启用】=====
               const groupToggleBtn = document.createElement("button");
// 👉 直接读取分组自身isDisabled，不是判断卡片！！！
const catGroupIsDisabled = cat.isDisabled;
groupToggleBtn.innerHTML = catGroupIsDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
groupToggleBtn.style = "padding:2px 5px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);cursor:pointer;" + (catGroupIsDisabled ? "color:#999;" : "color:var(--color-main);");
groupToggleBtn.onclick = ()=>{
  // 切换分组总开关
  M.toggleCategoryDisable(cat.id, !cat.isDisabled);
  Toast.show(cat.isDisabled ? `已启用分组「${cat.name}」` : `已禁用分组「${cat.name}」`);
  this.renderCardLib(body);
};

        const upBtn = document.createElement("button");
        upBtn.textContent = "↑";
        upBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;";
        upBtn.onclick = () => { M.moveCategorySort(cat.id, "up"); this.renderCardLib(body); };
        const downBtn = document.createElement("button");
        downBtn.textContent = "↓";
        downBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;";
        downBtn.onclick = () => { M.moveCategorySort(cat.id, "down"); this.renderCardLib(body); };
        const renameBtn = document.createElement("button");
       renameBtn.innerHTML = SVG_PENCIL;
        renameBtn.style = "padding:2px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);font-size:11px;cursor:pointer;";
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
          // 修复：分类禁用仅卡片列表变灰，头部按钮完全可点击
          cardList.style.cssText = `padding:6px 10px;${cat.isDisabled ? "opacity:0.6;" : ""}`;
          const showCards = kw
            ? cat.cards.filter(c => c.content.toLowerCase().includes(kw.toLowerCase()))
            : cat.cards;
          if (showCards.length === 0) {
            cardList.innerHTML = `<div style="text-align:center;padding:10px 0;color:var(--color-text-2);font-size:12px">该分类暂无匹配字卡</div>`;
          } else {
            showCards.forEach(card => {
              const cardEl = document.createElement("div");
              cardEl.style.cssText = `
                padding:8px;border:1px solid var(--color-border);border-radius:8px;margin-bottom:6px;
                ${card.isDisabled ? "opacity:0.6;background:var(--color-bg);" : ""}
                display:flex;align-items:flex-start;gap:6px;
              `;
              const ck = document.createElement("input");
              ck.type = "checkbox";
              ck.style.cssText = "margin-top:2px";
              ck.checked = this._selectedCards.has(card.id);
              ck.onchange = ()=>{
                if(ck.checked) this._selectedCards.add(card.id);
                else this._selectedCards.delete(card.id);
                const gCheckDom = catHead.querySelector('input[type="checkbox"][data-cat-id="'+cat.id+'"]');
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
              textwrap.style.cssText = "flex:1;min-width:0;";
              let badgeHtml = "";
              if (card.isDisabled) {
                const by = card.disabledBy;
                const isBoth = by && by !== M.getMyNick();
                const badgeText = isBoth ? "双方禁用" : "单方禁用";
                // 去掉左边margin，放到下一行靠右
                badgeHtml = `<span style="font-size:10px;padding:1px 4px;border-radius:4px;background:#ff3b30;color:#fff;white-space:nowrap;">${badgeText}</span>`;
              }
              // ✅布局修改：字卡文本一行；下一行单独div，text‑align:right实现右下角标签
              // 叠加分组总开关cat.isDisabled的视觉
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

              // ========= 这里完整保留全部4个按钮：发送、编辑、启用/禁用、删除 =========
              const ops = document.createElement("div");
              ops.style.cssText = "display:flex;gap:4px;flex-wrap:wrap;";

                const sendBtn = document.createElement("button");
              sendBtn.innerHTML = SVG_SEND; // ✅ 小飞机
              sendBtn.style.cssText = "padding:4px 6px;border:none;border-radius:4px;background:var(--color-main);color:#fff;font-size:11px;cursor:pointer;display:flex;align-items:center;justify-content:center;";
              sendBtn.onclick = () => {
                if (M.sendCardToChat(card)) Toast.show("已发送到聊天");
              };

              const editBtn = document.createElement("button");
             editBtn.innerHTML = SVG_PENCIL;
              editBtn.style.cssText = "padding:3px 6px;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);color:var(--color-text);font-size:11px;cursor:pointer;";
              editBtn.onclick = () => {
                const newText = prompt("编辑字卡内容：", card.content);
                if (newText && newText.trim()) {
                  M.updateCard(cat.id, card.id, { content: newText.trim() });
                  this.renderCardLib(body);
                }
              };

               const toggleDisableBtn = document.createElement("button");
              // ✅ 改为小眼睛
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
              delBtn.onclick = () => {
                if(!confirm("确定删除这张字卡？")) return;
                M.deleteCard(cat.id, card.id);
                this.renderCardLib(body);
              };

              // ⚠️重要：全部append进去，少一个就少一个按钮
              ops.appendChild(sendBtn);
              ops.appendChild(editBtn);
              ops.appendChild(toggleDisableBtn);
              ops.appendChild(delBtn);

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

    body.innerHTML = "";
    body.appendChild(head);
    body.appendChild(batchBar);
    body.appendChild(listWrap);
  },

    // ✅ 新增管理分组模态框（在 showTransferModal 之前插入）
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

    //【新增】分组搜索框
    const searchWrap = document.createElement("div");
    searchWrap.style.cssText = "margin-bottom:12px;";
    const searchInput = document.createElement("input");
    searchInput.placeholder = "🔍搜索分组名称";
    searchInput.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;";
    searchWrap.appendChild(searchInput);
    modal.appendChild(searchWrap);

    //【新增】批量操作按钮栏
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
    listContainer.style.cssText = "flex:1;overflow-y:auto;margin-bottom:14px;min-height:120px;";
    
    // 渲染列表函数（支持搜索过滤）
    function renderGroupList(filterText="") {
      listContainer.innerHTML = "";
      const cats = M.getAuditCategories();
      const kw = filterText.toLowerCase().trim();
      cats.forEach(c => {
  if(kw && !c.name.toLowerCase().includes(kw)) return;
  const row = document.createElement("div");
  // 如果分组isDisabled，弹窗内这一行也要变灰
  row.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--color-border);" + (c.isDisabled ? "opacity:0.6;" : "");

  //【新增】分组勾选框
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
        
        // 单条重命名
        const renameBtn = document.createElement("button");
        renameBtn.innerHTML = SVG_PENCIL;
        renameBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
        renameBtn.onclick = () => {
          const newName = prompt("输入新的分组名称", c.name);
          if (newName && newName.trim()) {
            M.renameCategory(c.id, newName.trim());
            renderGroupList(searchInput.value);
            if (self.panelEl) self.render(self.panelEl.firstElementChild);
          }
        };

        // 单条删除
      const upBtn = document.createElement("button");
upBtn.textContent = "↑";
upBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
upBtn.onclick = () => {
  M.moveCategorySort(c.id, "up");
  renderGroupList(searchInput.value);
  if (self.panelEl) self.render(self.panelEl.firstElementChild);
};

const downBtn = document.createElement("button");
downBtn.textContent = "↓";
downBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
downBtn.onclick = () => {
  M.moveCategorySort(c.id, "down");
  renderGroupList(searchInput.value);
  if (self.panelEl) self.render(self.panelEl.firstElementChild);
};

const renameGroupBtn = document.createElement("button");
renameGroupBtn.innerHTML = SVG_PENCIL;
renameGroupBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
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

    //【新增】逐行批量添加分组文本域 + 普通单行新增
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
      if (self.panelEl) self.render(self.panelEl.firstElementChild);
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

  // ========== Tab4 设置 ==========
  renderSettings(body) {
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
      wrap.style.cssText = "display:flex;align-items:center;gap:8px;padding:6px 0;font-size:13px;cursor:pointer;";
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
      input.value = Math.round(secValue / 60);
      input.style = "width:90px;padding:7px 8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;box-sizing:border-box;text-align:right;";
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
      input.value = value;
      input.style = "width:90px;padding:7px 8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:12px;box-sizing:border-box;text-align:right;";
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
    resetColorBtn.textContent = "恢复默认";
    resetColorBtn.style = "padding:4px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;";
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
    resetSizeBtn.textContent = "恢复默认";
    resetSizeBtn.style = "padding:4px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;";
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
        // ========== 圆形裁剪弹窗（复刻my‑new‑feature openCropper圆形模式） ==========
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
    resetAvatarBtn.textContent = "恢复默认";
    resetAvatarBtn.style = "padding:4px 8px;border:1px solid var(--color-border);border-radius:6px;background:var(--color-bg);font-size:11px;cursor:pointer;";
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
    // 主动发送冷却：读取时毫秒转分钟，保存时分钟转毫秒
    body.appendChild(numberInputRaw("主动发送冷却(分)", engine.activeSendCoolDownMs / 60000, v => {engine.activeSendCoolDownMs = v * 60000;M.saveToStorage();}));
    body.appendChild(numberInputRaw("待审上限(条)", engine.pendingMax, v => { engine.pendingMax = v; M.saveToStorage(); }));
    body.appendChild(numberInputRaw("冷却时间(分)", engine.applyCoolDownMs / 60000, v => {const val = Math.max(1, Number(v));engine.applyCoolDownMs = val * 60000;M.saveToStorage();}));


    // -------- 其他设置 --------
    body.appendChild(sectionTitle("通知与调试"));
    body.appendChild(toggle("浏览器通知", cfg.notification.enable, v => { cfg.notification.enable = v; M.saveToStorage(); }));
    body.appendChild(toggle("debug 日志", cfg.debug, v => { cfg.debug = v; M.saveToStorage(); }));

    body.appendChild(sectionTitle("数据导入导出"));
    const exportBtn = document.createElement("button");
    exportBtn.textContent = "导出 JSON";
    exportBtn.style = "width:100%;padding:10px;margin-bottom:8px;border:none;border-radius:8px;background:var(--color-main);color:#fff;font-size:12px;cursor:pointer;touch-action:manipulation;";
    exportBtn.onclick = () => {
      const data = {
        customCards: M.cardGroups.custom.list,
        auditReportCategories: M.cardGroups.auditReport.categories,
        pendingApply: M.pendingApply,
        auditHistory: M.auditHistory,
        auditConfig: M.auditConfig,
        exportTime: new Date().toISOString()
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      a.href = url;
      a.download = `audit-backup-${stamp}.json`;
      a.click();
      URL.revokeObjectURL(url);
    };

    const importBtn = document.createElement("button");
    importBtn.textContent = "导入 JSON";
    importBtn.style = "width:100%;padding:10px;border:none;border-radius:8px;border:1px solid var(--color-border);background:transparent;color:var(--color-text);font-size:12px;cursor:pointer;touch-action:manipulation;";
    importBtn.onclick = () => {
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "application/json";
      fileInput.onchange = () => {
        const file = fileInput.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const data = JSON.parse(reader.result);
            if (!confirm("导入将覆盖当前字卡、待审与历史数据，确定继续？")) return;
            M.cardGroups.custom.list = data.customCards || [];
            M.cardGroups.auditReport.categories = data.auditReportCategories || [
              { id: "default", name: "默认分类", sort: 0, isDisabled: false, expanded: true, cards: [] }
            ];
            M.pendingApply = data.pendingApply || [];
            M.auditHistory = data.auditHistory || [];
            if (data.auditConfig) M.auditConfig = { ...M.auditConfig, ...data.auditConfig };
            M.saveToStorage();
            Toast.show("导入成功");
            this.renderSettings(body);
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
  }
};

window.AuditPanelModule = AuditPanelModule;
AuditPanelModule.init();
export { AuditPanelModule };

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
  _selectedCards: new Set(),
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

    //【新增】分组搜索框
    const searchWrap = document.createElement("div");
    searchWrap.style.cssText = "margin-bottom:12px;";
    const searchInput = document.createElement("input");
    searchInput.placeholder = "🔍搜索分组名称";
    searchInput.style.cssText = "width:100%;box-sizing:border-box;padding:8px;border:1px solid var(--color-border);border-radius:8px;background:var(--color-bg);color:var(--color-text);font-size:13px;";
    searchWrap.appendChild(searchInput);
    modal.appendChild(searchWrap);

    //【新增】批量操作按钮栏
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

    // 分组列表容器
    const listContainer = document.createElement("div");
    listContainer.style.cssText = "flex:1;overflow-y:auto;margin-bottom:14px;min-height:120px;";
    
    // 渲染列表函数（支持搜索过滤）
    function renderGroupList(filterText="") {
      listContainer.innerHTML = "";
      const cats = M.getAuditCategories();
      const kw = filterText.toLowerCase().trim();
      cats.forEach(c => {
  if(kw && !c.name.toLowerCase().includes(kw)) return;
  const row = document.createElement("div");
  // 如果分组isDisabled，弹窗内这一行也要变灰
  row.style.cssText = "display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--color-border);" + (c.isDisabled ? "opacity:0.6;" : "");

  //【新增】分组勾选框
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
  if (self.panelEl) self.render(self.panelEl.firstElementChild);
};

const downBtn = document.createElement("button");
downBtn.textContent = "↓";
downBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
downBtn.onclick = () => {
  M.moveCategorySort(c.id, "down");
  renderGroupList(searchInput.value);
  if (self.panelEl) self.render(self.panelEl.firstElementChild);
};
        
// 单条重命名
const renameBtn = document.createElement("button");
renameBtn.innerHTML = SVG_PENCIL;
renameBtn.style.cssText = "padding:2px 6px;font-size:11px;border:1px solid var(--color-border);background:var(--color-bg);border-radius:4px;cursor:pointer;";
renameBtn.onclick = () => {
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

// append顺序：上移→下移→重命名→删除
btnWrap.appendChild(upBtn);
btnWrap.appendChild(downBtn);
btnWrap.appendChild(renameBtn);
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

    //【新增】逐行批量添加分组文本域 + 普通单行新增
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

// ==========新增：批量删除选中字卡按钮 =========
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
// 👉 直接读取分组自身isDisabled，不是判断卡片！！！
const catGroupIsDisabled = cat.isDisabled;
groupToggleBtn.innerHTML = catGroupIsDisabled ? SVG_EYE_CLOSED : SVG_EYE_OPEN;
groupToggleBtn.style = "padding:2px 5px;display:flex;align-items:center;justify-content:center;border:1px solid var(--color-border);border-radius:4px;background:var(--color-bg);cursor:pointer;" + (catGroupIsDisabled ? "color:#999;" : "color:var(--color-main);");
groupToggleBtn.onclick = ()=>{
  // 切换分组总开关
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
                // 叠加分组总开关cat.isDisabled的视觉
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
            a.download = `自定义字卡备份-${new Date().toLocaleDateString()}.json`;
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
