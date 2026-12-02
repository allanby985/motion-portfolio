(() => {
"use strict";
const get=id=>document.getElementById(id);
const main=get("experience"), shelf=get("rack-panel"), opening=get("opening"), info=get("film-info"), hit=get("film-hit"), gallery=get("gallery"), caption=get("gallery-caption"), viewer=get("viewer"), stageBox=get("stage");
const footer=main.querySelector(".foot");
const films=[
 ["光伏清洗机器人","PV CLEANING ROBOT","产品动画","02:09","3840 × 2160","清洗机器人沿光伏板移动，近景展示机身与板面的接触。"],
 ["英发家用储能设备","HOME ENERGY STORAGE","产品动画","02:25","2560 × 1440","从住宅外立面进入家庭用电场景，观察储能设备的安装位置与外观。"],
 ["VI 锥体","VI CONE","产品动画","01:42","1920 × 1080","镜头靠近锥体表面，呈现螺纹轮廓和金属细节。"],
 ["瑞明门窗","RUIMING WINDOWS","品牌宣传片","01:35","1920 × 1080","从室内望向山景，落地窗的分格、型材和采光随镜头展开。"],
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
const mobileMedia=!!window.PortfolioMobileLite;
const filmRack=i=>1+2*i;
const photoRack=1+2*films.length, firstStill=photoRack+1, lastStep=photoRack+stills.length;
const filmIndex=step=>Math.min(films.length-1,Math.max(0,Math.floor((step-1)/2)));
function view(step){
  if(step===0)return "hero";
  if(step>=firstStill)return "gallery";
  return step===photoRack||step%2===1?"rack":"film";
}
const scene={home:1,p:0,fan:0,pos:0,index:0,selection:0,collectionProgress:0,collection:"film",phase:"rack",rackText:0};

let current=0,destination=0,journey=null,raf=0,stage=null,hero=null;
// The record has its own physical clock. Wheel packets only select a destination.
const filmMotion={value:0,direction:0,turnTime:0};
const fanMotion={value:0,direction:0,turnTime:0};
let homeTravel=1,rackSelection=0,photoSelection=0;
let collectionTravel=0;
const collectionTravelMs=1150;
const filmPullMs=2000,filmReturnMs=2000,fanMs=2090;
let activeVideo=-1,previousFocus=null,nativeViewer=false,lastHero=-1,filmKey="",photoKey=-1;
let lastFrame=0,clock=0,lastPaint=-1000,uiDirty=true;
let detailFocusOrigin=null,pendingDetailFocus=null,pendingReturnFocus=null,focusing=false;
const posters=films.map(()=>{const img=new Image();img.decoding="async";return img});
const videos=films.map(()=>{const v=document.createElement("video");v.muted=true;v.loop=true;v.playsInline=true;v.preload="none";v.addEventListener("loadeddata",refresh);return v});
const stillPreviews=[];
let mobileClip=-1;
const flat=document.createElement("div");flat.className="flat-stage";flat.hidden=true;flat.innerHTML='<div class="flat-shelf"></div><div class="flat-file"><img class="flat-case-shell" alt="" decoding="async"><span>CZW　/　MOTION ARCHIVE</span><div class="flat-screen"></div></div>';
flat.toggleAttribute("data-mobile-media",mobileMedia);
stageBox.append(flat);
const flatScreen=flat.querySelector(".flat-screen"),flatLabel=flat.querySelector(".flat-file>span"),flatShell=flat.querySelector(".flat-case-shell");
let flatIndex=-1;
function loadPoster(i){
  const poster=posters[i];
  if(poster&&!poster.hasAttribute("src"))poster.src=(mobileMedia?"media/mobile/v":"media/v")+(i+1)+(mobileMedia?".webp":".jpg");
  return poster;
}
function releaseIncompleteClip(except){
  if(!mobileMedia||mobileClip<0||mobileClip===except)return;
  const clip=videos[mobileClip];mobileClip=-1;
  const buffered=clip.buffered;
  if(!Number.isFinite(clip.duration)||!buffered.length||buffered.end(buffered.length-1)<clip.duration-.12){
    clip.pause();clip.removeAttribute("src");clip.load();
  }
}
function preload(i){
  const v=videos[i];
  if(!v)return;
  loadPoster(i);
  if(mobileMedia){releaseIncompleteClip(i);mobileClip=i}
  if(!v.hasAttribute("src")){
    v.preload="auto";v.src=(mobileMedia?"media/mobile/v":"media/v")+(i+1)+".mp4";v.load();
  }
}
function prepareStill(i){
  const item=window.PortfolioStills[i];
  if(!mobileMedia||!item?.preview)return null;
  if(!stillPreviews[i]){
    const img=new Image();img.decoding="async";img.alt=item.title;img.src=item.preview;
    stillPreviews[i]=img;
  }
  return stillPreviews[i];
}
function prepareSection(to){
  if(mobileMedia){
    if(to>=filmRack(3))flat.setAttribute("data-film-end","");
    if(to>=photoRack)flat.setAttribute("data-paper-aisle","");
  }
  if(to>=photoRack){
    window.StillGallery?.prepare?.();
    stage?.prepareGallery?.();
    if(to>=firstStill)prepareStill(to-firstStill);
  }else if(to>0)loadPoster(filmIndex(to));
}
function selectVideo(i){
  if(activeVideo===i)return;
  if(activeVideo>=0)videos[activeVideo].pause();
  activeVideo=i;
  if(i>=0){preload(i);videos[i].play().catch(()=>{})}
}
function paintStage(){
  const phase=scene.home>=.999?"hero":scene.phase;
  const i=scene.index,v=videos[i],media=phase==="film"?(v.readyState>=2?v:loadPoster(i)):null;
  if(stage&&!stage.failed){
    flat.hidden=true;
    stage.render({phase,index:i,progress:scene.p,fanProgress:scene.fan,galleryPosition:scene.pos,selection:scene.selection,collectionProgress:scene.collectionProgress,time:clock,media,reducedMotion:reduce.matches});
  }else{
    if((phase==="film"||phase==="rack")&&!flatShell.hasAttribute("src"))flatShell.src="media/mobile/film-case.webp";
    flat.hidden=phase==="hero";flat.dataset.phase=phase;flat.style.setProperty("--fp",scene.p);
    if(flatIndex!==i){flatIndex=i;flatLabel.textContent="CZW　/　FILM "+pad(i+1)}
    flat.style.setProperty("--collection",scene.collectionProgress);
    flat.style.setProperty("--slot",scene.selection);
    flat.style.setProperty("--sway",reduce.matches?0:Math.sin(clock*.77));
    if(media&&flatScreen.firstChild!==media){
      flatScreen.replaceChildren(media);
      if(media===v&&v.paused&&activeVideo===i)v.play().catch(()=>{});
    }
    stage?.renderPlates?.({
      phase,index:i,progress:scene.p,selection:scene.selection,collectionProgress:scene.collectionProgress,
      fanProgress:scene.fan,galleryPosition:scene.pos,time:clock,reducedMotion:reduce.matches
    });
  }
}
function bindStage(){
  if(stage||!window.ArchiveStage)return;
  stage=ArchiveStage.init(stageBox);
  stage.ready.then(ok=>{if(ok&&scene.home===1)stage.render({phase:"rack",index:0,selection:0,progress:0,time:clock,reducedMotion:reduce.matches});uiDirty=true;wake()});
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
  const platePull=stage?.mode==="plates";
  const alpha=scene.phase==="film"?(platePull?ramp(scene.p,.68,.86):ramp(scene.p,.215,.315))*(1-scene.home):0;
  const canOpen=!busy&&scene.p>.998&&!viewer.open;
  show(info,alpha,canOpen);info.style.translate=(10*(1-alpha))+"px 0";
  const hitAlpha=platePull?alpha*ramp(scene.p,.79,.96):alpha;
  show(hit,hitAlpha,canOpen);show(shelf,scene.rackText*(1-scene.home),(!busy||canPickFilm())&&scene.rackText>.99);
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

  if(journey){
    // One delayed frame may not move a sleeve across a large part of its path.
    updateMotion(Math.min(elapsed,55));
    if(atDestination()){
      current=destination;journey=null;
      chrome();announce();
      pullWhenSettled();
    }
    uiDirty=true;
  }
  const needsUI=uiDirty;
  if(needsUI){paintUI();uiDirty=false}
  // In the light renderer a settled film plays in the native video element.
  // Frame callbacks are only needed while travelling or replacing its poster.
  const flatFilm=mobileMedia&&scene.phase==="film"&&scene.p===1&&stage?.failed;
  const ambient=scene.home<.999&&!flatFilm&&(!reduce.matches||activeVideo>=0);
  if(needsUI||ambient&&now-lastPaint>=1000/48){
    paintStage();lastPaint=now;
    if(scene.phase==="gallery"&&window.StillGallery)StillGallery.render({progress:scene.fan,position:scene.pos,time:clock});
  }
  if(journey||ambient||uiDirty)wake();else lastFrame=0;
}
function refresh(){uiDirty=true;wake()}

let chromeKey="";
function chrome(){
  const crossing=(destination>=photoRack)!==(scene.collection==="photo");
  const step=crossing?(scene.collection==="photo"?photoRack:filmRack(scene.index)):destination;
  const key=step+"/"+destination+"/"+!!journey+"/"+touchDevice.matches;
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
  get("hint").textContent=hints[mode];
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
  const openFilm=wantsFilm&&atSlot&&clearFan&&collectionTravel===0
    && (!clearFilm || (stage?.canStartPull?.(selected) ?? true));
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
function visibleStep(){
  if(homeTravel>0)return 1-homeTravel;
  if(fanMotion.value>0)return photoRack+fanMotion.value*(1+photoSelection);
  if(filmMotion.value>0){
    const rack=filmRack(scene.index);
    return destination>rack+1?rack+2-filmMotion.value:rack+filmMotion.value;
  }
  if(collectionTravel>0)return filmRack(films.length-1)+2*scene.collectionProgress;
  return filmRack(rackSelection);
}
function announce(){
  const mode=view(current);
  get("announcer").textContent=mode==="hero"?"求职简历":mode==="gallery"?stills[current-firstStill]:
    mode==="rack"?(current===photoRack?"静帧阵列":"等待抽取 "+films[filmIndex(current)][0]):films[filmIndex(current)][0];
  if(mode==="film"&&!mobileMedia)preload(filmIndex(current)+1);
  else if(mode!=="film")releaseIncompleteClip(-1);
}
function go(to,options={}){
  to=Math.min(lastStep,Math.max(0,to));
  if(viewer.open||to===destination)return;
  if(pendingPick&&to!==pendingPick.rack)clearPick();
  destination=to;
  if(view(to)==="film"){detailFocusOrigin=null;cancelPendingFocus()}
  journey={canCancel:!!options.canCancel,slide:options.slide || (options.scan?{from:rackSelection,start:null}:null)};
  prepareSection(to);
  if(view(to)==="film")preload(filmIndex(to));
  chrome();refresh();
}
let lastDirection=0,returnedFrom=null;
function step(direction,options={}){
  if(viewer.open)return;
  if(collectionTravel>0&&collectionTravel<1){
    go(direction>0?photoRack:filmRack(films.length-1));return;
  }
  const now=performance.now(),rapid=!!options.rapid;
  const changed=lastDirection!==0&&lastDirection!==direction;
  lastDirection=direction;
  // A new deliberate downward stroke during a pull puts that same piece away.
  // A continuing burst always advances its signed destination.
  if(!changed&&!rapid&&direction>0&&journey?.canCancel){
    const from=destination;
    returnedFrom={step:from,at:now};
    go(from===firstStill?photoRack:filmRack(filmIndex(from)));return;
  }
  let base=destination;
  const position=visibleStep();
  if(journey&&Math.sign(destination-position)!==direction){
    // Drop any accumulated travel in the old direction. Reverse from the
    // picture on screen even when the old target was several shelves ahead.
    base=direction>0?Math.floor(position+.000001):Math.ceil(position-.000001);
  }
  if(!changed&&direction>0&&returnedFrom){
    const sinceReturn=now-returnedFrom.at;
    if(rapid&&sinceReturn<130)return;
    if((journey||rapid)&&sinceReturn<520)base=returnedFrom.step;
  }
  returnedFrom=null;
  const next=base+direction;
  const canCancel=!journey&&!rapid&&direction>0&&view(current)==="rack"&&
    (view(next)==="film"||next===firstStill);
  go(next,{canCancel});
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
    FilmViewer.open({viewer,box:get("viewer-box"),root:stageBox,info,preview:videos[index],poster:posters[index],
      player:filmPlayers[index],title,finish:finishViewer});
    selectVideo(-1);requestNativeViewer();get("close-viewer").focus({preventScroll:true});return;
  }
  const origin=gallery.querySelector('button[aria-hidden="false"]')?.getBoundingClientRect();
  const box=get("viewer-box"),preview=prepareStill(index),el=new Image();el.alt=title;el.decoding="async";
  const full=window.PortfolioStills[index].src;
  if(preview){
    box.replaceChildren(preview);
    el.onload=()=>{if(viewer.open&&box.firstChild===preview)box.replaceChildren(el)};
  }else box.replaceChildren(el);
  selectVideo(-1);viewer.showModal();requestNativeViewer();
  el.src=full;
  if(origin&&!reduce.matches){
    const x=origin.left+origin.width/2-innerWidth/2,y=origin.top+origin.height/2-innerHeight/2;
    get("viewer-box").animate([{transform:"translate("+x+"px,"+y+"px) scale("+Math.max(.2,origin.width/innerWidth)+")",opacity:.78},{transform:"none",opacity:1}],{duration:400,easing:"cubic-bezier(.2,.73,.23,1)"});
  }
  get("close-viewer").focus({preventScroll:true});
}
viewer.addEventListener("cancel",e=>{e.preventDefault();closeViewer()});
viewer.addEventListener("close",()=>{
  window.FilmViewer?.dispose();
  get("viewer-box").replaceChildren();nativeViewer=false;resetWheel(true);refresh();previousFocus?.focus({preventScroll:true});
});
document.addEventListener("fullscreenchange",()=>{if(nativeViewer&&!document.fullscreenElement)closeViewer()});
get("close-viewer").onclick=closeViewer;hit.onclick=()=>openViewer("film",scene.index);
get("view-still").onclick=()=>openViewer("still",Math.round(scene.pos));
get("replay").onclick=()=>{
  const slot=filmIndex(destination);
  resetWheel();armReturnFocus(slot);go(filmRack(slot));
};
function footerStep(direction,event){
  const keyboard=event?.detail===0;
  const fromRack=view(current)==="rack";
  resetWheel();step(direction);
  if(keyboard&&fromRack&&view(destination)==="film")
    armDetailFocus(event.currentTarget,filmIndex(destination));
}
get("prev").onclick=e=>footerStep(-1,e);get("next").onclick=e=>footerStep(1,e);
main.querySelectorAll("[data-go]").forEach(b=>b.addEventListener("click",()=>{resetWheel();const section=Number(b.dataset.go);go(section===7?photoRack:section===1?filmRack(scene.index):0)}));
// Classify one physical gesture in the view where it began. Once a gesture
// puts a sleeve away, later packets cannot acquire the newly revealed rack.
function pullRecord(){
  if(canPickFilm()){
    const slide=journey?.slide;
    resetWheel();
    go(destination+1,{canCancel:true,slide});
  }else if(!journey&&current===photoRack&&!viewer.open){
    resetWheel();go(firstStill,{canCancel:true});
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
    stage?.hitSelectedFilm?.(e.clientX,e.clientY,filmIndex(destination)))pullRecord();
});
const wheelQuietMs=190,autoPullMs=700;
let wheelGesture=null,pendingPick=null,touch=null;
function clearPick(){
  clearTimeout(pendingPick?.timer);
  pendingPick=null;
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
  go(pick.rack+1,{canCancel:true});
}
function selectFilm(slot,receivedAt=performance.now()){
  const rack=filmRack(slot);
  go(rack,{scan:true});
  clearPick();
  const deadline=receivedAt+autoPullMs;
  pendingPick={rack,deadline,timer:setTimeout(pullWhenSettled,Math.max(0,Math.ceil(deadline-performance.now())))};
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
  wheelGesture=null;returnedFrom=null;lastDirection=0;
}
function wheelOrigin(){
  if(viewer.open)return {place:"viewer"};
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
  if(g.place==="photoRack"){go(firstStill,{canCancel:true});return}
  if(journey&&g.place==="film")go(filmRack(g.slot));
  else if(journey&&g.place==="fan"&&fanMotion.value<1)go(photoRack);
  else step(g.direction);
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
  else if(g.place==="film")go(filmRack(g.slot));
  else if(g.place==="fan")go(photoRack);
  else if(g.place==="photoRack")go(firstStill,{canCancel:true});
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
  if(g.place==="photoRack"&&direction<0){selectFilm(films.length-1);return}
  if((fast||start.pulling)&&(g.place==="film"||g.place==="fan")){applyBurst(g);return}
  navigateSingle(g);
}
document.addEventListener("touchstart",e=>{
  if(viewer.open)return;
  if(e.touches.length!==1){touch={ignored:true};return}
  const point=e.touches[0],control=e.target.closest?.("a,button,input,textarea,select,video,iframe,[contenteditable=true]");
  if(control&&!control.matches("#film-hit,.sg-case")){touch=null;return}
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
    if(mode==="gallery"&&e.target.closest?.(".sg-case[tabindex='0']")){e.preventDefault();openViewer("still",Math.round(scene.pos))}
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
      else step(["ArrowDown","ArrowRight","PageDown"].includes(k)?1:-1);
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
window.addEventListener("archive-stage-ready",bindStage);
if(!mobileMedia){films.forEach((_,i)=>loadPoster(i));preload(0)}
if(mobileMedia&&!navigator.connection?.saveData&&!location.hash){
  window.addEventListener("load",()=>{
    if(destination!==0||document.hidden)return;
    // Warm only the backdrop immediately ahead, after the résumé has loaded.
    const backdrop=new Image();backdrop.decoding="async";backdrop.fetchPriority="low";
    backdrop.src="media/rack.webp";
  },{once:true});
}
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
bindStage();chrome();refresh();
window.takeInitialPortfolioSwipe?.(direction=>{
  if(direction>0&&!document.hidden&&!viewer.open&&!location.hash&&current===0&&destination===0)selectFilm(0);
});
})();
