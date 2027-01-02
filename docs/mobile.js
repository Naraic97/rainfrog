// Five destinations; the less frequently used pages remain in More or the journal's tabs.
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const nav = document.createElement('nav'); nav.id = 'mnav'; nav.setAttribute('aria-label','Main navigation');
  const more = document.createElement('div'); more.id = 'moreNav'; more.hidden = true; more.setAttribute('aria-label','More destinations');
  const toast = document.createElement('div'); toast.id = 'mtoast'; toast.setAttribute('role','status');
  const icons = {
    now:'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
    Mind:'M10 5a3 3 0 0 0-5 2 4 4 0 0 0-1 7 3 3 0 0 0 6 3m4-12a3 3 0 0 1 5 2 4 4 0 0 1 1 7 3 3 0 0 1-6 3M12 4v16m-5-8 3 1m7-1-3 1',
    Island:'M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2V5Zm6-2v16M15 5v16',
    Diary:'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 3H20v18H6.5A2.5 2.5 0 0 1 4 18.5v-13A2.5 2.5 0 0 1 6.5 3ZM8 7h8m-8 4h6',
    more:'M5 12h.01M12 12h.01M19 12h.01',
    Journey:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-3 7 8-3-3 8-8 3 3-8Z',
    Radio:'M3 9h18v12H3zM5 9 19 3M7.5 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5ZM14 14h4m-4 4h4',
    Made:'M3 4h18v16H3zM3 16l5-5 4 4 3-3 6 6M15 8h.01',
    Letters:'M3 5h18v14H3zM3 5l9 8 9-8',
    Gifts:'M3 8h18v4H3zm2 4v9h14v-9M12 8v13M12 8C4 8 5 1 9 4l3 4Zm0 0c8 0 7-7 3-4l-3 4Z',
    cafe:'M4 8h13v6a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V8Zm13 1h2a3 3 0 0 1 0 6h-2M7 3v2m5-3v3'
  };
  const primary = [['now','Now'],['Mind','Mind'],['Island','Island'],['Diary','Diary'],['more','More']];
  const secondary = [['Journey','Journey'],['Radio','Radio'],['Made','Made'],['Letters','Letters'],['Gifts','Gifts'],['cafe','Café']];
  const btn = {}, extra = {}; let toastT = 0;
  const say = text => { toast.textContent=text;toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),2200); };
  const journalOpen = () => !!$('journal')?.classList.contains('open');
  const tabButton = label => [...document.querySelectorAll('#tabs button')].find(b=>b.textContent.trim()===label);
  const activeTab = () => document.querySelector('#tabs button.on')?.textContent.trim();
  const closeJournal = () => { if(journalOpen())$('open')?.click(); };
  function menu(open,focus=false) {
    more.hidden=!open;btn.more.setAttribute('aria-expanded',String(open));
    if(focus)btn.more.focus({preventScroll:true});
  }
  function sync() {
    const k=root.classList.contains('m-cafe')?'cafe':journalOpen()?activeTab():'now';
    const navKey=k==='Quill'?'Mind':primary.some(([id])=>id===k)?k:'more';
    for(const [key] of primary) {
      const on=key===navKey;btn[key].classList.toggle('on',on);
      if(on)btn[key].setAttribute('aria-current','page');else btn[key].removeAttribute('aria-current');
    }
    for(const [key] of secondary)extra[key].classList.toggle('on',key===k);
    const radio=!!$('radiobox')?.classList.contains('on'),cafe=!!$('cafe')?.classList.contains('on');
    extra.Radio.classList.toggle('live',radio);extra.cafe.classList.toggle('live',cafe);
    btn.more.classList.toggle('live',radio||cafe);
  }
  function go(key) {
    if(key==='more'){menu(more.hidden);return}
    menu(false);
    const k=key==='Mind'&&root.dataset.rfPerson==='quill'?'Quill':key;
    const cur=root.classList.contains('m-cafe')?'cafe':journalOpen()?activeTab():'now';
    root.classList.remove('m-cafe');
    if(k==='now'||cur===k)closeJournal();
    else if(k==='cafe'){
      closeJournal();if($('cafe')?.classList.contains('on'))root.classList.add('m-cafe');
      else say('He is not at the cafe right now.');
    }else{
      if(!journalOpen())$('open')?.click();
      tabButton(k)?.click();
    }
    sync();
  }
  function make(k,label){
    const b=document.createElement('button');b.type='button';
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',icons[k]);if(k==='more')path.setAttribute('stroke-width','3');svg.append(path);
    const text=document.createElement('span');text.textContent=label;
    b.append(svg,text);b.addEventListener('click',()=>go(k));return b;
  }
  for(const [key,label] of primary){btn[key]=make(key,label);nav.append(btn[key])}
  for(const [key,label] of secondary){extra[key]=make(key,label);more.append(extra[key])}
  btn.more.setAttribute('aria-controls','moreNav');btn.more.setAttribute('aria-expanded','false');
  document.body.append(nav,more,toast);
  document.addEventListener('pointerdown',e=>{if(!more.hidden&&!more.contains(e.target)&&!btn.more.contains(e.target))menu(false)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!more.hidden)menu(false,true)});
  const onChange=()=>{if(root.classList.contains('m-cafe')&&!$('cafe')?.classList.contains('on'))root.classList.remove('m-cafe');sync()};
  for(const id of ['radiobox','cafe','journal'])if($(id))new MutationObserver(onChange).observe($(id),{attributes:true,attributeFilter:['class']});
  if($('tabs'))new MutationObserver(sync).observe($('tabs'),{attributes:true,subtree:true,attributeFilter:['class']});
  new MutationObserver(()=>{if(document.body.classList.contains('island-only'))menu(false)}).observe(document.body,{attributes:true,attributeFilter:['class']});
  sync();
})();
