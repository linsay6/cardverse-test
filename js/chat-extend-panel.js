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
      panel.style.background = "var(--color-bg)";
      panel.style.color = "var(--color-text)";
      panel.style.borderRadius = "16px 16px 0 0";
      panel.style.padding = "16px";

      const tabWrap = document.createElement("div");
      tabWrap.style.display = "flex";
      tabWrap.style.gap = "4px";
      tabWrap.style.borderBottom = "1px solid var(--color-border)";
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
        tabEl.style.color = "var(--color-text)";
        if(ti === activeTab) {
          tabEl.style.fontWeight = "bold";
          tabEl.style.borderBottom = "2px solid var(--color-main)";
        }
        tabEl.onclick = ()=>{
          activeTab = ti;
          renderAll();
        }
        tabWrap.appendChild(tabEl);
      })

      const contentBox = document.createElement("div");
      if(activeTab === 0){
        // ========== Tab0：互动 ==========
        const grid = document.createElement("div");
        grid.style.display = "grid";
        grid.style.gridTemplateColumns = "repeat(4, 1fr)";
        grid.style.gap = "20px 12px";
        grid.style.padding = "8px 4px";
        const items = [
          {
            label:"通话",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1‑2.18 2 19.79 19.79 0 0 1‑8.63‑3.07 19.5 19.5 0 0 1‑6‑6 19.79 19.79 0 0 1‑3.07‑8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1‑.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27‑1.27a2 2 0 0 1 2.11‑.45c.907.339 1.85.574 2.81.7A2 2 0 0 1 22 16.92z"/></svg>`
          },
          {
            label:"拍一拍",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0‑5 0v11.26"/><path d="M9 12.5 4 14l7 7 8‑3.5‑4‑2.5"/><path d="M7.64 21.53a8 8 0 0 0 11.31‑.55"/></svg>`
          },
          {
            label:"红包",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 12v7"/><path d="M3 8a4 4 0 0 0 4‑4h10a4 4 0 0 0 4 4"/></svg>`
          },
          {
            label:"邀请TA",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v‑2a4 4 0 0 0‑4‑4H6a4 4 0 0 0‑4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="22" y1="11" x2="16" y2="11"/></svg>`
          },
          {
            label:"心意集市",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2‑2V6l‑3‑4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1‑8 0"/></svg>`
          },
          {
            label:"心意柜",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="2" y1="9" x2="22" y2="9"/><line x1="12" y1="4" x2="12" y2="20"/></svg>`
          },
          {
            label:"头像和昵称互动",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v‑2a4 4 0 0 0‑4‑4H8a4 4 0 0 0‑4 4v2"/><circle cx="12" cy="7" r="4"/><line x1="8" y1="13" x2="16" y2="13"/></svg>`
          },
          {
            label:"漂流瓶",
            iconSvg: `<svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2h6l1 4‑2 2v12H10V8L8 6z"/><path d="M12 2v4"/></svg>`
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
            <div style="width:64px;height:64px;border-radius:16px;display:flex;align-items:center;justify-content:center">${it.iconSvg}</div>
            <span style="font-size:12px;text-align:center;line-height:1.3">${it.label}</span>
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
        contentBox.innerHTML = `<div style="text-align:center;color:var(--color-text-2);padding:30px 0">功能待开发</div>`;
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
