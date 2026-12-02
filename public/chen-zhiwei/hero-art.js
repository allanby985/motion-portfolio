(function () {
  'use strict';
  var active;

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
    var layer=container.querySelector('.czw-case-art'),rail=container.querySelector('.czw-case-rail');
    var sheen=null;
    if(paper){
      sheen=document.createElement('div');sheen.className='czw-plate-window';sheen.setAttribute('aria-hidden','true');
      var ray=document.createElement('i');sheen.appendChild(ray);paper.insertBefore(sheen,paper.querySelector('.resume-paper'));
    }
    var preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    var motions=[];
    var fragment=document.createDocumentFragment();
    for(var n=0;n<=26;n++){
      var tile=document.createElement('span');tile.className='czw-clear-sleeve';
      tile.style.transform=sleevePose(n);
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
      rail.replaceChildren();layer.hidden=false;layer.style.opacity='';layer.style.transform='';if(sheen)sheen.remove();
      if(active&&active.destroy===destroy)active=null;
    }
    active={render:render,destroy:destroy};sync();return active;
  }
  window.HeroArt={init:init,render:function(state){if(active)active.render(state);}};
})();
