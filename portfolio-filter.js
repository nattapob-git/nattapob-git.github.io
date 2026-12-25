(()=>{
  const work=document.getElementById("work"),grid=work?.querySelector(".grid"),heading=work?.querySelector("h2");
  if(!grid||!heading||!window.HTMLDialogElement)return;
  const make=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e};
  const button=(cls,txt)=>{const e=make("button",cls,txt);e.type="button";return e};
  const normalize=v=>String(v||"").normalize("NFKC").toLocaleLowerCase();
  const wrapper=make("div","portfolio-filter-heading"),trigger=button("portfolio-filter-trigger");
  trigger.setAttribute("aria-haspopup","dialog");trigger.setAttribute("aria-controls","portfolio-filter-panel");
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 24 24");svg.setAttribute("aria-hidden","true");
  const path=document.createElementNS(svg.namespaceURI,"path");path.setAttribute("d","M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6M10 15v6");path.setAttribute("stroke","currentColor");path.setAttribute("stroke-width","1.5");path.setAttribute("fill","none");svg.append(path);
  const triggerText=make("span","","Filter Projects");trigger.append(triggerText,svg);heading.before(wrapper);wrapper.append(heading,trigger);
  const empty=make("p","portfolio-filter-empty","No projects match these filters.");empty.hidden=true;empty.setAttribute("role","status");grid.after(empty);
  const panel=make("dialog","portfolio-filter-panel");panel.id="portfolio-filter-panel";panel.setAttribute("aria-labelledby","pf-title");
  const top=make("div","pf-panel-top"),title=make("h2","","Filter Projects"),close=button("pf-close","×");title.id="pf-title";close.setAttribute("aria-label","Close filters");top.append(title,close);
  const label=make("label","pf-label","Search projects");label.htmlFor="pf-search";
  const search=make("input","pf-search");search.type="search";search.id="pf-search";search.placeholder="Name, location, keyword";
  const group=(legend)=>{const field=make("fieldset","pf-group"),name=make("legend","",legend),options=make("div","pf-options");field.append(name,options);return {field,options}};
  const types=group("Project type"),years=group("Year"),footer=make("div","pf-footer"),count=make("span","pf-count"),clear=button("pf-clear","Clear all");count.setAttribute("role","status");count.setAttribute("aria-live","polite");footer.append(count,clear);
  panel.append(top,label,search,types.field,years.field,footer);document.body.append(panel);
  const selectedTypes=new Set(),selectedYears=new Set();let entries=[];
  const readCards=()=>Array.from(grid.querySelectorAll(":scope > article.project")).map(card=>{
    const cat=card.querySelector(".meta span")?.textContent||"";
    const year=cat.match(/\b(?:19|20)\d{2}\b/)?.[0]||"";
    const type=cat.replace(/^\s*\d+\s*\/\s*/,"").replace(/\s*[·–—-]?\s*(?:19|20)\d{2}\s*$/,"").trim();
    const keywords=normalize([card.querySelector("h3")?.textContent,card.querySelector(".meta")?.textContent,card.querySelector("p")?.textContent].join(" "));
    return {card,type,year,keywords};
  });
  function apply(){
    const terms=normalize(search.value).trim().split(/\s+/).filter(Boolean);let shown=0;
    for(const item of entries){
      const match=(!selectedTypes.size||selectedTypes.has(item.type))&&(!selectedYears.size||selectedYears.has(item.year))&&terms.every(t=>item.keywords.includes(t));
      item.card.hidden=!match;if(match)shown++;
    }
    count.textContent=shown+" of "+entries.length+" projects";empty.hidden=shown!==0;
    const active=selectedTypes.size+selectedYears.size+(terms.length?1:0);triggerText.textContent="Filter Projects"+(active?" ("+active+")":"");
    for(const g of [types,years])for(const b of g.options.querySelectorAll("button"))b.setAttribute("aria-pressed",String((g===types?selectedTypes:selectedYears).has(b.dataset.value)));
  }
  function populate(group,values,selection){
    const unique=[...new Set(values.filter(Boolean))];for(const v of selection)if(!unique.includes(v))selection.delete(v);
    group.options.replaceChildren(...unique.map(v=>{const b=button("pf-tag",v);b.dataset.value=v;b.setAttribute("aria-pressed",String(selection.has(v)));b.onclick=()=>{selection.has(v)?selection.delete(v):selection.add(v);apply()};return b}));
    group.field.hidden=!unique.length;
  }
  function refresh(){
    entries=readCards();populate(types,entries.map(e=>e.type),selectedTypes);populate(years,entries.map(e=>e.year).sort().reverse(),selectedYears);apply();
  }
  trigger.addEventListener("click",()=>{if(!panel.open){panel.showModal();trigger.setAttribute("aria-expanded","true");search.focus()}});
  trigger.setAttribute("aria-expanded","false");
  close.addEventListener("click",()=>panel.close());panel.addEventListener("close",()=>{trigger.setAttribute("aria-expanded","false");trigger.focus({preventScroll:true})});
  panel.addEventListener("click",event=>{if(event.target!==panel)return;const r=panel.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)panel.close()});
  search.addEventListener("input",apply);clear.addEventListener("click",()=>{search.value="";selectedTypes.clear();selectedYears.clear();apply();search.focus()});
  new MutationObserver(refresh).observe(grid,{childList:true});refresh();
})();
