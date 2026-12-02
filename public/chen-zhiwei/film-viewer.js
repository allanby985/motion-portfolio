(() => {
  'use strict';

  let session = null;
  const clamp = t => Math.min(1, Math.max(0, t));
  const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const lerp = (a,b,t) => a + (b-a)*t;
  const rect = (x,y,w,h) => ({x,y,w,h});
  const blend = (a,b,t) => rect(lerp(a.x,b.x,t),lerp(a.y,b.y,t),lerp(a.w,b.w,t),lerp(a.h,b.h,t));

  function bounds(points) {
    const xs=points.map(p=>p.x), ys=points.map(p=>p.y);
    return rect(Math.min(...xs),Math.min(...ys),Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys));
  }

  function capture() {
    let result;
    try { result=window.ArchiveStage?.captureFilmCase?.(); } catch { return null; }
    if (!result?.canvas?.width || !result.canvas.height || !result.caseQuad || !result.screenQuad) return null;
    return {image:result.canvas,outer:bounds(result.caseQuad),inner:bounds(result.screenQuad),
      setSourceHidden:result.setSourceHidden};
  }

  function toViewport(r,stage) {
    return rect(stage.left+r.x*stage.width,stage.top+r.y*stage.height,r.w*stage.width,r.h*stage.height);
  }

  function destination(width,height) {
    // Allow the photographic aperture and its original border to expand separately.
    // This keeps all four sides and an uncropped 16:9 motion picture on any display.
    const vw=Math.min(width/1.042,height/.622), vh=vw*9/16;
    const left=.026*vw,right=.016*vw,top=.039*vw,bottom=.0205*vw;
    const w=vw+left+right,h=vh+top+bottom,x=(width-w)/2,y=(height-h)/2;
    return {outer:rect(x,y,w,h),inner:rect(x+left,y+top,vw,vh)};
  }

  function sourceCuts(image,outer,inner) {
    return {x:[0,(inner.x-outer.x)/outer.w*image.width,(inner.x+inner.w-outer.x)/outer.w*image.width,image.width],
      y:[0,(inner.y-outer.y)/outer.h*image.height,(inner.y+inner.h-outer.y)/outer.h*image.height,image.height]};
  }

  function setRectangle(el,r){
    el.style.left=r.x+'px';el.style.top=r.y+'px';el.style.width=r.w+'px';el.style.height=r.h+'px';
  }

  function paint(s) {
    if(session!==s)return;
    const stage=s.root.getBoundingClientRect(), vp=s.viewer.getBoundingClientRect();
    if(!vp.width || !vp.height)return;
    const dpr=Math.min(devicePixelRatio||1,1.75);
    const width=Math.round(vp.width*dpr),height=Math.round(vp.height*dpr);
    if(s.canvas.width!==width || s.canvas.height!==height){s.canvas.width=width;s.canvas.height=height;}
    const t=smooth(s.progress),from=toViewport(s.face.outer,stage),aperture=toViewport(s.face.inner,stage);
    from.x-=vp.left;from.y-=vp.top;aperture.x-=vp.left;aperture.y-=vp.top;
    const end=destination(vp.width,vp.height);
    const outer=blend(from,end.outer,t),inner=blend(aperture,end.inner,t);
    const dx=[outer.x,inner.x,inner.x+inner.w,outer.x+outer.w],dy=[outer.y,inner.y,inner.y+inner.h,outer.y+outer.h];
    const ctx=s.ctx,image=s.face.image;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,vp.width,vp.height);
    // Rectified artwork is cut only along the four edges of the existing video.
    // Detail outside the aperture comes from the same case displayed on stage.
    for(let row=0;row<3;row++)for(let col=0;col<3;col++){
      const sw=s.cuts.x[col+1]-s.cuts.x[col],sh=s.cuts.y[row+1]-s.cuts.y[row];
      if(sw<=0||sh<=0)continue;
      const dw=dx[col+1]-dx[col]+(col<2?.15:0),dh=dy[row+1]-dy[row]+(row<2?.15:0);
      if(row===0&&col===1){
        // The index lettering on the two ends of the top rail keeps its aspect ratio.
        const sx=s.cuts.x[col], sy=s.cuts.y[row], left=sw*.47, right=sw*.22;
        const scale=Math.min(dh/sh,dw/sw);
        const leftW=left*scale,rightW=right*scale;
        ctx.drawImage(image,sx,sy,left,sh,dx[col],dy[row],leftW+.2,dh);
        ctx.drawImage(image,sx+left,sy,sw-left-right,sh,dx[col]+leftW,dy[row],dw-leftW-rightW+.2,dh);
        ctx.drawImage(image,sx+sw-right,sy,right,sh,dx[col]+dw-rightW,dy[row],rightW,dh);
      }else{
        ctx.drawImage(image,s.cuts.x[col],s.cuts.y[row],sw,sh,dx[col],dy[row],dw,dh);
      }
    }
    setRectangle(s.surface,inner);
    s.surface.style.opacity=String(smooth((s.progress-.70)/.26));
    s.viewer.style.setProperty('--fv-shade',String(smooth((s.progress-.42)/.58)*.96));
    s.viewer.style.setProperty('--fv-controls',String(smooth((s.progress-.56)/.42)));
    const edgeDelta=Math.max(0,outer.x+outer.w-from.x-from.w);
    s.info.style.translate=edgeDelta.toFixed(2)+'px 0';
    s.shell.style.setProperty('--fv-chrome',String(1-smooth(s.progress/.58)));
  }

  function update(s,now) {
    if(session!==s)return;
    const span=s.reduce.matches?120:850;
    s.progress=clamp(s.progress + s.direction*Math.min(60,Math.max(0,now-s.last))/span);
    s.last=now;paint(s);
    if(s.direction<0 && s.progress<=0){
      s.face.setSourceHidden(false);
      s.finish();
      return;
    }
    if(s.direction>0 && s.progress>=1){
      s.raf=0;
      s.surface.inert=false;s.surface.style.pointerEvents='auto';
      return;
    }
    s.raf=requestAnimationFrame(time=>update(s,time));
  }

  function originalLink(url,title,short=false) {
    const a=document.createElement('a');
    a.href=url;a.target='_blank';a.rel='noopener noreferrer';
    a.className=short?'fv-original':'fv-watch';
    a.textContent=short?'新片场原页 ↗':'在新片场观看 ↗';
    a.setAttribute('aria-label','在新窗口打开《'+title+'》的新片场作品页');
    return a;
  }

  function playerSurface(player,title) {
    const surface=document.createElement('div');surface.className='fv-player';surface.inert=true;
    const url=new URL(player.shareUrl),password=url.searchParams.get('pwd');
    if(player.embedUrl){
      const frame=document.createElement('iframe');
      frame.className='fv-embed';frame.title=title+' · 新片场播放器';
      frame.setAttribute('aria-describedby','fv-player-keys');
      frame.allow='autoplay; fullscreen; picture-in-picture; encrypted-media';frame.allowFullscreen=true;
      frame.referrerPolicy='strict-origin-when-cross-origin';frame.src=player.embedUrl;
      surface.append(frame);
      return {surface,frame,password};
    }
    const note=document.createElement('div');note.className='fv-offsite';
    const label=document.createElement('p');label.textContent='前往新片场观看完整影片';
    note.append(label,originalLink(url.href,title));
    if(password){
      const code=document.createElement('small');
      code.textContent='观看密码 '+password;note.append(code);
    }
    surface.append(note);
    return {surface,frame:null,password};
  }

  function open({viewer,box,root,info,player,title,finish}){
    if(session)return false;
    const face=capture();
    const canvas=face?document.createElement('canvas'):null,ctx=canvas?.getContext('2d',{alpha:true});
    const {surface,frame,password}=playerSurface(player,title);
    const playerTools=document.createElement('div');playerTools.className='fv-tools';
    if(frame){
      if(password){
        const copy=document.createElement('button');copy.type='button';copy.className='fv-hint';
        copy.textContent='复制观看密码 '+password;
        copy.setAttribute('aria-live','polite');
        copy.addEventListener('click',async()=>{
          try{
            await navigator.clipboard.writeText(password);
            copy.textContent='已复制观看密码 '+password;
          }catch{
            copy.textContent='请手动输入观看密码 '+password;
          }
        });
        playerTools.append(copy);
      }
      const keys=document.createElement('span');keys.id='fv-player-keys';keys.className='sr';
      keys.textContent='按 Tab 移出播放器后，可按 Esc 返回作品。也可以选择右上角的关闭按钮。';
      playerTools.append(keys);
    }
    playerTools.append(originalLink(player.shareUrl,title,true));
    viewer.querySelector('.viewer-bar').insertBefore(playerTools,viewer.querySelector('#close-viewer'));
    if(!ctx){
      session={viewer,surface,frame,playerTools,finish};
      viewer.classList.add('fv-direct');
      surface.inert=false;
      box.replaceChildren(surface);viewer.showModal();
      return true;
    }
    canvas.className='fv-case';canvas.setAttribute('aria-hidden','true');
    const s={viewer,root,shell:root.closest('#experience')||root,info,surface,frame,playerTools,canvas,ctx,face,cuts:sourceCuts(face.image,face.outer,face.inner),
      reduce:matchMedia('(prefers-reduced-motion: reduce)'),progress:0,direction:1,raf:0,finish};
    session=s;s.shell.classList.add('fv-source');viewer.classList.add('fv-active');
    box.replaceChildren(canvas,surface);viewer.showModal();paint(s);face.setSourceHidden(true);
    s.redraw=()=>{
      const stage=root.getBoundingClientRect(),source=s.shell.querySelector('#film-hit').getBoundingClientRect();
      if(stage.width && stage.height && source.width && source.height){
        // The scene measures this same frame when switching between side-by-side
        // and stacked layouts. Keep the return path attached after rotation.
        const outer=rect((source.left-stage.left)/stage.width,(source.top-stage.top)/stage.height,
          source.width/stage.width,source.height/stage.height);
        const x=s.cuts.x,y=s.cuts.y,w=face.image.width,h=face.image.height;
        face.outer=outer;
        face.inner=rect(outer.x+outer.w*x[1]/w,outer.y+outer.h*y[1]/h,
          outer.w*(x[2]-x[1])/w,outer.h*(y[2]-y[1])/h);
      }
      paint(s);
    };
    window.addEventListener('resize',s.redraw);
    s.last=performance.now();s.raf=requestAnimationFrame(now=>update(s,now));
    return true;
  }

  function close() {
    const s=session;
    if(!s||s.direction<0)return;
    if(!s.face){s.finish();return;}
    s.direction=-1;s.surface.inert=true;s.surface.style.pointerEvents='none';
    s.frame?.remove();
    if(s.raf)cancelAnimationFrame(s.raf);
    s.last=performance.now();s.raf=requestAnimationFrame(now=>update(s,now));
  }

  function dispose() {
    const s=session;if(!s)return;
    session=null;
    s.frame?.remove();s.playerTools.remove();
    s.viewer.classList.remove('fv-direct');
    if(!s.face)return;
    cancelAnimationFrame(s.raf);window.removeEventListener('resize',s.redraw);
    s.face.setSourceHidden(false);s.shell.classList.remove('fv-source');s.shell.style.removeProperty('--fv-chrome');
    s.viewer.classList.remove('fv-active');s.viewer.style.removeProperty('--fv-controls');s.viewer.style.removeProperty('--fv-shade');
    s.info.style.translate='';
  }
  window.FilmViewer={open,close,dispose,get active(){return !!session;}};
})();

