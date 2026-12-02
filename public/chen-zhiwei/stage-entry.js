// Coordinates and occlusion profiles from the 1280 × 720 orthographic photographs.
const filmFace=[[420.283,236.245],[673.235,99.186],[673.235,442.824],[420.283,579.882]],filmBack=[[388.289,229.986],[641.241,92.927],[641.241,436.565],[388.289,573.623]];
const spriteRect=[390,90,290,495],patchRect=[336,64,400,376];
const filmLips={"1":[[0,601],[162,513],[189,518],[193,521],[194,526],[423,401],[427,399],[441,401],[443,281],[693,145],[715,149],[723,152],[724,209],[747,196],[772,201],[775,199],[778,200],[958,102],[971,104],[972,83],[975,77],[1055,34],[1087,34],[1088,72],[1122,54],[1155,54],[1156,90],[1190,72],[1223,72],[1224,103],[1257,85],[1280,85]],"5":[[0,668],[161,580],[178,582],[179,509],[182,505],[425,373],[429,371],[441,373],[442,274],[446,269],[692,136],[717,140],[723,143],[726,180],[958,54],[985,59],[988,62],[989,76],[991,76],[1010,65],[1022,67],[1051,51],[1090,51],[1091,58],[1125,40],[1159,40],[1162,41],[1163,52],[1197,34],[1232,34],[1234,52],[1268,34],[1280,34]]};
const microPatch={"1":"data:image/webp;base64,UklGRiQDAABXRUJQVlA4WAoAAAAQAAAAPwAAOwAAQUxQSEUBAAARX6CgbRs2VAT7fxER6O3+8v0nQBUASLEyz1/09ypuyTW5tScJSK4NkrtfwuUaDhfRvfm9ezOzeIzoPwO3bePIYLvjJ/BVay3SLP99Qa/0IxouaKkXF3pDtOY63xbEnaJjVq+0QdtZU1TagRNO7rmE3eaEprCMjc5d9shs5MLJXbekFoXUoqOCh2vS1BH62IZspBa4Mj0sheQCrTFOmmF52b+tjLli3gdt3s1KMc/zHlYl82wI3NPMGCt0x4iz8s40hU5oVomuUhZs0LCRBx90PQIhRdbrEjRD6pOotKmm3AJwTJkXacm5xSBFMBMCdMbplGaJ52m9DFcmptcAiEZl9etmRrRz/dfbHFeafVS0PjhySztNQlWtQsRyaWEAqFR4qZqzHpAu7w6NaPWsHRR3gvNRgFXLJy2k9j0A0FIH4o164CsHAFZQOCC4AQAAUAsAnQEqQAA8AD69TJ5KpyQiobP2bVDgF4llAMnQEbIiPzDunN6AH6qsAUJ4trHr19+BkF08yZxuoeOhQ9+oT9y/rX4Z9tzya2M/dZmRRyHAjRZONr+gJ5QpR7nEvf3Mf6TAAP7614mv8gDIAEPOdkiyLH932PSJ0y++KShzsu9E2s6GOoS9psCYGT1/zrxLAAtcGuLneq+DzeDwc/0NC6G5d9WpgSfY7UA3hV3v0x/HKuoLs/50Nm81YP42EiYyYAyv301zDAn/WNRrjlWr1JQPnzLO5XN/f0vqQSmxuBt6FRv9BYZc+mMedgN/V9lWZPrzf/I8MiQYPNaR3EV8JsBySmpmSs39MB8BbtvxR2o46Z1/8qG/Z0m10JYCAg3ov/9bmCdMKpbdEuV6KA1+tzul7ocDXPvjqVrz/+oT8po2DVxjc/v+mOUaBdUI+w+i18//kGk9eEwgnkRh5Sm+oC+gLcqn/Q3GYK/CVB9arCtZijEj/aEriWVskgk/KgaPtmnmqC/heldEjs89PfVO+O9Gg8gxCaakX6ohqX8u2Szx3zVnucQ8q6uM+iMp/+Q2KBgezZdUAAA=","5":"data:image/webp;base64,UklGRiwDAABXRUJQVlA4WAoAAAAQAAAAPwAAOwAAQUxQSDQBAAARX6CgbRsWl8PbjYgAM/ehbgy4tjanjcbwAOG0yfJuxVAycxl3y9QxlTlbuVveVRtOxzBPFxrPLNUR/Wfktm0kGZrjavcT8GcT1gBcHgHT6bsx78sKn+0qIn7VVtkMNkW0utmmWlQHdxqPUBxbOI0rHq4XbA8TSrRYXlBmPZ0y8WHKduYcSYKDJ47s1khsA9yOddGe+BhlV0gtjWGV9FRntFkhveeYcrgbp2ypCVLlY2zhldYvNMtZY5S2h2ONZIIzxCrpJACIxrAEIKtzWQNZnRGOOzeyLQDkbKGwfUVMxQBettr7MEHIA0hZkaK8YrT/mpk9KeWMlAr+PFkpDyPxllmNc3nshVAMGzkDQZ4QIwfjAqarLeeJj6vSousywCXUetzOcYB9mdOhQVH5QZZo3X8pAFZQOCDSAQAA0AgAnQEqQAA8AD69Up9KpyUiobHznbDgF4lnDbkFbY+Abw2v5ym3xM12tfOz/PYBo77xEGNMLOtdgRrVznP37ZDb9u5/wvub6KdZEVFBwAD++ndIf/ocb/eXsOSjBcDzSlybkJs1qslqf+zRUtGbuTvnLeGFXJ/By/U3wZ68by5VxetTR0g1NRwFSBK/asknP02iXEO87kVGzPo9+4kVK9q7Gy7vNhlx+cRYcL0IcLCzzRzz9psvmP+ZVW3zAG3plNP93Y6kwesaj5kirOhMR2Gsv+I4ZelKhfgyFeeLe6vAoYyEpIZ/vXyKML039j7bp/+qEFPJ9Pyw7S4A3BsvTgAdAYL14VVppEP/KE5uZxteACyXDvPs8O9diNSmhWb8F3u//9nw//QwEuuWJ1lE52OhZI4SGbsFy1NdNvJAcMfSqc0PtY4Z4lOH5nFhoH+msM+cGltRjvAg88MkO/aWHu6fYiiCk0jjnHdI/IbS+Xa/8h+ZDiZzYhTgTP/rsgdCyoQVzApTiQDs69ZU/kTcS/0PbmH5uPfqgVzFSHS9dsEFL/1xLw5mACxuq6QOp71C9NSOMGGvJqBTBt5eaqAVwSh130B//PqbFvZBF6A/Y6AAAA=="};
const plates=Array.from({length:5},(_,i)=>{
  const plate=i===4?'5':'1';
  return {slant:'media/mobile/rack-case'+(i+1)+'.webp',patch:'media/mobile/rack-empty'+plate+'.webp',lip:filmLips[plate],placeholder:microPatch[plate]};
});
// Foreground depths differ for each of the six physical positions in the still rack.
const stillLips=[
[[0,720],[130,720],[153,707],[167,709],[168,686],[171,682],[411,552],[419,548],[431,551],[434,415],[441,410],[683,279],[707,283],[714,286],[716,329],[940,207],[950,202],[963,205],[970,198],[1048,156],[1080,156],[1081,194],[1114,176],[1147,176],[1148,215],[1182,197],[1214,197],[1215,236],[1249,218],[1280,218]],
[[0,720],[70,720],[101,703],[114,705],[115,667],[119,660],[366,526],[393,531],[397,534],[398,559],[419,548],[431,551],[433,417],[436,413],[683,279],[705,283],[885,185],[897,179],[910,182],[918,175],[979,142],[1013,142],[1014,174],[1048,156],[1080,156],[1081,194],[1114,176],[1147,176],[1148,215],[1182,197],[1214,197],[1215,236],[1249,218],[1280,218]],
[[0,720],[48,694],[62,696],[63,664],[66,659],[313,525],[342,530],[345,533],[346,537],[366,526],[393,531],[397,534],[398,559],[419,548],[431,551],[434,415],[463,398],[581,335],[583,281],[587,278],[590,330],[593,328],[595,285],[813,167],[816,173],[845,157],[867,161],[908,138],[944,137],[946,160],[979,142],[1013,142],[1014,174],[1048,156],[1080,156],[1081,194],[1114,176],[1147,176],[1148,215],[1182,197],[1214,197],[1215,236],[1249,218],[1280,218]],
[[0,677],[10,679],[11,651],[18,644],[262,512],[289,517],[292,519],[294,536],[313,525],[342,530],[345,533],[346,537],[368,526],[393,531],[397,534],[398,559],[419,548],[431,551],[433,417],[436,413],[441,410],[545,354],[546,277],[796,141],[816,146],[824,145],[825,148],[837,141],[873,141],[875,156],[908,138],[944,137],[946,160],[979,142],[1013,142],[1014,174],[1048,156],[1080,156],[1081,194],[1114,176],[1147,176],[1148,215],[1182,197],[1214,197],[1215,236],[1249,218],[1280,218]],
[[0,604],[209,490],[233,494],[240,497],[242,523],[262,512],[289,517],[293,521],[294,536],[313,525],[342,530],[345,533],[346,537],[368,526],[393,531],[397,534],[398,559],[419,548],[431,551],[433,417],[436,413],[478,390],[479,279],[483,277],[485,387],[488,385],[489,274],[493,269],[740,135],[767,140],[770,143],[772,151],[778,151],[795,141],[820,146],[823,144],[825,147],[837,141],[873,141],[875,156],[908,138],[944,137],[946,160],[979,142],[1013,142],[1014,174],[1048,156],[1080,156],[1081,194],[1114,176],[1147,176],[1148,215],[1182,197],[1214,197],[1215,236],[1249,218],[1280,218]],
[[0,550],[155,466],[160,465],[185,470],[188,472],[189,501],[209,490],[233,494],[240,497],[242,523],[262,512],[289,517],[293,521],[294,536],[313,525],[342,530],[345,533],[346,537],[368,526],[393,531],[397,534],[398,559],[419,548],[431,551],[433,417],[436,413],[440,411],[441,276],[692,140],[711,145],[719,144],[721,146],[741,135],[767,140],[771,144],[772,151],[778,151],[795,141],[820,146],[823,144],[825,147],[837,141],[873,141],[875,156],[908,138],[944,137],[946,160],[979,142],[1013,142],[1014,174],[1048,156],[1080,156],[1081,194],[1114,176],[1147,176],[1148,215],[1182,197],[1214,197],[1215,236],[1249,218],[1280,218]]
];
const clamp=t=>Math.max(0,Math.min(1,t));
function ease(x,a,b){const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
function mix(a,b,t){return a+(b-a)*t}
function blendPoint(a,b,t){return [mix(a[0],b[0],t),mix(a[1],b[1],t)]}
function transformPlane(source,dest,x=0,y=0){
  const [u,v,w]=source,[p,q,r]=dest;
  const ux=v[0]-u[0],uy=v[1]-u[1],vx=w[0]-u[0],vy=w[1]-u[1],det=ux*vy-uy*vx;
  const px=q[0]-p[0],py=q[1]-p[1],rx=r[0]-p[0],ry=r[1]-p[1];
  const a=(px*vy-rx*uy)/det,b=(py*vy-ry*uy)/det,c=(ux*rx-vx*px)/det,d=(ux*ry-vx*py)/det;
  return 'matrix('+[a,b,c,d,p[0]-a*(u[0]-x)-c*(u[1]-y),p[1]-b*(u[0]-x)-d*(u[1]-y)].join(',')+')';
}
const surfaces=[
  [filmBack[0],filmBack[1],filmFace[1],filmFace[0]],
  [filmBack[0],filmFace[0],filmFace[3],filmBack[3]],
  filmFace
];
function texture(url,cache,notify){
  if(cache.has(url))return cache.get(url);
  const image=new Image(),asset={image,ready:false,failed:false};
  cache.set(url,asset);
  image.decoding='async';image.onerror=()=>{asset.failed=true};
  image.onload=()=>{image.decode().catch(()=>{}).then(()=>{asset.ready=image.naturalWidth>0;notify()})};
  image.src=new URL(url,import.meta.url).href;
  return asset;
}
function polygonContains(x,y,poly){
  let inside=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const a=poly[i],b=poly[j];
    if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  }
  return inside;
}
function plateRenderer() {
  let root,flat,shelf,file,assembly,patch,seated,tiles,shape,trip,lastState,slot=-1,gateStart=-1,lip=filmLips['1'];
  let seatedIndex=-1;
  const cache=new Map();
  const ready=Promise.resolve(false);
  function make(className,parent){
    const el=document.createElement('div');el.className=className;parent.append(el);return el;
  }
  function measure(){
    const frame=document.getElementById('film-hit').getBoundingClientRect(),viewport=root.getBoundingClientRect();
    const w=viewport.width,h=viewport.height;
    if(!w||!h||!frame.width){shape=null;return false}
    const rw=Math.max(w,h*16/9),rh=rw*9/16;
    const mast=document.querySelector('.mast').getBoundingClientRect();
    const next={w,h,rw,rh,rx:(w-rw)*.414,ry:(h-rh)*.5,mastBottom:mast.bottom-viewport.top,
      x:frame.x-viewport.x,y:frame.y-viewport.y,fw:frame.width,fh:frame.height};
    const changed=!shape||['w','h','x','y','fw','fh','mastBottom'].some(key=>Math.abs(shape[key]-next[key])>.001);
    shape=next;return changed;
  }
  function warm(index){
    const meta=plates[index];
    return {meta,sprite:texture(meta.slant,cache,redrawSeat),hole:texture(meta.patch,cache,redrawSeat)};
  }
  function redrawSeat(){
    if(lastState?.phase==='rack'&&!document.hidden)renderPlates(lastState);
  }
  function canStartPull(index){
    if(trip?.index===index)return true;
    const parts=warm(index);
    if(slot!==index){slot=index;gateStart=-1}
    if(gateStart<0)gateStart=performance.now();
    return parts.sprite.ready&&parts.hole.ready||parts.sprite.failed||parts.hole.failed||performance.now()-gateStart>=450;
  }
  function begin(index){
    const {meta,sprite,hole}=warm(index);
    lip=meta.lip;
    const img=sprite.ready?sprite.image.src:null;
    for(const tile of tiles)tile.style.backgroundImage=img?'url("'+img+'")':'';
    assembly.toggleAttribute('data-angle-photo',Boolean(img));
    patch.style.backgroundImage='url("'+(hole.ready?hole.image.src:meta.placeholder)+'")';
    return {index,photo:!!img,fromSeat:seatedIndex===index&&!seated.hidden};
  }
  function showSeat(index){
    const {meta,sprite,hole}=warm(index);
    if(!sprite.ready||!hole.ready)return false;
    if(seatedIndex!==index||seated.hidden){
      const [x,y,w,h]=spriteRect;
      const lip=meta.lip.slice().reverse().map(q=>((q[0]-x)/w*100)+'% '+((q[1]-y)/h*100)+'%');
      seated.style.clipPath='polygon(-600% -600%,600% -600%,600% '+((meta.lip.at(-1)[1]-y)/h*100)+'%,'+lip.join(',')+',-600% '+((meta.lip[0][1]-y)/h*100)+'%)';
      seated.style.backgroundImage='url("'+sprite.image.src+'")';
      patch.style.backgroundImage='url("'+hole.image.src+'")';
      seatedIndex=index;
    }
    patch.style.opacity='1';patch.hidden=seated.hidden=false;
    return true;
  }
  function init(container){
    root=container;flat=root.querySelector('.flat-stage');shelf=flat.querySelector('.flat-shelf');
    file=flat.querySelector('.flat-file');flat.setAttribute('data-slot-registered','');
    patch=make('flat-slot-patch',shelf);
    const [x,y,w,h]=patchRect;
    Object.assign(patch.style,{left:x/1280*100+'%',top:y/720*100+'%',width:w/1280*100+'%',height:h/720*100+'%'});
    seated=make('flat-slot-seated',shelf);
    const [sx,sy,sw,sh]=spriteRect;
    Object.assign(seated.style,{left:sx/1280*100+'%',top:sy/720*100+'%',width:sw/1280*100+'%',height:sh/720*100+'%'});
    patch.hidden=seated.hidden=true;
    assembly=make('flat-film-assembly',flat);
    assembly.append(file);
    tiles=surfaces.map((poly,i)=>{
      const tile=make('flat-slot-surface flat-slot-'+['top','spine','face'][i],assembly);
      tile.style.width=spriteRect[2]+'px';tile.style.height=spriteRect[3]+'px';
      tile.style.clipPath='polygon('+poly.map(([px,py])=>((px-spriteRect[0])/spriteRect[2]*100)+'% '+((py-spriteRect[1])/spriteRect[3]*100)+'%').join(',')+')';
      return tile;
    });
    const observer=new ResizeObserver(()=>{if(measure()&&lastState)renderPlates(lastState)});
    observer.observe(root);observer.observe(document.getElementById('film-hit'));measure();return this;
  }
  function renderPlates(state){
    lastState=state;const phase=state.phase;
    if(phase==='hero'){assembly.hidden=patch.hidden=seated.hidden=true;trip=null;slot=-1;gateStart=-1;return}
    if(!shape){measure();if(!shape)return}
    const {w:isw,h:ish,rw,rh,rx,ry,x,y,fw,fh}=shape,index=state.index|0;
    const p=phase==='film'?clamp(state.progress||0):0,c=clamp(state.collectionProgress||0);
    if(phase==='rack'&&c<.01&&Math.abs(state.selection-index)<.16){
      if(slot!==index){slot=index;gateStart=-1}
      warm(index);lip=plates[index].lip;
    }
    const turn=ease(p,.17,.95),travel=ease(p,.13,.9),rise=ease(p,0,.57);
    const idle=flat.hasAttribute('data-mobile-media')&&!state.reducedMotion?(1-c)*(1-travel):0;
    const sway=Math.sin((state.time||0)*.77);
    let scale=1+.02*idle+.21*travel;
    const fittingScale=(isw-12)/((filmFace[1][0]-filmBack[0][0])*rw/1280);
    scale=mix(scale,Math.min(scale,fittingScale),ease(p,0,.18)*(1-turn));
    let dx=((sway*.46+(state.selection-2)*.15)*idle)*rw/100;
    let dy=sway*.0018*rw*idle+.81*rh*travel;
    const lift=.53*rh*scale*rise;
    if(p>0&&turn<1){
      // Track the rising back corner with the entire rack camera. A soft
      // margin preserves its velocity as it approaches the mast on short screens.
      const originalTop=ry+rh*(filmBack[1][1]/720);
      const margin=Math.min(y-3,shape.mastBottom+Math.min(12,ish*.016));
      const target=mix(Math.min(originalTop,margin),margin,ease(p,0,.17));
      const backY=ry+dy+rh/2+(filmBack[1][1]/720-.5)*rh*scale;
      const gap=target-mix(backY-lift,y,turn),soft=Math.min(14,rh*.022);
      const correction=gap<=-soft?0:gap>=soft?gap:(gap+soft)**2/(4*soft);
      dy+=correction*ease(p,0,.05)/Math.max(.06,1-turn);
      const left=mix(rx+dx+rw/2+(filmBack[0][0]/1280-.5)*rw*scale,x,turn);
      const right=mix(rx+dx+rw/2+(filmFace[1][0]/1280-.5)*rw*scale,x+fw,turn);
      const sideMargin=Math.min(8,isw*.015),lo=sideMargin-left,hi=isw-sideMargin-right;
      const correctionX=lo>hi?(lo+hi)/2:Math.max(lo,Math.min(hi,0));
      dx+=correctionX*ease(p,0,.14)/Math.max(.06,1-turn);
    }
    shelf.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+scale+')';
    const feather=ease(p,.01,.19);
    shelf.style.maskImage=feather?'linear-gradient(to bottom,rgba(0,0,0,'+(1-feather)+'),#000 '+(rh*.19*feather)+'px)':'none';
    if(!p){
      assembly.hidden=true;trip=null;
      if(phase==='rack'&&c===0&&Math.abs(state.selection-index)<.16){
        if(!showSeat(index))patch.hidden=seated.hidden=true;
      }else patch.hidden=seated.hidden=true;
      if(phase!=='rack')gateStart=-1;
      return;
    }
    if(!trip||trip.index!==index)trip=begin(index);
    seated.hidden=true;
    assembly.hidden=patch.hidden=false;
    const gain=trip.fromSeat?1:ease(p,0,.02);
    assembly.style.opacity=String(gain);patch.style.opacity=String(gain);
    // The lifted edge, its occluder and the empty slot all use the very same
    // camera. Device rotation changes this map, not progress or material state.
    const project=([sx,sy])=>[rx+dx+rw/2+(sx/1280-.5)*rw*scale,ry+dy+rh/2+(sy/720-.5)*rh*scale];
    const current=filmFace.map(project),end=[[x,y],[x+fw,y],[x+fw,y+fh],[x,y+fh]];
    const face=current.map(([sx,sy],i)=>blendPoint([sx,sy-lift],end[i],turn));
    const depth=(1-turn)*rw*scale/1280;
    const back=face.map(([sx,sy])=>[sx+(filmBack[0][0]-filmFace[0][0])*depth,sy+(filmBack[0][1]-filmFace[0][1])*depth]);
    file.style.transform=transformPlane([[0,0],[fw,0],[0,fh]],[face[0],face[1],face[3]]);
    const fade=ease(p,.28,.75);
    file.style.setProperty('--exposed-media',String(fade));
    file.style.setProperty('--exposed-label',String(ease(p,.73,.83)));
    const posed=[[back[0],back[1],face[1],face[0]],[back[0],face[0],face[3],back[3]],face];
    for(let i=0;i<tiles.length;i++){
      const tile=tiles[i],src=surfaces[i],dest=posed[i];
      tile.hidden=i===2?!trip.photo||fade===1:depth<.001;
      if(tile.hidden)continue;
      tile.style.transform=transformPlane([src[0],src[1],src[3]],[dest[0],dest[1],dest[3]],spriteRect[0],spriteRect[1]);
      if(i===2)tile.style.opacity=String(1-fade);
    }
    // Leave the physical foreground edge in front until the entire case has
    // cleared it. Keeping the clip in screen space also covers reversals.
    if(travel>=.999)assembly.style.clipPath='none';
    else {
      const edge=lip.map(project);
      const left=edge[0],right=edge[edge.length-1],limit=3*Math.max(isw,ish);
      const points=[[-limit,-limit],[limit,-limit],[limit,right[1]],...edge.reverse(),[-limit,left[1]]];
      assembly.style.clipPath='polygon('+points.map(q=>q[0].toFixed(2)+'px '+q[1].toFixed(2)+'px').join(',')+')';
    }
  }
  function hitSelectedFilm(x,y){
    if(!shelf||flat.hidden||flat.dataset.phase!=='rack')return false;
    const b=shelf.getBoundingClientRect();if(!b.width||!b.height)return false;
    const px=(x-b.left)*1280/b.width,py=(y-b.top)*720/b.height;
    const visible=[[-4000,-4000],[4000,-4000],[4000,lip.at(-1)[1]],...lip.slice().reverse(),[-4000,lip[0][1]]];
    return polygonContains(px,py,visible)&&surfaces.some(poly=>polygonContains(px,py,poly));
  }
  function galleryClip(rank,quad,width,height,timing){
    if(!shape||!lastState||!stillLips[rank]||timing.lift>=1)return '';
    const a=quad[0],b=quad[1],d=quad[3];
    const ux=b.x-a.x,uy=b.y-a.y,vx=d.x-a.x,vy=d.y-a.y,det=ux*vy-uy*vx;
    if(Math.abs(det)<.01)return '';
    const {rx,ry,rw,rh,w,h}=shape;
    const sway=lastState.reducedMotion?0:Math.sin((lastState.time||0)*.77);
    const cameraY=rh*(.364223*timing.lift+.514681*timing.track+.0060444*sway*(1-timing.track));
    // Project the photographed front-row silhouette into the lifted card's
    // own plane. The normal DOM stacking order still separates the six cards.
    const edge=stillLips[rank].map(([x,y])=>[rx+x/1280*rw,ry+y/720*rh+cameraY]);
    const bound=3*Math.max(w,h),left=edge[0],right=edge.at(-1);
    const points=[[-bound,-bound],[bound,-bound],[bound,right[1]],...edge.reverse(),[-bound,left[1]]];
    return 'polygon('+points.map(([x,y])=>{
      x-=a.x;y-=a.y;
      return ((x*vy-y*vx)/det*100).toFixed(3)+'% '+((ux*y-uy*x)/det*100).toFixed(3)+'%';
    }).join(',')+')';
  }
  return {mode:'plates',failed:true,loaded:false,ready,init,renderPlates,canStartPull,
    render(){return false},stats(){return {modelReady:false,mode:'plates',displayBounds:null}},
    galleryOrigins(){return []},captureFilmCase(){return null},galleryClip,hitSelectedFilm};
}

function expose(renderer) {
  window.ArchiveStage = renderer;
  window.dispatchEvent(new Event('archive-stage-ready'));
}

if (window.PortfolioMobileLite) {
  expose(plateRenderer());
} else {
  const source = document.querySelector('script[data-stage-src]')?.dataset.stageSrc;
  import(new URL(source || 'stage.js', import.meta.url).href).then(({default: renderer}) => {
    const init = renderer.init;
    renderer.init = root => {
      init(root);
      function usePlates() {
        const plates = plateRenderer().init(root);
        renderer.mode = plates.mode;
        renderer.hitSelectedFilm = plates.hitSelectedFilm;
        renderer.renderPlates = plates.renderPlates;
        renderer.canStartPull = plates.canStartPull;
        renderer.galleryClip = plates.galleryClip;
        root.querySelector(':scope > canvas')?.remove();
      }
      if (renderer.failed) usePlates();
      else renderer.ready.then(ok => { if (!ok) usePlates(); });
      return renderer;
    };
    expose(renderer);
  }).catch(() => expose(plateRenderer()));
}
