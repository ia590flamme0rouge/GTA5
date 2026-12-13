/* ===== LOS LYROS — Menu FX (F2) : effets de particules + statue Dragon =====
   Pour ajouter un effet : copie un bloc dans EFFECTS ci-dessous.
   Champs d'une couche : rate (particules/s), life [min,max] (s), r (rayon d'apparition), y0 (hauteur),
   vy [min,max] (vitesse montante), vh (vitesse horizontale), turb (agitation), buoy (accélération montante),
   size [min,max] (m), end (taille finale x), cols [début, milieu, fin], alpha, blend ('add' lumineux / 'norm' fumée) */
(function(){
'use strict';
const EFFECTS=[
 {id:'holy',name:'Holy Fire',accent:'#ebbe46',layers:[
  {rate:50,life:[1.4,2.2],r:.5,y0:.1,vy:[.4,.9],vh:.15,turb:.4,buoy:.2,size:[.8,1.3],end:1.6,cols:['#241a05','#150f03','#0a0702'],alpha:.0,blend:'norm'},
  {rate:95,life:[.7,1.3],r:.35,y0:.05,vy:[1.2,2.4],vh:.25,turb:1.6,buoy:.6,size:[.9,1.5],end:.3,cols:['#fff6c8','#ffd24a','#ff9a1a'],alpha:.55,blend:'add'},
  {rate:30,life:[1.2,2.2],r:.4,y0:.1,vy:[1.5,3.2],vh:.6,turb:2.5,buoy:0,size:[.07,.15],end:.5,cols:['#ffffff','#ffe27a','#ffc040'],alpha:1,blend:'add'},
  {rate:6,life:[1.6,2.2],r:.15,y0:.7,vy:[.1,.3],vh:.05,turb:0,buoy:0,size:[2.6,3.4],end:1.3,cols:['#ffe9a0','#ffd060','#ffb030'],alpha:.10,blend:'add'}]},
 {id:'purple',name:'Purple Fire',accent:'#aa5aff',layers:[
  {rate:95,life:[.7,1.3],r:.35,y0:.05,vy:[1.2,2.4],vh:.25,turb:1.6,buoy:.6,size:[.9,1.5],end:.3,cols:['#f1e0ff','#a45cff','#5a1fc0'],alpha:.55,blend:'add'},
  {rate:30,life:[1.2,2.2],r:.4,y0:.1,vy:[1.5,3.2],vh:.6,turb:2.5,buoy:0,size:[.07,.15],end:.5,cols:['#ffffff','#d9b8ff','#9a6bff'],alpha:1,blend:'add'},
  {rate:6,life:[1.6,2.2],r:.15,y0:.7,vy:[.1,.3],vh:.05,turb:0,buoy:0,size:[2.6,3.4],end:1.3,cols:['#d9b8ff','#9a5bff','#5a1fc0'],alpha:.10,blend:'add'}]},
 {id:'shadow',name:'Shadow Clone',accent:'#7a82c8',layers:[
  {rate:55,life:[1.4,2.4],r:.4,y0:.1,vy:[.7,1.4],vh:.25,turb:.8,buoy:.3,size:[.9,1.6],end:1.8,cols:['#1a0f26','#0d0814','#050308'],alpha:.6,blend:'norm'},
  {rate:40,life:[.8,1.5],r:.35,y0:.1,vy:[1,2],vh:.3,turb:2,buoy:.5,size:[.5,.9],end:.4,cols:['#d9b8ff','#8a4cff','#3a1580'],alpha:.4,blend:'add'},
  {rate:20,life:[1.2,2],r:.4,y0:.2,vy:[1,2.4],vh:.5,turb:2.4,buoy:0,size:[.06,.12],end:.5,cols:['#ffffff','#b890ff','#6a3cc0'],alpha:1,blend:'add'}]},
 {id:'cargo',name:'Feu Cargo',accent:'#ff8232',layers:[
  {rate:45,life:[1.6,2.6],r:.5,y0:.5,vy:[1,2],vh:.3,turb:.9,buoy:.4,size:[1,1.8],end:2,cols:['#3c3c3c','#232323','#111111'],alpha:.45,blend:'norm'},
  {rate:100,life:[.6,1.2],r:.45,y0:.05,vy:[1.2,2.6],vh:.3,turb:1.8,buoy:.7,size:[.9,1.5],end:.3,cols:['#fff0b0','#ff9a2a','#c8320a'],alpha:.6,blend:'add'},
  {rate:26,life:[1,2],r:.5,y0:.1,vy:[1.5,3.5],vh:.7,turb:2.6,buoy:0,size:[.05,.11],end:.5,cols:['#fff6c0','#ffb040','#ff6a10'],alpha:1,blend:'add'}]},
 {id:'dragon',name:'Dragon (statue)',accent:'#e0452d',model:'dragon'},
 {id:'dragonN',name:'Dragon Nemesis',accent:'#ff5a1f',model:'dragonN'},
 {id:'voidN',name:'Void Angel',accent:'#7b5cff',model:'voidN'}
];

/* ---------- moteur de particules ---------- */
const mkMat=(blend)=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,
 blending:blend==='add'?THREE.AdditiveBlending:THREE.NormalBlending,uniforms:{uK:{value:600}},
 vertexShader:'attribute float size;attribute vec4 col;varying vec4 vC;uniform float uK;void main(){vC=col;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=min(size*uK/max(-mv.z,0.1),512.0);gl_Position=projectionMatrix*mv;}',
 fragmentShader:'varying vec4 vC;void main(){float d=length(gl_PointCoord-vec2(0.5));float a=smoothstep(0.5,0.05,d);gl_FragColor=vec4(vC.rgb,vC.a*a);if(gl_FragColor.a<0.004)discard;}'});
const rnd=(a,b)=>a+Math.random()*(b-a);
const tmpC=new THREE.Color();

class Layer{
 constructor(d){this.d=d;const n=this.n=Math.min(700,Math.ceil(d.rate*d.life[1]*2.2)+12);
  this.p=new Float32Array(n*3);this.v=new Float32Array(n*3);this.age=new Float32Array(n).fill(9);this.life=new Float32Array(n).fill(1);
  this.s0=new Float32Array(n);this.sd=new Float32Array(n);this.cur=0;this.acc=0;this.alive=0;
  this.cols=d.cols.map(c=>new THREE.Color(c));
  this.posA=new THREE.BufferAttribute(new Float32Array(n*3),3);this.sizeA=new THREE.BufferAttribute(new Float32Array(n),1);this.colA=new THREE.BufferAttribute(new Float32Array(n*4),4);
  const g=this.g=new THREE.BufferGeometry();g.setAttribute('position',this.posA);g.setAttribute('size',this.sizeA);g.setAttribute('col',this.colA);
  this.mat=mkMat(d.blend);this.pts=new THREE.Points(g,this.mat);this.pts.frustumCulled=false;this.pts.renderOrder=d.blend==='add'?12:11;}
 spawn(o,S,body){const d=this.d,n=this.n;for(let k=0;k<n;k++){const i=(this.cur+k)%n;if(this.age[i]<this.life[i])continue;this.cur=(i+1)%n;
   const a=Math.random()*6.2832,r=Math.sqrt(Math.random())*(body?Math.max(d.r,.32):d.r)*S,yy=body?rnd(.05,1.7):d.y0;
   this.p[i*3]=o.x+Math.cos(a)*r;this.p[i*3+1]=o.y+yy*S;this.p[i*3+2]=o.z+Math.sin(a)*r;
   const b=Math.random()*6.2832,h=Math.random()*d.vh*S;this.v[i*3]=Math.cos(b)*h;this.v[i*3+1]=rnd(d.vy[0],d.vy[1])*S*(body?.65:1);this.v[i*3+2]=Math.sin(b)*h;
   this.age[i]=0;this.life[i]=rnd(d.life[0],d.life[1]);this.s0[i]=rnd(d.size[0],d.size[1])*S;this.sd[i]=Math.random()*100;return true;}return false;}
 update(dt,o,S,rateMul,time,body){const d=this.d,n=this.n;
  if(rateMul>0){this.acc+=d.rate*rateMul*dt;while(this.acc>=1){this.acc--;if(!this.spawn(o,S,body)){this.acc=0;break;}}}
  let alive=0;
  for(let i=0;i<n;i++){
   if(this.age[i]>=this.life[i]){this.sizeA.array[i]=0;this.colA.array[i*4+3]=0;continue;}
   this.age[i]+=dt;const t=Math.min(this.age[i]/this.life[i],1);alive++;
   const sd=this.sd[i];
   this.v[i*3]+=Math.sin(time*2.3+sd)*d.turb*S*dt;this.v[i*3+2]+=Math.cos(time*2.1+sd*1.7)*d.turb*S*dt;this.v[i*3+1]+=d.buoy*S*dt;
   this.p[i*3]+=this.v[i*3]*dt;this.p[i*3+1]+=this.v[i*3+1]*dt;this.p[i*3+2]+=this.v[i*3+2]*dt;
   this.posA.array[i*3]=this.p[i*3];this.posA.array[i*3+1]=this.p[i*3+1];this.posA.array[i*3+2]=this.p[i*3+2];
   if(t<0.5)tmpC.copy(this.cols[0]).lerp(this.cols[1],t*2);else tmpC.copy(this.cols[1]).lerp(this.cols[2],(t-0.5)*2);
   this.colA.array[i*4]=tmpC.r;this.colA.array[i*4+1]=tmpC.g;this.colA.array[i*4+2]=tmpC.b;
   this.colA.array[i*4+3]=d.alpha*Math.min(1,t/0.12)*(1-t);
   this.sizeA.array[i]=this.s0[i]*(1+(d.end-1)*t);}
  this.alive=alive;this.posA.needsUpdate=this.sizeA.needsUpdate=this.colA.needsUpdate=true;}
 dispose(){scene.remove(this.pts);this.g.dispose();this.mat.dispose();}
}

const INST=[];
function groundPos(front){const T=player.inCar||player;const y=player.inCar?(T.y||0):(player.y||0);
 const f=front?4:0;return new THREE.Vector3(T.x+Math.sin(player.yaw)*f,y,T.z+Math.cos(player.yaw)*f);}
function spawnFx(def,loop,follow,S,body){
 const layers=def.layers.map(l=>new Layer(l));layers.forEach(l=>scene.add(l.pts));
 const loops=INST.filter(i=>i.loop&&i.emit);if(loops.length>=6)loops[0].emit=false;
 INST.push({layers,loop,follow,S,body:!!body,emit:true,t:0,o:groundPos(!follow&&!body)});}
function stopAll(){INST.forEach(i=>{i.emit=false;i.t=9;});removeAllStatues();}

let lastT=performance.now(),clock=0;
function tick(){requestAnimationFrame(tick);
 const now=performance.now();let dt=Math.min((now-lastT)/1000,0.05);lastT=now;
 if(!INST.length||document.hidden)return;
 clock+=dt;const K=renderer.domElement.height/(2*Math.tan(camera.fov*Math.PI/360));
 for(let q=INST.length-1;q>=0;q--){const I=INST[q];I.t+=dt;
  if(!I.loop&&I.t>1.0)I.emit=false;
  if(I.follow&&I.emit){const T=player.inCar||player;I.o.set(T.x,player.inCar?(T.y||0):(player.y||0),T.z);}
  let alive=0;for(const L of I.layers){L.mat.uniforms.uK.value=K;L.update(dt,I.o,I.S,I.emit?(I.loop?1:2.5)*(I.body?1.6:1):0,clock,I.body);alive+=L.alive;}
  if(!I.emit&&alive===0){I.layers.forEach(l=>l.dispose());INST.splice(q,1);}}
 refreshCount();}

/* ---------- statues 3D (Dragon.js base64 + .glb bruts) ---------- */
/* Chaque statue essaie plusieurs chemins : dossier models/ puis racine du site. */
const STATUES={
 dragon:{name:'dragon',fit:9,js:{key:'dragon',paths:['models/Dragon.js','Dragon.js','/models/Dragon.js']}},
 dragonN:{name:'Dragon Nemesis',fit:10,glb:['models/dragon_nemesis__the_infernal_wyrm.glb','dragon_nemesis__the_infernal_wyrm.glb']},
 voidN:{name:'Void Angel (113 Mo, patiente…)',fit:6,glb:['models/void_nemesis__the_abyssal_angel.glb','void_nemesis__the_abyssal_angel.glb']}
};
const STAT=new Map(),CACHE={},LOADING={};
function loadScriptGLB(cfg){return new Promise(res=>{const go=i=>{if(i>=cfg.paths.length){res(null);return;}
 const sc=document.createElement('script');sc.src=cfg.paths[i];sc.onerror=()=>{sc.remove();go(i+1);};
 sc.onload=()=>{try{const b=atob(window.__GLB[cfg.key]),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);delete window.__GLB[cfg.key];sc.remove();
  new THREE.GLTFLoader().parse(u.buffer,'',g=>res(g.scene),e=>{console.warn('GLB invalide',e);res(null);});}catch(e){console.warn(e);go(i+1);}};document.head.appendChild(sc);};go(0);});}
function loadRawGLB(urls,label){return new Promise(res=>{const L=new THREE.GLTFLoader();const go=i=>{if(i>=urls.length){res(null);return;}
 L.load(urls[i],g=>res(g.scene),p=>{if(p.total)toast2('Chargement '+label+' '+Math.round(p.loaded/p.total*100)+'% ('+(p.total/1048576).toFixed(0)+' Mo)');},()=>go(i+1));};go(0);});}
async function loadStatue(id){if(CACHE[id])return CACHE[id];const c=STATUES[id];
 const m=c.js?await loadScriptGLB(c.js):await loadRawGLB(c.glb,c.name);if(m)CACHE[id]=m;return m;}
function removeStatue(id){const o=STAT.get(id);if(o){scene.remove(o);STAT.delete(id);}}
function removeAllStatues(){[...STAT.keys()].forEach(removeStatue);}
async function toggleStatue(id,S){if(STAT.has(id)){removeStatue(id);return;}if(LOADING[id])return;LOADING[id]=true;toast2('Chargement '+STATUES[id].name+'…');
 let m=null;try{m=await loadStatue(id);}catch(e){console.warn(e);}LOADING[id]=false;
 if(!m){toast2(STATUES[id].name+' introuvable : mets le fichier dans models/ ou à la racine');return;}
 const o=m.clone(true);const box=new THREE.Box3().setFromObject(o);const sz=box.getSize(new THREE.Vector3());
 const k=(STATUES[id].fit*S)/Math.max(sz.x,sz.z,0.01);o.scale.setScalar(k);o.updateMatrixWorld(true);
 const b2=new THREE.Box3().setFromObject(o),c=b2.getCenter(new THREE.Vector3());
 const T=player.inCar||player;const dist=8*Math.max(S,0.6);const px=T.x+Math.sin(player.yaw)*dist,pz=T.z+Math.cos(player.yaw)*dist;
 o.position.set(-c.x,-b2.min.y,-c.z);o.traverse(x=>{if(x.isMesh){x.castShadow=true;x.receiveShadow=true;x.frustumCulled=false;}});
 const pivot=new THREE.Group();pivot.position.set(px,player.y||0,pz);pivot.add(o);pivot.rotation.y=Math.atan2(T.x-px,T.z-pz);
 scene.add(pivot);STAT.set(id,pivot);}

/* ---------- interface (intégrée au panel admin) ---------- */
const POS=['➡️ Devant moi','🧍 Sur moi (sol)','✨ Aura sur le perso'];
let sel=0,loopMode=true,pos=2,size=1;
const tt=document.createElement('div');tt.id='fxT';
tt.style.cssText='position:fixed;left:50%;top:70px;transform:translateX(-50%);z-index:70;background:rgba(0,0,0,.75);color:#fff;padding:8px 14px;border-radius:8px;font:600 12px Inter,system-ui;display:none';
document.body.appendChild(tt);
let tto=0;function toast2(s){tt.textContent=s;tt.style.display='block';clearTimeout(tto);tto=setTimeout(()=>tt.style.display='none',1800);}
function count(){return INST.filter(i=>i.emit).length+STAT.size;}
function refreshCount(){const c=document.getElementById('fxc');if(c){const n=count();const t=n+' actif'+(n>1?'s':'');if(c.textContent!==t)c.textContent=t;}}
function play(close){const f=EFFECTS[sel];
 if(f.model){toggleStatue(f.model,size);}else spawnFx(f,loopMode,pos>=1,size,pos===2);
 if(close&&typeof closeAdmin==='function')closeAdmin();}
function mount(box){if(!box)return;const isM=!!EFFECTS[sel].model;
 box.innerHTML='<div class="ag" id="fxl"></div>'+
 '<div class="ag" style="margin-top:8px"><button class="ab" id="fxMode"></button><button class="ab" id="fxPos"></button>'+
 '<label>Taille <input type="range" id="fxSz" min="0.3" max="4" step="0.1" value="'+size+'"> <span id="fxSv">'+size.toFixed(1)+'x</span></label></div>'+
 '<div class="ag" style="margin-top:8px"><button class="ab on" id="fxGo"></button><button class="ab" id="fxGoC">▶ Lancer et fermer</button><button class="ab" id="fxStop">⏹ Tout arrêter</button><span id="fxc" style="opacity:.7;font-size:12px"></span></div>';
 const l=box.querySelector('#fxl');
 EFFECTS.forEach((f,i)=>{const b=document.createElement('button');b.className='ab'+(i===sel?' on':'');b.textContent=f.name;
  if(i!==sel)b.style.borderColor=f.accent;b.onclick=()=>{sel=i;mount(box);};l.appendChild(b);});
 box.querySelector('#fxMode').textContent=isM?'Mode : —':(loopMode?'🔁 Boucle':'1️⃣ Une fois');
 box.querySelector('#fxPos').textContent=isM?'Position : —':POS[pos];
 box.querySelector('#fxGo').textContent=isM?(STAT.has(EFFECTS[sel].model)?'✖ Retirer':'🐉 Faire apparaître'):'▶ Lancer';
 box.querySelector('#fxMode').onclick=()=>{if(!isM){loopMode=!loopMode;mount(box);}};
 box.querySelector('#fxPos').onclick=()=>{if(!isM){pos=(pos+1)%3;mount(box);}};
 box.querySelector('#fxSz').oninput=e=>{size=parseFloat(e.target.value);box.querySelector('#fxSv').textContent=size.toFixed(1)+'x';};
 box.querySelector('#fxGo').onclick=()=>{play(false);setTimeout(()=>mount(box),isM?1500:700);};
 box.querySelector('#fxGoC').onclick=()=>play(true);
 box.querySelector('#fxStop').onclick=()=>{stopAll();mount(box);};
 refreshCount();}
window.FXMENU={EFFECTS,mount,stopAll};
requestAnimationFrame(tick);
})();
