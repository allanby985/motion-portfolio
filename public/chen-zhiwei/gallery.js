(() => {
  'use strict';

  let button,openPhoto,selected=-1,previous='';
  let scene={progress:0,position:0};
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
    const key=index+'/'+quad.map(q=>q.x.toFixed(6)+','+q.y.toFixed(6)).join('/');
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
    if(selected!==index){selected=index;button.setAttribute('aria-label','全屏查看'+window.PortfolioStills[index].title)}
    button.hidden=false;button.tabIndex=0;button.setAttribute('aria-hidden','false');
  }
  function init(container,onOpen){
    openPhoto=onOpen;
    button=document.createElement('button');button.type='button';button.className='sg-case';
    button.addEventListener('click',event=>{
      if(button.hidden||selected<0)return;
      event.stopPropagation();openPhoto(selected);
    });
    selected=-1;previous='';container.replaceChildren(button);render();
  }
  window.StillGallery={init,render};
})();


