import { ModalAvatarNick } from './modal-avatar-nick.js';
import { Toast } from './core/toast.js';

export const ChatExtendPanel = {
  rootDom: null,
  parentContainer: null,
  contactId: null,
  callbackClose: null,

  open(parentDom, cid, cbClose) {
    this.parentContainer = parentDom;
    this.contactId = cid;
    this.callbackClose = cbClose;
    this.rootDom = document.createElement("div");
    this.rootDom.style.position = "absolute";
    this.rootDom.style.inset = "0";
    this.rootDom.style.zIndex = "9998";
    this.rootDom.style.display = "flex";
    this.rootDom.style.flexDirection = "column-reverse";

    let activeTab = 0;
    const renderAll = ()=>{
      this.rootDom.innerHTML = "";
      const panel = document.createElement("div");
      panel.style.background = "#fff";
      panel.style.borderRadius = "16px 16px 0 0";
      panel.style.padding = "16px";

      const tabWrap = document.createElement("div");
      tabWrap.style.display = "flex";
      tabWrap.style.gap = "4px";
      tabWrap.style.borderBottom = "1px solid #eee";
      tabWrap.style.marginBottom = "16px";
      const tabs = ["互动","工具","小游戏","TA的提问"];
      tabs.forEach((t,ti)=>{
        const tabEl = document.createElement("div");
        tabEl.innerText = t;
        tabEl.style.padding = "10px 8px";
        tabEl.style.flex = "1";
        tabEl.style.textAlign = "center";
        tabEl.style.fontSize = "14px";
        tabEl.style.cursor = "pointer";
        if(ti === activeTab) {
          tabEl.style.fontWeight = "bold";
          tabEl.style.borderBottom = "2px solid #222";
        }
        tabEl.onclick = ()=>{
          activeTab = ti;
          renderAll();
        }
        tabWrap.appendChild(tabEl);
      })

      const contentBox = document.createElement("div");
      if(activeTab === 0){
        // ========== Tab0：互动（原有代码完全保留） ==========
        const grid = document.createElement("div");
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(4, 1fr)";
        grid.style.gap = "20px 12px";
        grid.style.padding = "8px 4px";
              const items = [
          {
            label:"通话",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.574 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`
          },
          {
            label:"拍一拍",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 6 C 8 3, 16 3, 18 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9 5V14M12 4V15M15 5V14M17 10V16C17 18 15 20 12 20C9 20 7 18 7 16V10" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
          },
          {
            label:"红包",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 4H19C20.1 4 21 4.9 21 6V18C21 19.1 20.1 20 19 20H5C3.9 20 3 19.1 3 18V6C3 4.9 3.9 4 5 4Z" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M3 7C7 9 17 9 21 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M10 10L12 13L14 10M9 13H15M9 16H15M12 13V18" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`
          },
          {
            label:"邀请TA",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="9" cy="8" r="3" stroke="currentColor" stroke-width="2"/><path d="M4 17C4 14.5 6.5 13 9 13C11.5 13 14 14.5 14 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M17 7V13M14 10H20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"心意集市",
            iconSvg: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg>`
          },
          {
            label:"心意柜",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="12" y1="4" x2="12" y2="12"/></svg>`
          },
          {
            label:"头像和昵称互动",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`
          },
          {
            label:"漂流瓶",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M11 4 H13 L13 6 C15 8, 15 11, 14 13 L12 16 L10 13 C9 11, 9 8, 11 6 V4 Z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M10.5 10 H13.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M7 17 L17 17 M9 19 L15 19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
          }
        ];
        items.forEach(it=>{
          const itemDom = document.createElement("div");
          itemDom.style.display = "flex";
          itemDom.style.flexDirection = "column";
          itemDom.style.alignItems = "center";
          itemDom.style.gap = "8px";
          itemDom.style.cursor = "pointer";
          itemDom.innerHTML = `
            <div style="width:64px;height:64px;background:#f5f5f5;border-radius:16px;display:flex;align-items:center;justify-content:center">${it.iconSvg}</div>
            <span style="font-size:12px;text-align:center;line-height:1.3;color:currentColor">${it.label}</span>
          `;
          if(it.label === "头像和昵称互动"){
            itemDom.onclick = ()=>{
              ModalAvatarNick.open(this.parentContainer, this.contactId, ()=>{});
            }
          }else{
            itemDom.onclick = ()=> Toast.show(`${it.label} 功能开发中`);
          }
          grid.appendChild(itemDom);
        })

        contentBox.appendChild(grid);
           }else if(activeTab === 1){
        // ========== Tab1：工具 ==========
        const grid = document.createElement("div");
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(4, 1fr)";
        grid.style.gap = "20px 12px";
        grid.style.padding = "8px 4px";
        const items = [
          {
            label:"帮我决定",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9 9 C9 7.5 10.5 6.5 12 6.5 C13.5 6.5 15 7.5 15 9 C15 10.5 13.5 11.5 12 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.5" r="0.9" fill="currentColor"/></svg>`
          },
          {
            label:"多人决定",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="7" cy="8" r="3" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="8" r="3" stroke="currentColor" stroke-width="2"/><path d="M4 17C4 14.5 6.5 13 9 13C11.5 13 14 14.5 14 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M11 17C11 14.5 13.5 13 16 13C18.5 13 21 14.5 21 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"问问TA",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 16v.01M12 13c0-2 1.5-3 3-3 1.5 0 3 1 3 3 0 1.5-1 2.5-2 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"搜索记录",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="10.2" cy="10.2" r="6.2" stroke="currentColor" stroke-width="1.8"/><path d="M15.8 15.8 L19 19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
          },
          {
            label:"占卜",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M12 8.5 L13.3 10.6 L15.5 12 L13.3 13.4 L12 15.5 L10.7 13.4 L8.5 12 L10.7 10.6 Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`
          },
          {
            label:"行迹",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9" r="2" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"共鸣",
            iconSvg: `<svg width="32" height="32" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 12 7 12 10 6 14 18 17 12 22 12"></polyline></svg>`
          },
          {
            label:"朝夕之居",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke="currentColor" stroke-width="2"/><polyline points="9 22 9 12 15 12 15 22" stroke="currentColor" stroke-width="2"/></svg>`
          }
        ];
        items.forEach(it=>{
          const itemDom = document.createElement("div");
          itemDom.style.display = "flex";
          itemDom.style.flexDirection = "column";
          itemDom.style.alignItems = "center";
          itemDom.style.gap = "8px";
          itemDom.style.cursor = "pointer";
          itemDom.innerHTML = `
            <div style="width:64px;height:64px;background:#f5f5f5;border-radius:16px;display:flex;align-items:center;justify-content:center">${it.iconSvg}</div>
            <span style="font-size:12px;text-align:center;line-height:1.3;color:currentColor">${it.label}</span>
          `;
          itemDom.onclick = ()=> Toast.show(`${it.label} 功能开发中`);
          grid.appendChild(itemDom);
        })
        contentBox.appendChild(grid);
      }else if(activeTab === 2){
        // ========== Tab2：小游戏 ==========
        const grid = document.createElement("div");
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(4, 1fr)";
        grid.style.gap = "20px 12px";
        grid.style.padding = "8px 4px";
        const items = [
          {
            label:"猜拳",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 10V14M12 9V15M17 10V14M19 13V16C19 18.5 17 21 14 21C11 21 9 18.5 9 16V10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"Pong",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="5" width="6" height="14" rx="1" stroke="currentColor" stroke-width="2"/><rect x="15" y="5" width="6" height="14" rx="1" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`
          },
          {
            label:"贪吃蛇",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 8h4v4h4v4h4v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="18" cy="6" r="2" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"打砖块",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="6" height="4" stroke="currentColor" stroke-width="2"/><rect x="11" y="3" width="6" height="4" stroke="currentColor" stroke-width="2"/><rect x="19" y="3" width="2" height="4" stroke="currentColor" stroke-width="2"/><path d="M8 19h8" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="14" r="1.5" fill="currentColor"/></svg>`
          },
          {
            label:"钓鱼",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 7C16 9 14 9 12 7C10 5 7 5 5 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 7v10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M8 17c1 1 3 1 4 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"四子棋",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="9" cy="9" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="15" cy="9" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="15" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="15" cy="15" r="3" stroke="currentColor" stroke-width="1.8"/></svg>`
          },
          {
            label:"扫雷",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"/><path d="M12 8v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="14" r="2" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"记忆翻牌",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="8" width="14" height="10" rx="1.5" stroke="currentColor" stroke-width="1.8"/><path d="M12 10 L13.2 11.5 L15 12 L13.2 13.5 L12 15 L10.8 13.5 L9 12 L10.8 11.5 Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 6 L12 4 L16 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
          },
          {
            label:"五子棋",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="1" stroke="currentColor" stroke-width="2"/><line x1="3" y1="8" x2="21" y2="8" stroke="currentColor" stroke-width="1.5"/><line x1="3" y1="13" x2="21" y2="13" stroke="currentColor" stroke-width="1.5"/><line x1="8" y1="3" x2="8" y2="21" stroke="currentColor" stroke-width="1.5"/><line x1="13" y1="3" x2="13" y2="21" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="2" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"连连看",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="6" width="5" height="5" rx="1" stroke="currentColor" stroke-width="2"/><rect x="15" y="6" width="5" height="5" rx="1" stroke="currentColor" stroke-width="2"/><path d="M9 8.5h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"消消乐",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="7" cy="8" r="2.5" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="8" r="2.5" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="8" r="2.5" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="14" r="2.5" stroke="currentColor" stroke-width="2"/><circle cx="14" cy="14" r="2.5" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"拍卖会",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2 21h20M12 3v14M8 7l4-4 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          }
        ];
        items.forEach(it=>{
          const itemDom = document.createElement("div");
          itemDom.style.display = "flex";
          itemDom.style.flexDirection = "column";
          itemDom.style.alignItems = "center";
          itemDom.style.gap = "8px";
          itemDom.style.cursor = "pointer";
          itemDom.innerHTML = `
            <div style="width:64px;height:64px;background:#f5f5f5;border-radius:16px;display:flex;align-items:center;justify-content:center">${it.iconSvg}</div>
            <span style="font-size:12px;text-align:center;line-height:1.3;color:currentColor">${it.label}</span>
          `;
          itemDom.onclick = ()=> Toast.show(`${it.label} 功能开发中`);
          grid.appendChild(itemDom);
        })
        contentBox.appendChild(grid);
      }else if(activeTab === 3){
        // ========== Tab3：TA的提问 ==========
        const grid = document.createElement("div");
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(4, 1fr)";
        grid.style.gap = "20px 12px";
        grid.style.padding = "8px 4px";
        const items = [
          {
            label:"询问",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9 9 C9 7.5 10.5 6.5 12 6.5 C13.5 6.5 15 7.5 15 9 C15 10.5 13.5 11.5 12 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.5" r="0.9" fill="currentColor"/></svg>`
          },
          {
            label:"小问题",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`
          },
          {
            label:"好奇",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M9 12h6M12 9v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"吐槽",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"邀请",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3.5" y="8.5" width="17" height="7" rx="3.5" stroke="currentColor" stroke-width="1.8"/><path d="M7 12 L9 12 M8 11 L8 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15" cy="11" r="0.9" fill="currentColor"/><circle cx="17" cy="13" r="0.9" fill="currentColor"/></svg>`
          },
          {
            label:"贴贴",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"查岗",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 8v4l2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"跨桌面查岗",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="6" width="9" height="7" rx="1.2" stroke="currentColor"       }else if(activeTab === 1){
        // ========== Tab1：工具 ==========
        const grid = document.createElement("div");
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(4, 1fr)";
        grid.style.gap = "20px 12px";
        grid.style.padding = "8px 4px";
        const items = [
          {
            label:"帮我决定",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9 9 C9 7.5 10.5 6.5 12 6.5 C13.5 6.5 15 7.5 15 9 C15 10.5 13.5 11.5 12 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.5" r="0.9" fill="currentColor"/></svg>`
          },
          {
            label:"多人决定",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="7" cy="8" r="3" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="8" r="3" stroke="currentColor" stroke-width="2"/><path d="M4 17C4 14.5 6.5 13 9 13C11.5 13 14 14.5 14 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M11 17C11 14.5 13.5 13 16 13C18.5 13 21 14.5 21 17" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"问问TA",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 16v.01M12 13c0-2 1.5-3 3-3 1.5 0 3 1 3 3 0 1.5-1 2.5-2 3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"搜索记录",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="10.2" cy="10.2" r="6.2" stroke="currentColor" stroke-width="1.8"/><path d="M15.8 15.8 L19 19" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`
          },
          {
            label:"占卜",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="3" width="14" height="18" rx="2" stroke="currentColor" stroke-width="1.8"/><path d="M12 8.5 L13.3 10.6 L15.5 12 L13.3 13.4 L12 15.5 L10.7 13.4 L8.5 12 L10.7 10.6 Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>`
          },
          {
            label:"行迹",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="9" r="2" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"共鸣",
            iconSvg: `<svg width="32" height="32" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="2 12 7 12 10 6 14 18 17 12 22 12"></polyline></svg>`
          },
          {
            label:"朝夕之居",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" stroke="currentColor" stroke-width="2"/><polyline points="9 22 9 12 15 12 15 22" stroke="currentColor" stroke-width="2"/></svg>`
          }
        ];
        items.forEach(it=>{
          const itemDom = document.createElement("div");
          itemDom.style.display = "flex";
          itemDom.style.flexDirection = "column";
          itemDom.style.alignItems = "center";
          itemDom.style.gap = "8px";
          itemDom.style.cursor = "pointer";
          itemDom.innerHTML = `
            <div style="width:64px;height:64px;background:#f5f5f5;border-radius:16px;display:flex;align-items:center;justify-content:center">${it.iconSvg}</div>
            <span style="font-size:12px;text-align:center;line-height:1.3;color:currentColor">${it.label}</span>
          `;
          itemDom.onclick = ()=> Toast.show(`${it.label} 功能开发中`);
          grid.appendChild(itemDom);
        })
        contentBox.appendChild(grid);
      }else if(activeTab === 2){
        // ========== Tab2：小游戏 ==========
        const grid = document.createElement("div");
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(4, 1fr)";
        grid.style.gap = "20px 12px";
        grid.style.padding = "8px 4px";
        const items = [
          {
            label:"猜拳",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M7 10V14M12 9V15M17 10V14M19 13V16C19 18.5 17 21 14 21C11 21 9 18.5 9 16V10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"Pong",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="5" width="6" height="14" rx="1" stroke="currentColor" stroke-width="2"/><rect x="15" y="5" width="6" height="14" rx="1" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`
          },
          {
            label:"贪吃蛇",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 8h4v4h4v4h4v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="18" cy="6" r="2" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"打砖块",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="6" height="4" stroke="currentColor" stroke-width="2"/><rect x="11" y="3" width="6" height="4" stroke="currentColor" stroke-width="2"/><rect x="19" y="3" width="2" height="4" stroke="currentColor" stroke-width="2"/><path d="M8 19h8" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="14" r="1.5" fill="currentColor"/></svg>`
          },
          {
            label:"钓鱼",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 7C16 9 14 9 12 7C10 5 7 5 5 7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 7v10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M8 17c1 1 3 1 4 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"四子棋",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="9" cy="9" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="15" cy="9" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="15" r="3" stroke="currentColor" stroke-width="1.8"/><circle cx="15" cy="15" r="3" stroke="currentColor" stroke-width="1.8"/></svg>`
          },
          {
            label:"扫雷",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" stroke-width="2"/><path d="M12 8v4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="14" r="2" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"记忆翻牌",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="8" width="14" height="10" rx="1.5" stroke="currentColor" stroke-width="1.8"/><path d="M12 10 L13.2 11.5 L15 12 L13.2 13.5 L12 15 L10.8 13.5 L9 12 L10.8 11.5 Z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M8 6 L12 4 L16 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`
          },
          {
            label:"五子棋",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="3" width="18" height="18" rx="1" stroke="currentColor" stroke-width="2"/><line x1="3" y1="8" x2="21" y2="8" stroke="currentColor" stroke-width="1.5"/><line x1="3" y1="13" x2="21" y2="13" stroke="currentColor" stroke-width="1.5"/><line x1="8" y1="3" x2="8" y2="21" stroke="currentColor" stroke-width="1.5"/><line x1="13" y1="3" x2="13" y2="21" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="2" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"连连看",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="6" width="5" height="5" rx="1" stroke="currentColor" stroke-width="2"/><rect x="15" y="6" width="5" height="5" rx="1" stroke="currentColor" stroke-width="2"/><path d="M9 8.5h6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"消消乐",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="7" cy="8" r="2.5" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="8" r="2.5" stroke="currentColor" stroke-width="2"/><circle cx="17" cy="8" r="2.5" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="14" r="2.5" stroke="currentColor" stroke-width="2"/><circle cx="14" cy="14" r="2.5" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"拍卖会",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2 21h20M12 3v14M8 7l4-4 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          }
        ];
        items.forEach(it=>{
          const itemDom = document.createElement("div");
          itemDom.style.display = "flex";
          itemDom.style.flexDirection = "column";
          itemDom.style.alignItems = "center";
          itemDom.style.gap = "8px";
          itemDom.style.cursor = "pointer";
          itemDom.innerHTML = `
            <div style="width:64px;height:64px;background:#f5f5f5;border-radius:16px;display:flex;align-items:center;justify-content:center">${it.iconSvg}</div>
            <span style="font-size:12px;text-align:center;line-height:1.3;color:currentColor">${it.label}</span>
          `;
          itemDom.onclick = ()=> Toast.show(`${it.label} 功能开发中`);
          grid.appendChild(itemDom);
        })
        contentBox.appendChild(grid);
      }else if(activeTab === 3){
        // ========== Tab3：TA的提问 ==========
        const grid = document.createElement("div");
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(4, 1fr)";
        grid.style.gap = "20px 12px";
        grid.style.padding = "8px 4px";
        const items = [
          {
            label:"询问",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M9 9 C9 7.5 10.5 6.5 12 6.5 C13.5 6.5 15 7.5 15 9 C15 10.5 13.5 11.5 12 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="12" cy="16.5" r="0.9" fill="currentColor"/></svg>`
          },
          {
            label:"小问题",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>`
          },
          {
            label:"好奇",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M9 12h6M12 9v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"吐槽",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"邀请",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3.5" y="8.5" width="17" height="7" rx="3.5" stroke="currentColor" stroke-width="1.8"/><path d="M7 12 L9 12 M8 11 L8 13" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15" cy="11" r="0.9" fill="currentColor"/><circle cx="17" cy="13" r="0.9" fill="currentColor"/></svg>`
          },
          {
            label:"贴贴",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" stroke="currentColor" stroke-width="2"/></svg>`
          },
          {
            label:"查岗",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2"/><path d="M12 8v4l2 2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`
          },
          {
            label:"跨桌面查岗",
            iconSvg: `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="6" width="9" height="7" rx="1.2" stroke="currentColor" stroke-width="1.8"/><rect x="8" y="11" width="9" height="7" rx="1.2" stroke="currentColor" stroke-width="1.8"/></svg>`
          }
        ];
        items.forEach(it=>{
          const itemDom = document.createElement("div");
          itemDom.style.display = "flex";
          itemDom.style.flexDirection = "column";
          itemDom.style.alignItems = "center";
          itemDom.style.gap = "8px";
          itemDom.style.cursor = "pointer";
          itemDom.innerHTML = `
            <div style="width:64px;height:64px;background:#f5f5f5;border-radius:16px;display:flex;align-items:center;justify-content:center">${it.iconSvg}</div>
            <span style="font-size:12px;text-align:center;line-height:1.3;color:currentColor">${it.label}</span>
          `;
          itemDom.onclick = ()=> Toast.show(`${it.label} 功能开发中`);
          grid.appendChild(itemDom);
        })
        contentBox.appendChild(grid);
      }
"/><rect x="8" y="11" width="9" height="7" rx="1.2" stroke="currentColor" stroke-width="1.8"/></svg>`
          }
        ];
        items.forEach(it=>{
          const itemDom = document.createElement("div");
          itemDom.style.display = "flex";
          itemDom.style.flexDirection = "column";
          itemDom.style.alignItems = "center";
          itemDom.style.gap = "8px";
          itemDom.style.cursor = "pointer";
          itemDom.innerHTML = `
            <div style="width:64px;height:64px;background:#f5f5f5;border-radius:16px;display:flex;align-items:center;justify-content:center">${it.iconSvg}</div>
            <span style="font-size:12px;text-align:center;line-height:1.3;color:currentColor">${it.label}</span>
          `;
          itemDom.onclick = ()=> Toast.show(`${it.label} 功能开发中`);
          grid.appendChild(itemDom);
        })
        contentBox.appendChild(grid);
      }

      panel.appendChild(tabWrap);
      panel.appendChild(contentBox);
      this.rootDom.appendChild(panel);
      this.rootDom.onclick = (e)=>{
        if(e.target === this.rootDom) this.close();
      }
    };
    renderAll();
    this.parentContainer.appendChild(this.rootDom);
  },

  close() {
    if(this.rootDom) this.rootDom.remove();
    if(typeof this.callbackClose === "function") this.callbackClose();
  }
};
