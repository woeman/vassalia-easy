// Vassalia: Living Kingdoms — original isolated WebGL vertical slice.
// All factions use the same economy/action validation and the same turn resolver.
"use strict";
const $=id=>document.getElementById(id), T=THREE, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), fmt=n=>(n>=0?"+":"−")+Math.abs(n);
const factions=[null,{name:"Crown",color:0xc4a65c,style:"prosperity"},{name:"Thorn",color:0xab5651,style:"dominion"},{name:"Vale",color:0x7296ae,style:"culture"}];
const specs=[
 ["Northwood",-4.0,-3.55,2,1,1,"Timber",2],["Iron Hills",0,-4.35,3,4,2,"Ore",0],["Westmere",4.25,-3.05,2,2,1,"Lake",0],
 ["Stoneford",-4.35,.1,1,2,1,"Stone",0],["Crownfield",.05,-.1,2,1,0,"Grain",1],["Eastwatch",4.6,.45,1,3,2,"Hillfort",0],
 ["Green Vale",-4.05,3.65,3,1,0,"Grain",0],["Southport",.25,4.3,3,2,0,"Harbour",0],["Ash Moor",4.25,3.65,1,3,1,"Moor",3]
];
const capitals={1:4,2:0,3:8};const shores=[[-6.5,-4.3],[-4.4,-6],[-1.5,-6.5],[2,-6.45],[5.4,-5.2],[6.6,-2.7],[6.7,.9],[6.35,4.7],[3.7,6.05],[.5,6.8],[-3.5,5.9],[-6.4,4.7],[-7.2,1.6],[-7,-1.6]];
let lands=[],realms=[],round=1,selected=4,finished=false,started=false,watching=false,paused=false,speed=1,watchTimer=null,delayNotice=null;
function newMatch(){round=1;selected=4;finished=false;realms=factions.map((f,i)=>i?{gold:12,orders:2,style:f.style,scouts:{},treaties:new Set()}:null);
 lands=specs.map((s,id)=>({id,name:s[0],x:s[1],z:s[2],yield:s[3],upkeep:s[4],risk:s[5],resource:s[6],owner:s[7],market:s[7]?1:0,fort:s[7]?1:0,culture:0,capital:s[7]||0,group:null,outline:null,label:null,decor:null,polygon:null,pulse:0}));}
newMatch();
function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z)}
function neighbors(p){return lands.filter(q=>Math.abs(q.id%3-p.id%3)+Math.abs(Math.floor(q.id/3)-Math.floor(p.id/3))===1)}
function holdings(f){return lands.filter(p=>p.owner===f)}
function adjacent(f,p){return neighbors(p).some(q=>q.owner===f)}
function connected(f,p){return p.capital===f||neighbors(p).some(q=>q.owner===f)}
function admin(f){return Math.max(0,holdings(f).length-2)}
function landUpkeep(f,p){return p.upkeep+(connected(f,p)?0:2)}
function net(f,p){return p.yield+p.market*2-landUpkeep(f,p)}
function income(f){return holdings(f).length?2+holdings(f).reduce((a,p)=>a+net(f,p),0)+realms[f].treaties.size-admin(f)*2:0}
function scores(f){let mine=holdings(f),r=realms[f];if(!mine.length)return {prosperity:0,culture:0,dominion:0};return {prosperity:mine.reduce((a,p)=>a+p.market*3,0)+r.treaties.size*2+Math.min(9,Math.floor(r.gold/4)),culture:mine.reduce((a,p)=>a+p.culture*4,0)+r.treaties.size*2,dominion:mine.length*3+mine.filter(p=>p.capital&&p.capital!==f).length*3};}
const routes=[{key:"prosperity",name:"Prosperity",symbol:"⚖",target:18},{key:"culture",name:"Renown",symbol:"✦",target:16},{key:"dominion",name:"Dominion",symbol:"♜",target:15}];
function scoutStatus(f,p){let n=realms[f].scouts[p.id];return n===undefined?0:n>=round?1:2}
function claimCost(p){return 4+p.upkeep+p.risk}
function attacker(f,p){if(round<4)return null;return neighbors(p).filter(q=>q.owner===f&&q.fort>p.fort&&q.fort>=2).sort((a,b)=>b.fort-a.fort)[0]}
function actionsFor(f,p){let r=realms[f],a=[];function push(type,label,desc,cost,valid=true,reason=""){a.push({f,p,type,label,desc,cost,valid:!finished&&r.orders>0&&r.gold>=cost&&valid,reason:!valid?reason:r.orders===0?"No orders":r.gold<cost?"Not enough gold":""})}
 if(p.owner===f){
  push("market",["Build market","Expand market","Merchant guild","Market complete"][p.market],p.market===3?"Fully developed":"+2 income / round",4+p.market,p.market<3,"Max level");
  push("fort",["Raise watchtower","Build stone walls","Raise stronghold","Stronghold complete"][p.fort],p.fort===3?"Fully defended":"+1 defence",3+p.fort,p.fort<3,"Max level");
  push("culture",["Build chapel","Found abbey","Raised cathedral","Cathedral complete"][p.culture],p.culture===3?"Renowned city":"+4 renown",5+p.culture,p.culture<3,"Max level");
 }else if(!p.owner){
  let status=scoutStatus(f,p),near=adjacent(f,p);
  if(!status)push("scout","Send scout","Reveal next round",1,near,"Border required");
  else if(status===1)push("survey","Scout travelling","Returns next round",0,false,"In progress");
  else push("claim","Claim province",fmt(p.yield-p.upkeep-(holdings(f).length>=2?2:0))+" net / round",claimCost(p),near,"Border required");
 }else{
  let near=adjacent(f,p),used=r.treaties.has(p.owner),target=p.owner;
  push("treaty",used?"Trade established":"Trade pact",used?"+1 income each round":"+1 income · +2 trade/renown",4,near&&!used&&!realms[target].treaties.has(f),"Requires new neighbour");
  const unit=attacker(f,p);push("attack","Lay siege",unit?"Attack from "+unit.name:round<4?"Sieges open round 4":"Stronger adjacent garrison needed",4,!!unit&&!r.treaties.has(target)&&!realms[target].treaties.has(f),"Defended / allied");
 }
 return a;
}
const icon={market:"⚖",fort:"♜",culture:"✦",scout:"⌖",survey:"⌖",claim:"⚑",treaty:"◇",attack:"⚔"};
function explain(a){switch(a.type){case"market":return "Market: more income.";case"fort":return "Walls protect the realm.";case"culture":return "Renown without new land.";case"scout":return "Scout before committing.";case"claim":return "Claim: "+a.desc+".";case"treaty":return "Trade, not conquest.";case"attack":return "A weaker rival border.";default:return a.label;}}
function perform(f,p,type,visual=true){const a=actionsFor(f,p).find(x=>x.type===type);if(!a?.valid)return false;let r=realms[f];r.gold-=a.cost;r.orders--;
 switch(type){
 case"market":p.market++;break;case"fort":p.fort++;break;case"culture":p.culture++;break;
 case"scout":r.scouts[p.id]=round;if(visual)launchScout(f,p);break;
 case"claim":p.owner=f;p.fort=0;p.market=0;p.culture=0;break;
 case"treaty":r.treaties.add(p.owner);realms[p.owner].treaties.add(f);redrawTrade();break;
 case"attack":{let q=attacker(f,p);q.fort=Math.max(0,q.fort-1);p.owner=f;p.fort=0;p.market=Math.max(0,p.market-1);p.culture=Math.max(0,p.culture-1);rebuild(q,visual);break;}
 }
 if(type!=="scout"&&type!=="treaty")rebuild(p,visual);refreshOwner(p);if(visual){selected=p.id;notify(p.name+" · "+explain(a));}renderUI();return true;
}
function choice(f){let r=realms[f],mine=holdings(f);if(!mine.length||r.orders<=0)return null;if(r.style==="prosperity"&&round>=3&&scores(f).prosperity>=routes[0].target-2&&!mine.some(p=>neighbors(p).some(q=>q.owner&&q.owner!==f&&q.fort>p.fort)))return null;let list=lands.flatMap(p=>actionsFor(f,p)).filter(a=>a.valid);let best=null,v=-Infinity;for(const a of list){let p=a.p,score=0;switch(a.type){
 case"market":score=(round<7?10:4)+(r.style==="prosperity"?4:0)+(p.market===0?1:0);break;
 case"fort":score=(p.fort===0?10:4)+(r.style==="dominion"?8:0)+(neighbors(p).some(q=>q.owner&&q.owner!==f&&q.fort>p.fort)?6:0);break;
 case"culture":score=5+(r.style==="culture"?12:0)+(round>=6?3:0);break;
 case"scout":score=4+(r.style==="dominion"?6:0)+(r.style==="prosperity"?4:0)-(mine.length>=2?3:0);break;
 case"claim":score=6+(p.yield-p.upkeep)*3+(r.style==="dominion"?5:0)+(r.style==="prosperity"?4:0)-(mine.length>=2?6:0);if(p.yield-p.upkeep-(mine.length>=2?2:0)<0&&r.style!=="dominion")score-=12;break;
 case"treaty":score=7+(r.style==="culture"?5:0)+(r.style==="prosperity"?4:0);break;
 case"attack":score=4+(r.style==="dominion"?18:0);break;
 }score+=Math.sin(round*13+f*7+p.id*11)*.4;if(score>v){v=score;best=a}}
 return best;
}
function ranking(){return [1,2,3].map(f=>({f,s:scores(f)})).map(x=>({...x,score:routes.reduce((n,t)=>n+Math.min(1,x.s[t.key]/t.target),0),best:Math.max(...routes.map(t=>x.s[t.key]/t.target))})).sort((a,b)=>b.best-a.best||b.score-a.score||realms[b.f].gold-realms[a.f].gold);}
function finishGame(winner,route){finished=true;stopWatch();renderUI();showResults(winner,route);}
function endRound(){if(finished||!started)return;for(let f of [2,3])for(let i=0;i<2;i++){let a=choice(f);if(a)perform(f,a.p,a.type,false)}
 let ranked=ranking();let win=ranked.find(x=>x.best>=1&&holdings(x.f).length);
 if(win){let route=[...routes].sort((a,b)=>win.s[b.key]/b.target-win.s[a.key]/a.target)[0];finishGame(win.f,route.name);return}
 if(round>=10){let best=ranked.sort((a,b)=>b.score-a.score||realms[b.f].gold-realms[a.f].gold)[0];finishGame(best.f,"Overall score");return}
 for(let f of [1,2,3]){realms[f].gold=Math.max(0,realms[f].gold+income(f));realms[f].orders=2}
 round++;renderUI();if(!watching)notify("Round "+round+" · "+fmt(income(1))+" gold");
}
function notify(s){if(watching)return;$("notice").textContent=s;$("notice").classList.add("show");clearTimeout(delayNotice);delayNotice=setTimeout(()=>$("notice").classList.remove("show"),2200)}
// Scenic geometry
let scene,camera,renderer,world,labels=$("labels"),map=$("map"),camAngle=.52,camZoom=1,focus=new T.Vector3(),camTarget=new T.Vector3(),baseSize=18.1,worldTime=0,animated=[],scoutFlights=[],tradeGroup;
// Canvas fallback: projects the very same world-space mesh triangles through
// the orthographic camera. No sprite map, no separate game state.
let software=false;
class ReliefRenderer {
 constructor(){this.domElement=document.createElement("canvas");this.ctx=this.domElement.getContext("2d",{alpha:false});this.shadowMap={};this.ratio=1;this.last=0}
 setPixelRatio(n){this.ratio=Math.min(n,1.15)}
 setSize(w,h){if(this.domElement.width!==Math.round(w*this.ratio)||this.domElement.height!==Math.round(h*this.ratio)){this.domElement.width=Math.round(w*this.ratio);this.domElement.height=Math.round(h*this.ratio)}}
 render(scene,camera){
  let now=performance.now();if(now-this.last<105)return;this.last=now;
  const c=this.ctx,w=this.domElement.width,h=this.domElement.height;if(w<1||h<1)return;
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const vp=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),faces=[];
  const scale=w*.5,sy=h*.5,light=new T.Vector3(-.4,.8,.42).normalize();
  scene.traverse(o=>{
   if(!o.isMesh||!o.visible||!o.geometry?.attributes?.position||o.geometry.parameters?.width===75)return;
   const g=o.geometry,pa=g.attributes.position.array,na=g.attributes.normal?.array,ca=g.attributes.color?.array,idx=g.index?.array;
   const m=new T.Matrix4().multiplyMatrices(vp,o.matrixWorld).elements,nmat=new T.Matrix3().getNormalMatrix(o.matrixWorld).elements;
   let xx=new Float32Array(pa.length/3),yy=new Float32Array(pa.length/3),zz=new Float32Array(pa.length/3);
   for(let i=0,j=0;i<pa.length;i+=3,j++){let x=pa[i],y=pa[i+1],z=pa[i+2];xx[j]=(m[0]*x+m[4]*y+m[8]*z+m[12]+1)*scale;yy[j]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13]))*sy;zz[j]=m[2]*x+m[6]*y+m[10]*z+m[14]}
   const base=o.material.color||new T.Color(0xffffff), len=idx?idx.length:xx.length;
   for(let k=0;k<len;k+=3){let a=idx?idx[k]:k,b=idx?idx[k+1]:k+1,d=idx?idx[k+2]:k+2,x1=xx[a],x2=xx[b],x3=xx[d],y1=yy[a],y2=yy[b],y3=yy[d];let signed=(x2-x1)*(y3-y1)-(y2-y1)*(x3-x1);if(Math.abs(signed)<.18||(signed>0&&o.material.side!==T.DoubleSide))continue;
    if(Math.max(x1,x2,x3)<0||Math.min(x1,x2,x3)>w||Math.max(y1,y2,y3)<0||Math.min(y1,y2,y3)>h)continue;
    let nx=0,ny=1,nz=0;if(na){let x=(na[a*3]+na[b*3]+na[d*3])/3,y=(na[a*3+1]+na[b*3+1]+na[d*3+1])/3,z=(na[a*3+2]+na[b*3+2]+na[d*3+2])/3;nx=nmat[0]*x+nmat[3]*y+nmat[6]*z;ny=nmat[1]*x+nmat[4]*y+nmat[7]*z;nz=nmat[2]*x+nmat[5]*y+nmat[8]*z;let l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l}
    let illumination=.54+.47*Math.max(0,nx*light.x+ny*light.y+nz*light.z)+.12*Math.max(0,ny);let rr=base.r,gg=base.g,bb=base.b;if(ca){rr*=ca[a*3];gg*=ca[a*3+1];bb*=ca[a*3+2]}
    const quant=v=>clamp(Math.round(v*illumination*255/3)*3,0,255);const color=(quant(rr)<<16)|(quant(gg)<<8)|quant(bb);
    faces.push({x1,y1,x2,y2,x3,y3,z:(zz[a]+zz[b]+zz[d])/3,color});
   }
  });
  let grad=c.createRadialGradient(w*.43,h*.42,0,w*.5,h*.48,Math.max(w,h)*.8);grad.addColorStop(0,"#5f8383");grad.addColorStop(.5,"#355960");grad.addColorStop(1,"#263e43");c.fillStyle=grad;c.fillRect(0,0,w,h);
  faces.sort((a,b)=>b.z-a.z);
  let previous=-1;for(const f of faces){if(f.color!==previous){let color="#"+f.color.toString(16).padStart(6,"0");c.fillStyle=color;c.strokeStyle=color;previous=f.color}c.beginPath();c.moveTo(f.x1,f.y1);c.lineTo(f.x2,f.y2);c.lineTo(f.x3,f.y3);c.closePath();c.fill();c.lineWidth=.55;c.stroke()}
 }
}

const colors={grass:0x7e8c5a,stone:0xb9ac90,sand:0xb29b70,wood:0x6f5039,timber:0x584232,roof:0x875749,slate:0x4e6268,water:0x456e76};
const matCache=new Map(),geoCache=new Map();
function material(c){let m=matCache.get(c);if(!m){m=new T.MeshStandardMaterial({color:c,roughness:.93,metalness:0});matCache.set(c,m)}return m}
function blank(){return new T.Group()}
function mesh(parent,geo,col,x,y,z,rx=0,ry=0,rz=0){let m=new T.Mesh(geo,typeof col==="number"?material(col):col);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function box(g,w,h,d,c,x,y,z,ry=0){let k="b"+[w,h,d].join(",");if(!geoCache.has(k))geoCache.set(k,new T.BoxGeometry(w,h,d));return mesh(g,geoCache.get(k),c,x,y,z,0,ry)}
function cylinder(g,r1,r2,h,c,x,y,z,sides=10){let k="c"+[r1,r2,h,sides].join(",");if(!geoCache.has(k))geoCache.set(k,new T.CylinderGeometry(r1,r2,h,sides));return mesh(g,geoCache.get(k),c,x,y,z)}
function sphere(g,r,c,x,y,z,sx=1,sy=1,sz=1){let k="s"+r;if(!geoCache.has(k))geoCache.set(k,new T.IcosahedronGeometry(r,software?0:1));let m=mesh(g,geoCache.get(k),c,x,y,z);m.scale.set(sx,sy,sz);return m}
function roof(g,w,d,h,c,x,y,z){const k="r"+[w,d,h].join(",");if(!geoCache.has(k)){let a=w/2,b=d/2;let pts=[[-a,0,-b],[a,0,-b],[0,h,-b],[-a,0,b],[a,0,b],[0,h,b]];let verts=[];for(let i of [0,2,1,3,4,5,0,3,5,0,5,2,1,2,5,1,5,4,0,1,4,0,4,3])verts.push(...pts[i]);let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();geoCache.set(k,geo)}return mesh(g,geoCache.get(k),c,x,y,z)}
function batch(group){group.updateMatrixWorld(true);let by=new Map(),inverse=group.matrixWorld.clone().invert(),old=[];group.traverse(o=>{if(o.isMesh){old.push(o);let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();let m=inverse.clone().multiply(o.matrixWorld);g.applyMatrix4(m);let rec=by.get(o.material)||{p:[],n:[]};rec.p.push(...g.attributes.position.array);rec.n.push(...g.attributes.normal.array);by.set(o.material,rec);g.dispose()}});for(let o of [...group.children])group.remove(o);for(let [m,b] of by){let g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(b.p,3));g.setAttribute("normal",new T.Float32BufferAttribute(b.n,3));let o=new T.Mesh(g,m);o.castShadow=o.receiveShadow=true;group.add(o)}return group}
function disposeBatch(g){g.traverse(o=>{if(o.isMesh&&o.geometry&&!Array.from(geoCache.values()).includes(o.geometry))o.geometry.dispose()});g.removeFromParent()}
function rng(seed){return ()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
function riverX(z){return -.95+.44*Math.sin(z*.97)+.26*Math.sin(z*2.1)}
function height(x,z){let hill=.21*Math.sin(x*.75+z*.31)+.17*Math.cos(z*1.05-x*.35)+.09*Math.sin(x*2.1)*Math.cos(z*1.9);hill+=.72*Math.exp(-((x-1)**2+(z+4.4)**2)/4.2)+.55*Math.exp(-((x-5.2)**2+(z-.4)**2)/4);let river=Math.exp(-((x-riverX(z))**2)/.13);return .21+hill-.36*river}
function clip(poly,px,pz,qx,qz){let a=qx-px,b=qz-pz,c=(qx*qx+qz*qz-px*px-pz*pz)/2;let out=[];for(let i=0;i<poly.length;i++){let s=poly[i],e=poly[(i+1)%poly.length],ds=a*s[0]+b*s[1]-c,de=a*e[0]+b*e[1]-c;if(ds<=0)out.push(s);if((ds<=0)!==(de<=0)){let t=ds/(ds-de);out.push([s[0]+(e[0]-s[0])*t,s[1]+(e[1]-s[1])*t])}}return out}
function inside(poly,x,z){let s=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){let a=poly[i],b=poly[j];if(((a[1]>z)!==(b[1]>z))&&(x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]))s=!s}return s}
function terrainColor(x,z){let c=new T.Color(0x79875b);let r=Math.sin(x*4.1+z*.3)*Math.cos(z*4.5)+Math.sin(x*11.3+z*13.3)*.35;let river=Math.abs(x-riverX(z));c.offsetHSL(0,.025*r,.045*r);if(river<.55)c.lerp(new T.Color(0x9c9571),(.55-river)/.55*.7);return c}
function terrain(p){const pos=[],cols=[];function tri(a,b,c,n){if(n){let m=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2],ab=m(a,b),bc=m(b,c),ca=m(c,a);tri(a,ab,ca,n-1);tri(ab,b,bc,n-1);tri(ca,bc,c,n-1);tri(ab,bc,ca,n-1);return}for(let v of [a,c,b]){let y=height(v[0],v[1]),co=terrainColor(v[0],v[1]);pos.push(v[0],y,v[1]);cols.push(co.r,co.g,co.b)}}for(let i=0;i<p.polygon.length;i++)tri([p.x,p.z],p.polygon[i],p.polygon[(i+1)%p.polygon.length],software?3:4);let g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("color",new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();let o=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1}));o.receiveShadow=true;world.add(o);o.userData.id=p.id;p.ground=o;}
function ribbon(g,pts,width,col,offset=.025){let verts=[];for(let i=0;i<pts.length-1;i++){let a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),iX=-dz/l*width/2,iZ=dx/l*width/2;let p=[[a[0]+iX,a[1]+iZ],[a[0]-iX,a[1]-iZ],[b[0]+iX,b[1]+iZ],[b[0]-iX,b[1]-iZ]];for(let j of [0,2,1,1,2,3])verts.push(p[j][0],height(p[j][0],p[j][1])+offset,p[j][1])}let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.computeVertexNormals();let m=new T.Mesh(geo,new T.MeshStandardMaterial({color:col,side:T.DoubleSide,roughness:.9}));m.receiveShadow=true;g.add(m);return m}
function path(a,b,curv=.15){let pts=[];for(let i=0;i<=28;i++){let t=i/28;pts.push([a.x+(b.x-a.x)*t+Math.sin(t*Math.PI)*curv,a.z+(b.z-a.z)*t+Math.sin(t*Math.PI)*curv*.5])}return pts}
function tree(g,x,z,size,random){let y=height(x,z);cylinder(g,.029*size,.05*size,.46*size,0x634b35,x,y+.23*size,z,6);if(random()<.55){for(let i=0;i<3;i++)cylinder(g,0,.28*size*(1-i*.17),.55*size,[0x465d43,0x4e6947,0x62734b][i],x,y+(.47+i*.2)*size,z,8)}else{sphere(g,.35*size,0x536a42,x,y+.62*size,z,1,.9,.85);sphere(g,.23*size,0x6e7e4c,x+.13*size,y+.78*size,z-.04)}}
function house(g,x,z,sz=1,col=0x875749,rotation=0){let h=blank();h.position.set(x,height(x,z),z);h.rotation.y=rotation;h.scale.setScalar(sz);g.add(h);box(h,.39,.32,.31,colors.stone,0,.17,0);roof(h,.46,.39,.24,col,0,.33,0);box(h,.09,.17,.016,colors.timber,0,.09,.161);for(let xx of [-.12,.12]){box(h,.055,.075,.018,0x342f29,xx,.23,.163);box(h,.023,.09,.018,colors.wood,xx,.23,.174)}box(h,.08,.24,.08,0x8a7969,.135,.44,-.09);return h}
function tower(g,x,z,r,h,col=colors.stone){let y=height(x,z);cylinder(g,r,r*1.08,h,col,x,y+h/2,z,8);cylinder(g,r*1.15,r*1.03,.09,col,x,y+h,z,8);for(let i=0;i<8;i++){let a=i*Math.PI/4;box(g,.105,.12,.105,col,x+Math.cos(a)*r*.85,y+h+.1,z+Math.sin(a)*r*.85,a)}box(g,.055,.14,.02,0x393b33,x,y+h*.66,z+r*.98);return y+h}
function wall(g,a,b,h,col){let d=distance(a,b),x=(a.x+b.x)/2,z=(a.z+b.z)/2,y=height(x,z);let ry=Math.atan2(b.x-a.x,b.z-a.z);box(g,.105,h,d,col,x,y+h*.5,z,ry);for(let k=1;k<d/.18;k++){let t=k*.18/d;let xx=a.x+(b.x-a.x)*t,zz=a.z+(b.z-a.z)*t;box(g,.13,.095,.105,col,xx,y+h+.04,zz,ry)}}
function stall(g,x,z,col){let y=height(x,z);box(g,.24,.1,.18,colors.wood,x,y+.08,z);for(let dx of [-.12,.12])for(let dz of [-.10,.10])box(g,.025,.22,.025,colors.timber,x+dx,y+.13,z+dz);roof(g,.29,.25,.08,col,x,y+.245,z);for(let i=-1;i<=1;i++)box(g,.05,.035,.05,0xb89351,x+i*.074,y+.15,z+.04)}
function person(g,x,z,col){let q=blank();q.position.set(x,height(x,z),z);g.add(q);cylinder(q,.025,.042,.12,col,0,.085,0,6);sphere(q,.034,0xc9ab89,0,.174,0);box(q,.024,.055,.025,0x514435,-.023,.03,0);box(q,.024,.055,.025,0x514435,.023,.03,0);return q}
function flag(g,x,z,col,h=.85){let y=height(x,z);cylinder(g,.017,.024,h,colors.wood,x,y+h/2,z,6);let cloth=new T.Mesh(new T.PlaneGeometry(.36,.25,5,2),new T.MeshStandardMaterial({color:col,side:T.DoubleSide,roughness:.85}));cloth.position.set(x+.18,y+h-.14,z);cloth.rotation.y=-.2;g.add(cloth);animated.push({object:cloth,kind:"flag",phase:x+z});box(g,.045,.05,.045,0xd1b576,x,y+h,z)}
function field(g,x,z,w,d,rot=0){let q=blank();q.position.set(x,height(x,z)+.03,z);q.rotation.y=rot;g.add(q);box(q,w,.025,d,0xa38b4f,0,0,0);for(let i=0;i<7;i++)box(q,w*.89,.022,.045,i%2?0xb6a365:0x8d7b46,0,.025,(i-3)*d/8)}
function createDecor(p){let g=blank(),random=rng(1851+p.id*905);world.add(g);p.nature=g;for(let i=0;i<69;i++){let x=p.x+(random()-.5)*4.7,z=p.z+(random()-.5)*4.7;if(!inside(p.polygon,x,z)||Math.hypot(x-p.x,z-p.z)<1.35||Math.abs(x-riverX(z))<.6)continue;let distRoad=neighbors(p).some(q=>{let dx=q.x-p.x,dz=q.z-p.z,t=((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz);return t>0&&t<.7&&Math.hypot(x-p.x-dx*t,z-p.z-dz*t)<.35});if(distRoad)continue;if(p.resource==="Grain"||p.resource==="Harbour"){if(random()<.7)continue}if(p.resource==="Ore"||p.resource==="Hillfort"){if(random()<.48){sphere(g,.24+random()*.20,0x939383,x,height(x,z)+.13,z,1,.65,1);continue}}tree(g,x,z,.55+random()*.55,random)}
 if(["Grain","Harbour","Stone","Timber"].includes(p.resource)){for(let side of [-1,1]){let x=p.x+side*1.35,z=p.z+1.02;if(inside(p.polygon,x,z)&&Math.abs(x-riverX(z))>.6)field(g,x,z,.65,.72,.15*side)}}
 if(p.resource==="Ore"){for(let j=0;j<6;j++)sphere(g,.26+random()*.13,0x857965,p.x-.95+random()*.75,height(p.x-.95,p.z+.8)+.07,p.z+.9+random()*.3,1,.7,.8)}
 batch(g);
}
function rebuild(p,animate=false){if(p.decor){animated=animated.filter(x=>!x.object.isDescendantOf?.(p.decor)&&!isDescendant(x.object,p.decor));disposeBatch(p.decor)}
 const parent=blank(),fixed=blank(),moving=blank();world.add(parent);parent.add(fixed,moving);p.decor=parent;
 let x=p.x,z=p.z,rr=rng(113+p.id*91),owner=p.owner,roofColor=owner===2?0x925c4e:owner===3?0x4f6c79:0x7b594b;
 // Stable town outline: a cobbled square and lane of stone-and-timber houses.
 for(let i=0;i<8;i++){let xx=x+(i%4-1.5)*.27,zz=z+.24+(Math.floor(i/4)-.5)*.25;box(fixed,.25,.035,.23,0xa89a7c,xx,height(xx,zz)+.02,zz)}
 let lots=[[-.42,-.38],[.05,-.50],[.44,-.39],[-.62,.14],[.62,.10],[-.42,.57],[.42,.56],[.84,.44],[-.83,.44],[-.80,-.53]];
 for(let i=0;i<(owner?3+p.market*2:2);i++){let q=lots[i];house(fixed,x+q[0],z+q[1],.83+(i%3)*.13, i%4===0?colors.slate:roofColor,(i%2?0:Math.PI/2))}
 // Economic path, independent from military path.
 if(p.market){for(let i=0;i<p.market*2;i++)stall(fixed,x+(i%3-1)*.30,z+.05+Math.floor(i/3)*.31,[0xb58f4b,0x8c5245,0x647e76][i%3]);if(p.market>=2){house(fixed,x+.9,z-.16,1.20,0x5c6e69);let xx=x-.91,zz=z+.15,yy=height(xx,zz);box(fixed,.22,.13,.35,colors.wood,xx,yy+.13,zz);for(let dx of [-.13,.13])for(let dz of [-.11,.11]){let wheel=cylinder(fixed,.075,.075,.025,colors.timber,xx+dx,yy+.075,zz+dz,10);wheel.rotation.z=Math.PI/2}}if(p.market>=3){let xx=x+.63,zz=z-.86,yy=height(xx,zz);box(fixed,.58,.46,.40,colors.stone,xx,yy+.25,zz);roof(fixed,.65,.48,.33,0x586a67,xx,yy+.48,zz);for(let j of [-1,0,1])box(fixed,.07,.16,.02,0x3e4039,xx+j*.15,yy+.23,zz+.208)}}
 // Defence path. Timber posts, then curtain walls, then crenellated keep.
 if(p.fort>=1){let wx=x-1.02,wz=z-.88,y=height(wx,wz);box(fixed,.22,.42,.22,colors.wood,wx,y+.21,wz);box(fixed,.37,.12,.37,colors.timber,wx,y+.44,wz);roof(fixed,.43,.43,.25,roofColor,wx,y+.50,wz);for(let i=0;i<5;i++)box(fixed,.045,.23,.045,colors.wood,x-.93+i*.15,height(x-.93+i*.15,z-1.03)+.115,z-1.03)}
 if(p.fort>=2){const cs=[{x:x-1.24,z:z-1.16},{x:x+1.24,z:z-1.16},{x:x+1.24,z:z+1.06},{x:x-1.24,z:z+1.06}];wall(fixed,cs[0],cs[1],.30,colors.stone);wall(fixed,cs[1],cs[2],.30,colors.stone);wall(fixed,cs[2],{x:x+.28,z:z+1.06},.3,colors.stone);wall(fixed,{x:x-.28,z:z+1.06},cs[3],.30,colors.stone);wall(fixed,cs[3],cs[0],.30,colors.stone);for(let q of cs)tower(fixed,q.x,q.z,.14,.49,colors.stone);for(let dx of [-.32,.32])tower(fixed,x+dx,z+1.06,.16,.56,colors.stone)}
 if(p.fort>=3){let kx=x-.66,kz=z-.74,y=height(kx,kz);box(fixed,.53,.90,.49,colors.stone,kx,y+.45,kz);box(fixed,.60,.11,.56,colors.stone,kx,y+.88,kz);for(let dx of [-.25,0,.25])for(let dz of [-.23,.23])box(fixed,.11,.14,.11,colors.stone,kx+dx,y+.99,kz+dz);for(let h of [.28,.56])box(fixed,.075,.13,.02,0x373a33,kx,y+h,kz+.25);tower(fixed,kx-.23,kz-.23,.14,1.08);flag(moving,kx-.22,kz-.2,factions[owner]?.color||0x9a927a,1.6)}
 // Culture follows its own silhouette.
 if(p.culture){let xx=x-.30,zz=z-.84,yy=height(xx,zz),s=.86+p.culture*.2;box(fixed,.31*s,.38*s,.50*s,0xc7bca1,xx,yy+.19*s,zz);roof(fixed,.39*s,.59*s,.23*s,0x536976,xx,yy+.38*s,zz);box(fixed,.19*s,.50*s,.19*s,0xb8ab94,xx,yy+.25*s,zz+.23*s);cylinder(fixed,0,.16*s,.32*s,0x536976,xx,yy+.66*s,zz+.23*s,6);box(fixed,.05*s,.13*s,.02,0x3b4744,xx,yy+.26*s,zz+.335*s);if(p.culture>=2){for(let i=0;i<p.culture;i++)house(fixed,x-.98+i*.36,z-.87,.75,0x526a71)}}
 if(owner){flag(moving,x+.99,z-1.06,factions[owner].color,1.02);for(let i=0;i<Math.min(5,p.fort+p.market);i++){let q=person(moving,x,z, i<p.fort?factions[owner].color:0x80664e);animated.push({object:q,kind:"walk",p,phase:i*2.4,radius:i<p.fort?1.06:.54})}}
 batch(fixed);if(animate){parent.scale.y=.04;parent.position.y=height(x,z)*.96;p.pulse=performance.now();}else{parent.scale.y=1;p.pulse=0}
}
function isDescendant(o,p){while(o){if(o===p)return true;o=o.parent}return false}
function refreshOwner(p){if(p.outline)disposeBatch(p.outline);const g=blank();world.add(g);p.outline=g;let pts=[];for(let i=0;i<p.polygon.length;i++){let a=p.polygon[i],b=p.polygon[(i+1)%p.polygon.length];for(let j=0;j<12;j++){let t=j/12;pts.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}pts.push(pts[0]);ribbon(g,pts,p.owner?.045:.023,p.owner?factions[p.owner].color:0x9a9877,.048);if(p.label){p.label.dataset.owner=String(p.owner);p.label.textContent=p.name}}
function redrawTrade(){if(!world)return;if(tradeGroup)disposeBatch(tradeGroup);tradeGroup=blank();world.add(tradeGroup);for(let f of [1,2,3])for(let q of realms[f].treaties)if(f<q){let a=holdings(f)[0],b=holdings(q)[0];if(a&&b){let pts=path(a,b,.3);for(let i=0;i<pts.length-1;i+=3)ribbon(tradeGroup,[pts[i],pts[Math.min(pts.length-1,i+1)]],.056,0xd4ae57,.12)}}}
function launchScout(f,p){let from=neighbors(p).find(q=>q.owner===f);if(!from)return;let g=blank();world.add(g);person(g,0,0,factions[f].color);scoutFlights.push({g,from,p,t:performance.now()})}
function initWorld(){scene=new T.Scene();scene.background=new T.Color(0x314d50);scene.fog=new T.Fog(0x314d50,32,70);camera=new T.OrthographicCamera(-10,10,10,-10,.1,100);
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"high-performance"})}catch(e){software=true;renderer=new ReliefRenderer();console.info("Using the software 3D renderer.")}renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;map.prepend(renderer.domElement);
 scene.add(new T.HemisphereLight(0xffe7bc,0x647b85,1.8));let sun=new T.DirectionalLight(0xffe1af,2.5);sun.position.set(-8,16,5);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-11;sun.shadow.camera.right=11;sun.shadow.camera.top=11;sun.shadow.camera.bottom=-11;sun.shadow.bias=-.0009;scene.add(sun);
 world=blank();scene.add(world);let sea=new T.Mesh(new T.PlaneGeometry(75,75),new T.MeshStandardMaterial({color:0x3e6c76,roughness:.62,metalness:.06}));sea.rotation.x=-Math.PI/2;sea.position.y=-.42;sea.receiveShadow=true;scene.add(sea);
 // Brass-edged relief island: irregular coast with earth cross-section.
 let sidePos=[];for(let i=0;i<shores.length;i++){let a=shores[i],b=shores[(i+1)%shores.length];for(let j=0;j<12;j++){let t=j/12,u=(j+1)/12,aa=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],bb=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];let vs=[[aa[0],height(...aa),aa[1]],[bb[0],height(...bb),bb[1]],[aa[0],-.39,aa[1]],[bb[0],-.39,bb[1]]];for(let k of [0,1,2,2,1,3])sidePos.push(...vs[k])}}
 let sideGeo=new T.BufferGeometry();sideGeo.setAttribute("position",new T.Float32BufferAttribute(sidePos,3));sideGeo.computeVertexNormals();let sides=new T.Mesh(sideGeo,new T.MeshStandardMaterial({color:0x96815b,side:T.DoubleSide,roughness:1}));sides.receiveShadow=true;sides.castShadow=true;world.add(sides);
 for(let p of lands){let poly=shores;for(let q of lands)if(q!==p)poly=clip(poly,p.x,p.z,q.x,q.z);p.polygon=poly;terrain(p);refreshOwner(p)}
 // Connecting roads and a meandering blue river.
 let paths=blank();world.add(paths);for(let p of lands)for(let q of neighbors(p))if(q.id>p.id)ribbon(paths,path(p,q,.27),.12,0xb6a07b,.032);
 let river=[];for(let i=0;i<=100;i++){let z=-6.25+i*.128;river.push([riverX(z),z])}ribbon(paths,river,.44,0x416e78,.035);for(let z of [-2.2,2.1]){let x=riverX(z),y=height(x+.45,z)+.13;box(paths,.91,.10,.20,0x8b775b,x,y,z);box(paths,.91,.12,.035,0x5e4e36,x,y+.06,z-.11);box(paths,.91,.12,.035,0x5e4e36,x,y+.06,z+.11)}
 for(let p of lands){createDecor(p);rebuild(p);let b=document.createElement("button");b.className="province-label";b.dataset.owner=String(p.owner);b.textContent=p.name;b.setAttribute("aria-label",p.name);b.addEventListener("click",()=>{if(!watching){selected=p.id;renderUI()}});p.label=b;labels.append(b)}
 // Port and little ship on the southern coast.
 let port=blank();world.add(port);let px=.35,pz=6.43;box(port,.95,.10,.68,colors.wood,px,-.03,pz);for(let x of [-.1,.8])for(let z of [6.15,6.67])cylinder(port,.045,.055,.50,colors.timber,x,-.23,z,8);
 let ship=blank();ship.position.set(1.45,-.23,6.95);port.add(ship);box(ship,.23,.18,.87,0x765539,0,0,0);cylinder(ship,.018,.024,.78,colors.timber,0,.4,0,8);let sail=mesh(ship,new T.PlaneGeometry(.37,.45),new T.MeshStandardMaterial({color:0xeee0b6,side:T.DoubleSide}),0,.46,.06,0,0,.1);batch(port);
 redrawTrade();resize();installInput();requestAnimationFrame(animate);
}
function resize(){if(!renderer)return;let w=map.clientWidth,h=map.clientHeight;if(h<1||w<1)return;renderer.setSize(w,h,false);let aspect=w/h;let v=baseSize/Math.min(1,aspect)/camZoom;camera.left=-v*aspect/2;camera.right=v*aspect/2;camera.top=v/2;camera.bottom=-v/2;camera.updateProjectionMatrix()}
const ray=new T.Raycaster(),mouse=new T.Vector2();function selectAt(x,y){if(watching||!started)return;let r=renderer.domElement.getBoundingClientRect();mouse.set((x-r.left)/r.width*2-1,-(y-r.top)/r.height*2+1);ray.setFromCamera(mouse,camera);let hit=ray.intersectObjects(lands.map(p=>p.ground),false)[0];if(hit){selected=hit.object.userData.id;renderUI()}}
function installInput(){let el=renderer.domElement,pointers=new Map(),moved=false,last=null,dist=0;el.addEventListener("pointerdown",e=>{el.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===1){last=[e.clientX,e.clientY];moved=false}else{moved=true;let a=[...pointers.values()];dist=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1])}});el.addEventListener("pointermove",e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,[e.clientX,e.clientY]);if(pointers.size===2){let a=[...pointers.values()],d=Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);if(dist>0){camZoom=clamp(camZoom*d/dist,.75,2.4);resize()}dist=d;moved=true}else if(last){let dx=e.clientX-last[0],dy=e.clientY-last[1];if(Math.abs(dx)+Math.abs(dy)>2)moved=true;camAngle-=dx*.008;last=[e.clientX,e.clientY]}});function release(e){if(!moved&&pointers.size===1)selectAt(e.clientX,e.clientY);pointers.delete(e.pointerId);last=pointers.size?[...pointers.values()][0]:null}el.addEventListener("pointerup",release);el.addEventListener("pointercancel",e=>{pointers.delete(e.pointerId);last=null});el.addEventListener("wheel",e=>{e.preventDefault();camZoom=clamp(camZoom*(e.deltaY>0?.93:1.08),.75,2.4);resize()},{passive:false});$("zoomIn").onclick=()=>{camZoom=clamp(camZoom*1.17,.75,2.4);resize()};$("zoomOut").onclick=()=>{camZoom=clamp(camZoom/1.17,.75,2.4);resize()};$("resetCamera").onclick=()=>{camAngle=.52;camZoom=camZoom>1.4?1:2.4;resize()};new ResizeObserver(resize).observe(map)}
let tempV=new T.Vector3();function animate(t){requestAnimationFrame(animate);worldTime=t*.001;if(!started)camAngle+=.0008;let target=started&&camZoom>1.25?lands[selected]:{x:0,z:0};camTarget.set(target.x*(camZoom>1.8?1:.55),0,target.z*(camZoom>1.8?1:.55));focus.lerp(camTarget,.08);camera.position.set(focus.x+Math.sin(camAngle)*18,19,focus.z+Math.cos(camAngle)*18);camera.lookAt(focus.x,.15,focus.z);camera.updateMatrixWorld();
 for(let p of lands){if(p.pulse){let k=clamp((t-p.pulse)/850,0,1),s=1-Math.pow(1-k,3);p.decor.scale.y=Math.max(.04,s);p.decor.position.y=height(p.x,p.z)*(1-s);if(k>=1)p.pulse=0}
  if(p.label){tempV.set(p.x,height(p.x,p.z)+.10,p.z+1.42).project(camera);let xx=(tempV.x*.5+.5)*map.clientWidth,yy=(-tempV.y*.5+.5)*map.clientHeight;p.label.style.left=xx+"px";p.label.style.top=yy+"px";p.label.style.visibility=xx>15&&xx<map.clientWidth-15&&yy>9&&yy<map.clientHeight-14?"visible":"hidden"}}
 for(let a of animated){if(a.kind==="flag"){let pos=a.object.geometry.attributes.position;for(let i=0;i<pos.count;i++){let x=pos.getX(i);pos.setZ(i,Math.sin(x*13-worldTime*4+a.phase)*.042*(x+.18)/.36)}pos.needsUpdate=true}else if(a.kind==="walk"){let k=worldTime*.38+a.phase,x=a.p.x+Math.cos(k)*a.radius,z=a.p.z+Math.sin(k)*a.radius;a.object.position.set(x,height(x,z)+Math.sin(k*15)*.009,z);a.object.rotation.y=-k}}
 scoutFlights=scoutFlights.filter(f=>{let k=clamp((t-f.t)/1400,0,1),x=f.from.x+(f.p.x-f.from.x)*k,z=f.from.z+(f.p.z-f.from.z)*k;f.g.position.set(x,height(x,z)+.11,z);if(k>=1){f.g.removeFromParent();return false}return true});
 renderer.render(scene,camera)
}
// Interface and watch mode
function setSmallStats(p){let n=$("smallstats");n.replaceChildren();function add(label,val,cls=""){let s=document.createElement("span");s.innerHTML=label+" <strong class='"+cls+"'>"+val+"</strong>";n.append(s)}
 if(!p.owner&&scoutStatus(1,p)<2){add("Return","?");add("Upkeep","?");add("Risk","?");return}
 if(!p.owner){let extra=holdings(1).length>=2?2:0;add("Yield","+"+p.yield,"positive");add("Upkeep","−"+(p.upkeep+extra),"negative");add("Net",fmt(p.yield-p.upkeep-extra),p.yield-p.upkeep-extra>=0?"positive":"negative");return}
 add("Net",fmt(net(p.owner,p)),net(p.owner,p)>=0?"positive":"negative");add("Market",p.market+"/3");add("Defence",p.fort+"/3");add("Renown",p.culture+"/3")}
function renderUI(){const p=lands[selected],r=realms[1],own=p.owner===1,scout=scoutStatus(1,p);$("round").textContent="Round "+round+" / 10";$("gold").textContent=r.gold;$("income").textContent=fmt(income(1));$("orders").textContent=r.orders;
 $("provinceName").textContent=p.name;$("provinceOwner").textContent=p.owner?(own?"Your realm":factions[p.owner].name+" realm"):"Free state";
 $("detail").textContent=own?(p.capital===1?"Your capital":p.resource+" province")+(admin(1)?" · Expanded realm upkeep −"+admin(1)*2:""):p.owner?(realms[1].treaties.has(p.owner)?"Trading partner":"Border diplomacy or siege"):scout===0?"Unsurveyed · Send a scout":scout===1?"Scouting underway":p.resource+" · "+["Easy","Moderate","Costly"][p.risk]+" to settle";
 setSmallStats(p);$("actions").replaceChildren();for(let a of actionsFor(1,p)){let b=document.createElement("button");b.className="action";b.dataset.type=a.type;b.disabled=!a.valid||watching;b.innerHTML='<span class="symbol">'+(icon[a.type]||"·")+'</span><span class="words"><b>'+a.label+'</b><small>'+a.desc+'</small></span><span class="cost">'+(a.cost?'<i class="coin"></i>'+a.cost:"")+'</span>';b.title=a.reason;b.onclick=()=>{if(!watching)perform(1,p,a.type)};$("actions").append(b)}
 $("endRound").disabled=finished||watching;$("endRound").textContent=round===10?"Finish":"End round";
 const s=scores(1);$("victories").replaceChildren();for(let route of routes){let b=document.createElement("button");b.className="vchip"+(s[route.key]>=route.target?" lead":"");b.innerHTML="<b>"+route.symbol+"</b><span>"+s[route.key]+"/"+route.target+"</span>";b.setAttribute("aria-label",route.name+" standings");b.onclick=showStandings;$("victories").append(b)}
 for(let q of lands)q.label?.classList.toggle("selected",q.id===selected);
}
function showDialog(html){$("modalContent").innerHTML=html;if(!$("modal").open)$("modal").showModal()}
function closeDialog(){if($("modal").open)$("modal").close()}
function scoreTable(){return '<div class="scoreline"><small>Realm</small><small>Trade</small><small>Renown</small><small>Land</small></div>'+[1,2,3].map(f=>{let s=scores(f);return '<div class="scoreline"><span>'+factions[f].name+'</span><span>'+s.prosperity+'/18</span><span>'+s.culture+'/16</span><span>'+s.dominion+'/15</span></div>'}).join("")}
function showStandings(){showDialog('<h2>Paths to victory</h2>'+scoreTable()+'<h3>Prosperity</h3><p>Markets +3; pacts +2; every 4 gold held +1 (max 9). Reach 18.</p><h3>Renown</h3><p>Religious buildings +4; trade pacts +2. Reach 16.</p><h3>Dominion</h3><p>Provinces +3; rival capitals +3 extra. Reach 15.</p><p>Each round ends with a victory check. After ten rounds, the highest combined progress wins.</p><button id="closeModal">Return to realm</button>');$("closeModal").onclick=closeDialog}
function showResults(f,route){showDialog('<h2>'+factions[f].name+' prevails</h2><p>'+route+' victory · Round '+round+'</p>'+scoreTable()+'<button id="again">New kingdom</button><button id="viewRealm">View finished realm</button>');$("again").onclick=()=>location.reload();$("viewRealm").onclick=closeDialog}
function start(watch){started=true;watching=watch;document.body.classList.remove("menu-open");$("overlay").classList.add("hidden");$("mapnote").textContent="Tap a province · Drag to orbit";requestAnimationFrame(()=>{resize();renderUI()});if(watch){$("watchbar").classList.add("active");$("watchtext").textContent="The realm begins.";paused=false;scheduleWatch(1200)}}
function scheduleWatch(ms=2300){clearTimeout(watchTimer);if(watching&&!paused&&!finished)watchTimer=setTimeout(watchStep,ms/speed)}
function watchStep(){if(!watching||paused||finished)return;let a=choice(1);if(a&&realms[1].orders>0){selected=a.p.id;$("watchtext").textContent=a.p.name+" · "+explain(a);perform(1,a.p,a.type,true);scheduleWatch()}else{$("watchtext").textContent="Next round · collect income.";endRound();scheduleWatch(2300)}}
function stopWatch(){watching=false;paused=false;clearTimeout(watchTimer);$("watchbar").classList.remove("active");renderUI()}
$("play").onclick=()=>start(false);$("watch").onclick=()=>start(true);
$("pause").onclick=()=>{paused=!paused;$("pause").textContent=paused?"▶":"Ⅱ";$("pause").setAttribute("aria-label",paused?"Resume bot":"Pause bot");if(paused){clearTimeout(watchTimer);$("watchtext").textContent="Paused"}else scheduleWatch(500)};
$("speed").onclick=()=>{speed=speed===1?2:speed===2?4:1;$("speed").textContent=speed+"×";scheduleWatch(400)};$("control").onclick=()=>{stopWatch();notify("Your kingdom. Your decisions.")};
$("endRound").onclick=endRound;
$("menuToggle").onclick=()=>{showDialog('<h2>Royal council</h2><button id="councilReturn">Resume</button><button id="councilWatch">Watch this kingdom</button><button id="councilRules">Paths to victory</button><button id="councilRestart">New kingdom</button>');$("councilReturn").onclick=closeDialog;$("councilWatch").onclick=()=>{if(finished){closeDialog();return}closeDialog();watching=true;paused=false;$("watchbar").classList.add("active");scheduleWatch(400);renderUI()};$("councilRules").onclick=showStandings;$("councilRestart").onclick=()=>location.reload()};
try{initWorld();renderUI()}catch(error){console.error(error);$("overlay").innerHTML='<div class="title"><h1>Vassalia</h1><p>3D rendering is unavailable in this browser.</p></div><div class="menu"><button onclick="location.reload()">Try again</button></div>'}
