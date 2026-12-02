window.PortfolioMobileLite=navigator.connection?.saveData===true ||
  (matchMedia('(pointer: coarse)').matches && Math.min(screen.width,screen.height)<=850);
window.PortfolioStills = Object.freeze([
  {title:'纯色建筑外观',src:'media/p2.jpg',preview:'media/mobile/p2.webp'},
  {title:'酒柜2',src:'media/p1.jpg',preview:'media/mobile/p1.webp'},
  {title:'蓝调窗景',src:'media/p3.jpg',preview:'media/mobile/p3.webp'},
  {title:'雪山银狐石材',src:'media/p4.jpg',preview:'media/mobile/p4.webp'},
  {title:'白色建筑立面',src:'media/p5.jpg',preview:'media/mobile/p5.webp'},
  {title:'阿玛尼灰岛台',src:'media/p6.jpg',preview:'media/mobile/p6.webp'}
].map(Object.freeze));

window.PortfolioFanLayout=(()=>{
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
const interval=(t,a,b)=>smooth((t-a)/(b-a));
const mix=(a,b,t)=>a+(b-a)*t;
const fanOrder=[0,1,5,2,4,3];
function relativeId(i,active){return (i-active+6)%6;}
function depthRank(i,active){return fanOrder.indexOf(relativeId(i,active));}
function fanShape(offset,widthFraction){
 const d=Math.abs(offset),angle=offset*.53;
 return {x:.5+Math.min(.379,widthFraction*1.22)*Math.sin(angle),
   y:.419+.255*(1-Math.cos(angle))+.052*Math.min(d,1),roll:-angle*.635,scale:1-d*.102};
}
function restingShape(i,active,widthFraction){
 const r=relativeId(i,active),offset=r>3?r-6:r;
 return fanShape(offset,widthFraction);
}
function blendShape(a,b,t){
 return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),roll:mix(a.roll,b.roll,t),scale:mix(a.scale,b.scale,t)};
}
function switchingShape(i,active,f,widthFraction){
 const start=restingShape(i,active,widthFraction),aRank=depthRank(i,active);
 if(f<=0||active>=5)return {...start,rank:aRank};
 const end=restingShape(i,active+1,widthFraction),bRank=depthRank(i,active+1);
 const rel=relativeId(i,active),between=rel>=4?rel-6-.5:rel-.5;
 const middle=fanShape(between,widthFraction),rightSide=between>0?1:-1;
 // Opposing sets move into disjoint halves of the image *before* they exchange depth lanes.
 // The same-side rank differences stay >=1 throughout the transfer.
 middle.scale*=.86;
 const halfX=.5*widthFraction*middle.scale*(Math.abs(Math.cos(middle.roll))+.74*Math.abs(Math.sin(middle.roll)));
 middle.x=rightSide<0?Math.min(middle.x,.485-halfX):Math.max(middle.x,.515+halfX);
 const into=interval(f,0,.41),cross=interval(f,.41,.59),out=interval(f,.59,1);
 const shape=f<.5?blendShape(start,middle,into):blendShape(middle,end,out);
 if(rel===4&&out>0&&out<1){
  // The remote return moves below the open fan, behind the five visible layers.
  shape.y+=Math.sin(Math.PI*out)*.175;shape.scale*=1-.39*Math.sin(Math.PI*out);
 }
 return {...shape,rank:mix(aRank,bRank,cross)};
}

// The controller supplies smoothstep(clock). Work on the physical clock here so
// the lift, camera follow and fan each keep their intended time at either end.
function timings(p,position){
 const t=p<=0?0:p>=1?1:.5-Math.sin(Math.asin(1-2*p)/3);
 const fanIndex=Math.min(5,Math.floor(position)),fraction=position-fanIndex;
 const nearest=fraction>.5?1:0,active=fanIndex+nearest;
 // When a swipe interrupts an image change, first unwind its short remaining
 // travel to the nearest resting fan, while the sleeves still have room to pass.
 const distance=Math.abs(nearest-fraction),end=1-.26*Math.sqrt(2*distance);
 const exchange=distance?mix(nearest,fraction,interval(t,end,1)):0;
 return {active,fanIndex,lift:interval(t,0,.425),turn:interval(t,.29,.755),track:interval(t,.22,.805),
  spread:interval(t,.49,end),exchange};
}
function openingArc(spread,shape){
 // Each sleeve travels a shallow arc through the air. Outer corners trail the
 // center a little before the final alignment; the endpoints stay identical.
 const reach=Math.min(1,Math.abs(shape.x-.5)/.37);
 const amount=spread-.13*reach*spread*(1-spread);
 const rise=(.007+.033*reach)*4*amount*(1-amount);
 return {amount,rise};
}
return Object.freeze({depthRank,switchingShape,timings,openingArc});
})();
