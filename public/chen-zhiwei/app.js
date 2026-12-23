(() => {
"use strict";
const get=id=>document.getElementById(id);
const main=get("experience"), shelf=get("rack-panel"), opening=get("opening"), info=get("film-info"), hit=get("film-hit"), gallery=get("gallery"), caption=get("gallery-caption"), viewer=get("viewer"), stageBox=get("stage");
const footer=main.querySelector(".foot");
const films=[
 ["光伏清洗机器人","PV CLEANING ROBOT","产品动画","02:09","3840 × 2160","与中信博确认新品展示需求，独立完成分镜设计、三维动画制作和后期剪辑。"],
 ["英发家用储能设备","HOME ENERGY STORAGE","产品动画","02:25","2560 × 1440","为英发集团海外推广梳理产品卖点与展示顺序，独立完成三维镜头制作及后期剪辑。"],
 ["VI 锥体","VI CONE","产品动画","01:42","1920 × 1080","镜头靠近锥体表面，呈现螺纹轮廓和金属细节。"],
 ["瑞明门窗","RUIMING WINDOWS","品牌宣传片","01:35","1920 × 1080","为浙江瑞明编排产品镜头，整合分镜并调整剪辑点，统一全片节奏与转场。"],
 ["建筑综合体","ARCHITECTURAL COMPLEX","建筑表现","02:00","2560 × 1440","由街道望向玻璃塔楼，镜头呈现建筑体块与城市尺度。"]
];
// Use only the embed URL supplied by the official sharing panel for this work.
// A work without an embeddable player opens its original password-bearing page.
const filmPlayers=[
  {shareUrl:"https://www.xinpianchang.com/a13890944?from=private_pwd&pwd=gg61",embedUrl:"https://player.xinpianchang.com/?aid=13890944&mid=dkzZQKWVVkrQvNVe"},
  {shareUrl:"https://www.xinpianchang.com/a13890948?from=private_pwd&pwd=mgbx",embedUrl:"https://player.xinpianchang.com/?aid=13890948&mid=Mk6B4x0pp1L49LAP"},
  {shareUrl:"https://www.xinpianchang.com/a13890953?from=private_pwd&pwd=409i",embedUrl:"https://player.xinpianchang.com/?aid=13890953&mid=NK0mw6nbbWDwW1na"},
  {shareUrl:"https://www.xinpianchang.com/a13890956?from=private_pwd&pwd=fmy7",embedUrl:"https://player.xinpianchang.com/?aid=13890956&mid=bKG8QdRPPpPwRJMy"},
  {shareUrl:"https://www.xinpianchang.com/a13890957?from=private_pwd&pwd=un18",embedUrl:"https://player.xinpianchang.com/?aid=13890957&mid=DaLZwPL11BMwnrjY"}
];
const stills=window.PortfolioStills.map(still=>still.title);
const pad=n=>String(n).padStart(2,"0");
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const ramp=(x,a,b)=>smooth((x-a)/(b-a));
const reduce=matchMedia("(prefers-reduced-motion: reduce)");
const touchDevice=matchMedia("(pointer: coarse)");
const filmRack=i=>1+2*i;
const photoRack=1+2*films.length, firstStill=photoRack+1, lastStep=photoRack+stills.length;
const filmIndex=step=>Math.min(films.length-1,Math.max(0,Math.floor((step-1)/2)));
function view(step){
  if(step===0)return "hero";
  if(step>=firstStill)return "gallery";
  return step===photoRack||step%2===1?"rack":"film";
}
const scene={home:1,p:0,fan:0,pos:0,index:0,selection:0,collectionProgress:0,collection:"film",phase:"rack",rackText:0};

let current=0,destination=0,journey=null,raf=0,stage=null,hero=null,stageRequested=false;
// The record has its own physical clock. Wheel packets only select a destination.
const filmMotion={value:0,direction:0,turnTime:0};
const fanMotion={value:0,direction:0,turnTime:0};
let homeTravel=1,rackSelection=0,photoSelection=0;
let collectionTravel=0;
const collectionTravelMs=1150;
const filmPullMs=2000,filmReturnMs=2000,fanMs=2090;
let activeVideo=-1,bufferedVideo=-1,previousFocus=null,nativeViewer=false,lastHero=-1,filmKey="",photoKey=-1;
let lastFrame=0,clock=0,lastPaint=-1000,uiDirty=true;
let detailFocusOrigin=null,pendingDetailFocus=null,pendingReturnFocus=null,focusing=false;
const posters=films.map(()=>{const img=new Image();img.decoding="async";return img});
const videos=films.map(()=>{const v=document.createElement("video");v.muted=true;v.loop=true;v.playsInline=true;v.preload="none";v.addEventListener("loadeddata",refresh);return v});
function loadPoster(i){
  const poster=posters[i];
  if(poster&&!poster.hasAttribute("src"))poster.src="media/v"+(i+1)+".jpg";
  return poster;
}
function prepareSection(to){
  if(to>=photoRack)stage?.prepareGallery();
  else if(to>0&&(view(to)==="film"||window.ArchiveStage===window.PosterStage))loadPoster(filmIndex(to));
}
function selectVideo(i){
  if(activeVideo===i)return;
  if(activeVideo>=0)videos[activeVideo].pause();
  activeVideo=i;
  if(i<0)return;
  if(bufferedVideo!==i){
    if(bufferedVideo>=0){
      const previous=videos[bufferedVideo];
      previous.removeAttribute("src");previous.load();
    }
    bufferedVideo=i;
    videos[i].src="media/v"+(i+1)+".mp4";
  }
  videos[i].play().catch(()=>{});
}
function paintStage(){
  const phase=scene.home>=.999?"hero":scene.phase;
  const i=scene.index,v=videos[i];
  const needsPoster=phase==="film"||phase==="rack"&&window.ArchiveStage===window.PosterStage&&destination>0&&destination<photoRack;
  const poster=needsPoster?loadPoster(i):null;
  const media=phase==="film"&&activeVideo===i&&v.readyState>=2?v:poster;
  const renderer=window.ArchiveStage;
  const painted=renderer.render({phase,index:i,progress:scene.p,fanProgress:scene.fan,galleryPosition:scene.pos,selection:scene.selection,collectionProgress:scene.collectionProgress,time:clock,poster,media,reducedMotion:reduce.matches});
  // Never clear the preview behind an open viewer or before the first WebGL frame.
  if(renderer===stage&&painted)window.PosterStage.hide();
}
function useStage(renderer){
  window.ArchiveStage=renderer;
  stageBox.hidden=renderer===window.PosterStage;
  refresh();
}
async function bindStage(){
  if(destination===0){stageRequested=false;return}
  try{
    const {default:renderer}=await import(stageBox.dataset.module);
    if(destination===0){stageRequested=false;return}
    stage=renderer;
    stage.init(stageBox);
    if(await stage.ready && stage.loaded&&!stage.failed){
      useStage(stage);
      prepareSection(destination);
    }
  }catch(error){
    console.warn("Archive could not start",error);
    useStage(window.PosterStage);
  }
}
function requestStage(){
  if(stageRequested)return;
  stageRequested=true;
  // Let the first swipe paint before WebGL claims the main thread.
  requestAnimationFrame(()=>requestAnimationFrame(bindStage));
}
function show(el,alpha,interactive){
  el.style.visibility=alpha<.002?"hidden":"visible";el.style.opacity=String(clamp(alpha));
  el.style.pointerEvents=interactive?"auto":"none";el.inert=!interactive;
}
function focusElement(el){
  focusing=true;
  try{el.focus({preventScroll:true})}finally{focusing=false}
}
function cancelPendingFocus(){
  pendingDetailFocus=null;pendingReturnFocus=null;
}
function armDetailFocus(trigger,slot){
  if(!trigger?.isConnected)return;
  detailFocusOrigin={trigger,slot,rack:filmRack(slot)};
  pendingDetailFocus=detailFocusOrigin;pendingReturnFocus=null;
}
function armReturnFocus(slot){
  if(!detailFocusOrigin||detailFocusOrigin.slot!==slot)return;
  pendingDetailFocus=null;pendingReturnFocus=detailFocusOrigin;
}
function settleFocus(){
  if(focusing)return;
  if(viewer.open){cancelPendingFocus();return}
  if(pendingDetailFocus){
    const f=pendingDetailFocus;
    if(view(destination)!=="film"||filmIndex(destination)!==f.slot){
      pendingDetailFocus=null;detailFocusOrigin=null;return;
    }
    if(journey||current!==destination||scene.p<.998||info.inert)return;
    pendingDetailFocus=null;focusElement(get("play"));return;
  }
  if(pendingReturnFocus){
    const f=pendingReturnFocus;
    if(view(destination)!=="rack"||destination!==f.rack){
      pendingReturnFocus=null;detailFocusOrigin=null;return;
    }
    if(journey||current!==f.rack||footer.inert)return;
    pendingReturnFocus=null;detailFocusOrigin=null;
    const trigger=f.trigger;
    if(trigger?.isConnected&&!trigger.disabled)focusElement(trigger);
  }
}
function canPickFilm(){
  return !viewer.open && collectionTravel===0 && destination>0 && destination<photoRack && view(destination)==="rack"
    && (!journey || !!journey.slide && homeTravel===0 && filmMotion.value===0 && fanMotion.value===0);
}
function labels(){
  const slot=canPickFilm()?filmIndex(destination):scene.index;
  const key=scene.collection+scene.index+"/"+slot+"/"+touchDevice.matches;
  if(key!==filmKey){
    filmKey=key;const f=films[scene.index],isPhoto=scene.collection==="photo";
    shelf.setAttribute("aria-label",isPhoto?"静帧档案":"影像档案");
    ["film-title","film-en","film-type","film-length","film-size","film-note"].forEach((id,k)=>get(id).textContent=f[k]);
    info.querySelector(".film-note h3").textContent=[0,1,3].includes(scene.index)?"项目技术负责人":"画面节选";
    get("file-number").textContent="FILM  /  "+pad(scene.index+1);
    if(get("rack-title"))get("rack-title").textContent=isPhoto?"静帧作品":"影像作品";
    if(get("rack-section"))get("rack-section").textContent=isPhoto?"STILL IMAGES   /   静帧档案":"MOTION PICTURES   /   影像档案";
    get("rack-name").textContent=isPhoto?stills[0]:films[slot][0];get("rack-count").textContent=isPhoto?"01 / 06":pad(slot+1)+" / 05";
    const forward=touchDevice.matches?"上滑":"下滚",back=touchDevice.matches?"下滑":"上滚";
    get("rack-gesture").textContent=isPhoto?forward+"展开静帧 · "+back+"返回影像":
      slot===0?back+"返回简历":slot===films.length-1?forward+"进入静帧":"";
    const action=get("extract-record");
    action.textContent=isPhoto?"展开静帧":"抽出唱片";
    action.setAttribute("aria-label",isPhoto?"展开静帧作品":"抽出《"+films[slot][0]+"》");
    const watch=get("play");
    watch.href=filmPlayers[scene.index].shareUrl;
    watch.setAttribute("aria-label","在新窗口免输密码播放《"+f[0]+"》");
    hit.setAttribute("aria-label","在唱片内播放《"+f[0]+"》，需提取码");
  }
  const i=Math.round(scene.pos);if(i!==photoKey){photoKey=i;get("still-name").textContent=stills[i]}
}
function paintUI(){
  labels();
  const busy=!!journey,exit=1-scene.home;
  show(opening,scene.home,!busy&&scene.home>.99);
  opening.style.transform="translate3d(0,"+(-exit*8)+"%,0) scale("+(1+exit*.055)+")";
  if(Math.abs(lastHero-exit)>.0001){hero?.render({progress:exit,time:clock});lastHero=exit}
  const alpha=scene.phase==="film"?ramp(scene.p,.215,.315)*(1-scene.home):0;
  const canOpen=!busy&&scene.p>.998&&!viewer.open;
  // Links and return controls are usable as soon as they appear. Only the
  // embedded player needs the physical frame to have reached its final pose.
  const activeDetail=alpha>=.002&&!viewer.open&&view(destination)==="film"&&filmIndex(destination)===scene.index;
  show(info,alpha,activeDetail);info.style.translate=(10*(1-alpha))+"px 0";
  show(hit,canOpen?1:0,canOpen);show(shelf,scene.rackText*(1-scene.home),(!busy||canPickFilm())&&scene.rackText>.99);
  const paper=ramp(scene.p,.18,.68);
  const footerAlpha=(1-paper)*sectionInk(scene.collectionProgress);
  document.body.style.setProperty("--detail-paper",paper);
  footer.style.opacity=String(footerAlpha);
  footer.style.visibility=footerAlpha<.002?"hidden":"visible";
  footer.inert=footerAlpha<.9;
  show(gallery,scene.fan>.001?1:0,!busy&&scene.fan>.995);
  gallery.style.pointerEvents="none";
  show(caption,ramp(scene.fan,.72,.97),!busy&&scene.fan>.995);
  if(!viewer.open&&!document.hidden)selectVideo(scene.phase==="film"&&scene.p>.12&&scene.home<.1?scene.index:-1);
  settleFocus();
}
function wake(){
  if(!raf&&!document.hidden&&!viewer.open)raf=requestAnimationFrame(frame);
}
function frame(now){
  raf=0;
  if(document.hidden||viewer.open){lastFrame=0;return}
  const elapsed=lastFrame?Math.max(0,now-lastFrame):0;
  lastFrame=now;clock+=Math.min(elapsed,80)/1000;

  const travelling=!!journey;
  if(travelling){
    updateMotion(Math.min(elapsed,touchDevice.matches?160:55));
    if(atDestination()){
      current=destination;journey=null;
      chrome();announce();
      pullWhenSettled();
    }
    uiDirty=true;
  }
  const needsUI=uiDirty;
  if(needsUI){paintUI();uiDirty=false}
  const ambient=window.ArchiveStage===stage&&scene.home<.999&&(!reduce.matches||activeVideo>=0);
  const frameInterval=1000/(touchDevice.matches?30:48);
  const paintImmediately=needsUI&&(!journey||!touchDevice.matches);
  if(paintImmediately||(needsUI||ambient)&&now-lastPaint>=frameInterval){
    paintStage();lastPaint=now;
    if(scene.phase==="gallery"&&window.StillGallery)StillGallery.render({progress:scene.fan,position:scene.pos,time:clock});
  }
  if(travelling||ambient||uiDirty)wake();else lastFrame=0;
}
function refresh(){uiDirty=true;wake()}

let chromeKey="";
function chrome(){
  const crossing=(destination>=photoRack)!==(scene.collection==="photo");
  const step=crossing?(scene.collection==="photo"?photoRack:filmRack(scene.index)):destination;
  const key=step+"/"+destination+"/"+!!journey+"/"+touchDevice.matches+"/"+!!pendingPick;
  if(key===chromeKey)return;
  chromeKey=key;
  const mode=view(step),photos=step>=photoRack,idx=photos?Math.max(0,step-firstStill):filmIndex(step);
  main.dataset.view=mode;main.dataset.step=String(destination);main.dataset.busy=String(!!journey);
  get("counter").textContent=step===0?"CV":pad(idx+1);get("counter-total").textContent=step===0?"":photos?"/ 06":"/ 05";
  const count=step===0?0:photos?stills.length:films.length;
  get("steps").replaceChildren(...Array.from({length:count},(_,k)=>{const a=document.createElement("i");if(k===idx)a.className="on";return a}));
  const hints=touchDevice.matches
    ? {hero:"上滑进入影像",rack:photos?"上滑展开静帧":"上下滑动换片 · 停 0.7 秒自动抽片",film:"轻滑浏览 · 快滑放回唱片",gallery:step===lastStep?"下滑看上一张 · 快滑收起":"上下滑动换图 · 快滑收起"}
    : {hero:"向下滚动 · 进入影像阵列",rack:photos?"向下滚动 · 抽取静帧唱片":"滚轮换片 · 停 0.7 秒自动抽片",film:"快滚放回当前唱片",gallery:step===lastStep?"向上切换图片 · 快滚收起":"轻滚切换图片 · 快滚收起"};
  const parked=mode==="rack"&&!photos&&!pendingPick;
  get("hint").textContent=parked?(touchDevice.matches?"上下滑动换片 · 点按抽片":"滚轮换片 · 点击抽片"):hints[mode];
  main.querySelectorAll("nav [data-go]").forEach(b=>b.setAttribute("aria-current",String(Number(b.dataset.go)===(mode==="hero"?0:photos?7:1))));
  get("prev").disabled=step===0;get("next").disabled=step===lastStep;
}
function approach(value,target,travel){
  return value<target?Math.min(value+travel,target):Math.max(value-travel,target);
}
function moveSleeve(motion,target,dt,duration){
  const direction=Math.sign(target-motion.value);
  if(!direction){motion.direction=0;motion.turnTime=0;return}
  if(motion.direction&&direction!==motion.direction)motion.turnTime=90;
  motion.direction=direction;
  const turn=Math.min(dt,motion.turnTime);
  const gain=1-(motion.turnTime-turn/2)/90;
  motion.turnTime-=turn;
  motion.value=approach(motion.value,target,(dt-turn+turn*gain)/duration);
}
function targetFilm(){
  return destination===0?0:destination>=photoRack?films.length-1:filmIndex(destination);
}
// Each section keeps its own caption until its shelf passes out of focus.
function sectionInk(progress){
  return 1-ramp(progress,.13,.46)+ramp(progress,.54,.88);
}
function updateMotion(elapsed){
  const dt=reduce.matches?elapsed*22:elapsed;
  const selected=targetFilm(),mode=view(destination);
  const wantsPhotos=mode==="gallery",wantsFilm=mode==="film";
  const leaveHome=destination!==0;
  // Return the visible object before moving the camera to another physical slot.
  const clearFilm=filmMotion.value===0,clearFan=fanMotion.value===0;
  const toStillShelf=destination>=photoRack;
  if(leaveHome || clearFilm&&clearFan&&collectionTravel===0&&rackSelection===0)
    homeTravel=approach(homeTravel,leaveHome?0:1,dt/700);
  if(clearFilm&&clearFan&&homeTravel===0){
    // Retrace the same aisle before leaving the final film slot.
    if(rackSelection===films.length-1)
      collectionTravel=approach(collectionTravel,toStillShelf?1:0,dt/collectionTravelMs);
    if(collectionTravel===0 && journey.slide){
      const slide=journey.slide;
      slide.start??=performance.now();
      const t=smooth((performance.now()-slide.start)/(reduce.matches?70:320));
      rackSelection=t===1?selected:slide.from+(selected-slide.from)*t;
    }else if(collectionTravel===0)rackSelection=approach(rackSelection,selected,dt/320);
  }
  const atSlot=homeTravel===0 && rackSelection===selected;
  const openFilm=wantsFilm&&atSlot&&clearFan&&collectionTravel===0;
  moveSleeve(filmMotion,openFilm?1:0,dt,openFilm?filmPullMs:filmReturnMs);
  if(wantsPhotos && clearFan)photoSelection=destination-firstStill;
  const openFan=wantsPhotos&&atSlot&&filmMotion.value===0&&collectionTravel===1;
  moveSleeve(fanMotion,openFan?1:0,dt,fanMs);
  if(wantsPhotos&&fanMotion.value===1)
    photoSelection=approach(photoSelection,destination-firstStill,dt/530);
  syncPose();
}
function syncPose(){
  scene.home=smooth(homeTravel);
  scene.selection=rackSelection;
  scene.index=Math.round(rackSelection);
  scene.p=smooth(filmMotion.value);
  scene.fan=smooth(fanMotion.value);
  scene.pos=photoSelection;
  scene.collectionProgress=smooth(collectionTravel);
  const photos=scene.collectionProgress>=.5;
  scene.phase=filmMotion.value>0?"film":collectionTravel>0?"gallery":"rack";
  scene.collection=photos?"photo":"film";
  scene.rackText=sectionInk(scene.collectionProgress)*(photos?1-ramp(scene.fan,.02,.22):1-ramp(scene.p,0,.21));
  chrome();
}
function atDestination(){
  if(destination===0)return homeTravel===1;
  if(homeTravel!==0 || rackSelection!==targetFilm() || collectionTravel!==(destination>=photoRack?1:0))return false;
  const mode=view(destination);
  if(mode==="gallery")return fanMotion.value===1 && photoSelection===destination-firstStill;
  return fanMotion.value===0 && filmMotion.value===(mode==="film"?1:0);
}
function announce(){
  const mode=view(current);
  get("announcer").textContent=mode==="hero"?"求职简历":mode==="gallery"?stills[current-firstStill]:
    mode==="rack"?(current===photoRack?"静帧阵列":"等待抽取 "+films[filmIndex(current)][0]):films[filmIndex(current)][0];
}
function go(to,options={}){
  to=Math.min(lastStep,Math.max(0,to));
  if(viewer.open)return;
  if(to===destination)return;
  if(pendingPick&&to!==pendingPick.rack)clearPick();
  destination=to;
  if(["#extraction","#films","#stills"].includes(location.hash)){
    const hash=to>=photoRack?"#stills":to?"#films":"";
    if(hash!==location.hash)history.replaceState(history.state,"",location.pathname+location.search+hash);
  }
  if(view(to)==="film"){detailFocusOrigin=null;cancelPendingFocus()}
  journey={slide:options.slide || (options.scan?{from:rackSelection,start:null}:null)};
  prepareSection(to);
  chrome();refresh();
  if(to>0)requestStage();
}
// Buttons and keyboard follow the same collection boundaries as a single swipe.
function step(direction,trigger){
  if(viewer.open)return;
  resetWheel();cancelPendingFocus();
  const g=wheelOrigin();
  g.direction=direction;
  if(g.place==="index")selectFromRack(g,direction);
  else navigateSingle(g);
  if(trigger&&pendingPick)pendingPick.trigger=trigger;
}
function finishViewer(){
  if(nativeViewer&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  if(viewer.open)viewer.close();
}
function closeViewer(){
  if(!viewer.open)return;
  if(window.FilmViewer?.active){FilmViewer.close();return}
  finishViewer();
}
function requestNativeViewer(){
  nativeViewer=false;
  if(!document.fullscreenElement&&document.documentElement.requestFullscreen){
    document.documentElement.requestFullscreen().then(()=>{if(viewer.open)nativeViewer=true;else if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}).catch(()=>{});
  }
}
function openViewer(kind,index){
  if(journey||viewer.open)return;
  resetWheel();
  const photo=kind==="still",title=photo?stills[index]:films[index][0];
  previousFocus=document.activeElement;
  get("viewer-title").textContent=title;
  if(!photo){
    FilmViewer.open({viewer,box:get("viewer-box"),root:stageBox,info,
      player:filmPlayers[index],title,finish:finishViewer});
    selectVideo(-1);requestNativeViewer();get("close-viewer").focus({preventScroll:true});return;
  }
  const origin=gallery.querySelector('button[aria-hidden="false"]')?.getBoundingClientRect();
  const box=get("viewer-box"),el=new Image(),status=document.createElement("div");
  el.alt=title;el.decoding="async";el.dataset.still=index;
  status.className="still-status";status.setAttribute("role","status");
  function load(){
    el.hidden=true;status.textContent="正在加载原图…";
    el.src=window.PortfolioStills[index].src;
  }
  el.onload=()=>{
    if(!el.isConnected)return;
    el.hidden=false;status.remove();
  };
  el.onerror=()=>{
    if(!el.isConnected)return;
    const retry=document.createElement("button");
    retry.type="button";retry.textContent="重新加载";retry.onclick=load;
    status.replaceChildren("原图加载失败",retry);
  };
  box.replaceChildren(el,status);
  selectVideo(-1);viewer.showModal();requestNativeViewer();
  load();
  if(origin&&!reduce.matches){
    const x=origin.left+origin.width/2-innerWidth/2,y=origin.top+origin.height/2-innerHeight/2;
    get("viewer-box").animate([{transform:"translate("+x+"px,"+y+"px) scale("+Math.max(.2,origin.width/innerWidth)+")",opacity:.78},{transform:"none",opacity:1}],{duration:400,easing:"cubic-bezier(.2,.73,.23,1)"});
  }
  get("close-viewer").focus({preventScroll:true});
}
viewer.addEventListener("cancel",e=>{e.preventDefault();closeViewer()});
viewer.addEventListener("close",()=>{
  window.FilmViewer?.dispose();
  const box=get("viewer-box"),photo=box.querySelector("img[data-still]");
  box.replaceChildren();nativeViewer=false;resetWheel(true);refresh();previousFocus?.focus({preventScroll:true});
  if(photo?.naturalWidth)window.StillGallery?.photoLoaded?.(Number(photo.dataset.still),photo);
});
document.addEventListener("fullscreenchange",()=>{if(nativeViewer&&!document.fullscreenElement)closeViewer()});
get("close-viewer").onclick=closeViewer;hit.onclick=()=>openViewer("film",scene.index);
get("view-still").onclick=()=>openViewer("still",Math.round(scene.pos));
get("replay").onclick=()=>{
  const slot=filmIndex(destination);
  resetWheel();armReturnFocus(slot);go(filmRack(slot));
};
function footerStep(direction,event){
  step(direction,event.detail===0?event.currentTarget:null);
}
get("prev").onclick=e=>footerStep(-1,e);get("next").onclick=e=>footerStep(1,e);
main.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",e=>{
  const section=Number(b.dataset.go),from=view(destination);
  resetWheel();cancelPendingFocus();
  if(section===1&&from!=="film"){
    selectFilm(destination>=photoRack?films.length-1:filmIndex(destination));
    if(e.detail===0)pendingPick.trigger=b;
  }else go(section===7?photoRack:section===1?filmRack(filmIndex(destination)):0);
}));
opening.querySelectorAll("[data-project]").forEach(button=>button.addEventListener("click",e=>{
  if(viewer.open||destination!==0)return;
  const slot=Number(button.dataset.project);
  resetWheel();cancelPendingFocus();go(filmRack(slot)+1);
  if(e.detail===0)armDetailFocus(get("extract-record"),slot);
}));
// Classify one physical gesture in the view where it began. Once a gesture
// puts a sleeve away, later packets cannot acquire the newly revealed rack.
function pullRecord(){
  if(canPickFilm()){
    const slide=journey?.slide;
    resetWheel();
    go(destination+1,{slide});
  }else if(!journey&&current===photoRack&&!viewer.open){
    resetWheel();go(firstStill);
  }
}
get("extract-record").addEventListener("click",e=>{
  const keyboard=e.detail===0;
  const fromRack=view(current)==="rack";
  pullRecord();
  if(keyboard&&fromRack&&view(destination)==="film")
    armDetailFocus(e.currentTarget,filmIndex(destination));
});
main.addEventListener("click",e=>{
  if(canPickFilm()&&(e.target===main||stageBox.contains(e.target))&&
    window.ArchiveStage.hitSelectedFilm?.(e.clientX,e.clientY,filmIndex(destination)))pullRecord();
});
const wheelQuietMs=190,autoPullMs=700;
let wheelGesture=null,pendingPick=null,touch=null;
function clearPick(){
  clearTimeout(pendingPick?.timer);
  if(pendingPick){pendingPick=null;chrome()}
}
function pullWhenSettled(){
  const pick=pendingPick;
  if(!pick||touch||viewer.open||document.hidden||destination!==pick.rack)return;
  if(journey||current!==pick.rack)return;
  const remaining=pick.deadline-performance.now();
  if(remaining>0){
    clearTimeout(pick.timer);
    pick.timer=setTimeout(pullWhenSettled,Math.ceil(remaining));
    return;
  }
  clearPick();
  wheelGesture=null;
  go(pick.rack+1);
  if(pick.trigger)armDetailFocus(pick.trigger,filmIndex(pick.rack));
}
function selectFilm(slot,receivedAt=performance.now()){
  const rack=filmRack(slot);
  go(rack,{scan:true});
  clearTimeout(pendingPick?.timer);
  const deadline=receivedAt+autoPullMs;
  pendingPick={rack,deadline,timer:setTimeout(pullWhenSettled,Math.max(0,Math.ceil(deadline-performance.now())))};
  chrome();
}
function acceptSoftReturnTick(g){
  const receivedAt=g.softTickAt;
  clearTimeout(g.timer);g.softTickAt=null;
  if(g!==wheelGesture||pendingPick?.rack!==filmRack(films.length-1))return;
  g.place="index";g.consumed=false;g.slot=films.length-2;
  g.pulseMoved=true;g.pulseStart=g.time;g.peak=g.previous;
  selectFilm(g.slot,receivedAt);
}
function resetWheel(keepViewerTail=false){
  clearPick();
  if(keepViewerTail&&wheelGesture?.place==="viewer"&&wheelGesture.fast)return;
  clearTimeout(wheelGesture?.timer);
  wheelGesture=null;
}
function wheelOrigin(){
  if(viewer.open)return {place:"viewer"};
  // The visible sleeve still owns the gesture until it is fully back in the rack.
  if(filmMotion.value>0)return {place:"film",slot:scene.index};
  if(fanMotion.value>0)return {place:"fan"};
  // A fresh gesture belongs to the selected shelf even while the camera
  // is still travelling. Older packets keep the origin of their gesture.
  if(destination===0)return {place:"home"};
  if(destination===photoRack)return {place:"photoRack"};
  const mode=view(destination);
  if(mode==="rack")return {place:"index",slot:filmIndex(destination)};
  if(mode==="film")return {place:"film",slot:filmIndex(destination)};
  return {place:"fan"};
}
function applySingle(g){
  if(g!==wheelGesture||g.place==="index"||g.consumed||g.distance<18)return;
  g.consumed=true;
  navigateSingle(g);
}
function navigateSingle(g){
  if(g.place==="viewer"||viewer.open)return;
  if(g.place==="home"){if(g.direction>0)selectFilm(0);else go(0);return}
  if(g.place==="photoRack"){
    if(g.direction<0)selectFilm(films.length-1);else go(firstStill);
    return;
  }
  if(g.place==="film"){
    if(journey){clearPick();go(filmRack(g.slot))}
    else selectFromRack(g,g.direction);
    return;
  }
  if(g.place==="fan")go(journey&&fanMotion.value<1?photoRack:destination+g.direction);
}
function selectFromRack(g,offset){
  const selected=g.slot+offset;
  if(selected<0||selected>=films.length){
    // Crossing a section boundary consumes the remaining packets of this gesture.
    g.place="boundary";g.consumed=true;
    go(selected<0?0:photoRack,{scan:true});
    return;
  }
  g.slot=selected;
  selectFilm(selected);
}
function applyBurst(g){
  clearTimeout(g.timer);
  g.fast=true;g.consumed=true;
  if(g.place==="viewer")closeViewer();
  else if(g.place==="home"){if(g.direction>0)selectFilm(0);else go(0)}
  else if(g.place==="film"){clearPick();go(filmRack(g.slot))}
  else if(g.place==="fan")go(photoRack);
  else if(g.place==="photoRack")go(firstStill);
}
// A wheel detent selects immediately. A touchpad sends many small packets for
// one stroke, so use its first threshold once and count only sustained travel.
function rackWheel(g,direction,magnitude,coarse,newStroke){
  if(newStroke){
    g.credit=0;g.pulseMoved=false;g.peak=0;g.flat=0;
    g.analog=false;g.pulseStart=g.time;
  }else if(!coarse&&magnitude>g.previous+2){
    g.analog=true;
  }
  g.peak=Math.max(g.peak,magnitude);
  let count=0;
  if(coarse&&!g.analog){
    count=Math.max(1,Math.round(magnitude/105));
    g.credit=0;g.discreteRun++;
  }else{
    g.discreteRun=0;
    g.flat=!newStroke&&Math.abs(magnitude-g.previous)<=Math.max(.4,magnitude*.1)?g.flat+1:0;
    g.credit+=magnitude;
    if(!g.pulseMoved&&g.credit>=18){
      count=1;g.credit=0;
    }else if(g.pulseMoved&&g.credit>=110&&((g.flat>=3&&magnitude>=4)||(g.time-g.pulseStart>=210&&g.credit>=240&&magnitude>=g.peak*.7))){
      count=Math.floor(g.credit/110);g.credit%=110;
    }
  }
  if(count)g.pulseMoved=true;
  if(count||pendingPick)selectFromRack(g,direction*count);
}
window.addEventListener("wheel",e=>{
  if(e.ctrlKey||!Number.isFinite(e.deltaY)||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
  e.preventDefault();cancelPendingFocus();
  const time=e.timeStamp>0?e.timeStamp:performance.now();
  const direction=Math.sign(e.deltaY);
  let magnitude=Math.min(600,Math.abs(e.deltaY)*(e.deltaMode===1?32:e.deltaMode===2?120:1));
  let g=wheelGesture;
  const silence=g?time-g.time:Infinity;
  // A low, decaying tail can briefly stop delivering events during a repaint.
  const reversed=g&&direction!==g.direction;
  // Trackpads can report a one-pixel rebound at the end of a fling.
  // Keep the original gesture until consecutive reverse packets form a stroke.
  const atEntrance=g?.place==="boundary"||g?.place==="photoRack"||g?.place==="home"&&!!pendingPick;
  if(reversed&&silence<=wheelQuietMs&&(g.consumed&&atEntrance||g.place==="index"&&pendingPick)){
    magnitude+=g.reverseCredit||0;
    if(magnitude<18){
      g.reverseCredit=magnitude;g.time=time;
      if(pendingPick)selectFilm(filmIndex(pendingPick.rack));
      return;
    }
  }
  if(g)g.reverseCredit=0;
  // At the stills boundary a smaller second packet can be either a separate
  // wheel notch or the first sample of a decaying fling. One short observation
  // window distinguishes them while keeping the original input's idle deadline.
  if(g?.softTickAt!=null){
    if(reversed||magnitude<g.previous*.95){
      clearTimeout(g.timer);g.softTickAt=null;
    }else acceptSoftReturnTick(g);
  }
  if(g?.place==="photoRack"&&g.consumed&&pendingPick&&!reversed&&silence<=wheelQuietMs&&
     g.returnTick>=78&&g.previous===g.returnTick&&e.deltaMode===0&&magnitude>=18&&magnitude<78){
    g.softTickAt=performance.now();g.previous=magnitude;g.time=time;
    selectFilm(films.length-1,g.softTickAt);
    g.timer=setTimeout(()=>acceptSoftReturnTick(g),65);
    return;
  }
  const tail=g&&!reversed&&magnitude<=g.previous&&(magnitude<=12||
    g.analog&&magnitude<g.peak*.85||g.consumed&&g.fast&&g.previous<g.peak*.8&&magnitude<Math.min(78,g.peak*.7));
  const detent=e.deltaMode!==0||magnitude>=78;
  // A fresh stroke may precede the usual quiet timeout. Compare its gap
  // with the preceding packet cadence so a continuous fling stays fenced.
  const separated=g&&silence>=Math.max(30,Math.min(105,(g.interval||45)*2.35));
  const renewed=g&&magnitude>=18&&g.previous<g.peak*.55&&magnitude>=g.previous*1.7;
  const risingPulse=g&&silence>=45&&g.previous<=8&&g.previous<=g.peak*.25&&magnitude>g.previous;
  const regularTick=g&&g.previous>=18&&magnitude>=18&&Math.abs(g.previous-magnitude)<1;
  const smallerTick=g&&!g.analog&&g.previous>=78&&magnitude>=18&&!detent&&(silence>=24||g.discreteRun>=2);
  const newImpulse=risingPulse||g&&magnitude>=18&&(!g.analog&&separated&&magnitude>=g.previous*.95||renewed);
  const boundaryTurn=atEntrance&&reversed;
  // An irregular frame during a continuous burst cannot unlock the page it
  // just returned to. Use the recent cadence and an actual renewed pulse.
  const resumedTick=g&&silence>=85&&silence>=3.4*Math.max(22,g.interval||45)&&
    magnitude>=18&&magnitude>=g.previous*.95;
  const pickingAfterReturn=g?.place==="photoRack"&&g.consumed&&pendingPick&&
    (e.deltaMode!==0||g.previous===g.returnTick&&
      (regularTick||g.returnTick>=78&&(smallerTick||detent&&silence>=24)));
  const pickingAfterHome=g?.place==="home"&&g.consumed&&pendingPick&&!reversed&&
    (e.deltaMode!==0||g.entryTick>=78&&g.previous===g.entryTick&&regularTick&&silence>=24);
  if(!g||silence>(tail?520:wheelQuietMs)||boundaryTurn||pickingAfterReturn||pickingAfterHome||g.consumed&&(risingPulse||renewed||resumedTick)||
     (viewer.open&&g.place!=="viewer")){
    if(g){clearTimeout(g.timer);if(!reversed)applySingle(g)}
    g={...wheelOrigin(),time,direction,distance:0,notches:0,previous:0,credit:0,peak:0,flat:0,interval:0,discreteRun:0,pulseMoved:false,consumed:false,fast:false,timer:0};
    wheelGesture=g;
  }
  const newStroke=g.previous===0||direction!==g.direction||newImpulse||smallerTick||
    regularTick&&!g.analog;
  if(g.previous)g.interval=g.interval?g.interval*.72+silence*.28:silence;
  g.time=time;g.direction=direction;
  if(g.consumed){
    // The tail of an entry gesture postpones extraction without advancing the slot.
    if(pendingPick&&(g.place==="photoRack"||g.place==="home"))selectFilm(filmIndex(pendingPick.rack));
    g.peak=Math.max(g.peak,magnitude);g.previous=magnitude;return;
  }
  if(g.place==="index"){
    rackWheel(g,direction,magnitude,detent,newStroke);
    g.previous=magnitude;
    return;
  }
  g.previous=magnitude;
  g.peak=Math.max(g.peak,magnitude);
  g.distance+=magnitude;
  if(g.place==="home"&&direction>0&&g.distance>=18){
    // Enter the first physical slot on this stroke. Its tail keeps the idle
    // deadline current without advancing the just-revealed selection.
    g.consumed=true;g.entryTick=magnitude;selectFilm(0);return;
  }
  if(g.place==="photoRack"&&direction<0&&g.distance>=18){
    clearTimeout(g.timer);g.consumed=true;g.returnTick=magnitude;
    selectFilm(films.length-1);
    return;
  }
  if(detent)g.notches+=Math.max(1,Math.round(magnitude/105));
  if(g.notches>=2||g.distance>=310){
    applyBurst(g);
  }else if(g.distance>=18){
    clearTimeout(g.timer);
    g.timer=setTimeout(()=>applySingle(g),wheelQuietMs);
  }
},{passive:false});
// A finger has a definite release, so one vertical stroke selects one slot.
// Classify it in the view where it started, as with a wheel gesture.
function navigateSwipe(start,direction,fast){
  resetWheel();cancelPendingFocus();
  const g=start.origin;g.direction=direction;
  if(g.place==="index"){selectFromRack(g,direction);return}
  if((fast||start.pulling)&&(g.place==="film"||g.place==="fan")){applyBurst(g);return}
  navigateSingle(g);
}
document.addEventListener("touchstart",e=>{
  if(viewer.open)return;
  if(e.touches.length!==1){touch={ignored:true};return}
  const point=e.touches[0],control=e.target.closest?.("a,button,input,textarea,select,video,iframe,[contenteditable=true]");
  if(control&&!control.matches("#film-hit,.sg-case,[data-project]")){touch=null;return}
  const origin=wheelOrigin();
  touch={id:point.identifier,x:point.clientX,y:point.clientY,time:e.timeStamp,origin,
    travel:0,horizontal:false,pulling:!!journey&&(origin.place==="film"||origin.place==="fan"&&fanMotion.value<1)};
},{passive:true});
document.addEventListener("touchmove",e=>{
  if(!touch||touch.ignored)return;
  if(e.touches.length!==1){touch={ignored:true};return}
  const point=e.touches[0],dx=Math.abs(point.clientX-touch.x),dy=Math.abs(point.clientY-touch.y);
  touch.travel=Math.max(touch.travel,dx,dy);
  if(dx>18&&dx>dy*1.4)touch.horizontal=true;
},{passive:true});
document.addEventListener("touchcancel",()=>{touch=null;pullWhenSettled()},{passive:true});
document.addEventListener("touchend",e=>{
  if(e.touches.length)return;
  const start=touch;touch=null;
  if(!start||start.ignored||viewer.open){pullWhenSettled();return}
  const point=Array.from(e.changedTouches).find(p=>p.identifier===start.id);
  if(!point){pullWhenSettled();return}
  const dy=start.y-point.clientY,dx=Math.abs(start.x-point.clientX),distance=Math.abs(dy);
  const threshold=Math.max(30,Math.min(48,innerHeight*.06));
  if(!start.horizontal&&distance>=threshold&&distance>=dx*1.3){
    if(e.cancelable)e.preventDefault();
    const elapsed=Math.max(70,e.timeStamp-start.time);
    navigateSwipe(start,Math.sign(dy),distance>=88&&distance/elapsed>=1.0);
    return;
  }
  if(Math.max(dx,distance,start.travel)>10){
    if(e.cancelable)e.preventDefault(); // A drag ending over the cover is not a tap.
  }else if(!journey){
    const mode=view(current);
    const card=e.target.closest?.(".sg-case[tabindex='0']");
    if(mode==="gallery"&&card){e.preventDefault();card.click()}
    else if(mode==="film"&&e.target===hit){e.preventDefault();openViewer("film",scene.index)}
  }
  pullWhenSettled();
},{passive:false});
window.addEventListener("keydown",e=>{
  if(viewer.open||e.repeat||e.ctrlKey||e.altKey||e.metaKey)return;
  const k=e.key;
  if(k==="Tab"){cancelPendingFocus();return}
  if(["ArrowDown","ArrowRight","PageDown","ArrowUp","ArrowLeft","PageUp","Home","End","Escape"].includes(k)){
    e.preventDefault();resetWheel();
    if(k==="Escape"){
      cancelPendingFocus();
      const destView=view(destination);
      if(destView==="film"){
        const slot=filmIndex(destination);
        armReturnFocus(slot);go(filmRack(slot));
      }else if(destView==="gallery")go(photoRack);else go(0);
    }else{
      cancelPendingFocus();
      if(k==="Home")go(0);else if(k==="End")go(photoRack);
      else step(["ArrowDown","ArrowRight","PageDown"].includes(k)?1:-1,get("extract-record"));
    }
  }
});
document.addEventListener("focusin",e=>{
  if(focusing||(!pendingDetailFocus&&!pendingReturnFocus))return;
  if(e.target===document.body||e.target===document.documentElement)return;
  cancelPendingFocus();
},true);
document.addEventListener("pointerdown",cancelPendingFocus,true);
document.addEventListener("visibilitychange",()=>{lastFrame=0;if(document.hidden){touch=null;resetWheel();selectVideo(-1)}else refresh()});
window.addEventListener("blur",()=>{touch=null;resetWheel(true)});
window.addEventListener("resize",refresh);reduce.addEventListener("change",refresh);
touchDevice.addEventListener("change",()=>{chrome();refresh()});
window.addEventListener("archive-stage-unavailable",()=>useStage(window.PosterStage));
window.addEventListener("archive-stage-restored",()=>{if(stage?.loaded&&!stage.failed)useStage(stage)});
useStage(window.PosterStage);
if(window.HeroArt)hero=HeroArt.init(get("hero-art"));
if(window.StillGallery)StillGallery.init(gallery,i=>openViewer("still",i));
if(["#extraction","#films","#stills"].includes(location.hash)){
  current=destination=location.hash==="#stills"?photoRack:1;
  homeTravel=0;rackSelection=targetFilm();collectionTravel=current===photoRack?1:0;prepareSection(current);syncPose();
}
window.addEventListener("hashchange",()=>{
  const target={"#extraction":1,"#films":1,"#stills":photoRack,"":0}[location.hash];
  if(target===undefined)return;
  if(viewer.open)closeViewer();
  resetWheel();go(target);
});
chrome();refresh();
if(destination>0)requestStage();
window.takeInitialPortfolioSwipe?.(direction=>{
  if(direction>0&&!document.hidden&&!viewer.open&&!location.hash&&current===0&&destination===0)selectFilm(0);
});
})();
