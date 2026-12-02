(function () {
  'use strict';
  var active;

  function canvas(w, h) {
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function random(seed) {
    return function () {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function stopGradient(g, stops) {
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }

  function line(ctx, points, color, width) {
    ctx.beginPath();
    points.forEach(function (point, i) {
      if (i) ctx.lineTo(point[0], point[1]);
      else ctx.moveTo(point[0], point[1]);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function makeCover() {
    var w = 760, h = 548, tex = canvas(w, h), ctx = tex.getContext('2d');
    var rand = random(71823), pixels = ctx.createImageData(w, h);
    // Fine printed grain, broader ink mottling and two naturally tapered mineral seams.
    for (var y = 0; y < h; y++) {
      var v = y / h;
      for (var x = 0; x < w; x++) {
        var u = x / w;
        var swirl = Math.sin(u * 5.1 + v * 7.3 + 0.8 * Math.sin(u * 8.6 - v * 5.5));
        var broad = Math.sin(u * 3.1 - v * 10 + swirl * 2.9);
        var seam = Math.exp(-Math.pow((v - 0.02 - 0.25 * u + 0.027 * Math.sin(u * 13)) / 0.028, 2));
        var seam2 = Math.exp(-Math.pow((v - 0.86 + 0.18 * u + 0.036 * Math.sin(u * 11)) / 0.021, 2));
        var grain = (rand() + rand() - 1) * 25;
        var c = 14 + broad * 3.2 + (seam + seam2) * (15 + 15 * rand()) + grain;
        var p = 4 * (y*w + x);
        pixels.data[p] = c;
        pixels.data[p+1] = c + 8;
        pixels.data[p+2] = c + 5;
        pixels.data[p+3] = 255;
      }
    }
    ctx.putImageData(pixels, 0, 0);
    for (var i=0; i<3500; i++) {
      var sx=rand()*w,sy=rand()*h;
      ctx.fillStyle='rgba(227,237,219,'+(0.035+rand()*.19)+')';
      ctx.fillRect(sx, sy, .4+rand()*1.7,.35+rand()*.6);
    }
    ctx.strokeStyle='rgba(233,236,224,.95)';ctx.lineWidth=2;ctx.strokeRect(1,1,w-2,h-2);
    ctx.fillStyle='#f5f5ed';
    // Original CZW ligature drawn as broad, continuous strokes for a compact name mark.
    ctx.save();
    ctx.translate(101,174);
    ctx.scale(1.08,1.08);
    ctx.fill(new Path2D('M132 14 C112 2 94 0 74 0 C29 0 0 33 0 79 C0 127 31 157 76 157 C100 157 120 151 139 137 L117 103 C106 111 94 116 79 116 C57 116 45 102 45 78 C45 56 59 42 80 42 C96 42 107 47 119 56 Z'));
    ctx.fill(new Path2D('M142 3 L290 3 L290 31 L214 114 L287 114 L287 153 L137 153 L137 125 L216 41 L142 41 Z'));
    ctx.fill(new Path2D('M298 3 L344 3 L365 100 L391 20 L425 20 L450 100 L474 3 L519 3 L476 153 L431 153 L408 86 L385 153 L340 153 Z'));
    ctx.restore();
    ctx.textAlign='center';ctx.fillStyle='#eceee5';ctx.font='500 25px "Microsoft YaHei", sans-serif';
    var label='产品动画作品集', gap=9;
    var widths=Array.from(label,function(c){return ctx.measureText(c).width;});
    var total=widths.reduce(function(a,b){return a+b;},0)+gap*(widths.length-1);
    var start=(w-total)/2;
    Array.from(label).forEach(function(ch,i){ctx.fillText(ch,start+widths[i]/2,389);start+=widths[i]+gap;});
    var dot=ctx.createRadialGradient(w-50,39,1,w-48,43,18);
    stopGradient(dot,[[0,'#d1d4c7'],[.75,'#afb3a8'],[1,'#8e9488']]);
    ctx.fillStyle=dot;ctx.beginPath();ctx.arc(w-48,44,16,0,Math.PI*2);ctx.fill();
    return tex;
  }

  function glassTexture() {
    var w=420,h=325,tex=canvas(w,h),ctx=tex.getContext('2d'),r=random(236);
    var body=ctx.createLinearGradient(10,24,380,310);
    stopGradient(body,[[0,'rgba(255,254,245,.77)'],[.07,'rgba(242,238,220,.70)'],
      [.19,'rgba(233,225,203,.53)'],[.53,'rgba(245,243,231,.59)'],
      [.84,'rgba(219,215,192,.52)'],[.97,'rgba(252,252,240,.90)'],[1,'rgba(218,217,198,.73)']]);
    ctx.fillStyle=body;ctx.fillRect(3,3,w-6,h-6);
    // Refractive broad reflections are strongest toward the top and the side walls.
    var shine=ctx.createLinearGradient(0,0,w*.4,h);
    stopGradient(shine,[[0,'rgba(255,255,255,.86)'],[.16,'rgba(255,255,255,.18)'],
      [.35,'rgba(255,255,255,0)'],[.70,'rgba(255,255,254,0)'],[.90,'rgba(255,255,254,.56)'],[1,'rgba(255,255,254,.09)']]);
    ctx.fillStyle=shine;ctx.fillRect(5,4,w-11,h-8);
    var spec=ctx.createRadialGradient(112,81,3,110,84,157);
    stopGradient(spec,[[0,'rgba(255,255,247,.14)'],[.56,'rgba(255,255,245,.04)'],[.73,'rgba(240,236,210,.19)'],[.86,'rgba(198,192,165,.085)'],[1,'rgba(238,238,226,0)']]);
    ctx.fillStyle=spec;ctx.fillRect(9,8,w-18,h-17);
    // Milled lips and the narrow return edge reflect slightly different studio lights.
    line(ctx,[[13,h-17],[169,h-17],[178,h-22],[w-19,h-22]],'rgba(149,145,120,.23)',1.2);
    line(ctx,[[11,h-16],[168,h-16],[179,h-20],[w-19,h-20]],'rgba(255,255,242,.91)',1.7);
    var lip=ctx.createLinearGradient(w-17,0,w-6,0);
    stopGradient(lip,[[0,'rgba(247,246,231,0)'],[.42,'rgba(239,237,217,.64)'],[.61,'rgba(177,176,153,.43)'],[1,'rgba(255,255,244,.84)']]);
    ctx.fillStyle=lip;ctx.fillRect(w-17,7,11,h-15);
    var strip=ctx.createLinearGradient(0,0,21,0);
    stopGradient(strip,[[0,'rgba(165,151,116,.28)'],[.30,'rgba(255,255,244,.88)'],[.55,'rgba(200,190,161,.57)'],[1,'rgba(250,248,232,0)']]);
    ctx.fillStyle=strip;ctx.fillRect(2,6,22,h-13);
    ctx.strokeStyle='rgba(255,255,253,.91)';ctx.lineWidth=5;ctx.strokeRect(4,4,w-9,h-9);
    ctx.strokeStyle='rgba(151,146,123,.48)';ctx.lineWidth=1.4;ctx.strokeRect(9,9,w-20,h-19);
    line(ctx,[[3,h-3],[w-5,h-3],[w-5,5]],'rgba(181,177,149,.68)',2);
    line(ctx,[[10,12],[w*.42,12],[w*.46,15],[w*.88,15],[w*.94,11]],'rgba(255,255,255,.82)',2);
    var sheen=ctx.createLinearGradient(21,0,100,32);
    stopGradient(sheen,[[0,'rgba(255,255,251,.89)'],[1,'rgba(255,255,245,.25)']]);
    ctx.fillStyle=sheen;ctx.fillRect(28,35,7,102);
    ctx.fillStyle='rgba(255,255,255,.84)';ctx.fillRect(42,35,2,28);
    for(var i=0;i<5;i++)ctx.fillRect(42,67+i*9,2,3);
    ctx.save();ctx.translate(50,138);ctx.rotate(-Math.PI*.5);
    ctx.font='bold 10px Arial,sans-serif';ctx.fillText('CZW',0,0);ctx.restore();
    ctx.save();ctx.translate(103,57);ctx.lineWidth=9;ctx.lineCap='round';
    ctx.strokeStyle='rgba(255,255,249,.95)';
    ctx.beginPath();ctx.moveTo(27,18);ctx.bezierCurveTo(1,4,-8,43,15,44);ctx.bezierCurveTo(28,45,36,21,49,18);ctx.bezierCurveTo(67,13,76,33,63,42);ctx.bezierCurveTo(49,51,40,31,26,24);ctx.stroke();
    ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(13,24);ctx.lineTo(13,33);ctx.moveTo(8,28.5);ctx.lineTo(18,28.5);ctx.stroke();ctx.restore();
    [[394,20],[21,298]].forEach(function(pt){
      var g=ctx.createRadialGradient(pt[0]-1,pt[1]-1,1,pt[0],pt[1],4);
      stopGradient(g,[[0,'#fafaf0'],[.55,'#bdbca9'],[1,'#858679']]);
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(pt[0],pt[1],3.3,0,Math.PI*2);ctx.fill();
    });
    for (var j=0;j<800;j++){ctx.fillStyle='rgba(255,255,245,'+(r()*.18)+')';ctx.fillRect(r()*w,r()*h,.9,.7);}
    return tex;
  }

  function drawOptics() {
    var c = document.querySelector('.plate-optics');
    if (!c) return;
    // Render once at delivery resolution; the lettering above stays native selectable text.
    var W=1480,H=1150, k=c.getContext('2d'); c.width=W;c.height=H;
    var base=k.createLinearGradient(0,0,W,H);
    stopGradient(base,[[0,'#f4f4eb'],[.40,'#e8e8dc'],[.74,'#d8dacf'],[1,'#e8e8de']]);
    k.fillStyle=base;k.fillRect(0,0,W,H);
    var cx=W*.838,cy=H*.495,r=H*.455;
    k.save();k.beginPath();k.arc(cx,cy,r,0,Math.PI*2);k.clip();
    var con=k.createConicGradient(-.24,cx,cy);
    stopGradient(con,[[0,'#c4c5b7'],[.065,'#e0e1d4'],[.14,'#f7f5e7'],[.235,'#d2c7ac'],[.33,'#e1dbcb'],[.45,'#c8cbbf'],[.50,'#edf0e8'],[.575,'#d4d6c8'],[.62,'#f3ecda'],[.715,'#cdc4a7'],[.78,'#efefe2'],[.9,'#d1d2c4'],[1,'#c4c5b7']]);
    k.fillStyle=con;k.fillRect(cx-r,cy-r,2*r,2*r);
    for(var rr=r*.22;rr<=r;rr+=4.7){
      k.strokeStyle= 'rgba(99,102,86,'+(.10+.075*(.5+.5*Math.sin(rr*.034)))+')';
      k.lineWidth=.8;k.beginPath();k.arc(cx,cy,rr,0,Math.PI*2);k.stroke();
    }
    [r*.223,r*.241,r*.28,r*.965,r*.973,r*.988].forEach(function(rr,j){
      k.strokeStyle=j%2?'rgba(255,255,244,.8)':'rgba(116,116,97,.42)';
      k.lineWidth=j%2?2:2.6;k.beginPath();k.arc(cx,cy,rr,0,Math.PI*2);k.stroke();
    });
    var inner=k.createRadialGradient(cx,cy,0,cx,cy,r*.22);
    stopGradient(inner,[[0,'#c9ccbb'],[.22,'#f4f4e9'],[.37,'#c7c8b9'],[.39,'#e9ebdd'],[.67,'#d2d6c3'],[.91,'#ecebde'],[.97,'#bdbea8'],[1,'#dbdecf']]);
    k.fillStyle=inner;k.beginPath();k.arc(cx,cy,r*.22,0,Math.PI*2);k.fill();k.restore();
    // Honeycomb etching is concentrated on the outer right corner.
    k.lineWidth=1.6;
    for(var row=0;row<15;row++)for(var col=0;col<15;col++){
      var hx=W*.48+col*58+(row%2)*29,hy=H*.19+row*50;
      k.strokeStyle='rgba(255,255,249,'+(.11+.33*Math.max(0,(hx-W*.55)/(W*.45)))+')';
      k.beginPath();for(var i=0;i<6;i++){
        var a=(i-.5)*Math.PI/3;
        var xx=hx+33.5*Math.cos(a),yy=hy+33.5*Math.sin(a);
        if(i)k.lineTo(xx,yy);else k.moveTo(xx,yy);
      }k.closePath();k.stroke();
    }
    var wash=k.createLinearGradient(W*.24,0,W*.88,0);
    stopGradient(wash,[[0,'rgba(246,246,235,.97)'],[.38,'rgba(243,244,233,.92)'],[.68,'rgba(238,239,228,.53)'],[1,'rgba(245,244,234,.08)']]);
    k.fillStyle=wash;k.fillRect(0,0,W,H);
    var glow=k.createLinearGradient(0,0,0,H);
    stopGradient(glow,[[0,'rgba(255,255,248,.65)'],[.15,'rgba(255,255,250,.09)'],[.65,'rgba(255,255,248,0)'],[1,'rgba(250,249,235,.43)']]);
    k.fillStyle=glow;k.fillRect(0,0,W,H);
    line(k,[[W*.042,H*.032],[W*.25,H*.032],[W*.277,H*.047],[W*.56,H*.047]],'rgba(164,163,142,.46)',1.4);
    line(k,[[W*.47,H*.951],[W*.80,H*.951],[W*.835,H*.928],[W*.963,H*.928]],'rgba(160,161,137,.50)',1.35);
    k.fillStyle='rgba(190,164,105,.66)';k.fillRect(W*.867,H*.906,W*.073,4);
  }


  // The rail advances by one identical sleeve per repeat. At the seam each sleeve
  // takes its neighbour's place; both ends of the drawn rail are outside the frame.
  function sleevePose(slot) {
    var depth=Math.exp(slot/15.3), d=depth-1;
    var x=-13.25+17.4*d;
    var y=.392+.053*d+.024*d*d+.007*d*d*d;
    var width=5.1*depth;
    var sx=width/21;
    var shearX=-.045-.063*Math.min(3,d);
    var shearY=-.13+.036*Math.min(3,d);
    return 'translate3d('+x.toFixed(5)+'cqw,calc('+y.toFixed(5)+' * var(--hero-rail-height,56.25cqw)),0) matrix('+sx.toFixed(6)+','+
      (sx*shearY).toFixed(6)+','+(sx*shearX).toFixed(6)+','+(sx*(.92+.027*Math.min(3,d))).toFixed(6)+',0,0)';
  }

  function init(container) {
    if (!container) return null;
    if (active) active.destroy();
    var paper=container.parentElement.querySelector('.resume-frame');
    var glass=glassTexture(),cover=makeCover(),rail=document.createElement('div');
    rail.className='czw-case-rail';
    rail.setAttribute('aria-hidden','true');
    var layer=document.createElement('div');
    layer.className='czw-case-art';
    layer.appendChild(rail);
    cover.className='czw-title-cover';cover.setAttribute('aria-hidden','true');layer.appendChild(cover);
    container.appendChild(layer);
    drawOptics();
    var sheen=null;
    if(paper){
      sheen=document.createElement('div');sheen.className='czw-plate-window';sheen.setAttribute('aria-hidden','true');
      var ray=document.createElement('i');sheen.appendChild(ray);paper.insertBefore(sheen,paper.querySelector('.resume-paper'));
    }
    var preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    var textures='url("'+glass.toDataURL('image/png')+'")',motions=[];
    var fragment=document.createDocumentFragment();
    for(var n=0;n<=26;n++){
      var tile=document.createElement('span');tile.className='czw-clear-sleeve';
      tile.style.backgroundImage=textures;tile.style.transform=sleevePose(n);
      if(n<14)tile.style.filter='blur('+((14-n)*.029).toFixed(3)+'cqw)';
      fragment.appendChild(tile);
      var frames=[];
      for(var j=0;j<=6;j++)frames.push({offset:j/6,transform:sleevePose(n+j/6)});
      var motion=tile.animate(frames,{duration:2460,iterations:Infinity,easing:'linear',fill:'both'});
      motion.pause();motion.currentTime=0;motions.push(motion);
    }
    rail.appendChild(fragment);
    if(sheen){
      var refraction=sheen.firstChild.animate([
        {offset:0,transform:'translateX(-105%) skewX(-19deg)',opacity:0},
        {offset:.065,transform:'translateX(-59%) skewX(-19deg)',opacity:.72},
        {offset:.21,transform:'translateX(113%) skewX(-19deg)',opacity:.56},
        {offset:.29,transform:'translateX(185%) skewX(-19deg)',opacity:0},
        {offset:1,transform:'translateX(185%) skewX(-19deg)',opacity:0}
      ],{duration:11700,iterations:Infinity,fill:'both',easing:'linear'});
      refraction.pause();refraction.currentTime=0;motions.push(refraction);
    }
    var optics=paper&&paper.querySelector('.plate-optics');
    var entrance=optics&&optics.animate([{opacity:.54},{opacity:1}],{duration:930,easing:'cubic-bezier(.22,.66,.27,1)',fill:'both'});
    if(entrance){entrance.pause();entrance.currentTime=preference.matches?930:0;}
    var playerOn=false,phase=0,destroyed=false;
    function sync(){
      var play=!destroyed&&!document.hidden&&!preference.matches&&phase<.012;
      if(play===playerOn)return;
      playerOn=play;
      if(entrance){
        if(preference.matches){entrance.pause();entrance.currentTime=930;}
        else if(play)entrance.play();
        else entrance.pause();
      }
      for(var i=0;i<motions.length;i++){
        if(play)motions[i].play();
        else motions[i].pause();
      }
    }
    function render(state){
      var v=Number((state||{}).progress);
      phase=Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
      layer.hidden=phase>.999;
      if(phase>.999 && entrance && !preference.matches){entrance.pause();entrance.currentTime=0;}
      var exit=phase*phase;
      layer.style.opacity=String(1-Math.min(1,exit*1.3));
      layer.style.transform=exit ? 'translateY('+(-12*exit).toFixed(3)+'%)':'none';
      sync();
    }
    function onPreference(){
      if(preference.matches){motions.forEach(function(a){a.currentTime=0;});if(entrance){entrance.pause();entrance.currentTime=930;}}
      sync();
    }
    preference.addEventListener('change',onPreference);
    document.addEventListener('visibilitychange',sync);
    function destroy(){
      destroyed=true;if(entrance)entrance.cancel();motions.forEach(function(m){m.cancel();});motions.length=0;
      document.removeEventListener('visibilitychange',sync);
      preference.removeEventListener('change',onPreference);
      layer.remove();if(sheen)sheen.remove();
      if(active&&active.destroy===destroy)active=null;
    }
    active={render:render,destroy:destroy};sync();return active;
  }
  window.HeroArt={init:init,render:function(state){if(active)active.render(state);}};
})();
