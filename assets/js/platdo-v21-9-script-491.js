
/* PLATDO City: text on signs (V19.8). Game only. One way for every sign to put its words on: measure the real text, make
 * it as big as it was meant to be but never wider than its space, and when a long name would have to shrink a lot, put it
 * on two lines instead. Letters are never squeezed (no maxWidth squashing) and never cut off.
 * - fit(g, text, o): draws the text. o = {x, y, w (the widest it may be), h (the tallest, optional), size (the size it was
 *   designed at, px), min (smallest size, px), font (size => CSS font string), lines (1 or 2), gap (line spacing)}. The
 *   text is drawn with the context's own fillStyle, textAlign and textBaseline; y is where a single line would go.
 *   Returns {size, rows}.
 * - fitTexture(tex, w, h, clear): a sign picture shown on a w x h panel: when the picture's shape is more than 15 % off
 *   the panel's, a copy at the panel's shape is made with the picture centred in it at its own proportions (so letters
 *   are not stretched or squashed), the rest filled with the sign's own edge colour (or left clear).
 * - fitMaterial(mat, w, h): the same for a material's picture (a new material when it changes; the old one stays as it is).
 * - The developer view: localStorage 'platdo:signDebug' = '1' (or CitySignText.debug = true before the City is built)
 *   outlines each fitted text box in red on its sign, with the size it had to shrink to; report lists every fit. */
(function(root){'use strict';
const S={debug:false,report:[]};
try{S.debug=root.localStorage?.getItem('platdo:signDebug')==='1';}catch(_){}
const fontOf=(o,size)=>typeof o.font==='function'?o.font(size):String(o.font||'{size}px sans-serif').replace('{size}',size);
/* the room a line needs from its anchor: the real ink (script and italic letters reach past the measured width), both sides
    of the anchor when centred */
function width(g,o,t,size){g.font=fontOf(o,size);const m=g.measureText(t),L=Math.max(0,m.actualBoundingBoxLeft||0),R=Math.max(0,m.actualBoundingBoxRight||0),al=g.textAlign;
 return al==='center'?Math.max(m.width,2*L,2*R):(al==='right'||al==='end')?Math.max(m.width,L):Math.max(m.width,R);}
function fit(g,text,o={}){
 const s=String(text??''),start=Math.max(1,o.size||40),min=Math.max(6,o.min||Math.round(start*.3)),maxW=Math.max(1,o.w||g.canvas.width),maxH=o.h>0?o.h:Infinity,gap=o.gap||1.08;
 if(!s.trim())return{size:start,rows:[]};
 // one line: as big as designed, or as big as fits (text width grows with its size)
 const w1=width(g,o,s,start);let one=Math.min(start,Math.floor(start*maxW/Math.max(1,w1)),Math.floor(maxH/1.0));
 while(one>min&&width(g,o,s,one)>maxW)one--;
 let best={size:Math.max(min,one),rows:[s]};
 // two lines, when the name has words and one line would have to shrink to less than four fifths
 if((o.lines||1)>1&&one<start*.8&&/\s/.test(s.trim())){
  const words=s.trim().split(/\s+/);let pick=null;
  for(let i=1;i<words.length;i++){const a=words.slice(0,i).join(' '),b=words.slice(i).join(' '),wa=width(g,o,a,start),wb=width(g,o,b,start),k=Math.min(start,Math.floor(start*maxW/Math.max(wa,wb,1)),Math.floor(maxH/(2*gap)));if(!pick||k>pick.size)pick={size:k,rows:[a,b]};}
  if(pick){while(pick.size>min&&Math.max(width(g,o,pick.rows[0],pick.size),width(g,o,pick.rows[1],pick.size))>maxW)pick.size--;if(pick.size>best.size*1.15)best=pick;}
 }
 g.font=fontOf(o,best.size);const x=o.x??g.canvas.width/2,y=o.y??g.canvas.height/2;
 if(best.rows.length===1)g.fillText(best.rows[0],x,y);
 else{const lh=best.size*gap;g.fillText(best.rows[0],x,y-lh/2);g.fillText(best.rows[1],x,y+lh/2);}
 if(S.report.length<800)S.report.push({text:s,canvas:g.canvas.width+'x'+g.canvas.height,size:best.size,designed:start,rows:best.rows.length});
 if(S.debug){g.save();g.setTransform(g.getTransform());g.strokeStyle='#ff2a2a';g.lineWidth=3;g.setLineDash([10,6]);const al=g.textAlign,left=al==='center'?x-maxW/2:(al==='right'||al==='end')?x-maxW:x,hh=Number.isFinite(maxH)?maxH:best.size*best.rows.length*gap;g.strokeRect(left,y-hh/2-(g.textBaseline==='middle'?0:hh/2),maxW,hh);if(best.size<start){g.setLineDash([]);g.fillStyle='#ff2a2a';g.font='bold 18px sans-serif';g.textAlign='left';g.textBaseline='top';g.fillText(best.size+'/'+start+'px'+(best.rows.length>1?' 2 lines':''),left+4,4);}g.restore();}
 return best;
}
function edgeColour(img){try{const g=img.getContext('2d'),d=g.getImageData(1,Math.floor(img.height/2),1,1).data;return d[3]<20?null:'rgba('+d[0]+','+d[1]+','+d[2]+','+(d[3]/255).toFixed(3)+')';}catch(_){return null;}}
function fitCanvas(img,w,h,clear){
 const want=w/h,have=img.width/img.height,k=want/have;if(!(w>0&&h>0)||(k<1.15&&k>1/1.15))return null;
 let cw=img.width,ch=img.height;if(k>1)cw=Math.round(ch*want);else ch=Math.round(cw/want);
 const sc=Math.min(1,4096/cw,4096/ch),c=root.document.createElement('canvas');c.width=Math.max(2,Math.round(cw*sc));c.height=Math.max(2,Math.round(ch*sc));const g=c.getContext('2d');
 const fill=clear?null:edgeColour(img);if(fill){g.fillStyle=fill;g.fillRect(0,0,c.width,c.height);}
 const dw=img.width*sc,dh=img.height*sc;g.drawImage(img,(c.width-dw)/2,(c.height-dh)/2,dw,dh);return c;
}
function fitTexture(tex,w,h,clear){
 const img=tex?.image;if(!img||!root.HTMLCanvasElement||!(img instanceof root.HTMLCanvasElement))return tex;const c=fitCanvas(img,w,h,clear);if(!c)return tex;
 const t=tex.clone();t.image=c;t.needsUpdate=true;return t;
}
const made=new WeakMap();
function fitMaterial(mat,w,h){
 const map=mat?.map;if(!map)return mat;const key=(w/h).toFixed(2),cache=made.get(mat)||new Map();if(cache.has(key))return cache.get(key);
 const t=fitTexture(map,w,h,!!mat.transparent);let out=mat;if(t!==map){out=mat.clone();out.map=t;}cache.set(key,out);made.set(mat,cache);return out;
}
root.CitySignText={fit,fitTexture,fitMaterial,report:S.report,get debug(){return S.debug;},set debug(v){S.debug=!!v;}};
})(typeof globalThis!=='undefined'?globalThis:this);
