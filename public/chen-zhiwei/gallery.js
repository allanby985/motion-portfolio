(() => {
  'use strict';

  const scriptUrl = new URL(document.currentScript.src);
  const base = new URL('.', scriptUrl);
  const catalog = window.PortfolioStills;
  const labels = catalog.map(item=>item.title);
  const count = labels.length;
  const clamp = value => Math.min(1, Math.max(0, value));
  const mix = (start, end, amount) => start + (end - start) * amount;
  let mount;
  let stage;
  let cases = [];
  let observer;
  let scene = { progress: 0, position: 0 };
  let size = { width: 0, height: 0, cardWidth: 0, cardHeight: 0 };
  let previous = '';
  let openPhoto;
  let flatStage;
  let shelfSway=0;
  let decodingFallbackPhotos=false;
  let requested=false;

  function loadStyle() {
    const url = new URL('gallery.css', base);
    const present = [...document.querySelectorAll('link[rel~="stylesheet"][href]')].some(link => {
      const loaded = new URL(link.href);
      return loaded.origin === url.origin && loaded.pathname === url.pathname;
    });
    if (present) return;
    if (scriptUrl.searchParams.has('v')) url.searchParams.set('v', scriptUrl.searchParams.get('v'));
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = url.href;
    document.head.append(stylesheet);
  }

  function makeCase(label, index) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sg-case';
    button.setAttribute('aria-label', '全屏查看' + label);
    button.tabIndex = -1;
    button.innerHTML = `
      <span class="sg-body" aria-hidden="true">
        <span class="sg-disc"></span>
        <span class="sg-photo"><img alt="" decoding="async" draggable="false"></span>
        <span class="sg-spine"></span>
        <span class="sg-stud sg-top"></span><span class="sg-stud sg-bottom"></span>
        <span class="sg-print"><span class="sg-print-title"></span><span class="sg-print-id"></span></span>
        <span class="sg-glint"></span>
      </span>`;
    button.querySelector('.sg-print-title').textContent = label;
    button.querySelector('.sg-print-id').textContent = String(index + 1).padStart(2, '0') + ' / 06';
    button.addEventListener('click', event => {
      if (button.tabIndex !== 0) return;
      event.stopPropagation();
      if (openPhoto) openPhoto(index);
    });
    stage.appendChild(button);
    return { button, photo: button.querySelector('.sg-photo') };
  }

  function sleeveWidth(width,height) {
    return Math.min(width*(width/height<=1.1?.76:.391),height*.75);
  }

  function viewportShape(index,active,exchange,widthFraction,aspect) {
    const shape=switchingShape(index,active,exchange,widthFraction);
    if(aspect<=1.1)shape.y=.419+(shape.y-.419)*Math.min(1,aspect/.95);
    return shape;
  }

  function measure() {
    const width = mount.clientWidth;
    const height = mount.clientHeight;
    if (width < 1 || height < 1) return;
    const cardWidth = sleeveWidth(width,height);
    const cardHeight = cardWidth * .6875;
    size = { width, height, cardWidth, cardHeight };
    stage.style.setProperty('--sg-case-w', cardWidth + 'px');
    stage.style.setProperty('--sg-case-h', cardHeight + 'px');
    stage.style.setProperty('--sg-project', Math.max(680, width * 1.45) + 'px');
    previous = '';
    draw();
  }

  // Map the DOM sleeve to the four projected corners of the physical case.
  function projectQuad(quad, width, height) {
    const [a, b, c, d] = quad;
    const x1 = b.x - c.x, x2 = d.x - c.x;
    const y1 = b.y - c.y, y2 = d.y - c.y;
    const x3 = a.x - b.x + c.x - d.x;
    const y3 = a.y - b.y + c.y - d.y;
    const det = x1 * y2 - x2 * y1;
    if (Math.abs(det) < .00001) return null;
    const g = (x3 * y2 - x2 * y3) / det;
    const k = (x1 * y3 - x3 * y1) / det;
    const matrix = [
      (b.x - a.x + g*b.x)/width, (b.y - a.y + g*b.y)/width, 0, g/width,
      (d.x - a.x + k*d.x)/height, (d.y - a.y + k*d.y)/height, 0, k/height,
      0, 0, 1, 0, a.x, a.y, 0, 1
    ];
    return 'matrix3d(' + matrix.map(n => n.toFixed(8)).join(',') + ')';
  }

  const {depthRank,switchingShape,timings,openingArc}=window.PortfolioFanLayout;

  function prepare() {
    requested=true;
    if (!cases.length || decodingFallbackPhotos || !(window.PortfolioMobileLite || window.ArchiveStage?.failed)) return;
    decodingFallbackPhotos=true;
    // Each small photograph already includes its printed sleeve. Load the
    // gallery when its aisle is selected, while the camera is still moving.
    cases.forEach(({button,photo},index)=>{
      const item=catalog[index], preview=new Image();
      const sleeve=item.src.replace(/p(\d+)\.jpg$/,'sleeve$1.webp');
      preview.alt='';preview.decoding='async';preview.draggable=false;
      preview.onerror=()=>{photo.firstElementChild.src=new URL(item.preview||item.src,base).href};
      preview.onload=()=>{
        const body=button.querySelector('.sg-body');
        body.replaceChildren(preview);body.classList.add('sg-flat-preview');
        button.classList.add('sg-rasterized');
      };
      preview.src=new URL(sleeve,base).href;
    });
  }

  function fallbackQuad(p,i,w,h,timing,shape) {
    const {width,height}=size;
    const {active,lift,turn,spread,track}=timing;
    const rank=depthRank(i,active);
    // Upper-left corners measured on the six physical shelf fronts in the
    // waiting plate. The photographed sleeves and these faces share the lift.
    const top=[.515234,.545067,.565877,.563482,.560934,.564459][rank];
    const x=.322070-rank*.0407826;
    const y=top+(.364223-.7168)*lift+.514681*track+shelfSway*.0060444*(1-track);
    const rackWidth=Math.max(width,height*16/9),rackHeight=rackWidth*9/16;
    const rackX=(width-rackWidth)*.414,rackY=(height-rackHeight)*.5;
    const start=[[0,0],[.197619,-.190359],[.197619,.286915],[0,.477274]]
      .map(([dx,dy])=>({x:rackX+(x+dx)*rackWidth,y:rackY+(y+dy)*rackHeight}));
    const arc=openingArc(spread,shape),cos=Math.cos(-shape.roll*arc.amount),sin=Math.sin(-shape.roll*arc.amount);
    return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([dx,dy],j)=>{
      const px=width*.5+dx*w/2-rank*w*.007,py=height*.419+dy*h/2-rank*h*.006;
      const amount=arc.amount,scale=mix(1,shape.scale,amount);
      const xx=dx*w*.5*scale,yy=dy*h*.5*scale;
      // Rotate the opening fan in its common front plane and retain the
      // remaining oblique displacement until the whole deck finishes turning.
      const centerX=mix(px-dx*w/2,width*shape.x,amount);
      const centerY=mix(py-dy*h/2,height*shape.y,amount)-arc.rise*height;
      return {x:centerX+cos*xx-sin*yy+(start[j].x-px)*(1-turn),
              y:centerY+sin*xx+cos*yy+(start[j].y-py)*(1-turn)};
    });
  }

  function draw() {
    const {width,height,cardWidth:w,cardHeight:h}=size;
    if(!w)return;
    const p=clamp(scene.progress),position=Math.min(count-1,Math.max(0,scene.position));
    const origins=window.ArchiveStage?.galleryOrigins?.();
    const solid=origins?.length===count&&origins.every(o=>o?.solid&&o?.quad?.length===4);
    if(!solid){
      if(requested&&!decodingFallbackPhotos)prepare();
      flatStage ||= document.querySelector('.flat-stage');
      shelfSway=Number(flatStage?.style.getPropertyValue('--sway'))||0;
    }
    const key=[p,position,w,h,solid,!solid&&p>0&&p<1?shelfSway:0].join('|');
    if(key===previous)return;previous=key;
    stage.dataset.solid=solid?'true':'false';
    const timing=timings(p,position),middle=Math.round(position),rise=timing.lift;
    if(!solid&&flatStage){
      flatStage.style.setProperty('--rack-lift',rise);
      flatStage.style.setProperty('--rack-track',timing.track);
      flatStage.style.setProperty('--rack-camera',.364223*rise+.514681*timing.track);
    }
    for(let i=0;i<count;i++){
      const shape=viewportShape(i,timing.fanIndex,timing.exchange,w/width,width/height);
      const quad=solid?origins[i].quad.map(q=>({x:q.x*width,y:q.y*height})):fallbackQuad(p,i,w,h,timing,shape);
      const matrix=projectQuad(quad,w,h);
      const {button,photo}=cases[i];
      if(matrix)button.style.transform=matrix;
      button.style.visibility=matrix?'visible':'hidden';
      button.style.zIndex=String(1000-Math.round((solid?origins[i].layer:shape.rank)*100));
      button.style.opacity='1';
      if(!solid&&rise<1){
        const rank=depthRank(i,timing.active);
        button.style.clipPath=window.ArchiveStage?.galleryClip?.(rank,quad,w,h,timing)
          || 'inset(0 0 '+((1-rise)*100).toFixed(2)+'% 0)';
      }else button.style.clipPath='';
      button.style.setProperty('--sg-blank',(1-rise).toFixed(3));
      photo.style.opacity='1';
      const selected=middle===i&&p>.995;
      button.style.pointerEvents=selected?'auto':'none';
      button.tabIndex=selected?0:-1;
      button.setAttribute('aria-hidden',selected?'false':'true');
    }
  }

  function init(container, onOpen) {
    if (!container) return;
    loadStyle();
    if (observer) observer.disconnect();
    if (stage) stage.remove();
    mount = container;
    openPhoto = onOpen;
    stage = document.createElement('div');
    stage.className = 'sg-stage';
    stage.setAttribute('role', 'group');
    stage.setAttribute('aria-label', '图片作品');
    mount.append(stage);
    decodingFallbackPhotos=false;requested=false;
    cases = labels.map(makeCase);
    observer = new ResizeObserver(measure);
    observer.observe(mount);
    measure();
  }

  function render({ progress = 1, position = 0 } = {}) {
    scene = { progress, position };
    if (stage) draw();
  }

  window.StillGallery = { init, render, prepare, sleeveWidth, viewportShape };
})();


