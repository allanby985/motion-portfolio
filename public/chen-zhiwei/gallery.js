(() => {
  'use strict';

  let button,openPhoto,selected=-1,previous='';
  let scene={progress:0,position:0};
  // Keep the already decoded preview when the WebGL stage takes over.
  const photos=[];
  function photo(index){
    if(photos[index])return photos[index];
    const image=new Image();
    image.alt='';image.decoding='async';image.style.visibility='hidden';
    const item=photos[index]={image,status:'loading'};
    item.firstAttempt=new Promise(resolve=>{item.finish=resolve});
    image.onload=()=>photoLoaded(index,image);
    image.onerror=()=>{
      if(item.image!==image)return;
      item.status='error';item.finish();render();
    };
    image.src=window.PortfolioStills[index].src;
    return item;
  }
  function retry(index){
    const item=photo(index);
    if(item.status!=='error')return;
    item.status='loading';render();
    item.image.src=window.PortfolioStills[index].src;
  }
  function photoLoaded(index,image){
    const item=photos[index];
    if(!item||item.status==='ready')return;
    if(!image?.naturalWidth){retry(index);return}
    // A full-screen retry can succeed even if the first request failed.
    if(image!==item.image){
      if(item.image.isConnected)item.image.replaceWith(image);
      item.image=image;
    }
    image.hidden=false;image.style.visibility='';
    item.status='ready';item.apply?.(image);item.finish();render();
  }
  function bindTexture(index,apply){
    const item=photo(index);
    item.apply=apply;
    if(item.status==='ready')apply(item.image);
    return item.firstAttempt;
  }
  function render(next=scene){
    scene=next;
    if(!button)return;
    const index=Math.round(scene.position);
    const quad=scene.progress>.995&&window.ArchiveStage?.galleryOrigins()?.[index]?.quad;
    if(!quad||quad.length!==4){
      if(!button.hidden){button.hidden=true;button.tabIndex=-1;button.setAttribute('aria-hidden','true')}
      previous='';
      return;
    }
    const {status}=photo(index);
    const key=index+'/'+status+'/'+quad.map(q=>q.x.toFixed(6)+','+q.y.toFixed(6)).join('/');
    if(key===previous)return;
    previous=key;
    const xs=quad.map(q=>q.x),ys=quad.map(q=>q.y);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    if(w<=0||h<=0)return;
    // Only the active physical photograph is actionable. The WebGL scene
    // renders all six sleeves, including the ones partially hidden behind it.
    button.style.left=(x*100)+'%';button.style.top=(y*100)+'%';
    button.style.width=(w*100)+'%';button.style.height=(h*100)+'%';
    button.style.clipPath='polygon('+quad.map(q=>((q.x-x)*100/w)+'% '+((q.y-y)*100/h)+'%').join(',')+')';
    if(selected!==index||button.dataset.status!==status){
      selected=index;
      button.dataset.status=status;
      button.textContent=status==='error'?'图片加载失败，点击重试':status==='loading'?'正在加载图片…':'';
      button.setAttribute('aria-busy',String(status==='loading'));
      button.setAttribute('aria-label',(status==='error'?'重新加载':'全屏查看')+window.PortfolioStills[index].title);
    }
    button.hidden=false;button.tabIndex=0;button.setAttribute('aria-hidden','false');
  }
  function init(container,onOpen){
    openPhoto=onOpen;
    button=document.createElement('button');button.type='button';button.className='sg-case';
    button.addEventListener('click',event=>{
      if(button.hidden||selected<0)return;
      event.stopPropagation();
      if(photo(selected).status==='error')retry(selected);
      else openPhoto(selected);
    });
    selected=-1;previous='';container.replaceChildren(button);render();
  }
  window.StillGallery={init,render,photoLoaded,bindTexture,image:index=>photo(index).image};
})();


