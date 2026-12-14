import * as T from 'three';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const V = (x,y,z) => new T.Vector3(x,y,z);
const material = (color, metalness=.22, roughness=.4) => new T.MeshStandardMaterial({color, metalness, roughness});
const paint=color=>new T.MeshPhysicalMaterial({color,metalness:.26,roughness:.41,clearcoat:.38,clearcoatRoughness:.29});
const navy=paint(0x141f3b), carbon=new T.MeshPhysicalMaterial({color:0x303133,roughness:.65,metalness:.18,clearcoat:.07,clearcoatRoughness:.39}), red=paint(0xd41a35), yellow=paint(0xffbc13), dark=material(0x0c0d10,.14,.42), alloy=material(0x858b94,.83,.28), bronze=material(0x9b7950,.72,.36), white=material(0xeceff5), rubber=material(0x222223,0,.89);
function mesh(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;
}
function box(p,x,y,z,w,h,d,m){return mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);}
function oval(p,x,y,z,a,b,c,m){const o=mesh(p,new T.SphereGeometry(1,32,18),m,x,y,z);o.scale.set(a,b,c);return o;}
function rod(p,a,b,r,m,r2=r){
  const delta=b.clone().sub(a);
  const o=mesh(p,new T.CylinderGeometry(r2,r,delta.length(),12),m);
  o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());return o;
}
function pipe(p,points,r,m){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>V(...v))),Math.max(22,points.length*7),r,10,false),m);
}
// Closed bodywork lofts. Each station defines height, span and section curvature.
function loft(p,stations,mat,power=.73){
  const vertices=[],indices=[],uv=[],rings=48;
  // Bound the interpolated surface between adjacent profiles to preserve sharp shoulders.
  const profiles=[1,2,3,4].map(k=>new T.SplineCurve(stations.map(row=>new T.Vector2(row[0],row[k]??0))));
  const sections=(stations.length-1)*4;
  for(let i=0;i<=sections;i++){
    const t=i/sections;
    const samples=profiles.map(curve=>curve.getPoint(t));
    const x=samples[0].x;
    const [low,high,w,offset]=samples.map((point,k)=>{
      const start=Math.min(Math.floor(i/4),stations.length-2);
      const a=stations[start][k+1]??0,b=stations[start+1][k+1]??0;
      return T.MathUtils.clamp(point.y,Math.min(a,b),Math.max(a,b));
    });
    for(let j=0;j<=rings;j++){
      const a=j/rings*Math.PI*2,s=Math.sin(a),c=Math.cos(a);
      vertices.push(x,(low+high)/2+(high-low)/2*Math.sign(s)*Math.abs(s)**power,offset+w*Math.sign(c)*Math.abs(c)**power);
      uv.push(t,j/rings);
      if(i&&j){const n=i*(rings+1)+j;indices.push(n-rings-2,n-1,n,n-rings-2,n,n-rings-1);}
    }
  }
  for(const end of [0,sections]){
    const ring=end*(rings+1),base=vertices.length/3;
    for(let j=0;j<rings;j++){
      vertices.push(...vertices.slice((ring+j)*3,(ring+j)*3+3));
      const a=j/rings*Math.PI*2;uv.push(.5+.5*Math.cos(a),.5+.5*Math.sin(a));
    }
    for(let j=1;j<rings-1;j++){
      if(end===0)indices.push(base,base+j,base+j+1);
      else indices.push(base,base+j+1,base+j);
    }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return mesh(p,g,mat);
}
function texture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
function printedLivery(map){
  return new T.MeshStandardMaterial({map,roughness:.48,metalness:.08,transparent:true,
    depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});
}
function decal(p,map,pos,w,h,angle=0,side=1,tilt=0){
  const m=printedLivery(map);
  const d=mesh(p,new T.PlaneGeometry(w,h),m,...pos);d.rotation.order='YXZ';d.rotation.y=side<0?Math.PI:0;d.rotation.x=tilt;d.rotation.z=angle;return d;
}
const label=(s,color='#f5f6f7',italic=false)=>texture(Math.max(70,Math.ceil(s.length*67)),128,(c,w,h)=>{
  c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.font=(italic?'italic ':'')+'bold 99px Arial';c.fillText(s,w/2,h*.54,w*.97);
});
// Sample the curved panel under each letter so top-surface markings follow the aerofoil.
function topGraphic(p,map,x,z,length,span,alongSpan=false){
  p.updateMatrixWorld(true);
  const candidates=p.children.filter(o=>o.isMesh&&!o.material.transparent);
  const cast=new T.Raycaster(),points=[],uv=[],indices=[],nx=20,nz=22;
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const u=i/nx,v=j/nz,px=x+(u-.5)*length,pz=z+(v-.5)*span;
    cast.set(V(px,2,pz),V(0,-1,0));
    const hits=cast.intersectObjects(candidates,false);points.push(px,(hits[0]?.point.y??.1)+.003,pz);
    uv.push(alongSpan?1-v:u,alongSpan?u:1-v);
    if(i&&j){const n=i*(nz+1)+j;indices.push(n-nz-2,n,n-1,n-nz-2,n-nz-1,n);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);
  g.computeVertexNormals();return mesh(p,g,printedLivery(map));
}
// Project the side livery onto the actual curved panel on both sides.
function paintSide(panel, target, map, x, y, width, height, side){
  target.updateWorldMatrix(true,false);
  const positions=[], uv=[], indices=[], ray=new T.Raycaster();
  const columns=32, rows=9;
  for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
    const u=i/columns,v=j/rows,px=x+(u-.5)*width*side,py=y+(v-.5)*height;
    ray.set(V(px,py,side*2),V(0,0,-side));
    const hit=ray.intersectObject(target,false)[0];
    positions.push(px,py,hit?hit.point.z+.0025*side:0);
    uv.push(u,v);
    if(i&&j){const n=j*(columns+1)+i;indices.push(n-columns-2,n-columns-1,n,n-columns-2,n,n-1)}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);
  geo.computeVertexNormals();return mesh(panel,geo,printedLivery(map));
}
function surfaceMap(width,height,repeatX,repeatY,sample){
  const pixels=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const index=(y*width+x)*4;
    pixels.fill(Math.round(sample(x,y)),index,index+3);
    pixels[index+3]=255;
  }
  const map=new T.DataTexture(pixels,width,height);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.repeat.set(repeatX,repeatY);map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true;
  return map;
}
function finishSurfaces(){
  const weave=surfaceMap(128,128,12,7,(x,y)=>{
    const warp=(Math.floor(x/8)+Math.floor(y/8))%4<2;
    const thread=warp?x:y, across=warp?y:x;
    return 68+42*Math.sin(Math.PI*((thread%8)+.5)/8)+9*Math.cos(thread*Math.PI)+8*Math.cos(across*Math.PI/16);
  });
  carbon.map=weave;carbon.bumpMap=weave;carbon.bumpScale=.00065;
  const tyreGrain=surfaceMap(256,128,4,2,(x,y)=>{
    const hash=Math.sin(x*17.13+y*81.7)*43758.5453;
    return 187+38*(hash-Math.floor(hash))+15*Math.sin(y*Math.PI/4+.33*Math.sin(x*Math.PI/32));
  });
  rubber.roughnessMap=tyreGrain;rubber.bumpMap=tyreGrain;rubber.bumpScale=.0012;
  alloy.roughnessMap=surfaceMap(64,128,2,5,(x,y)=>178+29*Math.sin(y*1.62)+12*Math.sin(x*.18+y*1.35));
}
function bullLogo(){
 return texture(640,256,(c)=>{
  c.translate(12,7);c.fillStyle='#ffc716';c.beginPath();c.arc(295,104,92,0,7);c.fill();
  c.fillStyle='#ef183f';c.strokeStyle='#ffcf23';c.lineWidth=4;c.lineJoin='round';
  const bull=new Path2D('M85 90 Q59 80 36 38 Q21 6 14 13 Q32 47 32 67 Q39 98 66 117 Q69 132 49 145 L30 179 L66 171 L106 143 L123 152 L97 179 L67 196 L81 199 L121 186 L155 155 Q185 162 220 144 L247 142 L269 162 L278 192 L292 197 L297 186 L288 155 L275 134 L296 140 L311 155 L332 163 L335 153 L311 140 L302 119 L318 132 L343 137 L352 128 L332 117 L327 106 Q350 108 359 95 Q339 101 321 89 L307 76 L295 63 Q295 45 283 34 Q284 51 273 65 Q257 49 230 54 Q209 55 191 73 Q172 79 140 75 Q103 71 85 90 Z');
  c.translate(25,4);c.scale(1.5,1.1);c.fill(bull);c.stroke(bull);
 });
}
function wing(p,x,y,width,chord,sweep,rise,mat){
  const pts=[],idx=[],uv=[];const across=32,profile=[[0,0],[.16,.035],[.69,.026],[1,.004],[1,-.006],[.3,-.012],[0,-.005]];
  for(let i=0;i<=across;i++)for(let j=0;j<profile.length;j++){
    const s=i/across*2-1,[u,v]=profile[j];pts.push(x+sweep*Math.abs(s)**1.55+chord*u,y+rise*s*s+v+.044*u*u,width*s);
    uv.push(i/across,u);
    if(i){const n=i*profile.length+j,k=i*profile.length+(j+1)%profile.length;idx.push(n-profile.length,n,k,k,k-profile.length,n-profile.length);}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const m=mat.clone();m.side=T.DoubleSide;return mesh(p,geo,m);
}
function tire(p,x,w,z,sidewall){
  const r=.374;const profile=[[.213,-.49],[.25,-.506],[.32,-.5],[.357,-.478],[.372,-.405],[r,-.33],[r,.33],[.372,.405],[.357,.478],[.32,.5],[.25,.506],[.213,.49],[.213,-.49]].map(([a,b])=>new T.Vector2(a,b*w));
  const t=mesh(p,new T.LatheGeometry(profile,112),rubber,x,r,z);t.rotation.x=Math.PI/2;
  for(const s of [-1,1]){
    const face=z+s*w*.507;
    const rotor=mesh(p,new T.RingGeometry(.088,.194,64),alloy,x,r,face-s*.008);
    rotor.rotation.y=s<0?Math.PI:0;
    const vents=new T.InstancedMesh(new T.CircleGeometry(.007,7),dark,48),point=new T.Object3D();
    for(let j=0;j<48;j++){
      const a=j*Math.PI/12+(j>=24?.055:0),radius=j<24?.175:.149;
      point.position.set(x+radius*Math.cos(a),r+radius*Math.sin(a),face-s*.006);
      point.rotation.y=s<0?Math.PI:0;point.updateMatrix();vents.setMatrixAt(j,point.matrix);
    }
    p.add(vents);
    const wheel=mesh(p,new T.CircleGeometry(.247,72),dark,x,r,face-s*.017);wheel.rotation.y=s<0?Math.PI:0;
    const disc=mesh(p,new T.RingGeometry(.246,.353,84),new T.MeshStandardMaterial({map:sidewall,transparent:true,roughness:.88,depthWrite:false,side:T.DoubleSide}),x,r,face+s*.001);disc.rotation.y=s<0?Math.PI:0;
    for(const [radius,wire,mat] of [[.223,.008,alloy],[.193,.008,carbon],[.094,.006,alloy]]){
      mesh(p,new T.TorusGeometry(radius,wire,6,64),mat,x,r,face);
    }
    for(let i=0;i<16;i++){
      const a=i/16*2*Math.PI;const l=box(p,x+.144*Math.sin(a),r+.144*Math.cos(a),face,.019,.121,.018,carbon);l.rotation.z=-a+.19;
    }
    rod(p,V(x,r,face-.023),V(x,r,face+.023),.075,carbon);
    const lock=mesh(p,new T.CylinderGeometry(.050,.050,.061,6),alloy,x,r,face);
    lock.rotation.x=Math.PI/2;
    rod(p,V(x,r,face-.033),V(x,r,face+.033),.026,dark);
  }
}
function rubberMarkings(){
  return texture(512,512,(c)=>{
    const cx=256,cy=256;c.translate(cx,cy);c.strokeStyle='#ecc345';c.lineWidth=3;
    c.beginPath();c.arc(0,0,211,-2.8,-.25);c.stroke();c.beginPath();c.arc(0,0,211,.34,2.83);c.stroke();
    for(const [s,base] of [['PIRELLI',0],['P ZERO',Math.PI]]){
      c.fillStyle='#ffd249';c.font='italic bold 28px Arial';c.textAlign='center';
      for(let i=0;i<s.length;i++){c.save();c.rotate(base+(i-(s.length-1)/2)*.108);c.fillText(s[i],0,-220);c.restore();}
    }
  });
}
function buildCar(car){
  finishSurfaces();
  const groups=Array.from({length:10},(_,i)=>{const g=new T.Group();g.userData.part=i;car.add(g);return g;});
  const [front,body,halo,suspension,cooling,power,transmission,rear,floor,wheels]=groups;
  // Narrow nose and skinned carbon survival cell, leaving a recessed cockpit.
  loft(body,[[-2.68,.233,.269,.083],[-2.58,.213,.325,.11],[-2.3,.235,.403,.128],[-1.84,.31,.539,.146],[-1.35,.349,.637,.196],[-.89,.27,.714,.306],[-.55,.214,.72,.331],[-.39,.205,.684,.33]],navy);
  loft(body,[[-2.681,.238,.272,.085],[-2.59,.221,.328,.112],[-2.41,.246,.373,.122],[-2.24,.285,.405,.107]],yellow);
  loft(body,[[-.58,.165,.436,.32],[-.15,.15,.43,.351],[.38,.164,.455,.388],[.74,.194,.51,.33]],navy);
  for(const s of [-1,1]){
    loft(body,[[-.71,.403,.705,.035,s*.257],[-.495,.404,.692,.076,s*.282],[-.13,.386,.58,.068,s*.302],[.22,.41,.623,.074,s*.288],[.42,.436,.726,.113,s*.234]],navy);
    pipe(body,[[-.48,.675,.278*s],[-.25,.591,.308*s],[.04,.567,.323*s],[.29,.655,.285*s]],.015,carbon);
  }
  oval(body,-.08,.461,0,.335,.083,.236,dark);
  const seat=box(body,.212,.551,0,.10,.26,.3,dark);seat.rotation.z=-.28;
  for(const s of [-1,1]){
    pipe(body,[[.23,.65,s*.089],[.15,.547,s*.11],[-.12,.504,s*.095]],.014,red);
  }
  const ste=box(body,-.32,.566,0,.045,.101,.221,carbon);ste.rotation.z=-.23;
  for(let i=0;i<5;i++)oval(body,-.29,.59-.011*(i%2),-.081+i*.039,.006,.008,.008,i%2?red:yellow);
  const oracle=label('ORACLE'),rb=label('Red Bull','#ef2342'),ford=label('Ford','#ffffff',true),one=label('1','#f62243',true),rokt=label('ROKT'),bull=bullLogo();
  topGraphic(body,one,-1.39,0,.30,.194,true);
  topGraphic(body,label('VISA'),-1.78,0,.077,.196,true);
  topGraphic(body,label('Mobil 1'),-1.968,0,.063,.158,true);
  topGraphic(body,bull,-2.271,0,.288,.197);

  // Cockpit protection with its arched titanium hoop and front pillar.
  pipe(halo,[[-.56,.688,0],[-.6,.795,0],[-.53,.895,0],[-.36,.935,-.236],[-.03,.913,-.311],[.26,.767,-.287]],.034,carbon);
  pipe(halo,[[-.53,.895,0],[-.36,.935,.236],[-.03,.913,.311],[.26,.767,.287]],.034,carbon);
  for(const s of [-1,1]){
    pipe(halo,[[-.49,.695,s*.27],[-.51,.751,s*.39],[-.48,.757,s*.52]],.015,carbon);
    oval(halo,-.468,.768,s*.531,.079,.037,.056,navy);
  }
  const cowling=new T.Group();body.add(cowling);cowling.name="engine-cover";
  const coverPaint=navy.clone();
  coverPaint.map=texture(1024,512,(c,w,h)=>{
    c.fillStyle='#17213e';c.fillRect(0,0,w,h);
    c.fillStyle='#ec183d';c.beginPath();c.moveTo(45,h*.73);
    c.bezierCurveTo(225,h*.55,365,h*.82,594,h*.76);
    c.bezierCurveTo(735,h*.72,686,h*.67,870,h*.72);
    c.bezierCurveTo(630,h*.61,455,h*.57,225,h*.60);
    c.lineTo(45,h*.68);c.fill();
  });
  coverPaint.color.setHex(0xffffff);
  const coverSkin=loft(cowling,[[.248,.626,.766,.132],[.368,.538,1.025,.191],[.546,.441,1.066,.207],[.82,.371,1.017,.209],[1.12,.32,.941,.19],[1.46,.263,.83,.153],[1.8,.241,.686,.106],[2.044,.267,.523,.049]],coverPaint);
  loft(cowling,[[.307,.826,.990,.141],[.349,.813,1.029,.153],[.45,.801,1.071,.16],[.615,.851,1.056,.153],[.82,.923,1.018,.129]],yellow);
  for(const s of [-1,1]){
    pipe(cowling,[[.316,.848,.06*s],[.30,.87,.106*s],[.297,.932,.111*s],[.32,.974,.074*s],[.33,.984,0]],.009,yellow);
  }
  oval(cowling,.305,.914,0,.018,.078,.102,dark);
  // Vertical engine fin and its painted graphic.
  for(const s of [-1,1]){
    paintSide(cowling,coverSkin,bull,.924,.795,.85,.277,s);
    paintSide(cowling,coverSkin,rb,1.48,.661,.39,.102,s);
    decal(body,rokt,[-.615,.602,s*.326],.208,.079,.026*s,s);
  }
  box(cowling,.457,1.082,0,.043,.088,.04,carbon);box(cowling,.445,1.128,0,.088,.039,.27,carbon);
  for(let i=0;i<4;i++)wing(front,-2.777+i*.103,.111+i*.047,.989,.204-i*.014,.156,.014+i*.013,i%2?carbon:navy);
  for(const s of [-1,1]){
    const z=s*.977;
    loft(front,[[-2.654,.09,.169,.013,z],[-2.463,.11,.249,.014,z],[-2.223,.126,.337,.016,z],[-2.168,.142,.349,.013,z]],navy);
    pipe(front,[[-2.629,.159,z+s*.012],[-2.456,.224,z+s*.012],[-2.186,.341,z+s*.012]],.009,red);
    topGraphic(front,rb,-2.438,.64*s,.116,.42,true);
    rod(front,V(-2.39,.243,s*.083),V(-2.451,.136,s*.157),.025,carbon);
    for(const x of [-1.69,1.63]){
      const back=x>0,anchor=back?.235:.206;
      for(const [dx,y,ky] of [[-.32,.451,.369],[.37,.477,.369],[-.29,.246,.277],[.38,.246,.277],[-.13,.577,.261]]){
        rod(suspension,V(x+dx,y,s*anchor),V(x+(dx<0?-.038:.042),ky,s*.787),back?.020:.017,carbon);
      }
      rod(suspension,V(x+.14,.37,s*.22),V(x+.068,.373,s*.775),.012,alloy);
      rod(suspension,V(x,.375,s*.707),V(x,.375,s*.813),.122,carbon);
    }
    // Separate radiator and sculpted inlet, mirrored around the monocoque.
    const pod=loft(cooling,[[-.348,.336,.582,.094,.438*s],[-.276,.288,.683,.159,.475*s],[-.126,.256,.71,.191,.489*s],[.187,.231,.709,.191,.482*s],[.524,.215,.67,.183,.455*s],[.863,.208,.553,.16,.381*s],[1.27,.211,.405,.111,.278*s],[1.51,.217,.34,.063,.209*s]],navy,.59);
    for(let j=0;j<6;j++){
      const x=.40+j*.057, y=.691-j*.012;
      pipe(cooling,[[x,y,s*.42],[x+.027,y+.003,s*.478],[x+.052,y-.008,s*.525]],.009,dark);
    }
    oval(cooling,-.326,.481,s*.455,.034,.082,.095,dark);
    paintSide(cooling,pod,oracle,.23,.505,.94,.159,s);
    decal(cooling,ford,[.618,.401,s*.601],.191,.07,-.12*s,s);
    const pack=new T.Group();pack.name='radiator-core';cooling.add(pack);
    const r=box(pack,.12,.406,s*.396,.49,.219,.073,alloy);r.rotation.z=-.12;
    for(let i=0;i<24;i++)box(pack,-.104+i*.019,.409,s*.435,.006,.197,.011,carbon);
    for(const y of [.302,.509])rod(pack,V(-.115,y,s*.437),V(.349,y,s*.437),.012,alloy);
    for(let i=0;i<4;i++)pipe(power,[[.42+i*.12,.56,s*.19],[.41+i*.12,.69,s*.18],[.46+i*.12,.70,s*.12]],.009,dark);
    pipe(cooling,[[-.31,.62,s*.512],[-.23,.608,s*.614],[-.09,.57,s*.675]],.0065,carbon);
    pipe(cooling,[[-.296,.64,s*.556],[-.101,.708,s*.602],[.226,.707,s*.593],[.554,.641,s*.558],[.909,.507,s*.467]],.008,red);
    // Undertray with flared side edges and diffuser strakes.
    loft(floor,[[-1.31,.097,.129,.071,.326*s],[-.928,.091,.148,.168,.446*s],[-.423,.087,.161,.228,.497*s],[.11,.087,.147,.263,.481*s],[.954,.093,.148,.246,.471*s],[1.45,.103,.173,.163,.422*s],[1.87,.158,.254,.123,.326*s],[2.09,.231,.309,.109,.293*s]],carbon,.45);
    for(let j=0;j<3;j++){
      const edge=box(floor,-.83+j*.138,.144,s*(.56+j*.057),.285,.087,.014,carbon);
      edge.rotation.y=-s*.28;edge.rotation.z=-.11;
    }
    for(let i=0;i<3;i++){const strake=box(floor,1.741,.171,s*(.213+i*.091),.66,.093,.014,carbon);strake.rotation.z=.187;}
    // Rear wing upright with a two-element foil and sponsor marks.
    rod(rear,V(1.99,.327,s*.157),V(2.081,.855,s*.173),.027,carbon);
    loft(rear,[[1.863,.755,.954,.017,.741*s],[1.906,.644,.965,.021,.741*s],[2.181,.609,1.009,.02,.741*s],[2.278,.652,1.023,.016,.741*s]],navy,.49);
    decal(rear,label('Mobil 1'),[2.079,.809,s*.764],.306,.095,.051*s,s);
    pipe(rear,[[1.911,.665,s*.754],[2.081,.681,s*.758],[2.249,.724,s*.756]],.012,red);
  }
  wing(rear,1.873,.814,.74,.284,.033,.069,navy);
  wing(rear,1.973,.904,.73,.267,.016,.068,navy);
  topGraphic(rear,oracle,2.107,0,.161,1.18,true);
  loft(floor,[[-1.26,.104,.146,.205],[-.64,.091,.14,.365],[.74,.092,.146,.411],[1.44,.103,.186,.345],[2.08,.203,.273,.299]],carbon,.42);
  // Rear power unit, thermal shielding and six individually routed headers.
  box(power,.796,.394,0,.644,.346,.293,alloy);
  for(const s of [-1,1]){
    for(let j=0;j<6;j++){
      const fastener=mesh(power,new T.CylinderGeometry(.018,.018,.012,6),alloy,.533+j*.10,.685,s*.151);
      fastener.rotation.x=s*.45;
    }
    const bank=box(power,.784,.583,s*.129,.622,.187,.18,carbon);bank.rotation.x=s*.46;
    decal(power,label('DM01'),[.808,.621,s*.242],.163,.052,0,s);
    decal(power,label('Ford'),[.796,.566,s*.237],.283,.087,0,s);
    for(let i=0;i<3;i++){
      const x=.567+i*.181;
      pipe(power,[[x,.492,s*.181],[x-.021,.401,s*.292],[x+.073,.298,s*.311],[1.133,.326,s*.129]],.027,bronze);
      box(power,x,.676,s*.111,.074,.038,.066,dark);
    }
    pipe(power,[[.548,.467,s*.223],[.624,.69,s*.202],[1.038,.708,s*.169],[1.14,.519,s*.071]],.013,yellow);
  }
  loft(transmission,[[1.103,.244,.521,.151],[1.273,.222,.536,.173],[1.504,.208,.462,.141],[1.806,.233,.41,.102],[1.982,.269,.392,.069]],alloy,.43);
  for(let i=0;i<6;i++)box(transmission,1.293+i*.074,.348,0,.019,.243-i*.014,.327-i*.02,carbon);
  rod(transmission,V(1.631,.375,-.753),V(1.631,.375,.753),.026,alloy);
  rod(transmission,V(1.38,.46,0),V(2.06,.492,0),.061,bronze);
  const tyreMap=rubberMarkings();
  for(const x of [-1.69,1.63])for(const s of [-1,1]){
    const each=new T.Group();each.userData.side=s;wheels.add(each);tire(each,x,x<0?.279:.333,s*(x<0?.802:.789),tyreMap);
  }
  return groups;
}

export async function createViewer(container,onSelect=()=>{},onProgress=()=>{}){
  const scene=new T.Scene(), renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setClearColor(0,0);
  renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none';container.appendChild(renderer.domElement);
  const camera=new T.PerspectiveCamera(33,1,.05,100);
  const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;
  controls.minDistance=3.2;controls.maxDistance=18;controls.maxPolarAngle=Math.PI*.486;controls.minPolarAngle=.17;controls.autoRotateSpeed=1.28;
  const studio=new RoomEnvironment();
  studio.traverse(node=>{
    if(node.isPointLight)node.intensity*=.36;
    if(node.material?.isMeshStandardMaterial)node.material.color.setHex(0x62636a);
  });
  const generator=new T.PMREMGenerator(renderer);
  const reflections=generator.fromScene(studio,.035);
  scene.environment=reflections.texture;
  scene.environmentIntensity=.49;
  scene.environmentRotation.y=.65;
  studio.dispose();generator.dispose();
  scene.add(new T.HemisphereLight(0xdde6f5,0x413b36,.46));
  const key=new T.DirectionalLight(0xfff5e8,2.25);
  key.position.set(-3,6,3.5);scene.add(key);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-4.8,right:4.8,top:3.9,bottom:-3.9,near:.2,far:18});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.009;key.shadow.bias=-.00025;key.shadow.radius=3;
  const rim=new T.DirectionalLight(0xd1e0ff,1.55);rim.position.set(2.5,3.2,-5);scene.add(rim);
  const floorGrain=surfaceMap(128,128,150,150,(x,y)=>{
    const grain=Math.sin(17.7*x+61.73*y)*15971.31;
    return 165+32*(grain-Math.floor(grain));
  });
  const studioFloor=new T.MeshStandardMaterial({color:0x292c37,metalness:.06,roughness:.9,
    roughnessMap:floorGrain,bumpMap:floorGrain,bumpScale:.0006,envMapIntensity:.32});
  scene.fog=new T.FogExp2(0x1b202d,.062);
  const ground=mesh(scene,new T.PlaneGeometry(100,100),studioFloor,0,-.045,0);
  ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;
  const shadow=texture(256,256,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(0,0,0,.53)');g.addColorStop(.54,'rgba(0,0,0,.31)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
  const contact=mesh(scene,new T.PlaneGeometry(7.2,3.2),new T.MeshBasicMaterial({map:shadow,transparent:true,depthWrite:false}),-.16,-.03,0);contact.rotation.x=-Math.PI/2;
  const car=new T.Group();scene.add(car);const parts=buildCar(car);
  car.traverse(node=>{if(node.isMesh&&!node.material.transparent){node.castShadow=true;node.receiveShadow=true}});
  const tyreContacts=parts[9].children.map(wheel=>{
    const tyre=wheel.children[0];
    const contactPatch=mesh(scene,new T.PlaneGeometry(.84,.59),contact.material,tyre.position.x,-.025,tyre.position.z);
    contactPatch.rotation.x=-Math.PI/2;
    return {contactPatch,wheel,tyre};
  });
  const vectors=[[-.69,.06,0],[-.46,.72,0],[-.39,1.42,0],[0,.21,0],[0,.36,0],[.38,.66,.18],[.82,.41,0],[.82,1.06,0],[0,-.07,0],[0,0,0]];
  parts[4].children.forEach(n=>{const bounds=new T.Box3().setFromObject(n);n.userData.lateral=Math.sign(bounds.getCenter(V()).z);n.userData.baseZ=n.position.z;});
  const cover=car.getObjectByName('engine-cover');
  let amount=0,goal=0,startAmount=0,elapsed=0,duration=1,frame=0,selected=-1;
  function setExplode(value){
    const next=T.MathUtils.clamp(Number(value)||0,0,1);
    if(next===goal)return;
    startAmount=amount;goal=next;elapsed=0;duration=Math.max(.28,1.25*Math.abs(goal-startAmount));
  }
  function scrub(value){
    // Keep amount at the last rendered pose until the next frame so camera framing
    // receives the same delta as the parts, including during fast keyboard input.
    goal=startAmount=T.MathUtils.clamp(value,0,1);
    elapsed=duration;
  }
  let overview=null,flight=null;
  const ghost=new T.MeshBasicMaterial({color:0x9aacc4,transparent:true,opacity:.075,depthWrite:false});
  function shadeContext(index){
    for(const [i,group] of parts.entries())group.traverse(node=>{
      if(!node.isMesh)return;
      node.userData.normalMaterial??=node.material;
      node.material=i===index||index<0?node.userData.normalMaterial:ghost;
      node.castShadow=!node.material.transparent;
    });
    renderer.shadowMap.needsUpdate=true;
  }
  function leaveFocus(){
    if(!overview)return;
    flight=null;
    camera.position.copy(overview.position);controls.target.copy(overview.target);
    controls.minDistance=3.2;overview=null;
    shadeContext(-1);controls.update();
  }
  function pauseFlight(paused){
    if(!flight)return;
    const now=performance.now();
    if(paused&&flight.pausedAt===undefined)flight.pausedAt=now;
    if(!paused&&flight.pausedAt!==undefined){
      flight.start+=now-flight.pausedAt;
      delete flight.pausedAt;
    }
  }
  function focusPart(index,hit){
    if(!overview)overview={position:camera.position.clone(),target:controls.target.clone()};
    scrub(amount);
    const point=hit?.clone()??partAnchor(index);
    const radius=[1.02,.83,.57,.46,.62,.48,.53,.81,.96,.46][index];
    const fit=radius/(Math.tan(T.MathUtils.degToRad(camera.fov/2))*Math.min(1,camera.aspect)) * 1.22;
    controls.minDistance=.45;
    const direction=camera.position.clone().sub(controls.target).normalize();
    flight={start:performance.now(),from:camera.position.clone(),fromTarget:controls.target.clone(),
      to:point.clone().addScaledVector(direction,fit),target:point};
    shadeContext(index);
  }
  controls.addEventListener('start',()=>{flight=null});
  function resize(){const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
  function reset(){
    const a=container.clientWidth/Math.max(container.clientHeight,1);
    const direction=V(-3.65,3.55,7.4).normalize();
    const distance=Math.max(5.68,11.35/Math.max(a,.35))*(1+amount*.53);
    controls.target.set(-.38,.30+amount*.77,0);camera.position.copy(controls.target).addScaledVector(direction,distance);controls.update();
  }
  function select(index){
    if(index===selected)return;if(overview)shadeContext(-1);selected=index;
    parts.forEach((g,i)=>g.traverse(n=>{
      if(!n.isMesh||!n.material.emissive)return;
      if(!n.userData.privateMat){n.material=n.material.clone();n.userData.privateMat=true;}
      n.material.emissive.setHex(i===index?0x5e2916:0);n.material.emissiveIntensity=i===index?.12:0;
    }));
  }
  const ray=new T.Raycaster(),mouse=new T.Vector2();let down=null;
  function pointerDown(e){down=[e.clientX,e.clientY];}
  function pointerUp(e){
    if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return;down=null;
    const rect=renderer.domElement.getBoundingClientRect();mouse.set(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height);
    ray.setFromCamera(mouse,camera);const hit=ray.intersectObject(car,true)[0];if(!hit)return;
    let p=hit.object;while(p&&p.userData.part===undefined)p=p.parent;
    if(p)onSelect(p.userData.part,hit.point);
  }
  renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointerup',pointerUp);
  const observer=new ResizeObserver(resize);observer.observe(container);resize();reset();
  let prior=performance.now();
  function animate(now){
    frame=requestAnimationFrame(animate);if(!container.clientWidth||!container.clientHeight)return;
    const dt=Math.min((now-prior)/1000,.1);prior=now;
    const previousAmount=amount;
    elapsed=Math.min(elapsed+dt,duration);
    const t=elapsed/duration;
    amount=T.MathUtils.lerp(startAmount,goal,t*t*(3-2*t));
    if(amount!==previousAmount){onProgress(amount);renderer.shadowMap.needsUpdate=true}
    if(!overview&&Math.abs(amount-previousAmount)>.000001){
      const scale=(1+amount*.53)/(1+previousAmount*.53);
      camera.position.sub(controls.target).multiplyScalar(scale);
      controls.target.y+=(amount-previousAmount)*.77;
      camera.position.add(controls.target);
    }
    parts.forEach((p,i)=>p.position.set(...vectors[i]).multiplyScalar(amount));
    parts[9].children.forEach(n=>n.position.z=n.userData.side*amount*.72);
    for(const {contactPatch,wheel,tyre} of tyreContacts)contactPatch.position.z=wheel.position.z+tyre.position.z;
    parts[4].children.forEach(n=>n.position.z=n.userData.baseZ+n.userData.lateral*amount*.72);
    cover.position.set(.24*amount,1.02*amount,0);
    for(const group of parts[4].children){
      if(group.name==='radiator-core'){
        group.position.z=group.userData.baseZ+group.userData.lateral*.28*amount;
        group.position.y=.22*amount;
      }
    }
    if(flight&&flight.pausedAt===undefined){
      const t=T.MathUtils.clamp((now-flight.start)/520,0,1),ease=t*t*(3-2*t);
      camera.position.lerpVectors(flight.from,flight.to,ease);
      controls.target.lerpVectors(flight.fromTarget,flight.target,ease);
      if(t===1)flight=null;
    }
    controls.update(dt);renderer.render(scene,camera);
  }
  frame=requestAnimationFrame(animate);
  function partAnchor(index){
    const side=camera.position.z<controls.target.z?-1:1;
    const localAnchors=[
      [-2.46,.26,.72*side],[-1.03,.65,.19*side],[-.25,.92,.285*side],[-1.49,.47,.54*side],
      [.16,.62,(.66+.72*amount)*side],[.82,.67,.22*side],[1.49,.44,.15*side],[2.07,.96,.58*side],
      [.59,.15,.71*side],[-1.69,.49,(.94+.72*amount)*side]
    ];
    return parts[index].localToWorld(V(...localAnchors[index]));
  }
  function getAnchors(){
    return parts.map((_,i)=>{
      const anchor=partAnchor(i).project(camera);
      const x=(anchor.x+1)/2,y=(1-anchor.y)/2;
      return {x,y,visible:anchor.z>=-1&&anchor.z<=1&&x>=0&&x<=1&&y>=0&&y<=1};
    });
  }
  return {pauseFlight,getAnchors,setExplode,scrub,focusPart,leaveFocus,getProgress:()=>amount,setRotate(value){controls.autoRotate=Boolean(value);},reset,
    zoom(factor){if(!(factor>0))return;flight=null;const delta=camera.position.clone().sub(controls.target);camera.position.copy(controls.target).add(delta.setLength(T.MathUtils.clamp(delta.length()/factor,controls.minDistance,controls.maxDistance)));controls.update();},
    select,resize,dispose(){cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointerup',pointerUp);scene.traverse(n=>{n.geometry?.dispose();});reflections.dispose();renderer.dispose();renderer.domElement.remove();}
  };
}
