'use strict';
(() => {
  const block=document.getElementById('academy-posters');
  if(!block)return;
  const viewport=block.querySelector('.mb-posters-viewport');
  const cards=[...block.querySelectorAll('.mb-posters-strip li')];
  const actions=block.querySelector('.mb-posters-actions');
  const toggle=block.querySelector('[data-poster-toggle]');
  const back=block.querySelector('[data-poster-back]');
  const next=block.querySelector('[data-poster-next]');
  const live=block.querySelector('[data-poster-status]');
  if(cards.length<2||!viewport||!actions||!toggle||!back||!next||!live||typeof viewport.scrollBy!=='function')return;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const rtl=getComputedStyle(viewport).direction==='rtl';
  const number=new Intl.NumberFormat('fa-IR');
  let intent=!reduced.matches, inView=false, hovered=false, current=0, timer=0, pendingUntil=0, pointerFocus=false;
  const leading=rect=>rtl?rect.right:rect.left;
  function geometry(){
    const view=viewport.getBoundingClientRect();
    const [first,second]=cards.slice(0,2).map(c=>c.getBoundingClientRect());
    const stride=Math.abs(leading(first)-leading(second));
    const maxPixels=viewport.scrollWidth-viewport.clientWidth;
    const max=Math.min(cards.length-1,Math.ceil(Math.max(0,maxPixels-.5)/Math.max(1,stride)));
    return {view,max};
  }
  function nearby(){
    const {view,max}=geometry();
    const edge=leading(view);
    let at=0,best=Infinity;
    for(let i=0;i<=max;i++){
      const delta=Math.abs(leading(cards[i].getBoundingClientRect())-edge);
      if(delta<best){best=delta;at=i}
    }
    return at;
  }
  function allowed(){
    return intent&&inView&&!hovered&&!document.hidden&&geometry().max>0;
  }
  function timerUpdate(){
    toggle.textContent=intent?'توقف چرخش':'شروع چرخش';
    const hasOverflow=geometry().max>0;
    back.disabled=next.disabled=toggle.disabled=!hasOverflow;
    clearTimeout(timer);
    timer=allowed()?setTimeout(()=>{
      if(allowed())step(1,false);
      else timerUpdate();
    },7200):0;
  }
  function move(pos,announce){
    const {view,max}=geometry();
    if(!max){timerUpdate();return}
    const limit=max+1;
    current=(pos%limit+limit)%limit;
    const delta=leading(cards[current].getBoundingClientRect())-leading(view);
    if(Math.abs(delta)>1){
      pendingUntil=Date.now()+(reduced.matches?0:500);
      viewport.scrollBy({left:delta,behavior:reduced.matches?'auto':'smooth'});
    }
    if(announce){
      const label=cards[current].querySelector('strong')?.textContent||'';
      live.textContent='موقعیت '+number.format(current+1)+' از '+number.format(limit)+(label?'؛ '+label:'');
    }
    timerUpdate();
  }
  function step(direction,announce){
    if(Date.now()>pendingUntil)current=nearby();
    move(current+direction,announce);
  }
  function stop(){
    intent=false;
    timerUpdate();
  }
  function changePage(direction){
    stop();
    step(direction,true);
  }
  toggle.addEventListener('pointerdown',()=>{pointerFocus=true});
  toggle.addEventListener('pointercancel',()=>{pointerFocus=false});
  toggle.addEventListener('blur',()=>{pointerFocus=false});
  toggle.addEventListener('click',()=>{pointerFocus=false;intent=!intent;timerUpdate()});
  back.addEventListener('click',()=>changePage(-1));
  next.addEventListener('click',()=>changePage(1));
  block.addEventListener('focusin',event=>{if(event.target!==toggle||!pointerFocus)stop()});
  block.addEventListener('mouseenter',()=>{hovered=true;timerUpdate()});
  block.addEventListener('mouseleave',()=>{hovered=false;timerUpdate()});
  viewport.addEventListener('pointerdown',stop);
  viewport.addEventListener('wheel',stop,{passive:true});
  viewport.addEventListener('scroll',()=>{if(Date.now()>pendingUntil)current=nearby()},{passive:true});
  viewport.addEventListener('keydown',event=>{
    if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const direction=event.key==='ArrowLeft'?rtl?1:-1:event.key==='ArrowRight'?rtl?-1:1:0;
    if(direction){event.preventDefault();changePage(direction)}
    if(event.key==='Home'||event.key==='End'){event.preventDefault();stop();move(event.key==='Home'?0:geometry().max,true)}
  });
  const visibility=()=>timerUpdate();
  document.addEventListener('visibilitychange',visibility);
  const preferenceChanged=event=>{if(event.matches)stop();else timerUpdate()};
  if(typeof reduced.addEventListener==='function')reduced.addEventListener('change',preferenceChanged);
  else if(typeof reduced.addListener==='function')reduced.addListener(preferenceChanged);
  if('IntersectionObserver' in window){
    new IntersectionObserver(entries=>{
      inView=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.45);timerUpdate();
    },{threshold:[0,.45]}).observe(block);
  }
  if('ResizeObserver' in window){
    new ResizeObserver(()=>{current=nearby();timerUpdate()}).observe(viewport);
  }else window.addEventListener('resize',()=>{current=nearby();timerUpdate()});
  actions.hidden=false;
  timerUpdate();
})();
