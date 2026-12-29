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
      }else{
        // ========== Tab1 / Tab2 / Tab3：工具、小游戏、TA的提问 占位 ==========
        contentBox.innerHTML = `<div style="text-align:center;color:#888;padding:30px 0">功能待开发</div>`;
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
