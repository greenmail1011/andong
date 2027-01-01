const cfg={"googleLoginEnabled":false,"googleClientId":"841318659825-tk0abncl6j8vqp655dnq5k768a16s7o8.apps.googleusercontent.com","publicUrl":"https://greenmail1011.github.io/andong/game/v5.html","coverUrl":"https://greenmail1011.github.io/andong/game/andong-sky-lantern.jpg"},files={"bridge-20261222.webp":"bridge-20261222.webp","buddha.webp":"../assets/buddha.webp","conference.webp":"../assets/conference.webp","corridor.webp":"../assets/corridor.webp","culture.webp":"../assets/culture.webp","forest-morning.mp3":"./forest-morning.mp3","hall.webp":"../assets/hall.webp","heritage.webp":"../assets/heritage.webp","hero.webp":"../assets/hero.webp","history.webp":"../assets/history.webp","museum.webp":"../assets/museum.webp","stairs.webp":"../assets/stairs.webp","temple.webp":"../assets/temple.webp","trees-bridge.jpg":"../assets/trees-bridge.jpg","trees.webp":"../assets/trees.webp","waterfall.webp":"../assets/waterfall.webp","welcome.webp":"../assets/welcome.webp","zen.webp":"../assets/zen.webp","yui/bridge.mp3":"../audio/yui/bridge.mp3","yui/buddha.mp3":"../audio/yui/buddha.mp3","yui/conference.mp3":"../audio/yui/conference.mp3","yui/corridor.mp3":"../audio/yui/corridor.mp3","yui/culture.mp3":"../audio/yui/culture.mp3","yui/family.mp3":"../audio/yui/family.mp3","yui/hall.mp3":"../audio/yui/hall.mp3","yui/heritage.mp3":"../audio/yui/heritage.mp3","yui/huaien.mp3":"../audio/yui/huaien.mp3","yui/lounge.mp3":"../audio/yui/lounge.mp3","yui/museum.mp3":"../audio/yui/museum.mp3","yui/stairs.mp3":"../audio/yui/stairs.mp3","yui/temple.mp3":"../audio/yui/temple.mp3","yui/trees.mp3":"../audio/yui/trees.mp3","yui/waterfall.mp3":"../audio/yui/waterfall.mp3","yui/zen.mp3":"../audio/yui/zen.mp3"};function mediaUrl(f){return files[f]}
'use strict';
const T=THREE,$=id=>document.getElementById(id),pi=Math.PI,tau=2*pi,{sin,cos,abs,max,min,sqrt}=Math,clamp=(v,a,b)=>max(a,min(v,b)),V=(...a)=>new T.Vector3(...a),mobile=matchMedia('(pointer:coarse)').matches||innerWidth<760;
let seed=812,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),rr=(a,b)=>a+(b-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)];
const renderer=new T.WebGLRenderer({canvas:$('view'),antialias:!mobile,powerPreference:'high-performance'}),scene=new T.Scene(),cam=new T.PerspectiveCamera(58,1,.055,510);
renderer.shadowMap.enabled=!mobile;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
scene.fog=new T.FogExp2(0xcadada,.0057);scene.background=new T.Color(0xb9deee);
// Morning sun. Reuse the same direction for shading, shadows and reflections.
const sunDir=V(-.285,.334,-.93).normalize();
const sunGLSL='parkLightDir';
const showNight={value:0},winterSky={value:0},solarDir={value:sunDir.clone()},parkDay={value:1},parkDusk={value:0};
const parkLightDir={value:sunDir};
let sun=new T.DirectionalLight(0xffedcf,2.18);
sun.target.position.set(0,0,26);
sun.position.copy(sun.target.position).addScaledVector(sunDir,130);
sun.castShadow=true;
sun.shadow.mapSize.setScalar(mobile?1024:2048);
Object.assign(sun.shadow.camera,{left:-66,right:66,top:58,bottom:-48,near:.2,far:252});
sun.shadow.camera.updateProjectionMatrix();
sun.shadow.normalBias=.054;sun.shadow.bias=-.00019;
scene.add(sun,sun.target,new T.HemisphereLight(0xe6f4ff,0xf1d8be,1.55));
renderer.shadowMap.needsUpdate=true;

// Tileable value noise. Hardware filtering replaces the per-fragment hash loop.
function cloudTile(){
 const n=128,bytes=new Uint8Array(n*n);
 let key=35191;
 for(let i=0;i<bytes.length;i++){key=(Math.imul(1664525,key)+1013904223)>>>0;bytes[i]=key>>>24}
 const t=new T.DataTexture(bytes,n,n,T.RedFormat);
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
 return t
}
// A grazing sky reflection on the roof, windows and finial, in the existing pass.
function skyFinish(material){
 material.customProgramCacheKey=()=> 'andong-sky-1';
 material.onBeforeCompile=shader=>{
  shader.uniforms.morning=lightLevel;shader.uniforms.parkLightDir=parkLightDir;
  shader.fragmentShader='uniform vec3 parkLightDir;uniform float morning;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 sight=normalize(vViewPosition);
   vec3 reflectedSky=inverseTransformDirection(reflect(-sight,normal),viewMatrix);
   float grazing=1.-clamp(dot(normal,sight),0.,1.);
   float rim=grazing*grazing;
   float lightDot=max(0.,dot(reflectedSky,${sunGLSL}));
   vec3 tint=mix(vec3(.095,.15,.11),vec3(.65,.81,.98),smoothstep(-.13,.47,reflectedSky.y));
   tint+=vec3(1.,.68,.32)*smoothstep(.91,1.,lightDot)*morning;
   outgoingLight+=tint*morning*(.042+.22*rim*rim)*mix(vec3(1.),diffuseColor.rgb,.56);
   #include <opaque_fragment>`);
 };
}

function tex(w,h,fn){let c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=mobile?1:4;return t}
function surface(kind){return tex(512,512,(c,w,h)=>{let a=c.createImageData(w,h);for(let i=0;i<w*h;i++){let x=i%512,y=i>>9,v=215+rr(-19,19)+5*sin(y*.4+sin(x*.03))+5*sin(y*.06+x*.08);if(kind==1)v+=13*sin(x*.7+sin(y*.03)+sin(x*.12));for(let k=0;k<3;k++)a.data[4*i+k]=v;a.data[4*i+3]=255}c.putImageData(a,0,0);if(kind===2){for(let x=0;x<512;x+=128)for(let y=0;y<512;y+=64){c.fillStyle='rgba(70,56,35,'+rr(0,.12)+')';c.fillRect(x,y,128,64);c.strokeStyle='#77736c';c.lineWidth=2;c.strokeRect(x,y,128,64);c.strokeStyle='#fcfaf3';c.lineWidth=1;c.strokeRect(x+2,y+2,125,61)}}if(!kind)for(let x of [60,452])for(let y of [70,442]){c.fillStyle='#98938e';c.beginPath();c.arc(x,y,4,0,tau);c.fill()}})}
$('loading').textContent='正在建立橋面與母殿…';let stone=surface(0),wood=surface(1),tile=surface(2);tile.repeat.set(2,11);let plaza=tile.clone();plaza.repeat.set(9,9);
let mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra}),plain=(color,extra={})=>new T.MeshBasicMaterial({color,...extra});
let white=mat(0xfff8e7,{map:stone}),cream=mat(0xeedbc0),edge=mat(0xd5c6ac),iron=mat(0x384441,{metalness:.48}),gold=mat(0xb98a43,{metalness:.42,roughness:.32}),timber=mat(0xc88754,{map:wood}),dark=mat(0x633b23),glass=mat(0x253f41,{roughness:.22,metalness:.4}),warm=plain(0xffebaf),silver=mat(0x9caeaf,{metalness:.27,roughness:.47,side:T.DoubleSide}),rock=mat(0x878984,{flatShading:true}),leaf=mat(0x567545,{flatShading:true}),path=mat(0xfbeed9,{map:tile}),floor=mat(0xefe4d2,{map:plaza}),black=mat(0x35423e);
let cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,mobile?12:24),ball=new T.SphereGeometry(1,mobile?12:16,mobile?8:12),rough=new T.DodecahedronGeometry(1),cone=new T.ConeGeometry(1,1,9),panel=new T.PlaneGeometry(),batches=new Map(),dummy=new T.Object3D();
function mesh(g,m,p=scene){let o=new T.Mesh(g,m);o.receiveShadow=true;p.add(o);return o}
function add(g,m,x,y,z,w,h,d,rot=0,shadow=true,tint=null){let k=g.id+'-'+m.id+'-'+shadow;if(!batches.has(k))batches.set(k,{g,m,shadow,list:[]});dummy.position.set(x,y,z);dummy.scale.set(w,h,d);if(typeof rot=='number')dummy.rotation.set(0,rot,0);else dummy.quaternion.copy(rot);dummy.updateMatrix();batches.get(k).list.push([dummy.matrix.clone(),tint])}
const box=(...a)=>add(cube,...a),cyl=(m,x,y,z,r,h,...a)=>add(round,m,x,y,z,r,h,r,...a);
function beam(m,a,b,r,cast=true){let d=b.clone().sub(a),p=a.clone().lerp(b,.5);cyl(m,p.x,p.y,p.z,r,d.length(),new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),cast)}
function bake(){for(let {g,m,shadow,list} of batches.values()){let o=new T.InstancedMesh(g,m,list.length);list.forEach(([a,tint],i)=>{o.setMatrixAt(i,a);if(tint)o.setColorAt(i,tint)});o.castShadow=shadow;o.receiveShadow=true;scene.add(o)}batches.clear()}
function ring(radius,y,h,m,th=.12,n=120,cz=-19){for(let i=0;i<n;i++){let a=tau*i/n;box(m,sin(a)*radius,y,cz+cos(a)*radius,2*radius*Math.tan(pi/n)+.016,h,th,a,false)}}
function lathe(points,m,cz=-19,n=144){let o=mesh(new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n),m);o.position.z=cz;o.castShadow=true;return o}
function label(s,w,h,x,y,z,color='#fce09e'){let t=tex(1024,256,(c)=>{c.font='bold 179px "Songti TC","Noto Serif TC",serif';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';c.shadowColor='#2b180f';c.shadowBlur=6;c.fillText(s,512,138,995)});t.anisotropy=mobile?4:8;let o=mesh(panel,plain(0xffffff,{map:t,transparent:true,depthWrite:false}));o.scale.set(w,h,1);o.position.set(x,y,z);return o}
// Daylight and long views
let sky=mesh(new T.SphereGeometry(420,36,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
varying vec3 v;
uniform float cloudCover,drift,winterSky,parkDay,parkDusk,showNight;uniform vec3 solarDir,parkLightDir;
uniform sampler2D skyNoise;
void main(){
 vec3 d=normalize(v),toSun=solarDir;
 float y=max(0.,d.y);
 float overcast=smoothstep(.12,.94,cloudCover);
 vec3 col=mix(vec3(.98,.868,.697),vec3(.086,.362,.715),pow(min(1.,y*1.41),.64));
 col=mix(col,vec3(.53,.63,.71),overcast*.68);
 vec2 p=(d.xz/(.12+y)*3.45+drift*vec2(1.,.37))/128.;
 float n=.52*texture2D(skyNoise,p).r+.27*texture2D(skyNoise,p*2.13+.13).r
        +.14*texture2D(skyNoise,p*4.37+.64).r+.07*texture2D(skyNoise,p*9.1+.31).r;
 float clouds=smoothstep(.61-.33*cloudCover,.86-.31*cloudCover,n)*smoothstep(0.,.21,y);
 vec3 delta=d-toSun;
 float r2=dot(delta,delta);
 float halo=1./(1.+r2*24.);
 float snowGap=winterSky;
 clouds*=1.-snowGap*(1.-smoothstep(.002,.065,r2));
 float clearSun=1.-overcast*.88;
 vec3 mist=mix(vec3(1.,.98,.925),vec3(.65,.704,.746),overcast);
 col=mix(col,mist,clouds*.91);
 col+=vec3(.47,.293,.105)*halo*clearSun*(1.-.6*clouds);
 if(r2<.22){
  vec2 axis=vec2(dot(delta,normalize(vec3(-toSun.z,0.,toSun.x))),delta.y);
  vec2 radial=axis*inversesqrt(dot(axis,axis)+.000001);
  float beam=.5+.5*sin(radial.x*27.+radial.y*11.);
  beam*=.5+.5*sin(radial.y*33.-radial.x*18.);
  float veil=(1.-smoothstep(.0,.22,r2))*clearSun*(1.-clouds*.9);
  col+=vec3(1.,.815,.509)*veil*((.103+.095*snowGap)*beam+(.42+.18*snowGap)/(1.+r2*970.));
  col+=vec3(2.,2.,1.85)*(1.-smoothstep(.00019,.00031,r2))*veil;
 }
const bool daylightOnly=false;
 // Cool night, layered twilight and a slowly moving moon opposite the sun.
 // A storybook moon: large, low and always over the temple's left shoulder.
 vec3 lunar=normalize(vec3(-.4,.48,-.78));
 float h=clamp(y,0.,1.);
 vec3 night=mix(vec3(.025,.055,.119),vec3(.002,.006,.028),smoothstep(.0,.73,h));
 float md=length(d-lunar);
 float lunarGate=smoothstep(-.04,.07,lunar.y);
 night+=vec3(.095,.142,.24)*lunarGate/(1.+md*md*34.);
 night+=vec3(.34,.31,.22)*exp(-max(0.,md-.06)*24.)*lunarGate;
 if(parkDay<.98 && h>.04){
  vec2 st=d.xz/(h+.72)*144.;
  vec2 cell=floor(st);
  vec3 key=fract(vec3(cell.xyx)*vec3(.1031,.103,.0973));
  key+=dot(key,key.yzx+33.33);
  float coin=fract((key.x+key.y)*key.z);
  float dist=length(fract(st)-.5);
  float point=1.-smoothstep(.013,.072+fwidth(st.x)*.31,dist);
  night+=vec3(.9,.93,1.)*point*smoothstep(.973,1.,coin)*smoothstep(.04,.34,h)*(1.-overcast*.68);
 }
 night=mix(night,vec3(.057,.088,.161)+vec3(.09,.116,.147)*lunarGate/(1.+md*md*6.),clouds*.69);
 if(md<.07){
  vec3 across=normalize(cross(lunar,vec3(0.,1.,0.))),up=cross(across,lunar);
  vec2 face=vec2(dot(d-lunar,across),dot(d-lunar,up))/.065;
  float r=length(face);
  float seas=texture2D(skyNoise,face*.035+vec2(.31,.57)).r*.68+texture2D(skyNoise,face*.09+vec2(.12,.83)).r*.32;
  vec3 moon=mix(vec3(1.,.965,.84),vec3(.72,.69,.63),smoothstep(.42,.64,seas))*(1.-.18*r*r*r);
  night=mix(night,moon,(1.-smoothstep(.97,1.02,r))*(1.-clouds*.25)*lunarGate);
 }
 // At the horizon the sunset and sunrise share the same soft peach light.
 float edge=daylightOnly?smoothstep(0.,.055,toSun.y):1.;
 float facingSun=.5+.5*dot(d,toSun)*edge;
 vec3 peach=mix(vec3(.47,.143,.098),vec3(1.,.433,.15),facingSun);
 vec3 dusk=mix(peach,vec3(.12,.073,.181),smoothstep(.0,.46,h));
 dusk=mix(dusk,vec3(.032,.069,.156),smoothstep(.3,.87,h));
 dusk+=vec3(.68,.28,.124)*clouds*(1.-smoothstep(.02,.47,h))*facingSun;
 vec3 horizon=daylightOnly?mix(vec3(.88,.71,.61),col,edge):mix(night,col,parkDay);
 if(daylightOnly)dusk=mix(dusk,vec3(.96,.68,.53),.17*(1.-h));
 col=mix(horizon,dusk,.85*parkDusk);
 col+=edge*parkDusk*vec3(1.,.395,.092)*(.64*halo+1.6*(1.-smoothstep(.00026,.0004,r2)))*smoothstep(-.05,.01,toSun.y);
 // Fireworks borrow the night sky for a few seconds so the colours carry.
 col=mix(col,night,showNight*.93);
 gl_FragColor=vec4(col,1.);

#include <colorspace_fragment>
}`}));
sky.renderOrder=10;
let natureStart=scene.children.length;for(let j=0;j<4;j++){let g=new T.PlaneGeometry(600,1,270,1),p=g.attributes.position;for(let i=0;i<271;i++){let x=p.getX(i);p.setY(i,15+j*8+13*sin(x*.032+3*j)+7*sin(x*.081+j)+rr(0,4));p.setY(i+271,-20)}let o=mesh(g,plain([0x467060,0x60837b,0x749294,0x9eb1b1][j],{side:T.DoubleSide}));o.position.z=-79-j*35}
let green=mat(0x5e8346),bark=mat(0x705039),pine=mat(0x42644a,{flatShading:true});box(green,0,-2,1,550,2,520,0,false);
for(let s of [-1,1]){box(green,57*s,-1.14,35,78,1.4,180);for(let i=0;i<185;i++){let z=rr(-62,130),x=s*rr(49,90),h=rr(5,15)+abs(x)*.12;add(rough,pine,x,h*.16,z,rr(3,9),h*.52,rr(4,10),rand()*6,false,new T.Color(pick([0x9eab7b,0xcedab3,0xfaffec,0x93b2a4])))}}
for(let i=0;i<165;i++){let x=rr(-80,80),h=rr(4,24);add(rough,pine,x,h*.22,-68+rr(-6,1),7,h*.6,7,rand(),false)}
box(green,0,-.85,146.5,100,1,77);
// Pond: project the mirrored scene back onto a rippled surface
let rt=new T.WebGLRenderTarget(mobile?1:640,mobile?1:384),mirrorCam=cam.clone();
let lake=mesh(new T.PlaneGeometry(110,150),new T.ShaderMaterial({uniforms:{reflection:{value:rt.texture},clock:{value:0},reflMatrix:{value:new T.Matrix4()}},vertexShader:`
uniform mat4 reflMatrix;varying vec4 uvp;varying vec3 wp;
void main(){vec4 world=modelMatrix*vec4(position,1.);wp=world.xyz;uvp=reflMatrix*world;gl_Position=projectionMatrix*viewMatrix*world;}`,fragmentShader:`
uniform sampler2D reflection;uniform float clock;varying vec4 uvp;varying vec3 wp;
void main(){vec2 p=wp.xz;float t=clock;float a=sin(6.*p.y+cos(2.*p.x+t)+t)*.44+sin(p.x*3.7+p.y*13.-t*2.)*.21+sin(p.y*24.+sin(p.x*5.-t)+t)*.17;vec2 uv=uvp.xy/uvp.w*.5+.5;vec3 col=texture2D(reflection,uv+vec2(a*.007,a*.023)).rgb;float f=1.-max(0.,normalize(cameraPosition-wp).y);gl_FragColor=vec4(mix(vec3(.028,.186,.163),col,.18+.54*pow(f,3.))+.025*a+smoothstep(.74,.82,a)*.24,1.);
#include <colorspace_fragment>
}`}));
lake.rotation.x=-pi/2;lake.position.set(0,-.66,40);
function reflect(){mirrorCam.copy(cam);mirrorCam.position.y=-1.32-cam.position.y;let dir=cam.getWorldDirection(V());dir.y*=-1;mirrorCam.up.set(0,1,0);mirrorCam.lookAt(mirrorCam.position.clone().add(dir));mirrorCam.updateMatrixWorld();lake.material.uniforms.reflMatrix.value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse);lake.visible=false;renderer.setRenderTarget(rt);renderer.render(scene,mirrorCam);renderer.setRenderTarget(null);lake.visible=true}
// Keep the ripples and specular sunlight even when the scene mirror is asleep.
let mirrorStamp=-Infinity;
const pondDir=V();
function updatePond(now,force=false){
 const visible=zone==='out'&&pos.z>9&&pos.z<142&&
  (pos.z>=40&&pos.z<=110||(pos.z<40?1:-1)*cam.getWorldDirection(pondDir).z>-.72);
 const use=visible&&!mobile&&!lite;
 waterU.useMirror.value=use?1:0;
 if(!use){mirrorStamp=-Infinity;return}
 if(force||now-mirrorStamp>=(modal.open?420:125)){reflect();mirrorStamp=now}
}

// A tapered crown of ascending limbs with overlapping, feathered branchlets.
// The main sprays remain visible at every quality setting.
const needles=tex(512,384,c=>{
 function stroke(x,y,X,Y,w,col){
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.stroke()
 }
 c.lineCap='round';
 for(let j=0;j<34;j++){
  let a=(j-16.5)*.075+rr(-.045,.045),x=256+rr(-19,19),y=309+rr(-14,17);
  let len=rr(173,281)*(1-abs(a)*.046),bend=rr(15,50);
  let b=rr(.51,1),tone='rgb('+[255,247,214].map(v=>Math.round(v*b)).join(',')+')';
  for(let i=0;i<19;i++){
   let t=(i+1)/19,u=x+sin(a)*len/19,v=y-cos(a)*len/19+bend*t/12;
   stroke(x,y,u,v,3.6-2.8*t,'#968565');
   for(let s of [-1,1]){
    let r=rr(25,68)*(1.12-t*.77),d=a+s*rr(.52,1.12);
    let p=u+sin(d)*r,q=v-cos(d)*r+r*.19;
    stroke(u,v,p,q,2.1,tone);
    for(let k=0;k<9;k++){
     let f=k/9,X=u+(p-u)*f,Y=v+(q-v)*f,theta=d+(k%2?1:-1)*rr(.57,1.37),size=rr(6,15)*(1-.39*f);
     stroke(X,Y,X+sin(theta)*size,Y-cos(theta)*size,rr(2.5,4.5),tone)
    }
   }
   x=u;y=v
  }
 }
});
needles.wrapS=needles.wrapT=T.ClampToEdgeWrapping;
const foliage=new T.MeshLambertMaterial({map:needles,alphaTest:.29,side:T.DoubleSide});
const dense=foliage.clone();
const nearGrove=[];
function tree(x,z,h,baseY,autumn){
 const close=abs(x)<19,spread=rr(.135,.19)*h;
 if(close)nearGrove.push([x,z,h,baseY]);
 let col=new T.Color(pick(autumn?[0xc26326,0xda7828,0xc8852f,0xc0501c,0xda9635,0xa6461d]:[0x62813e,0x849936,0x466f38,0x537847,0x91a546]));
 add(cone,bark,x,baseY+h*.5,z,h*.022,h,h*.022);
 let n=close?(mobile?36:46):14;
 for(let j=0;j<n;j++){
  let u=.18+.808*(j+rand())/n,a=j*2.4+rr(-.27,.27),r=spread*(1.09-u)**.68*rr(.64,1.17);
  let y=baseY+u*h,xx=x+r*sin(a),zz=z+r*cos(a),w=spread*(1.18-u)**.74*rr(.82,1.18);
  let shade=col.clone().offsetHSL(rr(-.024,.026),rr(-.055,.068),rr(-.05,.065)).multiplyScalar(.64+u*.65);
  if(close){
   let end=V(xx,y,zz),start=V(x,y-r*.42,z);
   beam(bark,start,end,h*.00245,false);
   if(j%2===0)beam(bark,start.lerp(end,.57),V(xx+sin(a+.85)*w*.4,y+w*.18,zz+cos(a+.85)*w*.4),h*.0014,false)
  }
  let count=close?(mobile?3:4):2;
  for(let k=0;k<count;k++){
   let rot=new T.Quaternion().setFromEuler(new T.Euler(rr(-.58,.57),a+k*2.11,rr(-.58,.58),'YXZ'));
   let inner=k===0,sz=inner?1.12:rr(.75,1.17),rad=inner?r*.52:r*rr(.84,1.19);
   add(panel,k<2?dense:foliage,x+sin(a)*rad,y+rr(-.22,.17)*w,z+cos(a)*rad,
    w*2.37*sz,w*1.86*sz,1,rot,close&&inner,inner?shade.clone().multiplyScalar(.68):shade)
  }
 }
}

for(let s of [-1,1]){for(let j=0;j<26;j++){let z=rr(-10,112);tree(s*rr(42,50),z,rr(8,21),-.64,rand()<.49)}
for(let j=0;j<12;j++){let z=49+j*5.18+rr(-.6,.6),x=s*rr(13.2,15.1);tree(x,z,rr(9,15),-.87,j%4!==0);
for(let k=0;k<3;k++){
 const a=2.094*k+j,foot=V(x+1.35*sin(a),-.1,z+1.35*cos(a));
 beam(bark,foot,V(x,2.52,z),.044,false);
 beam(edge,foot.clone().lerp(V(x,2.52,z),.82),V(x,2.52,z),.049,false)
}
add(rough,rock,x,-.81,z,2.8,.82,2.3,rand());for(let i=0;i<10;i++){add(panel,dense,x+rr(-3,3),.01,z+rr(-2,2),rr(1.8,3.4),rr(1.24,2.47),1,rr(0,tau),false,new T.Color(pick([0x859647,0x93a44c,0xbf913a])))}}
for(let j=0;j<140;j++){let z=rr(49,107),x=s*rr(10.7,17.35);add(rough,rock,x,-.78,z,rr(.3,1.36),rr(.25,.92),.83,rand(),false);if(j%2===0)for(let k=0;k<8;k++)cyl(leaf,x+rr(-1,1),-.632+rand()*.04,z+rr(-1,1),rr(.09,.36),.024,0,false)}
}
let fallGeo=new T.BufferGeometry(),leaves=new Float32Array(180*3);for(let i=0;i<leaves.length;i+=3){leaves[i]=rr(-12,12);leaves[i+1]=rr(0,16);leaves[i+2]=rr(32,104)}
fallGeo.setAttribute('position',new T.BufferAttribute(leaves,3));scene.add(new T.Points(fallGeo,new T.PointsMaterial({color:0xffb54a,size:.066,map:needles,alphaTest:.36})));
function animateWater(dt,t){lake.material.uniforms.clock.value=t;sprayTick(t);for(let i=0;i<leaves.length;i+=3){leaves[i]+=dt*breeze.value*(.49+sin(t+i)*.51);if(leaves[i]>13)leaves[i]=-13;leaves[i+1]-=dt*.54;if(leaves[i+1]<-.5)leaves[i+1]=16}fallGeo.attributes.position.needsUpdate=true}


const zones={},cz=-19,base=6.2;let zone='out',canopy,lamps=0;
const zinc=mat(0x7b858b,{metalness:.26,roughness:.52,side:T.DoubleSide}),slate=mat(0x3f4345),gray=mat(0xc5c2bf,{map:stone}),walnut=mat(0x532f23),sand=mat(0xe8d3aa),gilt=mat(0xeab24c,{metalness:.35}),snow=mat(0xfffaf0),trim=plain(0xffefd1);
skyFinish(zinc);skyFinish(glass);
function collect(name,build){let i=scene.children.length;build();bake();let g=new T.Group();g.add(...scene.children.slice(i));scene.add(g);zones[name]=g}
function roof(x,y,z,r,h){
let profile=[[r,y],[r*.91,y+h*.24],[r*.65,y+h*.6],[r*.38,y+h*.86],[r*.19,y+h*.98],[0,y+h]];
let top=lathe(profile,zinc,z,96);top.position.x=x;
for(let i=0;i<(r>10?120:36);i++){let a=tau*i/(r>10?120:36);for(let j=1;j<profile.length;j++){let f=([u,v])=>V(x+u*sin(a),v+.018,z+u*cos(a));beam(slate,f(profile[j-1]),f(profile[j]),r*.0012,false)}}
const drum=(m,R,Y,H)=>add(new T.CylinderGeometry(R,R,H,80,1,R>10),m,x,Y,z,1,1,1,0,false);
drum(iron,r,y-.16,.32);drum(slate,r*.93,y-1.2,2.12);
for(let i=0;i<3;i++)drum(zinc,r*(.985-i*.014),y-.48-i*.53,.1);
drum(slate,r*.204,y+h+.24,.54);drum(zinc,r*.21,y+h+.58,.15);
if(r>10){
 let cap=y+h,pearl=mat(0xffcb52,{metalness:.46,roughness:.22,emissive:0xa46514});
 skyFinish(pearl);
 for(let j=0;j<3;j++)drum(j===1?slate:zinc,4.64-.39*j,cap+.52+.31*j,.27);
 lathe([[3.76,cap+1.19],[3.18,cap+1.58],[1.6,cap+1.95],[.66,cap+2.04]],zinc,z);
 drum(gilt,.71,cap+2.46,1.04);
 for(let j=0;j<12;j++){
  let a=tau*j/12;add(ball,gilt,.64*sin(a),cap+2.97,z+.64*cos(a),.24,.48,.47,a,false)
 }
 let orb=mesh(new T.SphereGeometry(1.28,40,28),pearl);
 orb.name='穹頂寶珠';orb.position.set(x,cap+4.14,z);orb.castShadow=true;
 return
}
let s=r*.053;cyl(gilt,x,y+h+.64+s*.32,z,s*.65,s*.65);add(ball,gilt,x,y+h+.65+s*1.18,z,s,s,s);
}
// Metres, from the cascade crest towards the road. 60 m of projection,
// approximately 65 m along the double bend. Keep visitors in the same units.
const site={crest:36,foot:44,head:48,tai:78,gate:108,bank:18.43,plaza:25,wing:25.25};
const bridgeX=z=>{let t=clamp((z-site.head)/(site.gate-site.head),0,1);return 3.6*sin(t*tau*2)*sin(pi*t)**.62},
bridgeW=z=>1.96+4.8*max(0,1-(z-site.head)/9)**2+1.65*max(0,1-(site.gate-z)/7)**2,
inBridge=(x,z)=>abs(x-bridgeX(z))<bridgeW(z)-.18||Math.hypot(x,z-site.tai)<4.55;
const woodA=mat(0x895947),woodB=mat(0x454547),inlay=mat(0x322b29),pool=mat(0x4b6969,{roughness:.2}),vein=mat(0x496f62,{map:stone,roughness:.32}),cold=mat(0x9cafb3);
function bridge(){
for(let j=0;j<(site.gate-site.head)*5;j++){let z=site.head+(j+.5)*.2,x=bridgeX(z),w=bridgeW(z);
box(z<site.tai?woodA:woodB,x,-.137,z,w*2,.274,.197,0,false);box(inlay,x,-.24,z,w*2,.15,.205,0,false);
for(let s of [-1,1]){
let edgeZ=v=>V(bridgeX(v)+s*bridgeW(v),.98,v),p=edgeZ(z-.1),q=edgeZ(z+.1);
if(Math.hypot(x+s*w,z-site.tai)<4.65)continue;
beam(inlay,V(p.x,-.014,p.z),V(q.x,-.014,q.z),.072,false);
if(j%6===0)box(iron,p.x,.49,p.z,.07,1,.067,0,false);
beam(iron,p,q,.042,false);
if(j%2===0)for(let y of [.32,.58]){let a=edgeZ(z-.1),b=edgeZ(z+.3);a.y=b.y=y;beam(iron,a,b,.018,false)}
}}
const tai=tex(512,512,c=>{c.fillStyle='#504b4a';c.fillRect(0,0,512,512);c.fillStyle='#916454';c.beginPath();c.arc(256,256,256,-pi/2,pi/2);c.arc(256,384,128,pi/2,-pi/2);c.arc(256,128,128,pi/2,-pi/2,true);c.fill();
for(let i=0;i<512;i+=8){c.fillStyle='#20171a70';c.fillRect(0,i,512,1)}});
let circle=mesh(new T.CircleGeometry(4.72,96),mat(0xffffff,{map:tai}));circle.rotation.x=-pi/2;circle.position.set(0,.026,site.tai);add(new T.CylinderGeometry(4.7,4.68,.38,90),iron,0,-.18,site.tai,1,1,1,0,false);
for(let i=0;i<96;i++){let f=a=>V(4.67*sin(a),1,site.tai+4.67*cos(a)),p=f(i*tau/96),q=f((i+1)*tau/96);if(abs(p.x-bridgeX(p.z))<bridgeW(p.z)+.09)continue;beam(iron,p,q,.04,false);if(i%3===0)cyl(iron,p.x,.5,p.z,.04,1,0,false);for(let y of [.32,.58]){p.y=q.y=y;beam(iron,p,q,.016,false)}}
}

// z increases towards the bridge. The overflow at each lip follows a ballistic arc.
const runLength=8/3,lip=2.06,fallRun=.30,fallHeight=.31,impactLines=[0,1,2].map(i=>site.crest+runLength*i+lip+fallRun);
const cascadeY=(i,s)=>2.438-.8*i-.49*clamp((s-.28)/(lip-.28),0,1)-fallHeight*clamp((s-lip)/fallRun,0,1)**2;
const cascadeLight={value:1},spray=new T.BufferGeometry(),drops=new Float32Array(650*3),dropInfo=[];
function buildCascade(){
 const vertex=[],uv=[],indices=[],effects=[],rocks=[];
 for(let i=0;i<3;i++){
  const start=site.crest+i*runLength;
  box(pool,0,1.54-.8*i,start+runLength/2,7.97,.116,runLength+.01,0,false);
  for(let j=0;j<14;j++){
   const s=(j+.5)*lip/14;
   box(vein,0,cascadeY(i,s)-.166,start+s,7.92,.218,lip/14+.006,0,false)
  }
  for(const side of [-1,1]){
   for(let j=0;j<5;j++){
    let x=side*(.93+.48*j),s=1.70-.145*j,y=cascadeY(i,s),z=start+s;
    rocks.push([x,z]);
    add(rough,vein,x,y+.105,z,.177,.42-.028*j,.313,side*.26);
    add(rough,cold,x,y+.202,z-.072,.155,.312-.026*j,.204,side*.26)
   }
   for(let j=0;j<18;j++){
    const s=runLength*(j+.5)/18;
    box(iron,side*3.965,cascadeY(i,s)-.085,start+s,.083,.31,.15,0,false)
   }
  }
  rocks.push([0,start+1.37]);
  add(rough,vein,0,cascadeY(i,1.37)+.136,start+1.37,.242,.455,.446,.1)
 }
 // Carry a lateral bend and a foamy wake downstream of each stone.
 const nx=mobile?64:96,nz=mobile?54:84;
 for(let i=0;i<3;i++)for(let j=0;j<=nz;j++){
  const s=j*runLength/nz,z=site.crest+i*runLength+s,y=cascadeY(i,s);
  const fall=clamp((s-lip)/fallRun,0,1);
  let impact=0;
  for(let at of impactLines)impact=max(impact,Math.exp(-(((z-at)/(z<at?.094:.34))**2)));
  for(let k=0;k<=nx;k++){
   let x=7.89*(k/nx-.5),bend=0,wake=0;
   for(let [rx,rz] of rocks){
    let dx=x-rx,dz=z-rz;
    if(abs(dx)>.7||dz<-.54||dz>1.25)continue;
    let m=Math.exp(-((dx/.25)**2+(dz/(dz<0?.28:.62))**2));
    bend+=dx*m*1.64;wake=max(wake,m)
   }
   let q=vertex.length/3;
   vertex.push(x,y,z);uv.push(x-bend,z);
   effects.push(impact,wake,fall*(1-impact),bend);
   if(k&&j)indices.push(q-nx-2,q-1,q,q-nx-2,q,q-nx-1)
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertex,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('currents',new T.Float32BufferAttribute(effects,4));
 g.setIndex(indices);g.computeVertexNormals();
 let seedFlow=123;
 function uniformRandom(){seedFlow=(Math.imul(1664525,seedFlow)+1013904223)>>>0;return seedFlow/4294967296}
 let pixels=new Uint8Array(128*128*4);
 for(let i=0;i<pixels.length;i++)pixels[i]=uniformRandom()*256;
 let pattern=new T.DataTexture(pixels,128,128,T.RGBAFormat);
 pattern.wrapS=pattern.wrapT=T.RepeatWrapping;pattern.magFilter=T.LinearFilter;
 pattern.minFilter=T.LinearMipmapLinearFilter;pattern.generateMipmaps=true;pattern.needsUpdate=true;
 const sheet=mesh(g,new T.ShaderMaterial({
  uniforms:{clock:lake.material.uniforms.clock,pattern:{value:pattern},daylight:cascadeLight,parkLightDir},
  transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`
   uniform float clock;
   attribute vec4 currents;
   varying vec4 flow;
   varying vec3 wp,up;
   varying vec2 bed;
   void main(){
    flow=currents;bed=uv;up=normal;
    vec3 p=position;
    float t=clock,run=uv.y-1.24*t;
    float a=sin(run*16.+sin(uv.x*11.+run*3.3))+.46*sin(run*29.+uv.x*5.7);
    p.y+=a*(.007+.022*flow.x+.014*flow.y);
    p.z+=flow.z*.017*sin(uv.x*15.+run*8.);
    wp=p;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
  fragmentShader:`
   uniform sampler2D pattern;
   uniform float clock,daylight;uniform vec3 parkLightDir;
   varying vec4 flow;
   varying vec3 wp,up;
   varying vec2 bed;
   void main(){
    float t=clock;
    vec2 drift=vec2(bed.x,bed.y-1.24*t);
    vec2 large=texture2D(pattern,drift*vec2(.029,.021)).rg-.5;
    vec2 p=drift+large*.066;
    vec4 a=texture2D(pattern,p*vec2(.19,.074));
    vec4 b=texture2D(pattern,(p+vec2(.047*t,-.36*t))*vec2(.081,.142));
    vec4 fine=texture2D(pattern,p*vec2(.47,.29)+large*.038);
    float churn=clamp(flow.x+flow.y*.78+.28*flow.z,0.,1.);
    vec2 slope=(a.xy+b.xy-1.)*(.23+.4*churn)+large*.18+(fine.xy-.5)*.15;
    vec3 n=normalize(up+vec3(slope.x,0.,slope.y));
    vec3 eye=normalize(cameraPosition-wp),r=reflect(-eye,n);
    float facing=clamp(dot(eye,n),0.,1.);
    float fresnel=.095+.71*pow(1.-facing,3.8);
    vec3 sky=mix(vec3(.069,.14,.105),vec3(.64,.83,.94),smoothstep(-.19,.48,r.y+large.y*.21));
    float glint=pow(max(0.,dot(r,${sunGLSL})),74.);
    float turbulence=.44*a.z+.34*b.z+.22*fine.w;
    float white=smoothstep(.77,1.05,turbulence+churn*.61+flow.z*.14);
    vec3 deep=vec3(.055,.161,.157)*(.75+.41*b.w);
    vec3 colour=mix(deep,sky,fresnel)+vec3(1.,.94,.81)*glint;
    colour=mix(colour,vec3(.84,.955,.97),white*(.76+.24*fine.z));
    gl_FragColor=vec4(colour*(.17+.86*daylight),min(.97,.50+.41*fresnel+.46*white+.16*churn));
    #include <colorspace_fragment>
   }`
 }));
 sheet.name='三瀧瀑布';sheet.renderOrder=2;sheet.material.forceSinglePass=true;
 for(let j=0;j<650;j++){
  const i=j%3;
  dropInfo.push([uniformRandom()*7.56-3.78,2.438-.8*(i+1),impactLines[i],uniformRandom(),.48+uniformRandom()*.93,(uniformRandom()-.5)*.78,.11+uniformRandom()*.69])
 }
 spray.setAttribute('position',new T.BufferAttribute(drops,3).setUsage(T.DynamicDrawUsage));
 spray.boundingSphere=new T.Sphere(V(0,1.22,site.crest+4),6.3);
 const dropTexture=tex(32,32,c=>{const r=c.createRadialGradient(16,16,0,16,16,16);r.addColorStop(0,'white');r.addColorStop(.44,'#ffffffce');r.addColorStop(1,'#ffffff00');c.fillStyle=r;c.fillRect(0,0,32,32)});
 const mist=new T.Points(spray,new T.PointsMaterial({map:dropTexture,color:0xeeffff,size:.041,opacity:.72,transparent:true,depthWrite:false}));
 mist.renderOrder=3;scene.add(mist)
}
function sprayTick(t){
 cascadeLight.value=lightLevel.value;
 const count=min(dropInfo.length,spray.drawRange.count);
 for(let j=0;j<count;j++){
  let [x,y,z,phase,v,vx,vz]=dropInfo[j],time=(t+phase)%(2*v/9.81+.079);
  drops[j*3]=x+time*vx;drops[j*3+1]=y+time*(v-4.905*time);drops[j*3+2]=z+time*vz
 }
 spray.attributes.position.needsUpdate=true
}

function waterfall(){
box(floor,0,-.25,46,23,.5,4);
box(gray,0,1.16,17.85,53,2.48,36.3);
const paving=tile.clone();paving.repeat.set(33,19);
const limestone=mat(0xf0eadc,{map:paving,roughness:.86}),joint=mat(0x898986);
box(limestone,0,2.399,23.05,41.04,.034,25.9,0,false);
for(let s of [-1,1]){
 box(limestone,s*25.3,2.399,34.63,9.6,.034,2.74,0,false);
 for(let x of [4.55,12.8,19.74])box(joint,s*x,2.418,23.05,.075,.006,25.87,0,false);
 for(let j=0;j<11;j++){
  box(iron,19.74*s,2.423,11.6+j*2.31,.22,.012,.22,0,false);
  box(warm,19.74*s,2.435,11.6+j*2.31,.15,.012,.15,0,false)
 }
}
for(let z of [14.6,18.8,23,27,31.2,35.4])box(joint,0,2.418,z,39.5,.005,.055,0,false);
for(let r of [2.36,2.54])add(new T.RingGeometry(r,r+.055,64),joint,0,2.425,site.plaza,1,1,1,new T.Quaternion().setFromAxisAngle(V(1,0,0),-pi/2),false);
for(let s of [-1,1]){
for(let i=0;i<16;i++){let z=site.foot-(i+.5)*.5,y=.15*(i+1);
box(gray,s*7,y-.14,z,6,.28,.506);box(edge,s*7,y-.018,z+.237,6,.035,.037);
for(let j=0;j<6;j++)box(slate,s*(4.35+j*1.02),y-.085,z+.255,.06,.038,.015,0,false);
box(green,s*13,y-.3,z,6,.55,.515)}
for(let j=0;j<5;j++)tree(s*rr(10.6,15),37+j*2.45,rr(7,11),2.22-j*.58,j%2===0)
}
// Short stone divisions and upright serpentine stones across the upper lip.
for(let k=-6;k<=6;k++){
 const x=k*.617;
 box(cold,x,2.445,site.crest+.48,.41,.127,.82,0,false);
 if(k%2===0)box(vein,x,2.581,site.crest+.99,.14,.43,.49,.06*k,false)
}
buildCascade();
// Preserve the deterministic seed used by subsequent landscaping.
for(let j=0;j<1300;j++)rand()
}
// Brush outlines follow the entrance photograph. The centre seal uses two inner marks.
function templePlaque(c,w,h){
 c.scale(w/530,h/232);
 const mu=new Path2D('M49 4 Q52 -1 56 2 C63 6 64 12 63 25 L62 39 L62 87 C62 101 63 116 57 128 Q56 132 54 127 C49 117 48 105 48 90 L47 28 Q45 13 49 4 Z M27 57 Q55 39 78 36 C91 34 101 39 106 50 Q110 58 103 63 L91 80 Q88 85 83 84 Q46 85 34 90 Q28 91 27 86 L26 83 Q45 78 74 76 Q84 76 89 60 C96 43 84 40 68 45 Q47 50 29 63 Z M19 49 C22 47 25 55 25 65 L28 80 C29 89 22 89 18 82 Q9 66 15 52 Q16 49 19 49 Z M31 67 Q36 64 40 68 Q46 73 40 77 Q33 76 30 72 Q27 69 31 67 Z M80 52 Q87 51 84 59 Q79 69 68 73 Q66 71 70 66 Q74 61 76 55 Z');
 const lao=new Path2D('M39 4 Q44 1 48 11 L47 29 Q53 28 55 33 Q55 38 47 41 L46 59 Q44 65 38 65 L35 46 Q22 49 22 44 Q24 41 36 34 L36 12 Z M12 74 Q35 67 47 66 C59 47 71 24 79 19 Q88 14 85 30 L78 35 Q72 45 60 64 C72 62 82 62 89 69 Q95 78 82 76 Q70 74 56 75 Q44 98 28 122 Q22 129 18 126 Q21 116 29 104 L42 78 Q23 82 14 87 Q6 90 3 84 Q2 81 12 74 Z M58 92 Q74 85 76 94 Q75 104 57 103 Z M51 89 C48 104 42 123 58 125 C78 128 92 119 96 111 Q97 104 89 105 Q85 116 59 116 C47 116 56 102 54 91 Z');
 const dian=new Path2D('M30 24 Q46 12 57 8 Q66 6 63 16 L52 33 Q56 40 44 41 L34 46 Q29 76 13 98 Q7 111 0 113 L2 105 Q22 69 25 34 Q26 26 30 24 Z M37 28 L36 35 L48 27 L53 19 Z M27 56 Q45 45 52 42 Q61 40 57 48 L51 58 Q59 56 60 61 Q59 66 43 70 L22 82 Q18 78 23 73 L31 67 L31 59 Z M39 57 L39 64 L44 61 L46 52 Z M36 78 Q41 77 40 83 L34 99 Q28 106 28 98 Z M46 83 Q56 73 63 76 Q70 85 57 90 Q42 97 46 91 L51 85 Z M77 19 L86 9 Q94 4 100 10 L99 19 Q110 28 98 33 L85 39 Q86 32 92 27 L89 21 L81 27 Q76 36 76 42 Q69 45 69 38 L70 25 L65 13 Q71 12 77 19 Z M72 48 Q88 37 95 43 Q100 47 94 55 L88 69 Q98 79 114 84 L124 90 Q120 94 107 95 Q97 94 84 83 C76 96 67 105 49 104 Q47 101 57 98 Q70 92 76 77 L66 67 Q55 69 55 63 L72 59 Q73 64 81 65 L84 54 L76 57 Q70 56 72 48 Z');
 const lacquer=c.createLinearGradient(0,0,0,232);
 for(const [y,t] of [[0,'#542209'],[.19,'#8b3f12'],[.46,'#aa5720'],[.72,'#894012'],[1,'#54220c']])lacquer.addColorStop(y,t);
 c.fillStyle=lacquer;c.fillRect(0,0,530,232);
 for(let j=0;j<260;j++){
  const y=j*.91;
  c.beginPath();c.moveTo(0,y);
  c.bezierCurveTo(180,y+7*Math.sin(j*.036),330,y-13,530,y+3*Math.cos(j*.08));
  c.strokeStyle=j%3?'#ffcf791d':'#35120029';c.lineWidth=.2+(j*137%43)/66;c.stroke()
 }
 const gold=c.createLinearGradient(0,42,0,193);
 for(const [v,t] of [[0,'#ffd04f'],[.3,'#fff2a2'],[.75,'#ffda60'],[1,'#ffef8c']])gold.addColorStop(v,t);
 c.strokeStyle='#582205';c.lineWidth=17;c.strokeRect(12,12,506,208);
 c.strokeStyle=gold;c.lineWidth=3;
 for(let i of [2,21])c.strokeRect(i,i,530-2*i,232-2*i);
 for(let i=0;i<4;i++){
  c.save();c.translate([0,530,530,0][i],[0,0,232,232][i]);c.rotate(i*Math.PI/2);
  const n=i%2?6:16;
  c.translate(11,12);c.scale(((i%2?232:530)-22)/(n*32),1);
  c.lineWidth=2.3;
  const scroll=new Path2D('M0 0 Q5 -9 12 -6 C21 -2 11 6 9 0 Q9 -3 12 -2 M12 -6 Q18 -5 20 2 C25 12 31 -4 25 0 M2 5 Q6 0 8 6 M26 -5 Q30 -5 32 0');
  for(let k=0;k<n;k++){c.stroke(scroll);c.translate(32,0)}
  c.restore()
 }
 for(const [shape,x,y] of [[dian,84,56],[mu,210,52],[lao,338,50]]){
  c.save();c.translate(x,y);
  c.shadowColor='#351200';c.shadowBlur=w/310;c.shadowOffsetY=h/75;
  c.strokeStyle='#985011';c.lineWidth=2.3;c.lineJoin='round';
  c.stroke(shape);c.fillStyle=gold;c.fill(shape);
  c.shadowColor='transparent';c.strokeStyle='#ffec90';c.lineWidth=.8;c.stroke(shape);c.restore()
 }
}

// The third-floor group is translated by heights[2]-base. All carvings use floor-local metres.
const altarState={fine:null,pending:false,tries:0,retry:0};
function simpleAltar(){
 const marble=finishes().marble, glow=plain(0xffe1a8), ruby=mat(0x972941);
 for(let k=0;k<4;k++){
  cyl(marble,0,6.28+k*.155,cz,4.48-.236*k,.155,0,false);
  cyl(glow,0,6.258+k*.155,cz,4.49-.236*k,.041,0,false)
 }
 for(let i=-31;i<=31;i++){
  const t=i/31,q=abs(t),h=3.88-1.54*q*q*(3-2*q)+.17*sin(q*tau);
  box(cream,4.31*t,base+h/2,cz-2.04+1.96*t*t,.158,h,.1,-t*.73,false)
 }
 box(marble,0,6.86,cz+2.07,4.24,1.29,.84,0,false);
 box(bronze,0,7.537,cz+1.99,4.5,.06,1.07,0,false);
 for(const s of [-1,1]){
  cyl(ruby,s*2.39,base+.55,cz+2.73,.29,1,0,false);
  cyl(gilt,s*2.39,base+1.05,cz+2.73,.301,.046,0,false);
  box(marble,s*1.04,base+1.398,cz+.16,1.57,1.59,.86,0,false);
  cyl(ruby,s*1.47,base+2.51,cz+.45,.202,.697,0,false);
  add(rough,ruby,s*1.47,base+3.119,cz+.45,.47,.27,.34,0,false);
  for(let i=0;i<3;i++){
   const x=s*(.53+i*.584);
   cyl(bronze,x,base+1.43,cz+2.13,.205,.12,0,false);
   add(rough,[gold,leaf,ruby][i],x,base+1.69,cz+2.13,.226,.27,.21,0,false)
  }
 }
 cyl(marble,0,base+1.54,cz,.74,1.89,0,false);
 add(ball,snow,0,base+2.816,cz,.467,.426,.467,0,false);
 cyl(snow,0,base+3.38,cz,.83,.565,0,false);
 for(let i=0;i<18;i++){
  const a=tau*i/18;
  add(rough,snow,.788*sin(a),base+3.528,cz+.788*cos(a),.209,.144,.542,a,false);
  add(rough,gilt,1.55*sin(a),22.34,cz+1.55*cos(a),.43,.247,1.34,a,false)
 }
 cyl(gilt,0,22,cz,.56,.25,0,false);
 add(ball,gilt,0,base+4.032,cz,.178,.182,.178,0,false);
 cyl(gilt,0,base+9.9,cz,.009,11.37,0,false)
}
// Analytic reflections of the curved ceiling lights. No screen-space or offscreen pass.
function shrineFinish(m,crystal){
 m.customProgramCacheKey=()=>crystal?'lotus-crystal-54':'lotus-gold-54';
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 vv=normalize(vViewPosition);
   vec3 rr=inverseTransformDirection(reflect(-vv,normal),viewMatrix);
   float edge=pow(1.-clamp(dot(normal,vv),0.,1.),3.);
   float band=1.-smoothstep(.016,.04,abs(rr.y-.39));
   float cove=1.-smoothstep(.028,.068,abs(rr.y-.76));
   float hot=pow(max(0.,dot(rr,normalize(vec3(.49,.5,.7)))),80.);
   ${crystal?
   'outgoingLight=mix(vec3(.31,.33,.35),vec3(.79,.815,.82),smoothstep(-.44,.46,rr.y))*(.74+.26*abs(normal.y)) + vec3(.34*edge+.21*band+.31*cove+hot);':
   'outgoingLight+=diffuseColor.rgb*(.13+.2*rr.y*rr.y+.2*edge+.39*band+.43*cove)+vec3(.39,.295,.16)*hot;'}
   #include <opaque_fragment>`);
 }
}
function altarMesh(doc,geometry){
 if(doc.meshes.length!==15||doc.nodes.length!==149)throw Error('Incomplete sanctuary');
 const group=new T.Group();group.name='老母殿・法壇與天心金蓮';group.position.set(0,base-.012,cz);
 const tmp=new T.Object3D();
 for(const [i,part] of doc.meshes.entries()){
  const primitive=part.primitives[0],g=geometry(primitive),nodes=doc.nodes.filter(n=>n.mesh===i);
  const pbr=doc.materials[primitive.material].pbrMetallicRoughness;
  const luminous=i===2,metal=pbr.metallicFactor>.4;
  const opts={vertexColors:true,side:T.DoubleSide};
  if(i===0){
   const p=g.attributes.position,uv=new Float32Array(p.count*2);
   for(let j=0;j<p.count;j++){
    uv[2*j]=(p.getX(j)+.46*p.getZ(j))*.51;
    uv[2*j+1]=(p.getY(j)+.8*p.getZ(j))*.47
   }
   g.setAttribute('uv',new T.BufferAttribute(uv,2));opts.map=finishes().marble.map
  }
  const m=luminous?plain(0xffffff,opts):mat(0xffffff,{...opts,roughness:pbr.roughnessFactor,
   metalness:pbr.metallicFactor,emissive:i>=11?0x503105:i>=4&&i<=6?0x393833:0x090805});
  if(metal||i===7)shrineFinish(m,i===7);
  if(!nodes.length)throw Error('Missing part');
  const o=nodes.length>1?new T.InstancedMesh(g,m,nodes.length):new T.Mesh(g,m);
  o.name=part.name;o.receiveShadow=!luminous;
  if(nodes.length>1){
   for(const [j,n] of nodes.entries()){
    tmp.position.fromArray(n.translation);tmp.quaternion.fromArray(n.rotation);tmp.updateMatrix();
    if(!tmp.matrix.elements.every(Number.isFinite))throw Error('Invalid petal transform');
    o.setMatrixAt(j,tmp.matrix)
   }
   o.computeBoundingSphere()
  }
  group.add(o)
 }
 return group
}
async function requestAltar(){
 const a=altarState;
 if(a.pending||a.fine||!window.fetch||a.tries>=2||performance.now()<a.retry)return;
 a.pending=true;a.tries++;
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),18000);
 try{
  const res=await fetch('./altar-54.glb',{signal:abort.signal});
  if(!res.ok)throw Error('Missing altar');
  const group=readParkModel(await res.arrayBuffer(),'altar');
  group.visible=false;zones.upper.add(group);a.fine=group;updateAltar()
 }catch(e){a.retry=performance.now()+8000;console.warn('保留簡化法壇',e.message)}
 finally{clearTimeout(timer);a.pending=false}
}
function updateAltar(){
 const a=altarState,r=Math.hypot(pos.x,pos.z-cz);
 const inside=level===2&&r<27;
 const approach=onGrand(pos.x,pos.z)&&level===1;
 if(!a.fine&&(inside||approach))requestAltar();
 const limit=quality==='eco'?12:mobile||lite?18:21;
 const detailed=!!a.fine&&inside&&r<limit+(a.fine.visible?2:0);
 if(a.fine)a.fine.visible=detailed;
 zones.altarProxy.visible=!detailed&&level===2;
 canopy.visible=level===2
}
function haloTexture(){
 const map=tex(64,64,c=>{
  const ramp=c.createRadialGradient(32,32,0,32,32,32);
  for(const [r,s] of [[0,'#fffef7'],[.33,'#fff9dc'],[.47,'#ead49c'],[.56,'#b29454'],[.61,'#ffe9ab'],[.69,'#f6ebc085'],[1,'#ffeecc00']])ramp.addColorStop(r,s);
  c.fillStyle=ramp;c.fillRect(0,0,64,64)
 });
 map.wrapS=map.wrapT=T.ClampToEdgeWrapping;return map
}

function upper(){
const marble=finishes().marble,seats=mat(0x444244),light=plain(0xffedbb);
floorSlab(true,marble,6.2);
// Right to left. A dedicated wood and gold face keeps the seal independent of system fonts.
box(walnut,0,9.94,1.21,2.94,1.31,.19,0,false);
box(gilt,0,9.94,1.32,2.84,1.239,.061,0,false);
box(walnut,0,9.94,1.362,2.8,1.223,.048,0,false);
const engraving=tex(1060,464,templePlaque);
engraving.wrapS=engraving.wrapT=T.ClampToEdgeWrapping;
engraving.anisotropy=mobile?2:4;
const lintel=mesh(panel,plain(0xffffff,{map:engraving}));
lintel.name='老母殿 · 匾額';lintel.scale.set(2.79,1.221,1);lintel.position.set(0,9.94,1.398);
for(let s of [-1,1])for(let j=0;j<3;j++){
 const x=s*(1.56+j*.292);
 box(walnut,x,8.47,1.094,.074,4.44,.105,0,false);
 for(let k=0;k<6;k++)box(walnut,x,9.08+k*.254,1.09,.305,.046,.095,0,false)
}
bake();collect('simplePosts',()=>{
for(let i=0;i<18;i++)for(let r of postRings){let a=upperPostAngle((i+.5)*tau/18,r);cyl(gray,r*sin(a),8.6,cz+r*cos(a),.5,4.8);for(let j=0;j<3;j++)cyl(edge,r*sin(a),7.47+j*1.27,cz+r*cos(a),.504,.017)}
});
for(let i=0;i<6;i++){let a=i*pi/3;
for(let s of [-1,1]){let u=a+s*.061;
box(walnut,20*sin(u),8.39,cz+20*cos(u),.3,4.4,.31,u);
box(walnut,20*sin(a+s*.087),8.26,cz+20*cos(a+s*.087),1.39,4.13,.17,a+s*1.2)}
for(let j=0;j<6;j++){let b=a+.146+j*.151;
box(snow,19.92*sin(b),8.64,cz+19.92*cos(b),3.08,4.9,.2,b);box(walnut,20.13*sin(b),8.78,cz+20.13*cos(b),1.86,3.8,.21,b);
for(let k=-4;k<=4;k++){let u=b+k*.009;box(dark,20.29*sin(u),8.78,cz+20.29*cos(u),.08,3.79,.07,u,false)}
for(let y of [8.1,9.68,10.1])box(iron,20.3*sin(b),y,cz+20.3*cos(b),1.93,.072,.05,b,false)
}}
ring(19.8,10.75,.49,walnut,.68);
bake();collect('simpleEaves',()=>{
ring(22.63,11.26,.39,iron,6.4);
for(let k=0;k<6;k++)ring(23.87+k*.83,11,.16,gold,.085,96);
for(let k=0;k<120;k++){let a=tau*k/120;box(gold,sin(a)*25.88,11,cz+cos(a)*25.88,.096,.16,4.36,a,false)}
});

roofGarden();

let shade=mat(0xefe6d1,{emissive:0x6a604e,side:T.DoubleSide});
for(let j=0;j<6;j++){
 let r=18.8-j*2.47,y=11.04+j*1.99;
 ring(r,y+.81,1.86,shade,.14,108);ring(r-1.21,y+1.81,.27,marble,2.58,108);ring(r-2.43,y+1.7,.082,light,.11,108);
 for(let k=0;k<6;k++)for(let i=0;i<300;i++){let a=(i+.5)*tau/300,u=r-.17;lampPositions.push(u*sin(a),y+.078+k*.284,cz+u*cos(a))}
 for(let i=0;i<84;i++){let a=tau*i/84;box(gold,(r-.106)*sin(a),y+.79,cz+(r-.106)*cos(a),.032,1.72,.035,a,false)}
}
let dots=new T.BufferGeometry();dots.setAttribute('position',new T.Float32BufferAttribute(lampPositions,3));lamps=dots.attributes.position.count;canopy=new T.Points(dots,new T.PointsMaterial({color:0xffffff,size:.225,map:haloTexture(),alphaTest:.15,transparent:true,depthWrite:false}));scene.add(canopy);
cyl(marble,0,23,cz,4.36,.32);
bake();collect('altarProxy',simpleAltar);
// Preserve the seed of subsequent scenery after moving the flower clusters into the model.
for(let j=0;j<150;j++)rand();
// Four rings, seven cushions per sector. Keep all six radial aisles.
for(const r of [7.65,9.05,12.76,14.16])for(let i=0;i<48;i++){
 if(i%8===0)continue;
 const a=i*tau/48;
 box(seats,r*sin(a),base+.019,cz+r*cos(a),.59,.038,.65,a,false);add(ball,finishes().cushion,r*sin(a),base+.04,cz+r*cos(a),.352,.032,.394,a,false);poolAt(r*sin(a),6.212,cz+r*cos(a),1.41,1.3)}
sanctuary();let altar=new T.PointLight(0xfff3de,39,24);altar.position.set(0,12.7,-14.7);scene.add(altar)
}
let lampPositions=[];
function realFamilyRoom(oak,darkOak,books){
 const warmWhite=mat(0xf5f0e6),trimDark=mat(0x383432),green=mat(0x839e5c),orange=mat(0xc77d38);
 // Three low, concave tiers based on the room photo. The existing walking boundary remains conservative.
 for(let j=0;j<3;j++)for(let i=-14;i<=14;i++){
  const a=i*.069,x=5.5*sin(a),z=-5.5*cos(a)+2.5-j*.7;
  box(oak,x,.092*(j+1),z,.54,.184*(j+1),.79,-a);
  box(trimDark,x,.184*j+.058,z+.39,.53,.065,.035,-a,false)
 }
 box(warmWhite,-2.4,1.64,-6.6,5.7,3.05,.13);
 // Display the supplied mural reference without inventing its artwork.
 if(window.Image){const o=mesh(panel,plain(0xffffff));o.position.set(-2.4,1.86,-6.48);o.scale.set(5.5,2.54,1);o.visible=false;
  new T.TextureLoader().load('real-20261219/family2.webp',map=>{map.colorSpace=T.SRGBColorSpace;map.repeat.set(.60,.30);map.offset.set(.20,.24);o.material.map=map;o.material.needsUpdate=true;o.visible=true})
 }
 for(let j=0;j<4;j++){
  box(oak,3.59,.52+j*.64,-6.51,3.65,.07,.55);
  for(let k=0;k<19;k++){const h=.23+.2*((k*7+j)%9)/9;box(books[(k+j)%books.length],1.93+k*.174,.56+j*.64+h/2,-6.31,.145,h,.25)}
 }
 for(let i=0;i<3;i++)box(i%2?orange:green,5.78,1.48+i*.34,-1.6+i*2.2,.095,.77,1.29,0,false);
 for(let j=0;j<9;j++){const x=(j-4)*.37;box(trimDark,x,3.86,-3.3,.19,.055,3.4,0,false);box(warm,x+.14,3.82,-3.3,.05,.025,3.3,0,false)}
}
function roomModel(n){
if(n==='hall')return roundHall();
let R=6,H=4,L=7;
let oak=finishes().oak,darkOak=finishes().teak,ruby=finishes().fabric,ink=mat(0x252121),concrete=mat(0xb9b7af,{map:stone}),books=[ruby,cream,glass,white,oak];
roomFinish(n);
if(n!=='culture'&&n!=='family')footlights(n,R,H,L);
const light=new T.PointLight(0xfff1d8,n==='culture'?16:n==='museum'?30:48,16);light.position.set(0,H-.6,-L*.32);scene.add(light);
if(n==='family'){realFamilyRoom(oak,darkOak,books)}
 else if(n==='museum'){gallery(n);{box(oak,0,.84,-2.45,4.66,.1,1.24);for(let s of [-1,1])for(let t of [-1,1])box(walnut,s*2.18,.4,-2.45+t*.5,.09,.84,.09);cyl(gold,-1.37,.97,-2.46,.085,.25);box(cream,0,.93,-2.45,.55,.07,.43)}
}else if(n==='culture'){for(let j=-4;j<=4;j++){let a=(j%2?1:-1)*.54;box(oak,j*1.1,1.8,-3.35,1.31,3.6,.077,a);box(cream,j*1.1+.05*sin(a),1.84,-3.35+.05*cos(a),1.06,1.58,.011,a);cyl(iron,j*1.1,3.56,-2.4,.09,.26)}gallery(n)}
else if(n==='heritage'){for(let j=-25;j<26;j++)box(oak,j*.23,1.97,-5.32+j*j*.002,.225,4,.16);
for(let i=-22;i<=22;i++){let x=i*.243;box(ink,x,.26,-3.84+.066*x*x,.259,.52,2.43,0,false);box(darkOak,x,.53,-3.84+.066*x*x,.26,.03,2.43,0,false)}gallery(n)}
else{for(let j=-2;j<=2;j++){box(glass,j*2.16,2,-6.76,2.06,3.65,.11);add(rough,leaf,j*2.16,.57,-6.01,1.2,.84,.82)}box(oak,0,.79,-2.77,5,.12,1.43);for(let i=-2;i<=2;i++){box(walnut,i,.51,-3.76,.69,1.03,.53);cyl(white,i,.94,-2.79,.095,.17)}}
}


bridge();waterfall();bake();let outside=new T.Group();outside.add(...scene.children.slice(natureStart));scene.add(outside);zones.out=outside;
scene.add(new T.AmbientLight(0xfff6e4,.38));

const guideData=[
  {
    "id": "bridge",
    "floor": "戶外",
    "name": "迎啟橋",
    "sub": "成佛大道 · 蓮花池",
    "mins": 3,
    "photo": "bridge",
    "summary": "迎接眾生，啟發光明自性。",
    "facts": [
      "橋長約 65 公尺",
      "橋身呈 S 形，如祥龍蜿蜒",
      "與母殿中心軸及致中樓連成一線"
    ],
    "story": "迎啟橋位於蓮花池上，又稱養龍池。彎曲的橋身有如龍身，厚德樓前方的圓形橋面設計成太極圖案，象徵龍心。走在橋上，寓意走向明心見性的成佛大道。"
  },
  {
    "id": "trees",
    "floor": "戶外",
    "name": "落羽松景觀",
    "sub": "高風亮節 · 生生不息",
    "mins": 2,
    "photo": "trees",
    "summary": "從自然景觀體會修辦志節。",
    "facts": [
      "迎啟橋兩側可見落羽松",
      "12 月至隔年 1 月是賞景季節",
      "樹姿挺拔，象徵堅毅情操"
    ],
    "story": "落羽松樹幹挺立，葉片如羽，季節變化之際色彩豐富。導覽解說借此比喻修道人禁得起考驗的品格，以及大道孕育萬物、生生不息的精神。",
    "photoAlt": "從母殿望向迎啟橋，可見橋兩旁的落羽松"
  },
  {
    "id": "waterfall",
    "floor": "戶外",
    "name": "觀瀑階梯",
    "sub": "三瀧瀑布 · 蛇紋石",
    "mins": 2,
    "photo": "waterfall",
    "summary": "三層流水，呈現祥龍騰雲駕霧的意象。",
    "facts": [
      "位於母殿前廣場正前方",
      "「瀧」有小瀑布之意",
      "蛇紋石產地為花蓮玉里"
    ],
    "story": "觀瀑階梯結合三層流水、投射燈與造霧設計。中央青綠相間的蛇紋石，呼應祥龍於雲霧中翱翔的意象，形成進入母殿前的景觀序曲。"
  },
  {
    "id": "buddha",
    "floor": "一樓",
    "name": "黃玉彌勒佛",
    "sub": "開門見佛 · 心生歡喜",
    "mins": 4,
    "photo": "buddha",
    "summary": "大肚能容，滿腔歡喜。",
    "facts": [
      "佛身高 180 公分、寬 200 公分 (不含石座)",
      "原石重 14 噸，雕後佛身約 9 噸，底下石座重 30 公噸",
      "五位孩童象徵福、祿、壽、喜、財"
    ],
    "story": "黃玉彌勒佛以親切笑容迎接來訪者。原石重十四噸，雕刻後佛身約九噸，底下石座重三十公噸。大肚能容，了卻人間多少事；滿腔歡喜，笑開天下古今愁。佛像上的五位孩童，象徵福、祿、壽、喜、財。",
    "audioVersion": "20261013"
  },
  {
    "id": "hall",
    "floor": "一樓",
    "name": "龍華廳",
    "sub": "圓形演藝廳 · 龍華三會",
    "mins": 3,
    "photo": "hall",
    "summary": "大型活動與文化交流的核心空間。",
    "facts": [
      "約可容納 1,500 人",
      "空間挑高約 12 公尺",
      "採直立式吸音障板改善回音",
      "以肯氏大吊扇增加空間對流"
    ],
    "story": "龍華廳為圓形演藝廳規格，約可容納一千五百人。直立式吸音障板改善回音，肯氏大吊扇增加空間對流。牆面的合抱意象象徵手抱合同、回歸赤子之心，磨石子地板則連結修道中改毛病、去脾氣的精神。",
    "audioVersion": "20261013"
  },
  {
    "id": "stairs",
    "floor": "一樓",
    "name": "清水模與愿行柱",
    "sub": "樸實無華 · 建築精神",
    "mins": 3,
    "photo": "stairs",
    "summary": "從建築結構看見修行寓意。",
    "facts": [
      "內、外圈各 18 柱，共 36 柱",
      "承接圓形屋頂的結構共有 500 支鋼構",
      "每支柱高約 15 公尺",
      "清水模呈現自然質樸的材料表情",
      "寓意「緊領三十六員將，五百靈官緊隨跟」"
    ],
    "story": "母殿的清水模呈現樸實無華。承接圓形屋頂的結構共有五百支鋼構，內、外圈各十八支愿行柱，共三十六柱，契應「緊領三十六員將，五百靈官緊隨跟」的寓意。懸臂式樓梯則以獨特構造，形成虛實相映的空間。",
    "audioVersion": "20261013"
  },
  {
    "id": "family",
    "floor": "一樓",
    "name": "親子故事館",
    "sub": "孝悌慈 · 幼有所長",
    "mins": 3,
    "photo": null,
    "summary": "在閱讀與親子互動中，傳承家訓與人文精神。",
    "facts": [
      "位於一樓左側，空間約 69 坪",
      "木質空間與繽紛書牆，活潑自然",
      "設故事閱讀區、哺乳室等空間",
      "以安東家訓孝悌慈，涵養人文氣息"
    ],
    "story": "親子故事館位於一樓左側，約六十九坪。木質空間與繽紛書牆，營造活潑自然的閱讀環境。館內以孝、悌、慈為核心，透過故事閱讀與親子互動，實踐厚德大帝「幼有所長」的期許，讓家訓與人文精神在生活中傳承。",
    "audioVersion": "20261013"
  },
  {
    "id": "lounge",
    "floor": "一樓",
    "name": "講師休息室",
    "sub": "接待 · 會談 · 壯有所用",
    "mins": 2,
    "photo": null,
    "summary": "自然採光與綠景相伴，營造沉穩雅緻的接待空間。",
    "facts": [
      "位於一樓右側，空間約 25 坪",
      "供貴賓接待、小型會議與講師會談",
      "設茶水間，方便交流與休息",
      "呼應「壯有所用」的大道場願景"
    ],
    "story": "講師休息室位於一樓右側，約二十五坪。自然採光與窗外綠景，營造樸實雅緻、沉穩內斂的氛圍。這裡可供貴賓接待、小型會議與講師會談，讓交流與休息彼此相融，呼應厚德大帝「壯有所用」的期許。",
    "audioVersion": "20261013"
  },
  {
    "id": "zen",
    "floor": "獨立建築",
    "name": "禪苑與迎賢樓",
    "sub": "教育 · 接待 · 禪修",
    "mins": 3,
    "photo": "zen",
    "summary": "禪苑與迎賢樓為兩棟獨立建築，承載學習、接待與禪修的願景。",
    "facts": [
      "禪苑規劃禪修體驗與接待空間",
      "迎賢樓規劃展示、會議及教室",
      "實際開放依園區現場公告"
    ],
    "story": "禪苑以安定身心與禪修體驗為核心；迎賢樓規劃彌勒佛展示、會議及教育相關空間。建設中的安排或展示內容，應以現場最新情形為準。"
  },
  {
    "id": "temple",
    "floor": "三樓",
    "name": "老母殿",
    "sub": "聖域法壇 · 彌勒慈光",
    "mins": 10,
    "photo": "temple",
    "summary": "光明照耀、返本歸根的信仰核心。",
    "facts": [
      "挑高約 17 公尺",
      "設六層彌勒慈光座",
      "資料記載 10,800 盞彌勒慈光"
    ],
    "story": "老母殿以光明象徵自性覺醒。六層彌勒慈光座及母燈意象，傳達一本散萬殊、萬殊歸一本。參訪時請保持肅靜，並依現場規定進入相關區域。",
    "timeNote": "純解說，不含母燈陞座"
  },
  {
    "id": "corridor",
    "floor": "三樓",
    "name": "外圍廊道",
    "sub": "愿行柱 · 無憂園 · 鎮山之寶",
    "mins": 10,
    "photo": "corridor",
    "summary": "感受莊嚴結構與空間寓意。",
    "facts": [
      "花崗石愿行柱",
      "六扇門、三十六樘窗",
      "白灰麻絨牆面，呈現自然樸實的質感",
      "無憂園為三樓外的空中花園",
      "鎮山之寶的石陣呈現神龜導航與道脈東傳意象"
    ],
    "story": "外圍廊道的花崗石愿行柱，象徵頂天立地的修辦精神。六扇門與三十六樘窗，連結六度波羅蜜的修持意涵，白灰麻絨牆面呈現自然樸實的質感。走向三樓外的無憂園，從空中鳥瞰如盛開的蓮花；鎮山之寶的石陣，則傳達神龜導航與安東道脈渡海東傳的意象。",
    "audioVersion": "20261013"
  },
  {
    "id": "culture",
    "floor": "二樓",
    "name": "文化走廊",
    "sub": "開道歷程 · 功德牆與功德祠",
    "mins": 10,
    "photo": "culture",
    "summary": "認識安東道場的開道歷程。",
    "facts": [
      "透過展示認識安東道場開道歷程",
      "介紹海內外道務分布與發展",
      "功德牆與功德祠鐫刻發心助建者的名字",
      "展示園區建設歷程與志工紀錄"
    ],
    "story": "文化走廊透過道務地圖、歷史照片與建設紀錄，帶領訪客認識安東道場的開道歷程，以及海內外道務的發展。功德牆與功德祠，鐫刻眾人的發心與護持，讓我們看見園區建設背後匯聚的心力，體會飲水思源與感恩報恩的精神。",
    "audioVersion": "20261013"
  },
  {
    "id": "heritage",
    "floor": "二樓",
    "name": "聖脈源流館",
    "sub": "飲水思源 · 傳承永續",
    "mins": 5,
    "photo": "heritage",
    "summary": "回顧安東聖脈與老前人的事蹟。",
    "facts": [
      "規劃三個主題空間",
      "介紹白陽三聖與四位老前人",
      "呈現道在神州、道在臺灣的歷程"
    ],
    "story": "聖脈源流館透過三聖像、四位老前人雕塑及歷史脈絡，讓訪客認識老前人輩們闡道的歷程，也提醒後學飲水思源、報恩了愿。",
    "audioVersion": "20261013"
  },
  {
    "id": "museum",
    "floor": "二樓",
    "name": "安東文化館",
    "sub": "厚德書房 · 禪房 · 茶席",
    "mins": 4,
    "photo": "museum",
    "summary": "收藏文物，延續道場人文記憶。",
    "facts": [
      "厚德書房收藏文物與書籍",
      "禪房展示區重現修持場景",
      "茶席休息區呈現簡樸禪意"
    ],
    "story": "安東文化館以厚德書房、禪房展示及茶席等主題帶領訪客認識厚德大帝的生平事蹟與教導，並透過文物和空間引導靜心與學習。",
    "audioVersion": "20261013"
  },
  {
    "id": "conference",
    "floor": "二樓",
    "name": "國際會議廳",
    "sub": "合抱之木 · 育才傳道",
    "mins": 2,
    "photo": "conference",
    "summary": "大型會議及文化交流場域。",
    "facts": [
      "採階梯式扇形空間",
      "設有同步口譯室",
      "以合抱之木為設計意象"
    ],
    "story": "國際會議廳以合抱之木為意象，呼應十年樹木、百年樹人的培育精神，作為各類重要會議與交流的場域。"
  },
  {
    "id": "huaien",
    "floor": "獨立建築",
    "name": "懷恩堂",
    "sub": "特定需求洽詢 · 園區接待安排",
    "mins": null,
    "photo": null,
    "optional": true,
    "summary": "園區的獨立建物，依特定需求安排團隊接待。",
    "facts": [
      "平常不列入一般訪客導覽動線",
      "有特定需求，請先至園區辦公室洽詢",
      "後續由懷恩堂團隊接待",
      "實際參訪安排依園區規定辦理"
    ],
    "story": "懷恩堂是園區的一棟獨立建物，平常不列入一般訪客的導覽動線。若有特定需求，請先至園區辦公室洽詢，後續由懷恩堂團隊接待；參訪安排依園區實際規定辦理。",
    "audioVersion": "20261013"
  }
];

// Original Yui script, aligned to recording onsets in centiseconds.
const narrationWords={"bridge":[[["迎","啟","橋。"],[0,16,44]],[["迎","啟","橋","位","於","蓮","花","池","上，"],[128,172,198,222,244,256,282,302,328]],[["又","稱","養","龍","池。"],[366,398,420,454,472]],[["彎","曲","的","橋","身","有","如","龍","身，"],[544,588,594,616,634,660,686,706,728]],[["厚","德","樓","前","方","的","圓","形","橋","面","設","計","成","太","極","圖","案，"],[790,834,842,864,878,902,914,936,950,968,994,1020,1040,1056,1080,1110,1132]],[["象","徵","龍","心。"],[1160,1192,1218,1244]],[["走","在","橋","上，"],[1306,1350,1362,1384]],[["寓","意","走","向","明","心","見","性","的","成","佛","大","道。"],[1424,1462,1476,1492,1514,1534,1562,1590,1612,1630,1646,1676,1692]]],"trees":[[["落","羽","松","景","觀。"],[0,20,40,58,82]],[["落","羽","松","樹","幹","挺","立，"],[168,212,236,260,282,306,328]],[["葉","片","如","羽，"],[372,402,424,450]],[["季","節","變","化","之","際","色","彩","豐","富。"],[494,540,558,568,592,600,634,668,696,720]],[["導","覽","解","說","借","此","比","喻","修","道","人","禁","得","起","考","驗","的","品","格，"],[774,818,834,856,874,904,924,938,958,980,992,1016,1044,1050,1064,1092,1118,1128,1142]],[["以","及","大","道","孕","育","萬","物、","生","生","不","息","的","精","神。"],[1184,1205,1226,1256,1284,1308,1324,1346,1380,1402,1434,1454,1476,1488,1500]]],"waterfall":[[["觀","瀑","階","梯。"],[0,16,40,66]],[["觀","瀑","階","梯","結","合","三","層","流","水、","投","射","燈","與","造","霧","設","計。"],[148,192,218,238,262,282,306,326,356,370,408,432,458,488,504,526,546,566]],[["中","央","青","綠","相","間","的","蛇","紋","石，"],[644,666,690,712,736,748,772,786,810,822]],[["呼","應","祥","龍","於","雲","霧","中","翱","翔","的","意","象，"],[846,890,912,938,960,980,1008,1024,1040,1060,1090,1100,1106]],[["形","成","進","入","母","殿","前","的","景","觀","序","曲。"],[1148,1188,1208,1226,1248,1254,1282,1302,1320,1342,1366,1390]]],"buddha":[[["黃","玉","彌","勒","佛。"],[0,20,46,66,86]],[["黃","玉","彌","勒","佛","以","親","切","笑","容","迎","接","來","訪","者。"],[166,214,240,250,268,298,318,344,372,386,414,432,456,468,492]],[["原","石","重","十","四","噸，"],[540,588,616,640,662,692]],[["雕","刻","後","佛","身","約","九","噸，"],[726,778,782,810,844,860,882,906]],[["底","下","石","座","重","三","十","公","噸。"],[948,988,1010,1028,1056,1080,1104,1124,1144]],[["大","肚","能","容，"],[1190,1228,1254,1272]],[["了","卻","人","間","多","少","事；"],[1318,1340,1368,1384,1412,1431,1450]],[["滿","腔","歡","喜，"],[1534,1564,1592,1612]],[["笑","開","天","下","古","今","愁。"],[1650,1678,1694,1720,1748,1774,1804]],[["佛","像","上","的","五","位","孩","童，"],[1868,1916,1928,1944,1962,1970,1986,2006]],[["象","徵","福、","祿、","壽、","喜、","財。"],[2046,2074,2106,2154,2214,2270,2322]]],"hall":[[["龍","華","廳。"],[0,22,48]],[["龍","華","廳","為","圓","形","演","藝","廳","規","格，"],[134,178,198,224,250,282,304,326,342,356,378]],[["約","可","容","納","一","千","五","百","人。"],[412,450,464,484,506,521,536,556,576]],[["直","立","式","吸","音","障","板","改","善","回","音，"],[636,680,700,716,740,754,774,794,816,844,860]],[["肯","氏","大","吊","扇","增","加","空","間","對","流。"],[896,944,966,980,1008,1024,1058,1072,1088,1116,1130]],[["牆","面","的","合","抱","意","象","象","徵","手","抱","合","同、"],[1194,1238,1254,1266,1284,1298,1310,1334,1362,1394,1412,1434,1462]],[["回","歸","赤","子","之","心，"],[1494,1526,1554,1578,1598,1608]],[["磨","石","子","地","板","則","連","結","修","道","中","改","毛","病、"],[1678,1712,1724,1738,1752,1778,1804,1820,1848,1874,1886,1908,1936,1958]],[["去","脾","氣","的","精","神。"],[1996,2014,2052,2074,2084,2096]]],"stairs":[[["清","水","模","與","愿","行","柱。"],[0,16,42,64,100,130,150]],[["母","殿","的","清","水","模","呈","現","樸","實","無","華。"],[184,268,292,306,314,338,364,396,420,444,472,494]],[["承","接","圓","形","屋","頂","的","結","構","共","有","五","百","支","鋼","構，"],[536,602,618,642,660,682,696,706,716,748,770,790,804,818,846,868]],[["內、","外","圈","各","十","八","支","愿","行","柱，"],[900,974,996,1030,1052,1069,1086,1116,1134,1152]],[["共","三","十","六","柱，"],[1188,1210,1227,1243,1260]],[["契","應","「緊","領","三","十","六","員","將，"],[1312,1362,1390,1440,1456,1478,1494,1516,1536]],[["五","百","靈","官","緊","隨","跟」","的","寓","意。"],[1574,1596,1622,1644,1660,1692,1716,1742,1776,1798]],[["懸","臂","式","樓","梯","則","以","獨","特","構","造，"],[1860,1904,1916,1932,1954,1974,1996,2012,2036,2058,2070]],[["形","成","虛","實","相","映","的","空","間。"],[2110,2140,2164,2198,2220,2236,2260,2268,2282]]],"family":[[["親","子","故","事","館。"],[0,14,40,56,78]],[["親","子","故","事","館","位","於","一","樓","左","側，"],[146,190,212,226,246,268,286,302,320,340,356]],[["約","六","十","九","坪。"],[400,424,440,456,472]],[["木","質","空","間","與","繽","紛","書","牆，"],[528,580,598,612,644,664,694,700,726]],[["營","造","活","潑","自","然","的","閱","讀","環","境。"],[760,792,810,834,860,884,908,922,934,950,970]],[["館","內","以","孝、","悌、","慈","為","核","心，"],[1030,1074,1088,1110,1162,1220,1254,1278,1306]],[["透","過","故","事","閱","讀","與","親","子","互","動，"],[1338,1382,1400,1414,1438,1452,1478,1498,1518,1542,1562]],[["實","踐","厚","德","大","帝","「幼","有","所","長」","的","期","許，"],[1592,1624,1650,1676,1694,1712,1744,1776,1802,1814,1838,1850,1858]],[["讓","家","訓","與","人","文","精","神","在","生","活","中","傳","承。"],[1906,1952,1974,2004,2024,2046,2060,2076,2104,2130,2152,2174,2196,2220]]],"lounge":[[["講","師","休","息","室。"],[0,18,44,68,92]],[["講","師","休","息","室","位","於","一","樓","右","側，"],[124,212,236,252,272,302,326,338,356,378,394]],[["約","二","十","五","坪。"],[436,460,475,491,506]],[["自","然","採","光","與","窗","外","綠","景，"],[560,618,640,660,680,702,730,742,760]],[["營","造","樸","實","雅","緻、","沉","穩","內","斂","的","氛","圍。"],[796,830,850,870,902,922,960,1000,1026,1044,1066,1078,1094]],[["這","裡","可","供","貴","賓","接","待、","小","型","會","議","與","講","師","會","談，"],[1156,1178,1200,1224,1248,1262,1280,1294,1330,1358,1380,1398,1422,1440,1458,1482,1496]],[["讓","交","流","與","休","息","彼","此","相","融，"],[1538,1586,1610,1634,1650,1668,1698,1722,1742,1760]],[["呼","應","厚","德","大","帝","「壯","有","所","用」","的","期","許。"],[1802,1830,1856,1882,1896,1914,1944,1986,2010,2032,2056,2070,2084]]],"zen":[[["禪","苑","與","迎","賢","樓。"],[0,28,54,84,112,134]],[["禪","苑","以","安","定","身","心","與","禪","修","體","驗","為","核","心；"],[218,262,286,308,326,350,366,396,418,446,466,472,504,514,540]],[["迎","賢","樓","規","劃","彌","勒","佛","展","示、"],[596,640,656,680,704,722,742,760,780,796]],[["會","議","及","教","育","相","關","空","間。"],[838,872,900,920,942,960,972,994,1006]],[["建","設","中","的","安","排","或","展","示","內","容，"],[1060,1104,1124,1138,1154,1160,1192,1212,1230,1250,1262]],[["應","以","現","場","最","新","情","形","為","準。"],[1292,1322,1340,1356,1382,1402,1424,1436,1464,1478]]],"temple":[[["老","母","殿。"],[0,22,42]],[["老","母","殿","以","光","明","象","徵","自","性","覺","醒。"],[118,162,182,214,232,258,284,304,338,362,384,400]],[["六","層","彌","勒","慈","光","座","及","母","燈","意","象，"],[456,500,534,550,568,586,606,632,658,682,708,718]],[["傳","達","一","本","散","萬","殊、","萬","殊","歸","一","本。"],[758,798,822,846,864,888,906,950,976,1006,1036,1046]],[["參","訪","時","請","保","持","肅","靜，"],[1088,1132,1156,1178,1202,1222,1250,1268]],[["並","依","現","場","規","定","進","入","相","關","區","域。"],[1304,1332,1358,1372,1394,1412,1434,1454,1474,1488,1510,1530]]],"corridor":[[["外","圍","廊","道。"],[0,18,40,62]],[["外","圍","廊","道","的","花","崗","石","愿","行","柱，"],[132,176,198,218,234,248,260,284,308,332,356]],[["象","徵","頂","天","立","地","的","修","辦","精","神。"],[398,436,464,490,512,530,548,564,590,602,622]],[["六","扇","門","與","三","十","六","樘","窗，"],[692,736,760,782,806,830,846,862,880]],[["連","結","六","度","波","羅","蜜","的","修","持","意","涵，"],[924,956,982,1000,1026,1044,1060,1080,1094,1118,1128,1154]],[["白","灰","麻","絨","牆","面","呈","現","自","然","樸","實","的","質","感。"],[1210,1254,1278,1288,1306,1328,1352,1382,1400,1416,1448,1466,1490,1502,1518]],[["走","向","三","樓","外","的","無","憂","園，"],[1568,1610,1628,1644,1670,1682,1698,1710,1730]],[["從","空","中","鳥","瞰","如","盛","開","的","蓮","花；"],[1768,1798,1824,1846,1868,1888,1912,1942,1966,1980,1994]],[["鎮","山","之","寶","的","石","陣，"],[2070,2098,2116,2130,2152,2168,2184]],[["則","傳","達","神","龜","導","航","與","安","東","道","脈","渡","海","東","傳","的","意","象。"],[2220,2254,2272,2292,2312,2338,2354,2384,2408,2428,2450,2468,2492,2520,2540,2560,2588,2598,2608]]],"culture":[[["文","化","走","廊。"],[0,14,42,64]],[["文","化","走","廊","透","過","道","務","地","圖、"],[142,182,204,222,244,262,288,302,318,334]],[["歷","史","照","片","與","建","設","紀","錄，"],[378,412,424,438,470,488,510,530,548]],[["帶","領","訪","客","認","識","安","東","道","場","的","開","道","歷","程，"],[582,620,642,660,680,702,722,740,758,774,794,810,824,840,860]],[["以","及","海","內","外","道","務","的","發","展。"],[884,906,928,964,982,1002,1018,1034,1046,1060]],[["功","德","牆","與","功","德","祠，"],[1126,1166,1182,1212,1234,1248,1268]],[["鐫","刻","眾","人","的","發","心","與","護","持，"],[1296,1352,1366,1382,1404,1416,1430,1458,1480,1500]],[["讓","我","們","看","見","園","區","建","設","背","後","匯","聚","的","心","力，"],[1548,1590,1600,1610,1628,1652,1674,1692,1706,1732,1748,1776,1798,1818,1828,1844]],[["體","會","飲","水","思","源","與","感","恩","報","恩","的","精","神。"],[1882,1920,1948,1972,1992,2014,2040,2070,2090,2112,2130,2148,2158,2170]]],"heritage":[[["聖","脈","源","流","館。"],[0,26,46,70,86]],[["聖","脈","源","流","館","透","過","三","聖","像、"],[182,222,238,256,264,292,312,336,356,384]],[["四","位","老","前","人","雕","塑","及","歷","史","脈","絡，"],[420,444,466,484,500,520,542,566,592,620,638,656]],[["讓","訪","客","認","識","老","前","人","輩","們","闡","道","的","歷","程，"],[686,724,752,766,784,802,822,844,860,880,898,918,942,958,974]],[["也","提","醒","後","學","飲","水","思","源、","報","恩","了","愿。"],[1014,1052,1068,1088,1102,1128,1172,1194,1220,1264,1292,1322,1342]]],"museum":[[["安","東","文","化","館。"],[0,12,34,52,78]],[["安","東","文","化","館","以","厚","德","書","房、","禪","房","展","示"],[160,204,226,240,260,296,314,342,354,372,420,454,472,490]],[["及","茶","席","等","主","題","帶","領","訪","客","認","識"],[522,546,570,602,616,634,674,708,732,748,768,790]],[["厚","德","大","帝","的","生","平","事","蹟","與","教","導，"],[812,840,856,872,896,908,926,944,964,994,1016,1036]],[["並","透","過","文","物","和","空","間","引","導","靜","心","與","學","習。"],[1072,1116,1132,1152,1168,1198,1208,1228,1262,1284,1310,1336,1368,1382,1408]]],"conference":[[["國","際","會","議","廳。"],[0,14,40,58,74]],[["國","際","會","議","廳","以","合","抱","之","木","為","意","象，"],[164,204,224,242,254,278,314,334,350,360,392,404,420]],[["呼","應","十","年","樹","木、","百","年","樹","人","的","培","育","精","神，"],[458,502,528,548,568,588,624,646,662,688,708,724,748,764,778]],[["作","為","各","類","重","要","會","議","與","交","流","的","場","域。"],[818,860,876,890,910,921,932,966,992,1010,1032,1054,1062,1078]]],"huaien":[[["懷","恩","堂。"],[0,26,44]],[["懷","恩","堂","是","園","區","的","一","棟","獨","立","建","物，"],[146,182,196,220,238,262,278,290,302,318,340,358,376]],[["平","常","不","列","入","一","般","訪","客","的","導","覽","動","線。"],[410,450,474,492,508,520,532,550,572,590,602,614,630,648]],[["若","有","特","定","需","求，"],[702,738,746,760,780,790]],[["請","先","至","園","區","辦","公","室","洽","詢，"],[836,856,878,894,922,938,950,966,988,1006]],[["後","續","由","懷","恩","堂","團","隊","接","待；"],[1046,1090,1110,1130,1158,1170,1190,1204,1226,1242]],[["參","訪","安","排","依","園","區","實","際","規","定","辦","理。"],[1290,1326,1350,1360,1384,1418,1442,1462,1482,1502,1526,1538,1554]]]};

// Elevations follow the finished levels in sheets 1, 5 and 17 (+60, +535, +615, +810, +1095 cm).
// Keep the two curved flights and their shared landing aligned with the full-length stair.
const stairOffset=3.6,flightZ=cz+stairOffset,flightRadius=(x,z)=>Math.hypot(x,z-flightZ);
const grand={foot:11.95+stairOffset,top:1.95+stairOffset,half:3.62,steps:32,riser:.15,first:13,tread:.27,flat:1.36};
const restStart=grand.foot-grand.first*grand.tread,restEnd=restStart-grand.flat;
const grandRise=grand.steps*grand.riser,landingY=2.4+5.55;
const heights=[2.4,2.4+4.75,landingY+grandRise];
function grandProfile(z){
 const d=grand.foot-z,split=grand.first*grand.tread;
 return clamp((d-clamp(d-split,0,grand.flat))/grand.tread,0,grand.steps)*grand.riser
}
const upperPostAngle=(a,r)=>r!==23.2?a:abs(a-pi/2)<.001?a-.138:cos(a)>.98?a+.027*Math.sign(sin(a)):a;
const postRings=[20,23.2];
// Right-hand circulation core. One complete turn per storey, measured from the inward-facing doors.
const eastX=25.8, landingArc=.65, flightArc=tau-2*landingArc, wellR=3.14,stairTrack=2.48,walkEdge=2.86,coreEdge=wellR+.30;
const eastDoors=[],eastSigns=[];
let cabin,cabinDoors,ride=null;
const eastR=(x,z)=>Math.hypot(eastX-x,z-cz),eastA=(x,z)=>Math.atan2(z-cz,eastX-x);
const onEast=(x,z)=>eastR(x,z)<walkEdge+.03;
function flightY(a,l){
 return heights[l]+(heights[l+1]-heights[l])*clamp(((a<0?a+tau:a)-landingArc)/flightArc,0,1)
}
function eastLevel(x,z,l,ox,oz){
 if(!onEast(x,z)||!onEast(ox,oz))return l;
 const old=eastA(ox,oz),a=eastA(x,z);
 if(abs(a-old)>pi)return l;
 if(a< -landingArc&&old>= -landingArc)return l-1;
 if(old< -landingArc&&a>= -landingArc)return l+1;
 return l
}
function eastClear(x,z,l){
 const r=eastR(x,z),a=eastA(x,z);
 if(max(abs(x-eastX),abs(z-cz))<(x<eastX?1.71:1.63)||l<0||l>2)return false;
 if(r>walkEdge&&r<coreEdge)return abs(a)<.49;
 if(r<=walkEdge&&l===2&&abs(a)>landingArc)return false;
 return true
}
function atEastDoor(){
 return level<=2&&pos.x>21.35&&pos.x<eastX-1.71&&abs(pos.z-cz)<1.29&&abs(eastA(pos.x,pos.z))<.56
}
function buildEast(){
 const point=(a,r,y)=>V(eastX-r*cos(a),y,cz+r*sin(a));
 const rim=mat(0xb9b19d),ash=mat(0xe0d5be),steel=mat(0x959e99,{roughness:.33,metalness:.47}),brass=mat(0xe5be75,{roughness:.28,metalness:.42});
 // Exterior of a square shaft, set inside the existing round stair enclosure.
 // Landing doors slide into side pockets. Only the cabin doors travel with the car.
 const doorSkin=mat(0xbfc5bd,{roughness:.36,metalness:.31,emissive:0x24241f});
 const shaftSkin=mat(0x777f7b,{roughness:.64,metalness:.18});
 const shaftFront=eastX-1.34;
 function leaves(parent,x,y,inside){
  const doors=[];
  for(const s of [-1,1])for(let k=0;k<2;k++){
   const o=mesh(cube,doorSkin,parent);
   o.name=inside?'轎廂滑門':'東側電梯門';
   o.scale.set(.036,2.338,k?.416:.38);
   o.position.set(x+(inside?1:-1)*k*.038,y+1.178,(inside?0:cz)+s*(.19+.38*k));
   doors.push(o)
  }
  return doors
 }
 const span=a=>1.348/max(abs(cos(a)),abs(sin(a)));
 // Each radial step meets the flat wall, including the diagonal corner crossings.
 function outline(start,end,n,outer,depth){
  const sh=new T.Shape();
  const angles=Array.from({length:n+1},(_,i)=>start+(end-start)*i/n);
  for(let i=0;i<4;i++){
   const a=pi/4+i*pi/2;
   if(a>start+.00001&&a<end-.00001&&!angles.some(t=>abs(a-t)<.00001))angles.push(a)
  }
  angles.sort((a,b)=>a-b);
  for(let i=0;i<angles.length;i++){
   const a=angles[i],x=-outer*cos(a),z=-outer*sin(a);
   if(i)sh.lineTo(x,z);else sh.moveTo(x,z)
  }
  for(const a of angles.reverse())sh.lineTo(-span(a)*cos(a),-span(a)*sin(a));
  sh.closePath();
  const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:false});
  g.rotateX(-pi/2);g.translate(0,-depth,0);return g
 }
 const landing=outline(-landingArc,landingArc,18,wellR+.016,.23);
 function rails(a,b,n,baseY,delta){
  const p=(i,h)=>point(a+(b-a)*i/n,wellR-.085,baseY+delta*i/n+h);
  for(let j=0;j<=n;j++){
   if(!(j%2)||j===n)beam(iron,p(j,-.08),p(j,1.01),.026,false);
   if(j<n)for(let h of [.49,.99])beam(h>.5?brass:iron,p(j,h),p(j+1,h),h>.5?.041:.018,false)
  }
 }
 // Batch all custom step profiles into two meshes per storey.
 function steps(y,high,count){
  const da=flightArc/count,parts=[[],[]];
  for(let j=0;j<count;j++){
   const a=landingArc+j*da,h=y+high*(j+.5)/count;
   const g=outline(a,a+da,3,wellR-.031,.23);
   g.translate(eastX,h,cz);
   parts[j%2].push(g);
   const inner=span(a)+.055,end=wellR-.14,p=point(a,(inner+end)/2,h+.003);
   box(brass,p.x,p.y,p.z,end-inner,.009,.032,a,false);
   if(j%4===1){
    const q=point(a,inner+.065,h+.006);
    box(warm,q.x,q.y,q.z,.11,.014,.034,a,false)
   }
  }
  parts.forEach((pieces,k)=>{
   const geom=new T.BufferGeometry();
   for(const name of ['position','normal']){
    const data=new Float32Array(pieces.reduce((n,g)=>n+g.attributes[name].array.length,0));
    let i=0;for(const g of pieces){const a=g.attributes[name].array;data.set(a,i);i+=a.length}
    geom.setAttribute(name,new T.BufferAttribute(data,3))
   }
   mesh(geom,k?ash:rim).name='東側螺旋梯踏面';
   pieces.forEach(g=>g.dispose())
  })
 }
 for(let l=0;l<3;l++){
  const y=heights[l],high=l===2?3.68:heights[l+1]-y;
  if(l)add(landing,ash,eastX,y,cz,1,1,1,0,false);
  if(l<2){
   const count=l?36:32;
   steps(y,high,count);
   rails(landingArc,tau-landingArc,count,y,high)
  }
  if(l)rails(landingArc,tau-landingArc,42,y,0);
  if(l!==1){
   const a=l?landingArc:-landingArc;
   for(const r of [span(a),stairTrack,wellR-.09])beam(iron,point(a,r,y),point(a,r,y+1),.03,false);
   for(const h of [.52,1])beam(brass,point(a,span(a),y+h),point(a,wellR-.09,y+h),.034,false)
  }
  for(let j=0;j<60;j++){
   const a=landingArc+flightArc*j/59,p=point(a,wellR-.012,y+high*.5);
   if(j%3===0||l===2&&j>=9&&j<51)box(walnut,p.x,p.y,p.z,.085,high,.089,a,false)
  }
  const half=y+high*.5;
  box(shaftSkin,eastX+1.323,half,cz,.088,high,2.732,0,false);
  for(const s of [-1,1]){
   box(shaftSkin,eastX-.023,half,cz+s*1.323,2.604,high,.088,0,false);
   box(shaftSkin,shaftFront-.032,half,cz+s*1.083,.070,high,.568,0,false);
   box(iron,shaftFront-.069,y+1.19,cz+s*.805,.083,2.38,.09,0,false);
   box(brass,shaftFront-.116,y+1.19,cz+s*.806,.018,2.38,.022,0,false)
  }
  box(shaftSkin,shaftFront-.004,y+(high+2.35)/2,cz,.11,high-2.35,1.61,0,false);
  box(warm,shaftFront-.072,y+2.36,cz,.04,.038,1.56,0,false);
  box(steel,shaftFront-.071,y+.006,cz,.26,.012,1.54,0,false);
  box(iron,shaftFront-.109,y+1.12,cz+1.014,.072,.43,.157,0,false);
  box(warm,shaftFront-.15,y+1.14,cz+1.014,.011,.069,.069,0,false);
  const sign=tex(512,112,c=>{
   c.fillStyle='#183735';c.fillRect(0,0,512,112);
   c.fillStyle='#ffe4ad';c.font='bold 54px sans-serif';c.textAlign='center';c.textBaseline='middle';
   c.fillText((l+1)+'F   電梯  '+(l===2?'↓ 下樓':l===1?'↕ 樓梯':'↑ 上樓'),256,56,480)
  });
  const plaque=mesh(panel,plain(0xffffff,{map:sign}));plaque.name='東側電梯 '+(l+1)+'F';
  plaque.scale.set(1.74,.38,1);plaque.position.set(shaftFront-.078,y+2.638,cz);plaque.rotation.y=-pi/2;
  eastSigns.push(plaque);
  eastDoors.push(leaves(scene,eastX-1.284,y,false))
 }
 cabin=new T.Group();cabin.name='東側方形電梯';cabin.position.set(eastX,heights[0],cz);scene.add(cabin);
 const walls=mat(0xede7d8,{roughness:.54,emissive:0x3b352d});
 const oak=mat(0xb7875d,{map:wood,roughness:.58,emissive:0x28160c});
 const satin=mat(0xc3aa78,{metalness:.32,roughness:.36,emissive:0x30281b});
 const sill=mat(0x646764,{metalness:.25,roughness:.46});
 const stoneFloor=mat(0xdfdcd2,{map:stone,roughness:.42,emissive:0x302c25});
 const strip=plain(0xfff2d5);
 function carBox(m,x,y,z,w,h,d){
  const o=mesh(cube,m,cabin);o.scale.set(w,h,d);o.position.set(x,y,z);return o
 }
 carBox(stoneFloor,0,-.028,0,2.48,.08,2.48);
 carBox(walls,0,2.696,0,2.48,.08,2.48);
 carBox(strip,0,2.644,0,1.84,.022,1.84);
 carBox(satin,0,2.645,0,1.90,.016,1.90);
 carBox(walls,1.226,1.33,0,.05,2.66,2.45);
 carBox(oak,1.193,1.34,0,.028,2.57,1.56);
 carBox(sill,1.174,.069,0,.038,.108,2.39);
 carBox(satin,1.111,.91,0,.046,.05,2.10);
 for(const s of [-1,1]){
  carBox(walls,0,1.33,s*1.225,2.48,2.66,.05);
  carBox(oak,0,.476,s*1.191,2.39,.917,.024);
  carBox(sill,0,.067,s*1.166,2.39,.11,.026);
  carBox(satin,0,.91,s*1.103,2.09,.052,.046);
  for(const x of [-.89,.89]){
   carBox(satin,x,.9,s*1.15,.029,.036,.102);
   carBox(satin,1.144,.9,s*x,.093,.036,.03)
  }
  for(const x of [-.83,.83])carBox(satin,x,1.798,s*1.192,.014,1.714,.019);
  carBox(satin,1.175,1.33,s*.782,.019,2.62,.019);
  carBox(oak,-1.157,1.327,s*.99,.067,2.65,.464);
  carBox(satin,-1.116,1.178,s*.77,.029,2.35,.022);
  carBox(strip,-1.114,1.336,s*1.153,.018,2.57,.018);
  carBox(satin,0,.013,s*1.031,2.07,.005,.014);
  carBox(satin,s*1.031,.013,0,.014,.005,2.07)
 }
 carBox(oak,-1.157,2.503,0,.064,.315,1.532);
 carBox(strip,-1.116,2.363,0,.033,.021,1.525);
 carBox(sill,-1.177,.011,0,.14,.018,1.54);
 cabinDoors=leaves(cabin,-1.245,0,true);
 const facePanel=(x,y,z,w,h,map)=>{
  const o=mesh(panel,plain(0xffffff,{map}),cabin);
  o.position.set(x,y,z);o.rotation.y=pi/2;o.scale.set(w,h,1);return o
 };
 const buttons=tex(160,512,c=>{
  c.fillStyle='#273e3c';c.fillRect(0,0,160,512);
  c.font='bold 55px sans-serif';c.textAlign='center';c.textBaseline='middle';
  for(let i=0;i<3;i++){
   c.strokeStyle='#e9c887';c.lineWidth=4;c.beginPath();c.arc(80,94+i*162,53,0,tau);c.stroke();
   c.fillStyle='#fff5dc';c.fillText(3-i,80,94+i*162)
  }
 });
 facePanel(-1.114,1.263,-.957,.19,.608,buttons);
 const displays=heights.map((_,i)=>tex(384,112,c=>{
  c.fillStyle='#183633';c.fillRect(0,0,384,112);c.fillStyle='#ffdfa5';
  c.font='bold 85px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillText((i+1)+' F',192,58)
 }));
 const indicator=facePanel(-1.118,2.509,0,.673,.196,displays[0]);
 cabin.userData.floor=i=>{indicator.material.map=displays[i]};
 cabin.visible=false
}
const floorText=['一樓','二樓','三樓'];
function eastMenu(){
 if(!atEastDoor()||ride)return;
 stopAuto();
 show('電梯・螺旋梯','<p class="muted">搭電梯可直達樓層。選擇步行會沿螺旋梯繞行一層，移動即可接手。</p>','東側　·　目前在'+floorText[level]);
 for(let l=2;l>=0;l--)if(l!==level){
  const dest=l;
  button('搭電梯到'+floorText[l]+'<em>'+(l+1)+'F</em>',()=>boardEast(dest))
 }
 if(level>=1)button('查看本層電梯口實景',()=>show(floorText[level]+'電梯口',photo(level===1?'elevator2':'elevator3'),'2026/12/19 實景'));
 if(level>0)button(icon('walk')+'走螺旋梯下到'+floorText[level-1]+'<em>↓</em>',()=>walkEast(-1));
 if(level<2)button(icon('walk')+'走螺旋梯上到'+floorText[level+1]+'<em>↑</em>',()=>walkEast(1))
}
function walkEast(dir){
 const l=level+dir;
 if(ride||!atEastDoor()||abs(dir)!==1||l<0||l>2)return;
 hide();stopAuto();lookout=false;
 const path=[[eastX-stairTrack,cz,level]];
 for(let i=1;i<=56;i++){
  const a=dir*tau*i/56,x=eastX-stairTrack*cos(a),z=cz+stairTrack*sin(a);
  const [ox,oz,f]=path.at(-1);
  path.push([x,z,eastLevel(x,z,f,ox,oz)])
 }
 path.push([22.4,cz,l]);
 route=path;targetStop=-2;roadLabel=floorText[l]+'東側電梯口';roadHeading=-pi/2;roadPitch=-.085;
 auto=true;$('autoText').textContent='暫停';$('auto').firstElementChild.classList.add('on')
}
function boardEast(to){
 if(!atEastDoor()||ride||![0,1,2].includes(to)||to===level)return;
 hide();stopAuto();lookout=false;held.clear();axis=[0,0];
 ride={from:level,to,x:pos.x,z:pos.z,t:0,y:heights[level],length:1.1+abs(heights[to]-heights[level])*.32};
 cabin.visible=true;cabin.position.y=ride.y;
 toast('電梯前往'+floorText[to])
}
function rideEast(dt){
 const s=ride,{from,to,length}=s;
 const ease=x=>{let u=clamp(x,0,1);return u*u*(3-2*u)};
 const t=s.t+=dt,u=t-2.65-length;
 const start=ease(t/.64),step=ease((t-.65)/1.35),rise=ease((t-2.65)/length),out=ease((u-.65)/1.54);
 const doors=(leaves,f)=>leaves.forEach((door,i)=>{
  const rest=i%2?.57:.19;
  door.position.z=(door.parent===cabin?0:cz)+(i<2?-1:1)*(rest+(.971-rest)*f)
 });
 const entry=ease(t/.59)-ease((t-2.02)/.59),exit=ease(u/.59)-ease((u-2.22)/.59);
 doors(eastDoors[from],entry);doors(eastDoors[to],exit);doors(cabinDoors,entry+exit);
 const x=pos.x,z=pos.z;
 pos.x=s.x+(eastX-stairTrack-s.x)*start+(stairTrack+.59)*step-3.99*out;
 pos.z=s.z+(cz-s.z)*start;
 cabin.position.y=s.y=heights[from]+(heights[to]-heights[from])*rise;
 cabin.userData.floor(s.y<(heights[0]+heights[1])/2?0:s.y<(heights[1]+heights[2])/2?1:2);
 level=rise>=1?to:from;zone=roomAt(pos.x,pos.z,level);
 walkSpeed=Math.hypot(x-pos.x,z-pos.z)/max(.001,dt);
 const inside=ease((t-.67)/1.05)*(1-ease((u-.51)/1.6));
 face=pi/2-pi*ease((t-1.45)/1.07);yaw=face;pitch=-.065+.068*inside;
 const portrait=cam.aspect<.8,normal=portrait?72:58;
 const interior=portrait?clamp(2*Math.atan(.74/cam.aspect)*180/pi,86,112):clamp(2*Math.atan(1.42/cam.aspect)*180/pi,77,90);
 const fov=normal+(interior-normal)*inside;
 if(abs(cam.fov-fov)>.005||u>=2.81){cam.fov=fov;cam.updateProjectionMatrix()}
 if(u>=2.81){
  cabin.visible=false;ride=null;eyeY=NaN;held.clear();axis=[0,0];toast('已抵達'+floorText[to])
 }
}
function eastPrompt(){
 if(!ride&&!atEastDoor())return false;
 const key=ride?'lift'+ride.to:'east'+level;
 if(shownGuide!==key){
  shownGuide=key;
  const label=ride?'前往'+floorText[ride.to]+'…':'電梯・螺旋梯';
  $('guide').innerHTML='<b>'+label+'</b>'+(ride||mobile?'':'　E');
  $('guide').title=label
 }
 return true
}
// Constrain the optional height channel to the interior of this shaft.
function carY(o){
 return Number.isFinite(o.car)&&o.car>=heights[0]&&o.car<=heights[2]&&abs(o.x-eastX)<1.54&&abs(o.z-cz)<1.1?o.car:null
}
const personY=o=>carY(o)??ground(o.z,o.x,o.level);

const hallZ=cz,hallR=15.25,balconyR=11.35;
// Angles measured from the rear axis. The two R206 labels remain interchangeable.
// Keep the space above the stage open while allowing a full circuit behind it.
function balconyEdge(a){return balconyR+4.05*clamp((.96-abs(a))/.36,0,1)}
function gallerySeat(a,r){
 return r>13.03&&r<15.09&&abs(a)>1.055&&abs(a)<3.014&&abs(sin((abs(a)-1.05)*pi/.49))>.29
}
const rearPoint=(a,r)=>[r*sin(a),cz-r*cos(a)];
const theatre={inner:18.15,outer:35.62,edge:.272,ramp:.356,start:24,end:32.85,split:23.85,rows:13,high:4.125,aisle:.095};
const theatreRise=r=>theatre.high*clamp((r-theatre.start)/(theatre.end-theatre.start),0,1);
// Stages share the same dimensions for mesh generation, walking and point picking.
// Hall depth is relative to its centre. The fan-shaped theatre uses polar radius.
const hs={back:12.25,front:7.2,half:8.26,side:8.59,stairs:.91,rise:.99,steps:6,run:1.92};
const cs={front:22.2,rise:.6,steps:4,run:1.08,angle:.18,half:.054};
function hallHeight(x,d){
 if(d<hs.front||d>hs.back)return 0;
 if(abs(x)<=hs.half)return hs.rise;
 return abs(d-hs.side)<hs.stairs?hs.rise*clamp(1-(abs(x)-hs.half)/hs.run,0,1):0
}
function hallAccess(x,d){
 if(d<hs.front-.23)return true;
 const ax=abs(x);
 if(ax>hs.half-.24){
  if(abs(d-hs.side)<hs.stairs-.24)return true;
  return ax>hs.half+.24&&(ax>hs.half+hs.run+.22||abs(d-hs.side)>hs.stairs+.22)
 }
 if(d<hs.front+.23||d>hs.back-.72)return false;
 if(abs(ax-6.22)<.79&&abs(d-10.31)<.65)return false;
 return !(abs(d-8.09)<.5&&(abs(ax-3.97)<.74||abs(ax-5.53)<.74))
}
function sideOffset(a){return abs(abs(a)-cs.angle)}
function conferenceHeight(a,r){
 if(r<=cs.front)return cs.rise;
 return sideOffset(a)<cs.half?cs.rise*clamp(1-(r-cs.front)/cs.run,0,1):0
}
function conferenceAccess(a,r){
 if(r<theatre.inner+1.05)return false;
 const lane=sideOffset(a);
 if(r<=cs.front-.22){
  const x=abs(sin(a)*r),d=cos(a)*r;
  return d>theatre.inner+.92&&!(abs(x-3.87)<.78&&abs(d-19.67)<.67)
 }
 if(r<cs.front+.22)return lane<cs.half-.011;
 return r>cs.front+cs.run-.08||lane<cs.half-.011||lane>cs.half+.01
}
function stageName(x,z,l){
 if(l)return '';
 if(hallZ-z>=hs.front&&hallZ-z<=hs.back&&abs(x)<hs.half)return '龍華廳舞台';
 if(z<cz-16){const r=Math.hypot(x,z-cz);if(r<=cs.front&&inTheatre(Math.atan2(x,cz-z),r))return '國際會議廳舞台'}
 return ''
}
const wings={};
function wing(key,l,a,inner,outer,ping){
 const mid=(outer+inner)/2,half=ping/.3025/(outer*outer-inner*inner),[x,z]=rearPoint(a,mid);
 wings[key]={key,l,a,inner,outer,mid,half};
 return [key,l,x,z,mid*half,(outer-inner)/2,1,1]
}
const rooms=[
 ['hall',0,0,hallZ,hallR,hallR,1,1],
 wing('family',0,-.917,19.35,29.45,69),wing('lounge',0,.728,19.35,26.8,25),
 ['conference',1,0,cz-27.6,9.6,8,1,1],
 wing('culture',1,-1.735,20.3,28.2,34),
 wing('heritage',1,.917,19.35,29.8,71),wing('museum',1,-.917,19.35,29.8,71)
];
function wingDestination(key,offset=0){
 const w=wings[key];return [...rearPoint(w.a,w.mid-offset),w.l,w.a]
}
function wingAt(a,r,l,pad=0){
 if(r<19.35-pad||r>29.8+pad)return null;
 for(const key in wings){
  const w=wings[key];
  if(w.l===l&&r>=w.inner-pad&&r<=w.outer+pad&&abs(a-w.a)<=w.half+pad/r)return w
 }
 return null
}
function inTheatre(a,r){return abs(a)<=theatre.edge&&r>=theatre.inner&&r<=theatre.outer}
function onRamp(a,r){return abs(a)>theatre.edge&&abs(a)<theatre.ramp&&r>20&&r<35}
// Enlarge the sculpture for the game only. The guide retains the measured dimensions.
const jadeScale=1.25,seatScale=1.12,jadeCenterY=3.464+.9*jadeScale;
const roomTitles={hall:'龍華廳',family:'親子故事館',lounge:'講師休息室',culture:'文化走廊',heritage:'聖脈源流館',conference:'國際會議廳',museum:'安東文化館'};
// Mirrored flights meet on one landing, then turn inward toward the hall.
function simpleStairs(){
 const level=0;
 const bottom=heights[level],top=landingY,landing=top,n=41,da=.435/n;
 const concrete=mat(0xcac8c1,{map:tex(512,512,(c,w,h)=>{
  c.fillStyle='#ddddda';c.fillRect(0,0,w,h);
  for(let i=0;i<w;i++){c.fillStyle='rgba(84,80,73,'+(.035+.026*sin(i*33.45))+')';c.fillRect(i,0,1,h)}
  c.strokeStyle='#bbb9b6';c.lineWidth=3;c.strokeRect(0,0,w,h);
  for(let i of [94,418])for(let j of [78,256,434]){
   c.fillStyle='#787978';c.beginPath();c.arc(i,j,5,0,tau);c.fill()
  }
 }),roughness:.84});
 // A continuous outer screen conceals the flights from the plaza.
 // The middle is open at ground level. Side portals lead to the low landings.
 const cap=mat(0xd6d3c9);
 if(!level){
  const reveal=mat(0x666761);
  for(let side of [-1,1]){
   const place=(m,a,r,y,w,h,d)=>box(m,side*r*sin(a),y,flightZ+r*cos(a),w,h,d,side*a,false);
   for(let j=0;j<14;j++){
    const a=(j+.5)*.055,w=1.833;
    if(j>=3&&j<10){
     // Paired horizontal light wells below the flight and three narrow slits.
     const slab=(lo,hi)=>place(concrete,a,33.04,(lo+hi)/2,w,hi-lo,.28);
     slab(2.4,2.87);
     if(j>6)slab(2.87,3.98);
     slab(3.98,4.54);
     if(j<6||j>8)slab(4.54,6.13);
     else for(const k of [-1,1])place(concrete,a+k*.01485,33.04,5.335,.858,1.59,.28);
     slab(6.13,6.944)
    }
    if(j>=3&&j<10)place(reveal,a,33.18,2.51,w,.22,.08);
    // Terminate the screen at the shared landing. The upper flight is open.
    const high=landing-(j<6?.02:j<10?.6:.94);
    for(let row=0;row<2;row++)place(concrete,a,33.04,6.94+(row+.5)*(high-6.94)/2,w,(high-6.94)/2,.28);
    place(cap,a,33.04,high,w,.08,.35);
    place(reveal,a,33.04,6.90,w,.10,.305);
    if(j<3||j>=10){
     place(iron,a,33.03,6.78,w,.19,.5);
     place(warm,a,33.05,6.67,1.28,.035,.12)
    }
   }
   for(let a of [.165,.55,.77]){
    place(concrete,a,33.04,4.65,.29,4.5,.69);
    place(warm,a,33.394,3.30,.094,.38,.014)
   }
   for(let k=0;k<4;k++){
    let a=.58+.055*k;
    place(floor,a,32.9,2.386,1.92,.05,1.55)
   }
  }
 }
 for(let side of [-1,1]){
  let piece=(m,a,r,y,w,h,d)=>box(m,side*r*sin(a),y,flightZ+r*cos(a),w,h,d,side*a,false);
  const h=t=>landing-(landing-bottom)*flightProgress(t);
  const at=(t,r,dy)=>V(side*r*sin(.165+t*da),h(t)+dy,flightZ+r*cos(.165+t*da));
  for(let j=0;j<n+23;j++){
   const a=.165+(j+.5)*da,y=h(j);
   piece(concrete,a,31.04,y-.095,.37,.19,3.44);
   if(j<n){
    // Exposed transverse ribs below the cantilevered treads.
    piece(concrete,a-da*.32,31.08,y-.232,.096,.127,3.39);
    piece(slate,a,29.38,y-.068,.34,.028,.054)
   }
   if(j<n)piece(slate,a+da*.32,31.05,y+.004,.076,.009,3.24);
   piece(gray,a,32.64,y-.15,.37,.31,.4);
   if(j>=n&&!level)continue;
   for(let r of [29.52,32.54]){
    if(r<30&&j>=n)continue;
    const outer=r>32;
    if(outer&&j%3===0){
     piece(iron,a,32.61,y+.29,.245,.11,.052);
     piece(trim,a,32.578,y+.27,.173,.028,.016);
     const b=min(j+3,n);
     beam(silver,at(j,r-.12,.89),at(b,r-.12,.89),.027,false);
     beam(silver,at(j,r-.12,.89),at(j,r,.83),.016,false)
    }
    if(j%3===0){
     const b=min(j+3,n+23);
     beam(iron,at(j,r,1.09),at(b,r,1.09),.024,false);
     if(!outer){
      beam(silver,at(j,r+.113,.844),at(b,r+.113,.844),.032,false);
      beam(iron,at(j,r,.756),at(j,r+.113,.837),.02,false)
     }
     beam(iron,at(j,r,.12),at(b,r,.12),.023,false);
     beam(iron,at(j,r,-.06),at(j,r,1.09),.025,false);

    }
    for(let t of [j+.25,j+.75])beam(iron,at(t,r,.1),at(t,r,1.084),.011,false)
   }
  }
 }
 // Both flights arrive on the same level. Leave side exits into the second floor.
 // A gently curved parapet faces the pond. The two rail returns stay clear of the landing.
 const stoneDeck=mat(0xc9c7c1,{map:stone,roughness:.74}),grout=mat(0x908e89);
 box(stoneDeck,0,landing-.23,11.53+stairOffset,10.79,.46,4.50);
 for(let j=0;j<7;j++){
  const z=9.44+stairOffset+j*.65;
  box(grout,0,landing+.002,z,10.69,.004,.012,0,false);
  for(let k=-4;k<=4;k++)box(grout,k*1.14+(j%2?.285:-.285),landing+.002,z+.321,.012,.004,.644,0,false)
 }
 for(let j=-4;j<4;j++){
  const a=(j+.5)*.04125;
  const arc=(m,r,h,w,H,d)=>box(m,r*sin(a),landing+h,flightZ+r*cos(a),w,H,d,a,false);
  arc(gray,32.68,-.21,1.38,.40,.68);
  arc(concrete,33.04,.533,1.374,1.074,.285);
  arc(cap,33.04,1.088,1.38,.062,.355);
  arc(iron,32.89,.17,.103,.064,.016);
  arc(warm,32.874,.17,.071,.021,.01)
 }
 const {foot,top:end,half,steps,first,tread,flat,riser}=grand;
 const granite=finishes().marble;
 let z=foot,y=top;
 for(let j=0;j<=steps;j++){
  const rest=j===first,len=rest?flat:tread,dy=rest?0:riser,Z=z-len/2;
  box(white,0,y+dy-.27,Z,half*2,.54,len+.004,0,false);
  box(gray,0,y+dy-.022,Z,half*2,.044,len+.004,0,false);
  for(let k of [.028,.058])box(slate,0,y+dy+.003,z-k,2*half-.29,.006,.012,0,false);
  for(let side of [-1,1]){
   const X=side*(half+.13),p=(v,h)=>V(side*(half-.095),h+.92,v);
   box(granite,X,y+dy-.09,Z,.26,.61,len+.001,0,false);
   beam(iron,p(z,y),p(z-len,y+dy),.033,false);
   if(j%3===0||rest||j===steps){
    beam(iron,p(z,y),V(side*(half-.095),y+.02,z),.022,false);
    box(warm,side*(half-.26),y+dy-.08,z+.006,.19,.037,.01,0,false)
   }
  }
  z-=len;y+=dy
 }
}

function stairway(){
 bake();collect('simpleStairs',simpleStairs);
 const landing=landingY,stoneDeck=mat(0xc9c7c1,{map:stone,roughness:.74});
 for(let side of [-1,1]){
  let piece=(m,a,r,y,w,h,d)=>box(m,side*r*sin(a),y,flightZ+r*cos(a),w,h,d,side*a,false);
   const pond=mat(0x354c4e,{roughness:.19,metalness:.41});
   for(let j=0;j<18;j++){
    const a=.2+(j+.5)*.0083;
    piece(pond,a,31.04,2.434,.284,.042,3.19);
    piece(slate,a,29.54,2.489,.275,.17,.12)
   }
   for(let k=0;k<3;k++){
    const a=.226+k*.044;
    piece(slate,a,31.2,2.566,1.01,.25,1.19);
    add(rough,rock,side*31.2*sin(a),3.21+.23*(k%2),flightZ+31.2*cos(a),.54,.87+.21*(k%2),.47,k,false)
   }
 }
 // Side links descend from +615 to +535 outside the central flight.
 for(const side of [-1,1]){
  const x=side*4.59,X=side*5.34;
  box(stoneDeck,x,landing-.2,9.3+stairOffset/2,1.6,.4,stairOffset+.04,0,false);
  for(let j=0;j<=4;j++)cyl(iron,X,landing+.52,9.3+j*stairOffset/4,.025,1.04,0,false);
  for(let h of [.5,1.04])beam(silver,V(X,landing+h,9.3),V(X,landing+h,9.3+stairOffset),.026,false)
 }
 for(const side of [-1,1])for(let j=0;j<5;j++){
  const y=landing-.16*j;
  box(stoneDeck,side*4.59,y-.17,9.1-j*.42,1.6,.34,.424,0,false);
  box(slate,side*4.59,y+.004,8.94-j*.42,1.55,.008,.03,0,false)
 }
}
function castFinish(){
 return tex(512,512,(c,w,h)=>{
  c.fillStyle='#f6f6f6';c.fillRect(0,0,w,h);
  for(let x=0;x<w;x++){
   c.fillStyle='rgba(91,86,80,'+(.032+.025*sin(x*34.1)+.006*sin(x*.18))+')';
   c.fillRect(x,0,1,h)
  }
  c.strokeStyle='#d4d3d0';c.lineWidth=2;c.strokeRect(0,0,w,h);
  for(const i of [80,256,432])for(const j of [88,424]){
   for(const [offset,r,fill] of [[2,7,'#ffffff'],[0,6,'#90908b'],[1,4,'#b2b2ac']]){
    c.fillStyle=fill;c.beginPath();c.arc(i,j+offset,r,0,tau);c.fill()
   }
  }
 })
}
async function loadStairs(){
 if(!window.fetch)return;
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),12500);
 try{
  const res=await fetch('./stairs-53.glb',{signal:ctrl.signal});
  if(!res.ok)throw Error('Missing stairs');
  const stairs=readParkModel(await res.arrayBuffer(),'stairs');
  zones.grounds.add(stairs);zones.stairs=stairs;
  const prev=zones.simpleStairs;prev.removeFromParent();
  prev.traverse(o=>{if(o.isInstancedMesh)o.dispose()});delete zones.simpleStairs;
  renderer.shadowMap.needsUpdate=true
 }catch(err){console.warn('使用簡化懸臂梯',err.message)}
 finally{clearTimeout(timer)}
}
// Bake the voids into the slabs, so the stair and the gallery never cross a solid floor.
function floorSlab(isTop,m,y){
 const R=29.6,cut=grand.half+.025,theta=isTop?Math.asin(cut/R):0;
 const form=new T.Shape();
 for(let j=0;j<=180;j++){
  let a=theta+(tau-2*theta)*j/180;
  const x=R*sin(a),v=-cz-R*cos(a);
  if(!isTop&&j===80){
   for(let [t,r] of [[-.356,29.6],[-.356,20],[-.272,20],[-.272,theatre.inner],[.272,theatre.inner],[.272,20],[.356,20],[.356,29.6]]){
    const [X,Z]=rearPoint(-t,r);form.lineTo(X,-Z)
   }
   j=100;continue
  }
  if(j)form.lineTo(x,v);else form.moveTo(x,v)
 }
 if(isTop){form.lineTo(-cut,-grand.top);form.lineTo(cut,-grand.top)}
 else{
  const hole=new T.Path();
  for(let j=0;j<=240;j++){
   const a=pi-j*tau/240,[x,z]=rearPoint(a,balconyEdge(a));
   if(j)hole.lineTo(x,-z);else hole.moveTo(x,-z)
  }
  hole.closePath();form.holes.push(hole)
 }
 const shaftCut=new T.Path();shaftCut.absarc(eastX,-cz,wellR,0,tau,true);form.holes.push(shaftCut);
 form.closePath();
 const g=new T.ExtrudeGeometry(form,{depth:.48,bevelEnabled:false,curveSegments:64});
 g.rotateX(-pi/2);g.translate(0,y-.48,0);
 const {uv,position}=g.attributes;
 for(let j=0;j<uv.count;j++)uv.setXY(j,position.getX(j)/56,position.getZ(j)/56);
 const slab=mesh(g,m);slab.name=isTop?'三樓正面大樓梯開口':'龍華廳二樓環形看台';
}
function woodlandPath(){
 const gravel=mat(0xb2a697,{map:stone,roughness:.94}),moss=mat(0x657647,{map:stone});
 box(moss,0,1.17,-57.4,64,2.38,11.14,0,false);
 box(path,0,2.39,-57.68,3.11,.046,6.16,0,false);
 for(let j=0;j<128;j++){
  let x=j*.5-32,z=woodlandZ(x),Z=woodlandZ(x+.5);
  const a=Math.atan2(.5,Z-z),length=Math.hypot(.5,Z-z);
  box(gravel,x+.25,2.391,(Z+z)/2,3.46,.042,length+.25,a,false);
  for(const side of [-1,1]){
   if(side===1&&abs(x)<1.75)continue;
   let px=x+.25-side*1.68*cos(a),pz=(z+Z)/2+side*1.68*sin(a);
   box(edge,px,2.421,pz,.116,.094,length+.16,a,false);
   if(j%8===0){
    cyl(iron,px,2.74,pz,.065,.69,0,false);cyl(warm,px,3.13,pz,.068,.09,0,false)
   }
   if(j%3===0&&abs(x)>2.38&&abs(x)<28){
    let xx=x+.25-side*2.59*cos(a),zz=(z+Z)/2+side*2.59*sin(a);
    add(rough,side<0?pine:leaf,xx,2.486,zz,.85,.31+.14*cos(j),.83,j,false);
    add(rough,rock,xx+.43,2.35,zz,.59,.36,.56,j,false)
   }
  }
  if(j%4===1){
   const x1=x+.58*sin(j),z1=z-3.77-.52*cos(j),h=5.6+2.64*cos(j);
   cyl(bark,x1,h*.5+1.18,z1,.124,h+2.42,0,false);
   for(let k=0;k<7;k++){
    const a=j+k*2.4;
    add(rough,k%3?pine:leaf,x1+1.11*cos(a),h+1.26+k*.29,z1+sin(a),1.89,.94,1.48,a,false)
   }
  }
 }
 for(let s of [-1,1]){
  box(gray,s*33.78,1.15,-55.5,7.82,2.5,9,0,false);
  for(let j=0;j<4;j++){
   const x=s*(7.28+j*.14);
   box(timber,x,2.87,woodlandZ(x)+2.42,.16,.077,2.74,pi/2,false)
  }
 }
}
function outerRoad(){
 const asphalt=mat(0x65696c,{map:stone}),chalk=mat(0xf8f4da),amber=mat(0xe6b940);
 function strip(x,z,width,length,y,a=0){
  box(asphalt,x,y-.29,z,width,.56,length,a);
  for(let s of [-1,1]){
   let d=s*(width*.5-.31);
   box(chalk,x+d*cos(a),y,z-d*sin(a),.086,.023,length,a,false);
   box(amber,x+s*.095*cos(a),y,z-s*.095*sin(a),.061,.024,length,a,false)
  }
 }
 strip(0,112,8,74,0,pi/2);woodlandPath();
 for(let s of [-1,1]){
  strip(s*34,74,7.8,68,0);strip(s*34,-13,7.8,86,2.4);
  for(let i=0;i<40;i++){
   let z=39.875-i*.25,y=(i+.5)*.06;
   strip(s*34,z,7.8,.26,y)
  }
  box(floor,s*20.5,-.25,46,21,.50,4);
  box(gray,s*23.05,1.17,24,14.2,2.44,24);
  for(let i=0;i<16;i++)box(green,s*23.05,2.4-.15*i-.26,36.25+i*.5,14.2,.5,.51);
  box(gray,s*28.37,1.15,-20,4.8,2.47,64);
  box(green,s*24.5,-.59,78,11.3,1.04,60);
  for(let z=-50;z<108;z+=12){
   let y=z<30?2.4:z>=40?0:(40-z)*.24,x=37.6*s;
   cyl(slate,x,y+2.35,z,.072,4.7);beam(slate,V(x,y+4.65,z),V(x-s*.87,y+4.97,z),.056);
   box(iron,x-s,y+4.98,z,.73,.14,.36);box(trim,x-s,y+4.901,z,.63,.036,.31);
   for(let j=0;j<6;j++){cyl(iron,x,y+.4,z+j*2,.044,.8);box(silver,x,y+.71,z+j*2+1,.07,.24,2.04,0,false)}
  }
  for(let j=0;j<12;j++){let x=5.2+j*2;box(chalk,s*x,.013,109.1,.1,.024,1.57)}
  for(let j=0;j<7;j++)box(chalk,s*33.85,.025,107-j*.61,6.7,.023,.32);
  for(let j=0;j<21;j++){let z=45+j*3;add(rough,leaf,s*29.2,.07,z,.79,.85,1.68,j);if(j%3===0)tree(s*29.2,z,7+rr(0,4),0,j%2)}
  let x=s*site.wing;
  for(let l=0;l<3;l++){
   let y=2.4+l*3.43;
   box(cream,x,y+1.72,23.25,9.5,3.43,20);
   box(white,x,y+3.39,23.25,10.08,.24,20.64);
   for(let j=-5;j<6;j++){box(glass,x+j*.8,y+1.74,33.30,.712,2.33,.11);box(walnut,x+j*.8,y+1.66,33.47,.093,2.79,.28)}
   for(let d of [-1,1])for(let j=-9;j<=9;j++){box(glass,x+d*4.77,y+1.74,23.35+j,.12,2.32,.93);box(walnut,x+d*4.94,y+1.73,23.35+j,.25,2.85,.087)}
  }
  for(let d of [-1,1])box(zinc,x+d*2.55,13.69,23.25,5.48,.23,21.41,new T.Quaternion().setFromAxisAngle(V(0,0,1),-d*.36));
 }
 box(floor,25.04,1.176,6.4,10.2,2.45,13.4);
 const huaienConcrete=mat(0xb8bab5,{map:stone,roughness:.86}),huaienScreen=mat(0x494b47,{roughness:.72}),huaienGlass=mat(0x455a60,{roughness:.25,metalness:.27});
 box(huaienConcrete,26.5,4.15,3.84,7.18,3.5,5.72);
 box(huaienConcrete,26.5,5.96,3.84,7.66,.75,6.25);
 box(zinc,26.5,6.35,3.8,7.2,.08,5.85,0,false);
 box(huaienGlass,26.5,3.40,6.73,4.92,1.94,.12);
 for(let j=-3;j<=3;j++)box(huaienScreen,26.5+j*.67,3.4,6.81,.055,2.02,.1,0,false);
 for(let j=0;j<39;j++)box(huaienScreen,22.96+j*.185,4.89,6.84,.095,1.32,.21,0,false);
 for(const side of [-1,1]){
  box(huaienGlass,26.5+side*.55,3.39,6.857,1.03,1.98,.10,0,false);
  box(silver,26.5+side*.15,3.43,6.93,.027,.44,.045,0,false);
 }
 box(huaienScreen,26.5,4.35,6.986,1.55,.23,.04,0,false);
 label('懷恩堂',1.37,.20,26.5,4.35,7.016,'#ded0ac');
 // Adjacent entrance / covered approach: concrete roof and visible office-side passage.
 box(huaienConcrete,25.4,5.82,11.43,9.26,.28,3.3);
 for(let i=0;i<8;i++){
  box(gray,21.46+i*1.09,3.98,12.92,1.08,3.18,.18);
  box(warm,21.46+i*1.09,2.72,12.814,.32,.117,.036,0,false);
 }
 for(let j=0;j<4;j++)box(silver,25.4,5.57,12.1+j*.16,9.18,.067,.067,0,false);
 for(let j=0;j<3;j++)box(warm,22.3+j*3.1,5.644,11.33,1.22,.046,.17,0,false);
 // Two small bamboo plantings stay inside the solid building limits.
 const bambooStalk=mat(0x899963),bambooLeaf=mat(0x9eae5a,{roughness:.85});
 for(const side of [-1,1])for(let i=0;i<15;i++){
  const x=26.5+side*(3.16+.17*sin(i*2.4)),z=6.1+.55*cos(i*2.4),h=1.7+.65*sin(i*1.8);
  cyl(bambooStalk,x,2.4+h/2,z,.02,h,0,false);
  for(let k=0;k<4;k++)add(rough,bambooLeaf,x+.12*sin(i+k),2.65+h*(k+1)/5,z+.12*cos(i+k),.23,.13,.28,i+k,false);
 }
 box(white,-25,4.5,70,10,10,22);
 for(let s of [-1,1])box(mat(0x9c6254),-25+s*2.59,10.3,70,5.65,.22,23,new T.Quaternion().setFromAxisAngle(V(0,0,1),-s*.31));
 for(let k=0;k<3;k++)for(let j=0;j<7;j++){box(glass,-19.96,1.45+k*3.06,61+j*3,.12,1.46,1.55);box(white,-19.65,.59+k*3.06,61+j*3,.73,.13,2.12)}
 for(let i=-3;i<=3;i++)box(chalk,i*.63,.036,111.95,.32,.02,7.46);
 for(let s of [-1,1]){cyl(gray,4*s,1.46,107.9,.21,2.92);cyl(gold,4*s,2.89,107.9,.26,.12)}
}
// Metres. The guide gives width and height separately from the base.
// 480 x 360 projection reference, with separate solid sculpting in depth.
// Preview only. These two Blender meshes have a fixed, checked subset of GLB 2.0.
// Color contains the hand-toned stone and the baked short-range ambient occlusion.
const jadeView={obj:null,level:'pending',loading:false,failed:false,orbit:false};
function readParkModel(bytes,architecture=false){
 const reader=new DataView(bytes),word=i=>reader.getUint32(i,true);
 if(word(0)!==0x46546c67||word(4)!==2||word(8)!==bytes.byteLength||word(16)!==0x4e4f534a)throw Error('Invalid model header');
 const dataStart=28+word(12),doc=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,word(12))));
 if(word(dataStart-4)!==0x004e4942||dataStart+word(dataStart-8)!==bytes.byteLength)throw Error('Invalid model data');
 function geometry(primitive){
 function array(index,ctor,size,type){
  const a=doc.accessors[index],v=doc.bufferViews[a.bufferView];
  if(a.componentType!==type||a.count<=0||v.byteLength!==a.count*size*ctor.BYTES_PER_ELEMENT)throw Error('Unexpected model attribute');
  return new ctor(bytes,dataStart+v.byteOffset,a.count*size)
 }
 const p=array(primitive.attributes.POSITION,Float32Array,3,5126);
 const n=array(primitive.attributes.NORMAL,Int8Array,4,5120);
 const c=array(primitive.attributes.COLOR_0,Uint8Array,4,5121);
 const idx=array(primitive.indices,Uint16Array,1,5123);
 if(n.length!==c.length||n.length*3!==p.length*4||idx.length%3||!p.every(Number.isFinite)||idx.some(i=>3*i>=p.length))throw Error('Invalid carving');
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(p,3));
 g.setAttribute('normal',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(n,4),3,0,true));
 g.setAttribute('color',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(c,4),3,0,true));
 g.setIndex(new T.BufferAttribute(idx,1));g.computeBoundingBox();g.computeBoundingSphere();
 return g
 }
 if(architecture==='altar')return altarMesh(doc,geometry);
 if(architecture==='stairs'){
  if(doc.meshes.length!==5||doc.nodes.length!==5)throw Error('Incomplete stair flights');
  const stairs=new T.Group();stairs.name='懸臂梯與殿前大階';
  for(const [i,part] of doc.meshes.entries()){
   const primitive=part.primitives[0],g=geometry(primitive),p=g.attributes.position;
   const {metallicFactor,roughnessFactor}=doc.materials[primitive.material].pbrMetallicRoughness;
   const opts={vertexColors:true,roughness:roughnessFactor,metalness:metallicFactor};
   if(i===0||i===2||i===4){
    const uv=new Float32Array(2*p.count);
    for(let j=0;j<p.count;j++){
     const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
     const wall=i===0&&abs(g.attributes.normal.getY(j))<.1;
     uv[j*2]=wall?Math.atan2(x,z-flightZ)*33/1.82:x/2.1;
     uv[j*2+1]=wall?(y-2.4)/1.21:(z+y*.52)/1.7
    }
    g.setAttribute('uv',new T.BufferAttribute(uv,2));opts.map=i===0?castFinish():stone
   }
   const o=mesh(g,mat(0xffffff,opts),stairs);o.name=part.name;o.castShadow=i!==3
  }
  return stairs
 }
 if(!architecture){
  const g=geometry(doc.meshes[0].primitives[0]);
  // The opaque GLB's fourth colour byte records which points were seen in the original photograph.
  const p=g.attributes.position,uv=new Float32Array(p.count*2);
  for(let j=0;j<p.count;j++){
   uv[j*2]=(p.getX(j)/.00372+520)/1013;
   uv[j*2+1]=1-(590-p.getY(j)/.00382)/760
  }
  g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('fromFront',new T.InterleavedBufferAttribute(g.attributes.color.data,1,3,true));
  return g
 }
 if(doc.meshes.length!==4||doc.nodes.length!==108)throw Error('Missing architectural elements');
 const group=new T.Group();group.name='老母殿 · 穹頂與外廊';group.position.z=cz;
 for(const [i,part] of doc.meshes.entries()){
  const primitive=part.primitives[0],g=geometry(primitive),nodes=doc.nodes.filter(n=>n.mesh===i);
  if(nodes.length!==(i===3?36:24))throw Error('Missing segment');
  const pbr=doc.materials[primitive.material].pbrMetallicRoughness;
  const m=mat(0xffffff,{vertexColors:true,metalness:pbr.metallicFactor,roughness:pbr.roughnessFactor,
   emissive:[0x161b23,0x2e2418,0x9e5c0a,0x272421][i]});
  if(i===0||i===2)skyFinish(m);
  const obj=new T.InstancedMesh(g,m,nodes.length),tmp=new T.Object3D();
  obj.name=part.name;obj.castShadow=i!==1;obj.receiveShadow=true;
  for(const [k,n] of nodes.entries()){
   tmp.position.fromArray(n.translation);tmp.quaternion.fromArray(n.rotation);tmp.updateMatrix();
   if(!tmp.matrix.elements.every(Number.isFinite))throw Error('Invalid placement');
   obj.setMatrixAt(k,tmp.matrix)
  }
  obj.computeBoundingSphere();group.add(obj)
 }
 return group
}
function jadeMesh(bytes){
 const g=readParkModel(bytes),p=g.attributes.position,n=g.attributes.normal,b=g.boundingBox;
 const frontUV=[],rightUV=[],rearUV=[],leftUV=[],weights=[];
 const px=(u,v,col,row)=>[(clamp(u,.002,.998)+col)*.5,(1-clamp(v,.002,.998)+1-row)*.5];
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),u=(x-b.min.x)/(b.max.x-b.min.x),v=1-(y-b.min.y)/(b.max.y-b.min.y),s=(z-b.min.z)/(b.max.z-b.min.z);
  const rearU=x<-.13?.61+.39*(-.13-x)/(-.13-b.min.x):.61-.61*(x+.13)/(b.max.x+.13);
  frontUV.push(...px(u,v,0,0));rightUV.push(...px(1-s,v,1,0));rearUV.push(...px(rearU,v,0,1));leftUV.push(...px(s,v,1,1));
  const nx=n.getX(i),nz=n.getZ(i),h=clamp(1-abs(n.getY(i))*.72,.18,1);
  const f=max(0,nz)**3,r=max(0,nx)**3,bk=max(0,-nz)**3,l=max(0,-nx)**3,total=f+r+bk+l||1;
  weights.push(h*f/total,h*r/total,h*bk/total,h*l/total);
 }
 for(const [name,values] of [['frontUV',frontUV],['rightUV',rightUV],['rearUV',rearUV],['leftUV',leftUV]])g.setAttribute(name,new T.Float32BufferAttribute(values,2));
 g.setAttribute('viewWeights',new T.Float32BufferAttribute(weights,4));return g
}
async function loadSanctuary(){
 if(!window.fetch)return;
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12000);
 try{
  const response=await fetch('./dome-51.glb',{signal:abort.signal});
  if(!response.ok)throw Error('Missing roof');
  const next=readParkModel(await response.arrayBuffer(),true);
  zones.grounds.add(next);zones.sanctuary=next;
  for(const key of ['simpleDome','simpleEaves','simplePosts']){
   const old=zones[key];old.removeFromParent();old.traverse(o=>{if(o.isInstancedMesh)o.dispose()});
   delete zones[key]
  }
  renderer.shadowMap.needsUpdate=true
 }catch(error){console.warn('使用簡化穹頂',error.message)}
 finally{clearTimeout(timer)}
}
async function readJade(mode){
 const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),12500);
 try{
  const reply=await fetch('./jade-56-'+mode+'.glb',{signal:abort.signal});
  if(!reply.ok)throw Error('Model unavailable');
  return jadeMesh(await reply.arrayBuffer())
 }finally{clearTimeout(timer)}
}
// Broad reflections from the arcade and a warm rim in the same draw call as the jade.
function polishedJade(){
 const m=new T.MeshPhysicalMaterial({vertexColors:true,roughness:.349,metalness:0,clearcoat:.166,clearcoatRoughness:.206,emissive:0x160e08});
 m.customProgramCacheKey=()=>m.map?'photo-jade-49':'plain-jade-49';
 if(window.Image)new T.TextureLoader().load('real-20261228/jade-atlas.webp',t=>{
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=mobile?2:4;m.map=t;m.needsUpdate=true
 },undefined,()=>{});
 m.onBeforeCompile=shader=>{
  if(m.map){
   shader.vertexShader='attribute vec2 frontUV,rightUV,rearUV,leftUV; attribute vec4 viewWeights; varying vec2 jFront,jRight,jRear,jLeft; varying vec4 jWeights;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\njFront=frontUV;jRight=rightUV;jRear=rearUV;jLeft=leftUV;jWeights=viewWeights;');
   shader.fragmentShader='varying vec2 jFront,jRight,jRear,jLeft; varying vec4 jWeights;\n'+shader.fragmentShader.replace('#include <map_fragment>','').replace('#include <color_fragment>',`#include <color_fragment>
    vec4 f=texture2D(map,jFront),r=texture2D(map,jRight),b=texture2D(map,jRear),l=texture2D(map,jLeft);
    vec4 w=jWeights*vec4(f.a,r.a,b.a,l.a);
    float sum=w.x+w.y+w.z+w.w;
    vec3 stoneColor=(f.rgb*w.x+r.rgb*w.y+b.rgb*w.z+l.rgb*w.w)/max(.001,sum);
    diffuseColor.rgb=mix(diffuseColor.rgb,stoneColor,clamp(sum*.55,0.,.55));`);
  }
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 jadeViewDir=normalize(vViewPosition);
    vec3 jadeR=inverseTransformDirection(reflect(-jadeViewDir,normal),viewMatrix);
    float jadeEdge=1.-clamp(dot(normal,jadeViewDir),0.,1.);
    float rail=(1.-smoothstep(.044,.132,abs(jadeR.y-.235)))*smoothstep(.16,.64,abs(jadeR.x));
    float ceiling=1.-smoothstep(.014,.095,abs(jadeR.y-.721));
    float panelFlash=pow(max(0.,dot(jadeR,normalize(vec3(-.42,.42,.79)))),46.);
    vec3 milk=diffuseColor.rgb*vec3(1.,.84,.61);
    outgoingLight+=milk*(.056+.18*jadeEdge*jadeEdge);
    outgoingLight+=vec3(1.,.96,.88)*(.048*rail+.034*ceiling+.077*panelFlash)*(.41+smoothstep(.09,.7,diffuseColor.r)*.59);
    #include <opaque_fragment>`);
 };
 return m
}

function loadCarving(fallback){
 if(!window.fetch){fallback();jadeView.level='fallback';return}
 readJade('light').then(g=>{
  const material=polishedJade();
  const o=mesh(g,material,zones.grounds);
  o.name='黃玉彌勒佛 · 五福';o.position.set(0,3.46,2.14);o.castShadow=true;
  jadeView.obj=o;jadeView.level='light';renderer.shadowMap.needsUpdate=true
 }).catch(()=>{jadeView.level='fallback';fallback();renderer.shadowMap.needsUpdate=true})
}
function detailJade(){
 const a=jadeView;
 if(!entered||!a.obj)return;
 const close=jadeLens.index>=0||a.orbit;
 const visible=level===0&&Math.hypot(pos.x,pos.z-2.14)<(a.level==='fine'?18:14);
 const high=visible&&quality!=='eco'&&(close||(!lite&&(!mobile||Math.hypot(pos.x,pos.z-2.14)<(a.level==='fine'?8:6))));
 if(a.fine||!high){
  const next=high?a.fine:a.light;
  if(next&&a.obj.geometry!==next){
   a.obj.geometry=next;a.level=high?'fine':'light';
   renderer.shadowMap.needsUpdate=true
  }
  return
 }
 if(a.loading||a.failed||performance.now()<(a.retry||0))return;
 a.loading=true;
 readJade('fine').then(g=>{
  a.light=a.obj.geometry;a.fine=g;detailJade()
 }).catch(()=>{if(a.retry)a.failed=true;else a.retry=performance.now()+8000}).finally(()=>{a.loading=false})
}
// The player walks to the same front point as the circumambulation. Only the lens moves.
const jadeStop='近看彌勒與五子',jadeFrames=[
 ['彌勒笑顏',480,98,76,.90,.86],
 ['念珠旁的童子',150,275,164,.99,.98],
 ['畫面左肩的童子',390,181,94,.55,.58],
 ['攀腹的童子',522,281,222,.80,1.02],
 ['畫面右肩的童子',650,187,84,.54,.50],
 ['掌中的童子',787,264,157,.77,.81],
 ['五子全景',479,211,140,3.48,1.93]
];
const jadeLens={index:-1,progress:0,angle:0,aim:0,drag:null},lensBar=$('jadeLens');
const sourcePanel=$('jadeSource'),sourceBtn=$('jadeReal');
function showSource(active){
 if(active&&jadeLens.index<0)return;
 jadeLens.drag=null;
 sourcePanel.hidden=!active;
 sourceBtn.textContent=active?'回 3D':'原照';
 sourceBtn.setAttribute('aria-pressed',String(active));
 if(active){
  const img=$('jadeImage');
  if(!img.src)img.src='real-20261228/IMG_9847.webp'
 }
}
sourceBtn.onclick=()=>showSource(sourcePanel.hidden);
$('jadeImage').onerror=()=>{showSource(false);$('jadeImage').removeAttribute('src');toast('原照尚未載入，請稍後再試')};
sourcePanel.onclick=()=>showSource(false);
function jadeClose(){
 if(ride)return;
 if(level===0&&Math.hypot(pos.x,pos.z-2.14-jadeRadius)<.12){
  stopAuto();hide();startLens();return
 }
 walkTo(-2,false,[0,2.14+jadeRadius,0,0,.13],jadeStop)
}
function selectLens(i){
 showSource(false);
 jadeLens.aim=0;jadeLens.drag=null;
 jadeLens.index=(i+jadeFrames.length)%jadeFrames.length;
 $('jadeSubject').textContent=jadeFrames[jadeLens.index][0];
 $('jadeNumber').textContent=(jadeLens.index+1)+' / '+jadeFrames.length
}
function startLens(){
 releaseLook();displayTools(false);held.clear();axis=[0,0];look=[0,0];lookout=true;
 yaw=face=0;pitch=.14;jadeLens.progress=0;
 lensBar.hidden=false;$('hud').classList.add('inspecting');
 selectLens(0);detailJade();if(jadeView.level==='fallback')showSource(true)
}
function leaveLens(){
 if(jadeLens.index<0)return;
 showSource(false);jadeLens.angle=jadeLens.aim=0;jadeLens.drag=null;
 jadeLens.index=-1;lensBar.hidden=true;$('hud').classList.remove('inspecting');
 lookout=false;pitch=fp?.14:.035;yaw=face=0;
 cam.fov=cam.aspect<.8?72:58;cam.updateProjectionMatrix()
}
function focusCarving(dt){
 const [,u,v,d,w,h]=jadeFrames[jadeLens.index],k=1-Math.exp(-6.8*dt);
 jadeLens.progress+=k*(1-jadeLens.progress);
 const camY=ground(pos.z)+eyeHeight()+(5.035-ground(pos.z)-eyeHeight())*jadeLens.progress;
 const tx=(u-520)*.00372-pos.x,ty=3.46+(590-v)*.00382-camY,tz=pos.z-2.14-d*.00399;
 const dist=Math.hypot(tx,tz);
 approachAngle(Math.atan2(tx,tz),dt*1.7);
 const height=max(h,w/cam.aspect),fov=2*Math.atan2(height*.5,Math.hypot(dist,ty))*180/pi;
 pitch+=(Math.atan2(ty-.045*height,dist)-pitch)*k;
 cam.fov+=(fov-cam.fov)*k;cam.updateProjectionMatrix();
 // Rotate the viewing offset around the selected subject, without moving the visitor.
 jadeLens.angle+=(jadeLens.aim-jadeLens.angle)*k;
 const a=jadeLens.angle,sa=sin(a),ca=cos(a);
 cam.position.set(pos.x+tx*(1-ca)+tz*sa,camY,pos.z+tz*(ca-1)+tx*sa);
 cam.rotation.set(pitch,a-yaw,0,'YXZ');sky.position.copy(cam.position);
 me.root.visible=false
}
$('jadePrev').onclick=()=>selectLens(jadeLens.index-1);
$('jadeNext').onclick=()=>selectLens(jadeLens.index+1);
$('jadeLeave').onclick=leaveLens;

const jadeRoute=-5,jadeRadius=4.46;
function tourJade(){
 if(ride)return;
 if(!walkTo(-2,false,[0,2.14+jadeRadius,0,0,.106],'黃玉彌勒佛'))return;
 targetStop=jadeRoute;
 $('autoText').textContent='停止'
}
function circleJade(){
 // Stay on the actual walkable floor throughout the circuit.
 const points=[];
 for(let i=1;i<=128;i++){
  const a=tau*i/128;
  const p=[-jadeRadius*sin(a),2.14+jadeRadius*cos(a),0];
  if(!straightWalk(points.at(-1)||[pos.x,pos.z,0],p)){stopAuto();toast('前方暫時無法通行');return}
  points.push(p)
 }
 route=points;jadeView.orbit=true;
 yaw=face=0;pitch=.13;
 if(cam.aspect<.8){cam.fov=min(101,max(72,Math.atan(.473/cam.aspect)*360/pi));cam.updateProjectionMatrix()}
 toast('步行賞佛 · 移動即可接手')
}
function followJade(dt){
 const [x,z]=route[0],d=max(.0001,Math.hypot(x-pos.x,z-pos.z));
 yaw=Math.atan2(-pos.x,pos.z-2.14);
 pitch=Math.atan2(jadeCenterY-ground(pos.z)-eyeHeight(),jadeRadius);
 return [(x-pos.x)/d,(z-pos.z)/d]
}

function jadeStatue(){
 const seat=new T.IcosahedronGeometry(1,6),p=seat.attributes.position;
 const baseStone=mat(0xbababc,{map:stone,roughness:.88,bumpMap:stone,bumpScale:.024,flatShading:true});
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let n=1+.039*sin(x*13+z*7)*cos(y*8)+.018*sin(27*z+18*y)+.016*sin(15*x-11*y);
  p.setXYZ(i,x*1.81*n,clamp(y*.88+.035*sin(16*x+7*z),-.54,.504),z*1.19*n)
 }
 seat.computeVertexNormals();
 let rockBase=mesh(seat,baseStone);rockBase.scale.set(seatScale,1,seatScale);rockBase.position.set(0,2.948,2.14);rockBase.castShadow=true;
 let shadow=mesh(panel,shadowMat);shadow.position.set(0,2.431,2.14);shadow.rotation.x=-pi/2;shadow.scale.set(5.5*seatScale,3.9*seatScale,1);
 for(let i=0;i<225;i++){
  let a=i*2.4,r=sqrt(rand());
  add(rough,i%8?slate:silver,1.31*seatScale*sin(a)*r,3.452,2.14+.87*seatScale*r*cos(a),.055,.035,.053,a,false)
 }
 // Retry the same photo-based mesh only. Never substitute a previous sculpture.
 loadCarving(()=>{if(window.fetch)setTimeout(()=>loadCarving(()=>{}),3600)});
 let contact=mesh(panel,shadowMat);contact.position.set(0,3.49,2.14);contact.rotation.x=-pi/2;contact.scale.set(3.67*jadeScale,1.95*jadeScale,1);
 let lacquer=mat(0x731521,{roughness:.44});
 box(lacquer,0,3.446,3.264,.61,.165,.03);label('請 勿 觸 摸',.55,.14,0,3.446,3.285);
 let key=new T.PointLight(0xfff1db,7.5,6.6);key.position.set(-1.48,5.56+jadeCenterY-4.364,4.65);scene.add(key);let bounce=new T.PointLight(0xffefd7,3.4,5.8);bounce.position.set(1.8,5.1,.6);scene.add(bounce)
}

function entryCanopy(){
 // Front entrance: photographed rectangular metal rain canopy; three stepped tiers of steel.
 const canopySteel=mat(0x88816c,{metalness:.48,roughness:.52}),canopyRoof=mat(0x737f85,{metalness:.46,roughness:.55}),capEnd=mat(0xb3ab92,{metalness:.38,roughness:.53});
 const canopyTop=landingY-.26,canopyFront=20.65,canopyBack=17.08,canopyHalf=9.12;
 box(canopyRoof,0,canopyTop,(canopyFront+canopyBack)/2,canopyHalf*2,.105,canopyFront-canopyBack,0,false);
 box(canopyRoof,0,canopyTop-.044,canopyFront,canopyHalf*2+.12,.22,.14,0,false);
 for(let k=-18;k<=18;k++)box(canopyRoof,k*.49,canopyTop+.058,(canopyFront+canopyBack)/2,.025,.025,canopyFront-canopyBack,0,false);
 // Each bent rib steps down toward its attachment. The flank bays are shorter.
 const tierY=[canopyTop-.19,canopyTop-.60,canopyTop-1.01],tierZ=[20.35,19.15,17.95,17.16];
 for(let i=-8;i<=8;i++){
  const x=i*1.03,n=abs(i)>7?1:abs(i)>5?2:3;
  box(canopySteel,x,canopyTop-.12,(canopyFront+canopyBack)/2,.105,.14,canopyFront-canopyBack,0,false);
  for(let j=0;j<n;j++){
   const front=tierZ[j],back=tierZ[j+1],h=tierY[j];
   box(canopySteel,x,h-.09,front,.105,.36,.11,0,false);
   box(canopySteel,x,h-.246,(front+back)/2,.105,.11,front-back+.084,0,false);
   box(capEnd,x,h-.25,front,.17,.15,.16,0,false);
  }
  if(n===3)box(canopySteel,x,tierY[2]-.05,canopyBack,.19,.54,.14,0,false);
 }
 for(let j=0;j<3;j++){
  const half=j===0?8.4:j===1?7.25:5.2;
  for(const z of [tierZ[j]-.065,(tierZ[j]+tierZ[j+1])/2,tierZ[j+1]+.04])
   box(canopySteel,0,tierY[j]-.246,z,half*2,.10,.10,0,false);
 }
 box(gray,0,canopyTop-1.2,17.17,10.74,.33,.45,0,false);

}
function sacredGrounds(){
 entryCanopy();
 outerRoad();pondWalks();stairway();wingShells();buildEast();
 if(window.Image){
  const board=mesh(panel,plain(0xffffff));board.name='二樓道務分佈圖實景';board.scale.set(3.6,2.03,1);
  board.position.set(20.25,heights[1]+1.72,cz-2.8);board.rotation.y=pi/2;board.visible=false;
  new T.TextureLoader().load('real-20261219/elevator2.webp',map=>{map.colorSpace=T.SRGBColorSpace;map.repeat.set(.42,.30);map.offset.set(.29,.39);board.material.map=map;board.material.needsUpdate=true;board.visible=true})
 }
 // Open, continuous decks with a view of the lake at the front and on both sides.
 let disk=new T.CylinderGeometry(1,1,1,120);
 add(disk,gray,0,1.19,cz,30,2.41,30);
 box(gray,0,1.17,-42,62,2.42,20.44);box(gray,0,1.17,-10,61,2.42,38);
 for(let l of [1,2]){
  let y=heights[l];
  if(l===1)floorSlab(false,floor,y);
  for(let [r,h,b,m,depth] of [[29.54,-.62,1.1,white,.16],[29.61,-1.19,.09,slate,.18],[29.62,-.05,.12,edge,.19],[29.54,-.18,.36,edge,.13]]){
   for(let k=0;k<120;k++){
    const a=(k+.5)*tau/120;
    if(l===2&&cos(a)>0&&abs(sin(a))<.145||abs(a-pi)<.37)continue;
    box(m,r*sin(a),y+h,cz+r*cos(a),2*r*Math.tan(pi/120)+.004,b,depth,a,false)
   }
  }
  for(let j=0;j<120;j++){
   let a=j*tau/120;let angle=Math.min(a,tau-a);if(l===1&&angle>1.73)continue;if(l===1&&(angle<.19)||l===2&&(angle<.144||angle>pi/2))continue;
   let pt=(u,h)=>V(29.31*sin(u),h,cz+29.31*cos(u));
   let p=pt(a,y+.5);cyl(iron,p.x,p.y,p.z,.026,1.04,0,false);
   for(let dy of [.48,1])beam(silver,pt(a,y+dy),pt(a+tau/120,y+dy),.026,false)
  }
  for(let i=0;i<36;i++){
   let a=(i+.5)*tau/36;
   if(l===2&&cos(a)>0&&abs(sin(a))<.18||abs(a-pi)<.44||l===1&&cos(a)<.3)continue;
   if(abs(a-pi/2)<.16)continue;
   box(gray,22.1*sin(a),y-.77,cz+22.1*cos(a),.36,.65,14.6,a,false);
   box(trim,26*sin(a),y-1.105,cz+26*cos(a),.16,.028,1.41,a,false)
  }
 }
 for(let j=0;j<18;j++)for(const r of postRings){
  const a=upperPostAngle((j+.5)*tau/18,r),x=r*sin(a),z=cz+r*cos(a);
  if(z<cz||abs(x)<5.5)continue;
  for(let l=0;l<2;l++){
   const lo=heights[l],hi=heights[l+1];
   if(wingAt(Math.atan2(x,cz-z),r,l,.6))continue;
   cyl(gray,x,(lo+hi)/2,z,.5,hi-lo);
   for(let k=1;lo+k*1.67<hi;k++)cyl(edge,x,lo+k*1.67,z,.505,.028,0,false)
  }
 }
 // The open upper flight has low rails along the two edges of the roof cutout.
 for(let side of [-1,1]){
  const X=side*(grand.half+.06),y=heights[2];
  const span=cz+sqrt(29.31**2-X*X)-grand.top,count=Math.ceil(span/1.03);
  for(let j=0;j<=count;j++)cyl(iron,X,y+.52,grand.top+j*span/count,.028,1.04,0,false);
  for(const h of [.53,1.04])beam(silver,V(X,y+h,grand.top),V(X,y+h,grand.top+span),.029,false)
 }
 for(let s of [-1,1]){
  box(timber,s*7.4,2.86,1.37,3.47,.23,.75);
  for(let j of [-1,1])box(slate,s*7.4+j*1.39,2.61,1.37,.26,.46,.68);
 }
 // Stone paving, ceiling coffers and architectural wayfinding.
 for(let j=-8;j<=8;j++){
  let x=j*1.63,d=sqrt(29.1**2-x*x)-19;box(gray,x,heights[1]-.91,d/2,.27,.73,d+.5,0,false);
  for(let z of [2.56,6.72,9.31])if(z<d)cyl(trim,x+.52,heights[1]-.52,z,.099,.038,0,false)
 }
 for(let i=-24;i<=24;i++){
  box(edge,i,2.405,5.4,.012,.006,10.74,0,false);
  if(i>=0&&i<11)box(edge,0,2.406,i,49,.006,.012,0,false)
 }
 for(let s of [-1,1]){
  for(let j=0;j<4;j++){
   if(s>0)continue;
   let x=s*(24.13+j*1.51),z=8.95;
   cyl(cream,x,2.78,z,.5,.76,0,false);cyl(gray,x,3.16,z,.55,.086,0,false);
   for(let k=0;k<14;k++){
    let a=k*2.4;add(rough,k%2?pine:leaf,x+.32*cos(a),3.32+.041*k,z+.32*sin(a),.33,.34,.36,a,false)
   }
  }
 }
 jadeStatue();
 const roofY=heights[2]+7.3;
 bake();collect('simpleDome',()=>{
 roof(0,roofY,cz,22.6,11.4);
 for(let j=0;j<4;j++)ring(22.4-j*.24,roofY-j*.49,.2,slate,.52);
 // Exterior eaves are open between the actual granite columns.
 ring(19.32,roofY-1.53,2.42,gray,.43);ring(26,roofY-2.07,.52,zinc,7.4);
 });
 for(let a of [pi,pi/2,-pi/2]){
  const x=25.8*sin(a),z=cz+25.8*cos(a),r=a===pi?3.02:3.58,y=heights[2]+3.71;
  const cap=lathe([[.01,y-.04],[r,y-.04],[r,y+.06],[r*.74,y+.45],[r*.29,y+.93],[.012,y+.99]],zinc,z,64);
  cap.position.x=x;
  for(let k=0;k<48;k++){
   const b=tau*k/48,at=(d,h)=>V(x+sin(b)*d,y+h,z+cos(b)*d);
   beam(slate,at(r,.07),at(r*.74,.465),.016,false);beam(slate,at(r*.74,.465),at(r*.29,.944),.016,false)
  }
  cyl(iron,x,y-.11,z,r*.8,.18,0,false);cyl(gilt,x,y+1.09,z,.38,.19,0,false);
  add(ball,gilt,x,y+1.41,z,.28,.28,.28)
 }
}
function* sceneSections(){
 collect('grounds',sacredGrounds);loadStairs();
 yield '穹頂與老母殿';
 collect('upper',upper);zones.upper.position.y=heights[2]-base;
 loadSanctuary();
 for(let [key,l,x,z,w,d,sy,s] of rooms){
  yield roomTitles[key];
  collect(key,()=>key==='conference'?auditorium():roomModel(key));let g=zones[key];
  g.spot=g.children.find(o=>o.isPointLight);if(g.spot)g.spot.powerAtSource=g.spot.intensity;if(key==='hall')g.position.set(x,heights[l],z);
  else if(key!=='conference'){
   const wing=wings[key];
   g.position.set(x,heights[l],z);g.rotation.y=-wing.a;
   g.scale.set(min(1.21,w/6*.9),1,min(1,d/7*.91))
  }
 }
 renderer.shadowMap.needsUpdate=true
}

function assemble(){for(const section of sceneSections()){}}
function loadSections(){
 const parts=sceneSections();let count=0;
 function part(){
  let step=parts.next();
  if(step.done){$('loading').textContent='正在繪製迎啟橋…';requestAnimationFrame(run);return}
  $('loading').textContent='正在建立'+step.value+'　'+(++count)+' / '+(rooms.length+2);
  if(navigator.scheduling?.isInputPending?.()||count<3)requestAnimationFrame(part);
  else setTimeout(part,0)
 }
 requestAnimationFrame(part)
}

// Radial construction shared by the annular rooms and auditorium.
// World +Z faces the plaza. A positive angle runs toward the visitor's right.
function radialBox(m,a,r,y,w,h,d){
 const [x,z]=rearPoint(a,r);box(m,x,y,z,w,h,d,-a,false)
}
function arcWall(m,a,b,r,y,h,d){
 const n=Math.ceil((b-a)*r/1.04),step=(b-a)/n;
 for(let j=0;j<n;j++)radialBox(m,a+(j+.5)*step,r,y,(2*r+d)*Math.tan(step/2)+.007,h,d)
}
function sectorFloor(m,a,b,lo,hi,top,thick=.14,name=''){
 const form=new T.Shape(),n=Math.ceil((b-a)*hi/.62);
 for(let j=0;j<=n;j++){
  const [x,z]=rearPoint(a+(b-a)*j/n,hi);
  if(j)form.lineTo(x,-z);else form.moveTo(x,-z)
 }
 for(let j=n;j>=0;j--){const [x,z]=rearPoint(a+(b-a)*j/n,lo);form.lineTo(x,-z)}
 form.closePath();
 const g=new T.ExtrudeGeometry(form,{depth:thick,bevelEnabled:false});
 g.rotateX(-pi/2);g.translate(0,top-thick,0);
 const {uv,position:p}=g.attributes;
 for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/12,p.getZ(i)/12);
 const obj=mesh(g,m);obj.name=name;return obj
}
function wingShells(){
 const f=finishes(),linen=mat(0xf1e7d5,{map:stone}),brass=mat(0xad8155,{metalness:.43});
 for(const w of Object.values(wings)){
  const {key,l,a,half,mid,inner,outer}=w,Y=heights[l],lo=a-half,hi=a+half;
  if(key==='culture'){
   // The exhibit remains open to the gallery, including both ends.
   arcWall(f.teak,lo,hi,27.6,Y+1.95,3.91,.18);
   arcWall(trim,lo,hi,27.47,Y+3.61,.053,.079);
   continue
  }
  sectorFloor(key==='heritage'?f.ground:f.oak,lo,hi,inner,outer,Y+.013,.15,key+' 地坪');
  sectorFloor(cream,lo,hi,inner,outer,Y+4.19,.19);
  arcWall(linen,lo,hi,outer,Y+2,4.1,.25);
  for(const angle of [lo,hi]){
   radialBox(linen,angle,mid,Y+2,.24,4.12,outer-inner);
   for(const y of [.14,3.82])radialBox(f.teak,angle,mid,Y+y,.29,.2,outer-inner)
  }
  const door=half*.63,gap=1.54/inner;
  for(const [u,v] of [[-half,-door-gap],[-door+gap,door-gap],[door+gap,half]]){
   if(v<=u)continue;
   arcWall(linen,a+u,a+v,inner,Y+1.55,3.1,.21);
   arcWall(f.teak,a+u,a+v,inner,Y+.135,.27,.27);
   arcWall(brass,a+u,a+v,inner-.122,Y+.3,.036,.035)
  }
  arcWall(f.teak,lo,hi,inner,Y+3.55,.93,.29);
  for(const side of [-1,1]){
   const angle=a+side*door;
   for(const j of [-1,1])radialBox(f.teak,angle+j*gap,inner,Y+1.55,.14,3.1,.39);
   radialBox(trim,angle,inner,Y+3.095,3.12,.045,.4);
   const [x,z]=rearPoint(angle,inner-.177);
   if(key==='museum'||key==='heritage')continue;
   const sign=label(roomTitles[key],2.46,.46,x,Y+3.58,z);
   sign.rotation.y=-angle
  }
  for(let j=0;j<=36;j++){
   const A=lo+(hi-lo)*j/36;
   radialBox(f.oak,A,outer-.137,Y+2,.067,4,.09);
   radialBox(f.teak,A,mid,Y+3.955,.053,.096,outer-inner-.28);
   if(j%4===2)radialBox(trim,A,mid,Y+3.89,.035,.035,outer-inner-.56)
  }
  arcWall(trim,lo,hi,outer-.24,Y+3.78,.041,.09);
  arcWall(walnut,lo,hi,outer-.12,Y+.14,.28,.12)
 }
}
function auditorium(){
 const t=theatre,f=finishes(),Y=heights[0],top=heights[2]-.81,H=top-Y;
 const red=mat(0x984635,{roughness:.77}),charcoal=mat(0x2b2528),carpet=mat(0x634644,{map:stone}),oak=f.oak;
 const arc=(m,r,y,h,d)=>arcWall(m,-t.edge,t.edge,r,Y+y,h,d);
 const point=(a,r,y)=>{const [x,z]=rearPoint(a,r);return V(x,y,z)};
 sectorFloor(carpet,-t.edge,t.edge,t.inner,t.outer,Y+.011,.38,'國際會議廳低層');
 sectorFloor(oak,-t.edge,t.edge,t.inner,t.outer,top+.2,.21);
 for(const r of [t.inner,t.outer])arc(oak,r,H*.5,H,.22);
 for(const side of [-1,1]){
  const a=side*t.edge;
  const wall=(l,h,from,to,m=oak)=>radialBox(m,a,(l+h)/2,Y+(from+to)/2,.22,to-from,h-l);
  wall(t.inner,21.93,0,H);wall(21.93,24.02,3.28,H);
  wall(24.02,32.59,0,H);wall(32.59,34.53,0,t.high);wall(32.59,34.53,t.high+3.11,H);wall(34.53,t.outer,0,H);
  for(const [r,h] of [[22.975,0],[33.56,t.high]]){
   for(const b of [-1,1])radialBox(walnut,a,r+b,Y+h+1.59,.34,3.18,.12);
   radialBox(trim,a,r,Y+h+3,.36,.063,1.94);
   const q=point(a,r,Y+h+3.55);
   const sign=label('國際會議廳',1.93,.38,q.x+side*.146*cos(a),q.y,q.z+side*.146*sin(a));
   sign.rotation.y=side*pi/2-a
  }
  const outside=side*t.ramp;
  // Side galleries slope 1:16 from the second floor down to the high cross aisle.
  for(let j=0;j<60;j++){
   const r=20+(j+.5)*.25,h=rampHeight(r),mid=(a+outside)/2;
   radialBox(f.marble,mid,r,h-.15,r*(t.ramp-t.edge)+.045,.302,.264);
   if(j%2===0)radialBox(iron,outside,r,h+.52,.047,1.04,.047);
   beam(silver,point(outside,r-.125,rampHeight(r-.125)+1.05),point(outside,r+.125,rampHeight(r+.125)+1.05),.03,false);
   if(j%4===0)radialBox(warm,outside-side*.005,r,h+.14,.078,.053,.2)
  }
  radialBox(iron,(a+outside)/2,35,rampHeight(35)+.5,2.95,1,.1);
  for(let j=0;j<8;j++){
   const r=24.29+1.12*j;
   radialBox(f.teak,a-side*.005,r,Y+H/2,.064,H,.05);
   radialBox(trim,a-side*.006,r,Y+H-.59,.046,1.09,.048)
  }
 }
 // Continuous apron with no centre stairs. Two symmetric approaches face the audience.
 sectorFloor(f.teak,-t.edge,t.edge,t.inner+.06,cs.front,Y+cs.rise,cs.rise,'國際會議廳舞台');
 sectorFloor(trim,-t.edge,t.edge,cs.front-.069,cs.front,Y+cs.rise+.004,.022);
 for(let side of [-1,1]){
  const a=side*cs.angle,lo=a-cs.half,hi=a+cs.half;
  for(let j=0;j<cs.steps;j++){
   const r=cs.front+j*cs.run/cs.steps,end=r+cs.run/cs.steps,h=cs.rise*(1-j/cs.steps);
   sectorFloor(oak,lo,hi,r,end,Y+h,h);
   sectorFloor(trim,lo,hi,end-.038,end,Y+h+.004,.013);
   for(let b of [lo+.004,hi-.004])radialBox(warm,b,end-.007,Y+h-.064,.078,.025,.021)
  }
 }
 for(let j=1;j<13;j++)sectorFloor(walnut,-t.edge,t.edge,t.inner+.31*j,t.inner+.31*j+.008,Y+cs.rise+.002,.005);
 for(let j=-13;j<=13;j++)if(sideOffset(j*.0095)>.06)radialBox(trim,j*.0095,cs.front+.009,Y+.295,.013,.52,.016);

 box(charcoal,0,Y+3.48,cz-18.64,7.69,4.14,.14,0,false);
 exhibit('conference',[0,44,500,306],0,Y+3.48,cz-18.718,7.4,3.88,pi);
 for(const side of [-1,1]){
  box(trim,side*3.96,Y+3.59,cz-18.81,.061,6.95,.08,0,false);
  box(f.teak,side*3.87,Y+1.13,cz-19.67,.95,1.06,.66,0,false);
  beam(iron,V(side*3.87,Y+1.63,cz-19.69),V(side*3.83,Y+2,cz-19.60),.023,false);
  for(let j=0;j<6;j++)box(inkLight,side*4.53,Y+5.82-.26*j,cz-19.08,.49,.24,.47,0,false)
 }
 // Leave both radial aisles and the side stage access clear.
 for(const [lo,hi,n] of [[-.244,-.132,2],[-.058,.058,2],[.132,.244,2]]){
  for(let k=0;k<n;k++){
   const a=lo+(k+.5)*(hi-lo)/n,w=24.02*(hi-lo)/n-.025;
   radialBox(oak,a,24.02,Y+.79,w,.075,.51);
   radialBox(f.teak,a,23.85,Y+.43,w,.61,.043);
   for(const side of [-1,1])radialBox(iron,a+side*.021,24.02,Y+.376,.042,.75,.49)
  }
 }
 // 329 seats in three blocks. Two stair aisles share the walking profile.
 let count=0;
 const rows=[21,21,22,23,24,25,25,26,27,28,28,29,30],step=(t.end-t.start)/t.rows;
 for(let j=0;j<t.rows;j++){
  const r0=t.start+j*step,r1=r0+step,r=r0+step*.5,y=Y+theatreRise(r1);
  const gutter=.82/r;
  for(const [a,b] of [[-t.edge,-t.aisle-gutter],[-t.aisle+gutter,t.aisle-gutter],[t.aisle+gutter,t.edge]]){
   arcWall(carpet,a,b,r,y-.175,.35,step+.018)
  }
  for(let s of [-1,1]){
   const a=s*t.aisle;
   radialBox(slate,a,r0+step*.25,y-.16-.10,1.69,.2,step*.5+.008);
   radialBox(slate,a,r0+step*.75,y-.10,1.69,.2,step*.5+.008);
   for(let b of [r0,r])radialBox(trim,a,b+.03,y-(b===r0?.148:0)+.01,1.56,.018,.026);
   for(let k of [-1,1])radialBox(warm,a+k*.79/r,r0,y-.09,.074,.036,.04)
  }
  const sideCount=Math.round(rows[j]*.33),midCount=rows[j]-2*sideCount;
  for(const [lo,hi,n] of [[-t.edge+.009,-t.aisle-.82/r,sideCount],[-t.aisle+.82/r,t.aisle-.82/r,midCount],[t.aisle+.82/r,t.edge-.009,sideCount]]){
   const w=(hi-lo)*r/n;
   for(let i=0;i<n;i++){
    const a=lo+(i+.5)*w/r;count++;
    radialBox(charcoal,a,r,y+.24,w*.71,.48,.41);
    radialBox(red,a,r,y+.465,w*.9,.136,.49);
    radialBox(red,a,r+.24,y+.74,w*.91,.72,.13);
    radialBox(charcoal,a,r+.316,y+.73,w*.84,.57,.022);
    radialBox(iron,a+w*.47/r,r,y+.62,.046,.08,.43);
    const q=point(a,r+.24,y+1.1);add(ball,red,q.x,q.y,q.z,w*.46,.062,.069,-a,false)
   }
  }
 }
 const deck=sectorFloor(carpet,-t.edge,t.edge,t.end,t.outer,Y+t.high,t.high,'國際會議廳後排');
 deck.userData.seats=count;
 for(let j=0;j<8;j++){
  const a=(j-3.5)*.059;
  radialBox(walnut,a,34.63,Y+t.high+1.59,2.07,3.18,.17);
  radialBox(glass,a,34.525,Y+t.high+1.63,1.82,1.09,.05);
  radialBox(trim,a,34.47,Y+t.high+1.04,1.85,.023,.12)
 }
 for(let j=-1;j<10;j++){
  const r=20.8+j*1.49;
  // Pale timber ceiling fins, paired pin lights and crossed side ribs, as in the design film.
  arc(charcoal,r,H-.09,.16,1.49);
  arc(oak,r,H-.23,.29,1.12);
  for(let i=-2;i<=2;i++)for(const side of [-1,1]){
   radialBox(trim,i*.09+side*.08/r,r,top-.38,.093,.02,.09)
  }
  if(r>24&&r<32.56)for(const side of [-1,1]){
   const a=side*(t.edge-.008);
   for(const slope of [-1,1]){
    const low=point(a,r+slope*.49,Y+theatreRise(r));
    const high=point(a,r-slope*.49,top-.19);
    const mid=V().lerpVectors(low,high,.5);
    const rot=new T.Quaternion().setFromEuler(new T.Euler(Math.atan2(-slope*.98,high.y-low.y),-a,0,'YXZ'));
    add(cube,oak,mid.x,mid.y,mid.z,.185,low.distanceTo(high),.26,rot,false)
   }
  }
 }
 const light=new T.PointLight(0xffebcd,218,26);
 light.position.set(0,top-1.42,cz-26.7);scene.add(light)
}

// Shared textures and batched close-up details keep the cost bounded with multiple visitors.
let suitWeave=tex(256,256,c=>{
 c.fillStyle='#f1efe9';c.fillRect(0,0,256,256);
 for(let j=0;j<256;j++){c.fillStyle=j%2?'#4838330c':'#ffffff36';c.fillRect(0,j,256,1);c.fillRect(j,0,1,256)}
 for(let k=0;k<4200;k++){c.fillStyle=k%2?'#2b283010':'#ffffff50';c.fillRect(rand()*256,rand()*256,1,3)}
});
let hairStrands=tex(256,256,c=>{
 c.fillStyle='#392b28';c.fillRect(0,0,256,256);
 for(let j=-50;j<296;j++){c.strokeStyle=pick(['#211c19','#191512','#3a2c27','#4d3a2f','#352921']);c.lineWidth=rr(.55,1.45);c.beginPath();c.moveTo(j,0);c.bezierCurveTo(j+rr(18,29),83,j+rr(-22,-9),163,j,256);c.stroke()}
});
const fineMat=mat(0xffffff,{vertexColors:true,roughness:.63}),stitchMat=mat(0xffffff,{vertexColors:true,roughness:.9});
function tailor(root,torso,man,woman,arms,knees,coat,pants,hair,docent){
 coat.map=suitWeave;pants.map=suitWeave;hair.map=hairStrands;hair.color.setHex(0xffffff);hair.roughness=.52;
 let trims=[];
 function group(parent){
 let positions=[],colors=[],normals=[];
 function part(g,col){let v=g.attributes.position,n=g.attributes.normal,c=new T.Color(col),ii=g.index?.array;for(let k=0;k<(ii?ii.length:v.count);k++){let j=ii?ii[k]:k;positions.push(v.getX(j),v.getY(j),v.getZ(j));normals.push(n.getX(j),n.getY(j),n.getZ(j));colors.push(c.r,c.g,c.b)}}
 function line(col,r,...pts){part(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),7,r,4,false),col)}
 function blob(col,x,y,z,w,h,d){part(new T.SphereGeometry(1,9,7).scale(w,h,d).translate(x,y,z),col)}
 function bakeTrim(){let g=new T.BufferGeometry();for(let [k,arr] of [['position',positions],['color',colors],['normal',normals]])g.setAttribute(k,new T.Float32BufferAttribute(arr,3));let o=mesh(g,fineMat,parent);trims.push(o);return o}
 return {line,blob,bakeTrim}
 }
 let head=group(torso);head.blob(0xd59474,0,.675,-.17,.018,.031,.015);
 head.line(0x9f574e,.004,[-.033,.636,-.158],[0,.631,-.163],[.033,.636,-.158]);
 for(let s of [-1,1]){
 head.line(0x442f24,.005,[.031*s,.746,-.17],[.057*s,.753,-.163],[.087*s,.743,-.145]);
 head.blob(0xfff5d9,.054*s,.72,-.171,.0035,.0035,.0035);head.blob(0xb97760,.151*s,.687,-.029,.013,.025,.018);
 head.line(0x2b1f1b,.011,[s*.122,.783,-.08],[s*.138,.742,-.059],[s*.141,.692,-.052]);
 let arm=group(arms[(s+1)/2]);
 for(let i=0;i<4;i++)arm.blob(0xe1a37e,.04*s,-.623,-.083+i*.022,.028,.045-.004*abs(1-i),.014);
 arm.blob(0xde9c77,.008*s,-.586,-.083,.018,.043,.019);
 if(!docent){arm.bakeTrim().userData.palm=true;arm=group(arms[(s+1)/2]);for(let i=0;i<3;i++)arm.blob(0xb69a73,s*.091,-.486+.023*i,.006,.008,.009,.009)}
 arm.bakeTrim();
 let shoe=group(knees[(s+1)/2]);
 for(let i=0;i<3;i++)shoe.line(0x645858,.004,[-.048,-.349,-.066-i*.025],[0,-.327-i*.006,-.07-i*.025],[.048,-.349,-.066-i*.025]);
 shoe.bakeTrim()
 }
 head.bakeTrim();
 if(docent)return trims;
 let jacket=group(man),blouse=group(woman),shortHair=group(man),longHair=group(woman);
 for(let s of [-1,1]){
 jacket.line(0xb9b4a1,.002,[s*.187,.445,.094],[s*.149,.385,.121],[s*.127,.286,.123],[s*.138,-.084,.116]);
 blouse.line(0xad8b62,.002,[s*.17,.411,.091],[s*.104,.318,.101],[s*.093,.159,.098],[s*.131,-.047,.134]);
 let p=s*.122;blouse.line(0xedc26e,.006,[s*.081,.157,.109],[s*.094,.11,.127],[p,.051,.134]);
 for(let i=0;i<7;i++){let x=s*(.078+i*.008);blouse.line(i%3?0x231c1b:0x45332a,.0032,[x,.643,.155-i*.006],[.92*x,.725,.173-i*.005],[.57*x,.804,.211-i*.002])}
 }
 jacket.line(0x928f85,.0019,[0,.467,.134],[0,.399,.155],[0,.264,.15],[0,-.087,.152]);
 jacket.line(0xfdf7e9,.009,[-.14,.473,.08],[0,.471,.141],[.14,.473,.08]);
 for(let s of [-1,1])shortHair.line(0x342723,.003,[s*.068,.664,.177],[s*.084,.752,.166],[s*.082,.834,.134]);
 jacket.bakeTrim();blouse.bakeTrim();shortHair.bakeTrim();longHair.bakeTrim();
 return trims
}

// One shared, wraparound cloth pattern. The two broad faces are centred at 1/4 and 3/4.
let vestMaterial,vestShape;
function docentVest(torso){
 if(!vestMaterial){
  const print=tex(2048,1024,c=>{
   c.fillStyle='#e8dbb9';c.fillRect(0,0,2048,1024);
   for(let i=0;i<2048;i++){
    c.fillStyle=i%4?'#fffefa15':'#72634b12';
    c.fillRect(i,0,1,1024);c.fillRect(0,i,2048,1)
   }
   function seam(col,w,...points){
    c.strokeStyle=col;c.lineWidth=w;c.beginPath();
    points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.stroke()
   }
   function patch(col,...points){
    c.beginPath();points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));
    c.closePath();c.fillStyle=col;c.fill()
   }
   seam('#b7a887',8,[0,997],[2048,997]);seam('#fff6d9',4,[0,989],[2048,989]);
   seam('#b9aa88',6,[1040,190],[2032,190]);seam('#f8eccc',4,[1040,180],[2032,180]);
   patch('#152c50',[303,0],[721,0],[512,411]);
   seam('#0d203d',24,[512,0],[512,307]);
   for(const y of [172,251]){c.beginPath();c.arc(512,y,8,0,tau);c.fillStyle='#eff7fd';c.fill()}
   for(const s of [-1,1]){
    const x=512+s*193;
    seam('#c1af89',11,[512+s*213,0],[512+s*9,424],[512+s*9,940],[512+s*42,1002]);
    seam('#fff6dc',5,[512+s*222,0],[512+s*17,424],[512+s*17,938],[512+s*53,1002]);
    c.fillStyle='#c8b896';c.fillRect(x-139,589,278,344);
    c.fillStyle='#ebdfc0';c.fillRect(x-134,593,268,333);
    patch('#c8b595',[x-135,573],[x+135,573],[x+135,665],[x,714],[x-135,665]);
    patch('#f4e8c8',[x-135,573],[x+135,573],[x+135,651],[x,695],[x-135,651]);
    seam('#b9a888',4,[x-131,643],[x,685],[x+131,643])
   }
   seam('#968267',7,[512,418],[512,954]);seam('#fff6da',10,[512,494],[512,551]);
   seam('#b4a788',10,[591,497],[838,497]);
   c.textAlign='center';c.fillStyle='#372424';
   const ink=(text,x,y,size)=>{c.font='bold '+size+'px "Kaiti TC","DFKai-SB","Noto Serif TC",serif';c.fillText(text,x,y)};
   ink('導',332,300,104);ink('覽',332,410,104);ink('Docent',332,455,37);
   c.beginPath();c.arc(690,293,69,0,tau);c.lineWidth=4;c.strokeStyle='#372424';c.stroke();
   c.beginPath();c.arc(680,266,21,0,tau);c.fill();
   seam('#372424',14,[610,355],[657,313],[681,332],[724,291],[763,350]);
   ink('安東彌勒山',690,413,39);ink('Andong Maitreya Hill',690,448,21);
   ink('安東道場',1536,376,109);ink('導覽解說員',1536,528,113);ink('Docent',1536,650,93)
  });
  vestMaterial=mat(0xffffff,{map:print,roughness:.93});
  const coords=[],uv=[],indices=[],rows=[[0,.526,.14,.109],[.09,.483,.232,.144],[.24,.405,.245,.173],[.51,.235,.218,.168],[.90,-.045,.235,.166],[1,-.112,.236,.165]];
  for(let [j,[v,y,w,d]] of rows.entries())for(let k=0;k<=80;k++){
   const a=tau*(k/80-.25),idx=j*81+k;
   coords.push(-w*sin(a),y,-d*cos(a));uv.push(k/80,1-v);
   if(j&&k)indices.push(idx-82,idx,idx-81,idx-82,idx-1,idx)
  }
  vestShape=new T.BufferGeometry();
  vestShape.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  vestShape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));vestShape.setIndex(indices);vestShape.computeVertexNormals()
 }
 const vest=mesh(vestShape,vestMaterial,torso);vest.name='安東道場 · 導覽解說員 Docent';
}

const gestures=['鞠躬','揮手','合十','鼓掌','比讚','歡呼'];
const motionTimes=[2.35,2.48,2.75,2.63,2.23,2.41];
// Two-bone wrist targets in shoulder space. Solve on the joint circle,
// preserving sleeve lengths for both character proportions.
function gestureRig(s,elbow,hand,fist,palm){
 const upper=elbow.position.clone(),lower=hand.position.clone(),a=upper.length(),b=lower.length();
 upper.normalize();lower.normalize();
 const aim=V(),joint=V(),pole=V(),q=new T.Quaternion(),fore=new T.Quaternion(),angles=new T.Euler();
 return function pose(arm,k,t,w){
  if(!w||!k||s===1&&(k===1||k===4)){
   arm.rotation.y=elbow.rotation.y=0;
   hand.quaternion.identity();palm.visible=true;if(fist)fist.visible=false;
   return
  }
  const beat=sin(t*10.5),open=1-Math.pow(.5-.5*cos((t-.44)*11.7),3);
  let x,y,z,rx,ry=0,rz=0,out=false;
  if(k===1){
   x=.302+.068*beat;y=.255+.03*cos(t*10.5);z=-.212;out=true;
   rx=2.92;ry=1.33;rz=.13+.49*sin(t*10.5-.5)
  }else if(k===2){
   x=-.18;y=-.102;z=-.318;rx=2.97
  }else if(k===3){
   x=-.178+.17*open;y=-.037+.024*open;z=-.382+.033*open;rx=2.18;rz=-s*.135*open
  }else if(k===4){
   x=.063;y=.028+.029*sin(t*6.6);z=-.463;rx=1.57
  }else{
   x=.29+.052*beat;y=.375-.06*beat;z=-.125;rx=2.92;ry=-s*1.17;rz=-s*(.58+.17*beat);out=true
  }
  aim.set(s*x,y,z);
  const d=clamp(aim.length(),abs(a-b)+.001,a+b-.001),u=(a*a-b*b+d*d)/(2*d);
  aim.normalize();
  pole.set(s*(out?1:.46),out?-.23:-1,out?.18:.035);
  pole.addScaledVector(aim,-pole.dot(aim)).normalize();
  joint.copy(aim).multiplyScalar(u).addScaledVector(pole,sqrt(max(0,a*a-u*u)));
  fore.setFromUnitVectors(lower,aim.multiplyScalar(d).sub(joint).normalize());
  q.setFromUnitVectors(upper,joint.normalize());
  arm.rotation.y=elbow.rotation.y=0;
  arm.quaternion.slerp(q,w);
  q.invert().multiply(fore);
  elbow.quaternion.slerp(q,w);
  angles.set(rx*w,ry*w,rz*w,'ZXY');
  hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert().multiply(q.setFromEuler(angles));
  const thumbs=k===4&&w>.47;
  if(fist)fist.visible=thumbs;
  palm.visible=!thumbs
 }
}
const outfits=['月白','松青','靛藍','赭紅'],colors=[0xf9f4dd,0x448879,0x3c5d83,0xac503e];
function traveler(color=0,docent=false){let root=new T.Group();scene.add(root);let coat=mat(docent?0x152c50:colors[color]),skin=mat(0xe3aa82),hair=mat(0x271e1c),pants=mat(0x293745),lapel=mat(0x293e58),silk=mat(0xfff9ec),collar=mat(0xdfad55);
function part(parent,g,m,x,y,z,w,h,d){let o=mesh(g,m,parent);o.position.set(x,y,z);o.scale.set(w,h,d);return o}
let limb=(p,g,m,x,y,z,w,h,d)=>part(p,g,m,x,y,z,w,h,d),ell=(...a)=>part(a[0],ball,...a.slice(1)),grp=(p,x,y,z)=>{let o=new T.Group();o.position.set(x,y,z);p.add(o);return o};
let torso=grp(root,0,.91,0),legs=[],arms=[],knees=[];
const man=grp(torso,0,0,0),woman=grp(torso,0,0,0),skirt=grp(root,0,.908,0),trousers=[],heels=[];
man.name='西裝';woman.name='收腰外套';skirt.name='長裙';
if(!docent){
limb(man,new T.CylinderGeometry(.21,.214,.55,20),coat,0,.172,0,1,1,.7);
ell(man,coat,0,.404,0,.266,.119,.155);
limb(woman,new T.CylinderGeometry(.2,.156,.30,20),coat,0,.315,0,1,1,.736);
limb(woman,new T.CylinderGeometry(.156,.238,.24,20),coat,0,.05,0,1,1,.729);
limb(woman,new T.CylinderGeometry(.164,.164,.034,20),lapel,0,.162,0,1,1,.748);
ell(woman,coat,0,.416,0,.229,.104,.148);
}else docentVest(torso);
let cloth=new T.CylinderGeometry(.181,.295,.656,64,5);
for(let j=0;j<cloth.attributes.position.count;j++){let a=cloth.attributes.position,x=a.getX(j),z=a.getZ(j),f=1+.037*cos(Math.atan2(x,z)*16)*(.5-a.getY(j));a.setX(j,x*f);a.setZ(j,z*f)}
cloth.computeVertexNormals();limb(skirt,cloth,pants,0,-.328,0,1,1,.855);
limb(skirt,new T.CylinderGeometry(.294,.296,.009,48),lapel,0,-.64,0,1,1,.866);
ell(torso,skin,0,.536,0,.083,.12,.08);ell(torso,docent?coat:silk,0,.495,0,.145,.054,.133);
if(!docent){ell(man,silk,0,.397,-.133,.095,.131,.026);
ell(man,lapel,0,.315,-.16,.031,.158,.016);ell(man,lapel,0,.465,-.162,.032,.031,.018);
ell(woman,collar,0,.454,-.151,.025,.028,.017);
for(let i=0;i<3;i++)ell(man,collar,0,.138-i*.073,-.151,.009,.009,.006);
}
ell(torso,skin,0,.71,-.025,.147,.185,.15);ell(torso,hair,0,.769,.007,.162,.179,.166);ell(torso,hair,0,.695,.076,.142,.133,.112);let bun=ell(torso,hair,0,.85,.158,.09,.092,.087);let ribbon=ell(torso,collar,0,.84,.119,.1,.068,.049);
for(let s of [-1,1]){
ell(torso,hair,s*.057,.716,-.162,.016,.021,.011);ell(torso,skin,s*.138,.688,-.019,.024,.04,.028);
let hip=grp(root,s*.098,.87,0),knee=grp(hip,0,-.39,0);legs.push(hip);knees.push(knee);trousers.push(ell(hip,pants,0,-.191,0,.109,.267,.115),limb(knee,new T.CylinderGeometry(.098,.074,.34,12),pants,0,-.144,0,1,1,1));heels.push(ell(knee,skin,0,-.284,0,.051,.109,.055));ell(knee,hair,0,-.399,-.046,.091,.074,.149);ell(knee,cream,0,-.438,-.051,.094,.038,.153);
let arm=grp(torso,s*.228,.402,0);arms.push(arm);
if(docent){
 ell(arm,coat,s*.021,-.077,0,.1,.17,.114);
 limb(arm,new T.CylinderGeometry(.097,.09,.14,20),coat,s*.025,-.169,0,1,1,1.14);
 limb(arm,round,lapel,s*.025,-.23,0,.092,.013,.104);
 ell(arm,skin,s*.028,-.278,0,.074,.145,.077);
 ell(arm,skin,s*.038,-.431,-.021,.063,.161,.067);
 ell(arm,skin,s*.04,-.57,-.043,.048,.09,.057);
 limb(torso,cube,coat,s*.063,.465,-.148,.087,.115,.032).rotation.z=s*.56
}else{
ell(arm,coat,s*.027,-.171,.006,.084,.253,.091);ell(arm,coat,s*.038,-.404,-.019,.067,.165,.071);ell(arm,skin,s*.04,-.57,-.043,.048,.09,.057);limb(arm,round,silk,s*.039,-.514,-.035,.059,.023,.062);
limb(man,cube,lapel,s*.091,.381,-.136,.069,.26,.025).rotation.z=-s*.47;
ell(man,silk,s*.061,.461,-.14,.039,.072,.021).rotation.z=s*.49;
limb(man,cube,lapel,s*.128,.062,-.112,.09,.023,.027).rotation.y=-s*.59;
ell(woman,silk,s*.065,.436,-.137,.073,.037,.022).rotation.z=s*.31;
}
ell(woman,hair,s*.12,.705,.065,.039,.144,.098);
ell(woman,lapel,s*.054,.79,.201,.067,.031,.024).rotation.z=s*.34;
if(!docent)ell(woman,collar,s*.059,.153,.124,.069,.022,.017).rotation.z=s*.27;
}
ell(woman,collar,0,.791,.225,.022,.022,.022);
limb(woman,cube,collar,.012,.869,.19,.25,.011,.011).rotation.z=.36;
ell(woman,collar,.13,.912,.19,.021,.021,.021);
ell(man,hair,-.038,.868,-.051,.143,.085,.134).rotation.z=-.22;
let contact=mesh(panel,shadowMat,root);contact.rotation.x=-pi/2;contact.position.y=.035;contact.scale.set(1.2,.96,1);
tailor(root,torso,man,woman,arms,knees,coat,pants,hair,docent);
// Enlarge all face, hair and trim around the collar while leaving the jacket in place.
for(let group of [torso,man,woman])for(let obj of group.children){
 if(!obj.isMesh)continue;
 if(obj.position.y>.57){
  obj.position.y=.545+1.49*(obj.position.y-.545);
  obj.position.x*=1.62;obj.position.z*=1.62;obj.scale.multiply(V(1.62,1.49,1.62))
 }else if(obj.material===fineMat){
  let v=obj.geometry.attributes.position;
  for(let i=0;i<v.count;i++)if(v.getY(i)>.57)v.setXYZ(i,1.62*v.getX(i),.545+1.49*(v.getY(i)-.545),1.62*v.getZ(i));
  obj.geometry.computeVertexNormals()
 }
}
// Move the head (including the fitted trim) and forearms about anatomical pivots.
// Leave the feet, long skirt and contact shadow anchored to the walking surface.
const necks=[],elbows=[],poses=[];
if(!docent){
 for(const parent of [torso,man,woman]){
  const neck=grp(parent,0,.54,0);necks.push(neck);
  for(const o of [...parent.children]){
   if(!o.isMesh)continue;
   const trim=o.material===fineMat;
   if(trim&&!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   if((trim?o.geometry.boundingBox.min.y:o.position.y)<=.57)continue;
   neck.add(o);o.position.y-=.54
  }
 }
 for(const [i,arm] of arms.entries()){
  const side=i?1:-1,elbow=grp(arm,side*.032,-.305,0);elbows.push(elbow);
  const hand=grp(elbow,side*.007,-.209,-.035),palm=grp(hand,0,0,0);
  for(const o of [...arm.children])if(o.isMesh&&(o.position.y<-.305||o.material===fineMat)){
   const fingers=o.userData.palm||o.material===skin;
   (fingers?palm:elbow).add(o);o.position.sub(elbow.position);if(fingers)o.position.sub(hand.position)
  }
  let fist=null;
  if(!i){
   fist=grp(hand,0,0,0);fist.visible=false;
   ell(fist,skin,0,-.058,0,.067,.078,.066);
   for(let j=0;j<4;j++)ell(fist,skin,-.02,-.107,-.046+.029*j,.048,.033,.022);
   ell(fist,skin,.017,-.062,-.093,.027,.033,.078).rotation.x=-.15;
   ell(fist,skin,.015,-.053,-.15,.026,.028,.033)
  }
  poses.push(gestureRig(side,elbow,hand,fist,palm))
 }

}
let walk=0,phase=0,kind=-1;
let action=0,poseTime=0,bowTime=-1,bowSerial=0,release=0,bend=0,gather=0,nod=0;
function bowEase(t){t=clamp(t,0,1);return t*t*(3-2*t)}
function updateBow(dt,moving){
 if(bowTime>=0&&moving){bowTime=-1;release=.23}
 if(bowTime>=0){
  bowTime+=dt;
  const t=poseTime=bowTime,end=motionTimes[action];
  gather=bowEase(t/.42)*bowEase((end-t)/.45);
  bend=action===0?bowEase((t-.23)/.70)*bowEase((2.09-t)/.77):action===2?.115*gather:0;
  nod=action===0?bowEase((t-.15)/.63)*bowEase((2.16-t)/.72):action===2?gather:action===4?gather*(.34-.58*cos(t*7)):0;
  if(t>=end)bowTime=-1

 }else if(release>0){
  const old=release;release=max(0,release-dt);
  const w=bowEase(release/.23)/bowEase(old/.23);
  gather*=w;bend*=w;nod*=w
 }
}
return {root,coat,arms,torso,necks,elbows,legs,
 get bowing(){return bowTime>=0||release>0},
 get bend(){return bend},
 bow(k=0){
  if(docent||this.bowing||!Number.isInteger(k)||k<0||k>=gestures.length)return false;
  action=k;poseTime=bowTime=0;bowSerial++;return true
 },
 bowPacket(){return action||bowTime<0?null:[bowSerial,Math.floor(bowTime*1000)]},
 motionPacket(){return !action||bowTime<0?null:[bowSerial,Math.floor(bowTime*1000),action]},
 resetGuest(){bowSerial=0;poseTime=action=release=bend=gather=nod=walk=phase=0;bowTime=-1},
 syncBow(state){
  if(!state){if(bowTime>=0){bowTime=-1;release=.23}return}
  const [seq,ms,k=0]=state;
  if(seq>bowSerial){action=k;bowSerial=seq;poseTime=bowTime=ms/1000;release=0}
  else if(seq===bowSerial&&bowTime>=0)bowTime=max(bowTime,ms/1000)
 },
 appearance(k){if(kind===k)return;kind=k;
bun.visible=ribbon.visible=woman.visible=k===1;skirt.visible=!docent&&k===1;man.visible=k===0;
for(let o of trousers)o.visible=docent||k===0;for(let o of heels)o.visible=!docent&&k===1;
torso.scale.x=k===1?.92:1.07;root.scale.set(k===1?.76:.8,k===1?.635:.665,.77)},update(x,z,angle,speed,dt,l=level){walk+=(min(1,speed*.45)-walk)*min(dt*10,1);if(speed>.15){
let hit=Math.floor((phase+pi*.5)/pi);
phase+=dt*(4.15+.82*speed)*min(1,speed/1.2);
if(root===me.root&&hit!==Math.floor((phase+pi*.5)/pi))footstep(z,speed,hit%2);
}else if(walk<.05)phase=0;
root.position.set(x,ground(z,x,l)+.016,z);root.rotation.y+=Math.atan2(sin(angle-root.rotation.y),cos(angle-root.rotation.y))*min(1,dt*14);const pointWalking=root===me.root&&auto&&targetStop===-3;
if(!docent)updateBow(dt,root===me.root&&speed>.1);
const strideWeight=walk*(1-gather);
torso.position.y=.91+abs(sin(phase))*(pointWalking?.023:.046)*strideWeight-.017*bend;
torso.position.z=.043*bend;
torso.rotation.x=-.705*bend;
torso.rotation.y=(pointWalking?.022:.08)*cos(phase)*strideWeight;
for(const neck of necks)neck.rotation.x=-.105*nod;
if(!docent){
 const wave=action===1?gather:0,cheer=action===5?gather:0;
 torso.rotation.z=.052*wave+.043*cheer*sin(10.5*poseTime);
 torso.rotation.y+=.09*wave+.07*(action===4?gather:0);
 torso.position.y+=cheer*(.013-.013*sin(10.5*poseTime));
 for(const neck of necks){
  neck.rotation.z=-.13*wave+.045*cheer;
  neck.rotation.x+=.15*cheer+(action===3?.045*gather*cos(11.7*(poseTime-.44)):0)
 }
}
for(let i=0;i<2;i++){
 const a=phase+i*pi,s=i?1:-1;
 legs[i].rotation.x=sin(a)*strideWeight*(kind?.335:.57);
 knees[i].rotation.x=-max(0,cos(a))*(kind?.41:.65)*strideWeight;
 arms[i].rotation.x=-sin(a)*strideWeight*.45+.07+(action?0:.205*gather);
 if(!docent){
  const bowWeight=action?0:gather;
  arms[i].rotation.z=-s*.052*bowWeight;
  elbows[i].rotation.z=-s*.967*bowWeight;
  elbows[i].rotation.x=(.31+s*.056)*bowWeight;
  poses[i](arms[i],action,poseTime,gather)


 }
}
skirt.rotation.x=sin(phase*2)*strideWeight*.041;skirt.scale.z=1+.22*strideWeight
}}}
let shadowMat=plain(0x14221b,{transparent:true,opacity:.48,depthWrite:false,map:tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)})});
const stops=[
['迎啟橋',99,'迎啟橋橫跨蓮花池，橋身蜿蜒，走到中央可以看見紅褐、深灰兩色拼成太極圖。面向母殿，厚德樓在橋的左側。','橋心鋪面是什麼圖案？',['太極','八卦'],0,'out','bridge'],
['落羽松景觀',57,'落羽松沿著兩岸生長，入冬後由金褐漸轉紅。回頭望向蜿蜒的橋面，可以看見水面和樹影在兩側交替出現。','落羽松的板根象徵什麼？',['追逐光影','紮穩道根'],1,'out','trees'],
['觀瀑階梯',46.55,'三瀧瀑布沿中央三級水景而下，青綠色的蛇紋石在水中排成龍身。登階後是大廣場。一樓兩側的懸臂梯在二樓中央會合，沿正面大樓梯直上三樓母殿。','觀瀑階梯中央的青綠石材是？',['蛇紋石','大理石'],0,'out','waterfall'],
['黃玉彌勒佛',7.4,'龍華廳前的黃玉彌勒佛坐在天然石座上。佛像身旁的五位孩童，分別象徵福、祿、壽、喜、財。','佛像身旁有幾位孩童？',['三位','五位'],1,'out','buddha'],
['龍華廳',10,'龍華廳是母殿一樓的圓形集會堂。從磨石子地板往上看，黑色桁架之間有直立式吸音障板，兩側是弧形看台。','天花板的障板有什麼作用？',['改善回音','收集雨水'],0,'hall','hall'],
['國際會議廳',10.6,'從二樓交會平台沿圓廳側邊走到後方，就能看見會議廳。階梯式扇形座席朝向講台，牆面以合抱之木為意象。會議廳設有同步口譯室，供國際交流使用。','這裡設有什麼設施？',['同步口譯室','書牆'],0,'conference','conference'],
['文化走廊',1.4,'一頁頁展板陳列安東道場的足跡與園區建設歷程。功德牆留下發心助建者的名字。','這裡展示了哪一段故事？',['落羽松的生長','園區建設歷程'],1,'culture','culture'],
['聖脈源流館',2,'循著三聖像與四位老前人的雕塑，回顧渡海來臺與開荒傳道的歷程。','展區中的老前人雕塑有幾尊？',['四尊','六尊'],0,'heritage','heritage'],
['安東文化館',2,'厚德書房的書桌、地球儀和藏書，留下厚德大帝的生活足跡。館內另有禪房展示及茶席休息區。','這裡是哪一間書房？',['厚德書房','親子書房'],0,'museum','museum'],
['外圍廊道',7.28,'抬頭看弧形格柵，穿過花崗石愿行柱之間，就是木格窗與白灰麻絨牆。母殿內、外圈各有 18 支愿行柱。','內外圈合計幾支愿行柱？',['18 支','36 支'],1,'upper','corridor'],
['老母殿',-8.6,'圓形禮拜空間的中央為法壇，白色蓮座上方是天心金蓮。六層穹頂環列 10,800 盞彌勒慈光。請保持肅靜。','彌勒慈光分布在幾層穹頂？',['六層','三層'],0,'upper','temple'],
['親子故事館',-5,'','故事館的家訓是哪三個字？',['孝悌慈','真善美'],0,'family','family'],
['講師休息室',-2.58,'','此處主要提供什麼服務？',['接待會談','大型演出'],0,'lounge','lounge'],
['清水模與愿行柱',6.8,'','內外兩圈各有幾支愿行柱？',['18 支','9 支'],0,'out','stairs'],
['禪苑與迎賢樓',11.26,'','禪苑規劃的活動是？',['禪修體驗','大型展演'],0,'out','zen'],
['懷恩堂',9.85,'','有參訪需求時應先聯繫誰？',['自行進館','園區辦公室'],1,'out','huaien']
];
let extra='',pos={x:bridgeX(99),z:99},yaw=0,pitch=-.115,face=0,fp=false,auto=false,held=new Set(),axis=[0,0],walkSpeed=0,routeState=-1,lastTip,visited=new Set(),name='旅人'+Math.floor(rr(100,999)),suit=2,styleId=0;
try{let d=JSON.parse(localStorage.getItem('andong-2'));if(d){name=d.name;suit=d.suit;styleId=d.styleId===1?1:0;visited=new Set(d.visited)}}catch{}
const guestName=name;
function save(){try{
 if(googleProfile)localStorage.setItem(googleProfile.key,name);
 localStorage.setItem('andong-2',JSON.stringify({name:googleProfile?guestName:name,suit,styleId,visited:[...visited]}))}catch{}}
let me=traveler(suit);me.appearance(styleId);
let quality='auto',lite=false,displayFPS=false,fpsSample=0,frameSum=0,frameCount=0,slow=0,tier=0;
try{quality=localStorage.getItem('andong-quality')==='eco'?'eco':'auto'}catch{}
lite=quality==='eco';
function tune(mode){
 quality=mode;lite=mode!=='auto';frameSum=frameCount=slow=tier=0;
 try{localStorage.setItem('andong-quality',mode==='eco'?'eco':'auto')}catch{}
 resize();updateEffects();
}
function updateEffects(){
 for(let o of zones.out.children)if(o.material===foliage)o.visible=!lite;
 spray.setDrawRange(0,lite?150:650);fallGeo.setDrawRange(0,lite?48:180)
}
function track(ms){
 if(ms<=0||ms>350||modal.open||document.hidden){frameSum=frameCount=slow=0;return}
 frameSum+=ms;frameCount++;if(frameSum<1000)return;
 fpsSample=Math.round(1000*frameCount/frameSum);frameSum=frameCount=0;
 if(displayFPS)$('meter').textContent=fpsSample+' FPS'+(lite?' · 省電':'');
 if(!lite){slow=fpsSample<24?slow+1:0;if(slow>=2){tune('adaptive');toast('已自動切換省電流暢模式')}}
 else{slow=fpsSample<22?slow+1:0;if(slow>=2&&tier<2){tier++;slow=0;resize();toast('畫面不夠順，再降低畫質')}}
}
function resize(){renderer.setPixelRatio(min(devicePixelRatio,(lite?(mobile?.81:1):mobile?1.1:1.65)*[1,.8,.65][tier]));renderer.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.fov=cam.aspect<.8?72:58;cam.updateProjectionMatrix()}
window.addEventListener('resize',resize);resize();updateEffects();
// One draw call per display. Clients reconstruct each bloom from an anchor and relative age.
const shows=[],fireLife=8000,fireWait=6000;
let myShow=null,nextShow=0,fireSeq=0;
function openSky(x,z,l){
 return l===0&&(z>18.5&&(abs(x)<19.75||z>34)||abs(x)>31||z< -53)||l===2&&z<cz&&Math.hypot(x,z-cz)>30
}
function safeShow(v){
 if(!Array.isArray(v)||v.length!==6||!v.every(Number.isFinite))return null;
 const [seq,ms,x,z,l,a]=v;
 return Number.isSafeInteger(seq)&&seq>0&&ms>=0&&ms<fireLife&&abs(x)<=40&&z>=-62&&z<=116&&abs(a)<=pi+.01&&lanternOutside(x,z,l)?v:null
}
function showPacket(){
 if(!myShow)return null;
 const ms=Math.floor(performance.now()-myShow.start);
 return ms<fireLife?[myShow.seq,ms,...myShow.place]:null
}
// Fireworks: many shells, ground fountains on 白陽廣場, sound, sky flash and dusk.
// Each show is one draw call, rebuilt on every client from anchor + age.
const onPlaza=(x,z,l)=>l===0&&abs(x)<19.75&&z>18.5&&z<44;
const fireThemes=[['#ff2f5e','#ffd23f'],['#1fd8ff','#e8fbff'],['#b35cff','#ff7ac8'],['#3dff8b','#f6ff6a'],['#ffb020','#fff0b0'],['#ff5a1f','#ffe066']];
// launch time, side, height, depth, radius, theme, shape (0 球 1 環 2 垂柳 3 爆裂 4 愛心 7 大玉)
const fireScore=[
 [0,-3.5,11,-3,4.4,0,0],[.25,4,12.5,-4,4.6,1,0],[.55,0,14,-6,5,4,2],
 [.85,0,17,-10,9.5,4,7],
 [1.25,-6,12,-5,3.8,2,1],[1.5,6,12,-5,3.8,3,1],[1.95,0,12.5,-4,4.6,0,4],
 [2.45,-3,17,-10,9,0,7],
 [2.8,-5.5,14.5,-7,4.8,3,3],[3.05,5.5,14.5,-7,4.8,2,3],[3.4,0,11.5,-3,5,5,3],
 [3.9,3,17.5,-10,10,1,7],
 [4.2,-7,12,-5,4.6,1,0],[4.3,7,12,-5,4.6,0,0]
];
const fireRise=.85;
function skyBloom(x,z,l,angle,start,own,score=fireScore){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const cheap=lite||mobile||reduced,n=tier?55:cheap?90:170,tail=reduced?1:cheap?4:7;
 const plaza=onPlaza(x,z,l);
 const ax=plaza?0:x,az=plaza?site.plaza:z,ay=ground(az,ax,l);
 const lift=plaza?(cos(angle)>.35?3:0):(z<33&&z>18.5&&cos(angle)>.35?5.3:0);
 const verts=[],origins=[],params=[],tints=[],events=[];
 function add(p,o,t0,trail,seed,kind,c){
  verts.push(p[0],p[1],p[2]);origins.push(o[0],o[1],o[2]);params.push(t0,trail,seed,kind);tints.push(c.r,c.g,c.b)
 }
 score.forEach(([t0,sx,sy,sz,radius,theme,shape],b)=>{
  const center=[sx,sy+lift,plaza?sz+3:sz-9],foot=[sx*.22,.3,plaza?0:-3];
  const a=new T.Color(fireThemes[theme][0]),c2=new T.Color(fireThemes[theme][1]);
  events.push({side:sx/12,t:t0+fireRise,color:a,foot:t0,big:radius>5.5,crackle:shape===3||shape===2});
  // Rising comet, then a white-hot flash at the burst.
  for(let j=0;j<(cheap?10:18);j++)add(foot,center,t0,j,b*1.7+j,1,new T.Color('#ffc96a'));
  add([0,0,0],center,t0+fireRise,radius,b,3,a);
  const count=shape===7?n*2:shape===1?Math.floor(n*.6):shape===2?Math.floor(n*.75):n;
  for(let i=0;i<count;i++){
   const p=2.399963*i+b,v=(i+.5)*2/count-1,r=sqrt(1-v*v),u=i*tau/count;
   let d;
   const huge=shape===7,pistil=huge&&i%3===0;
   if(shape===1)d=[cos(u),sin(u)*.55,sin(u)*.83];
   else if(shape===4){const k=i%3===0?.62:1;d=[k*sin(u)**3,k*(13*cos(u)-5*cos(2*u)-2*cos(3*u)-cos(4*u))/16,0]}
   else d=[r*cos(p),v,r*sin(p)];
   const s=radius*(huge?(pistil?.5:1):shape===1||shape===4?1:i%4===0?.55:1)*(1+.07*sin(i*6.74));
   const color=huge?(pistil?c2:a):i%3===0?c2:a,len=huge?tail+1:shape===2?tail+3:tail;
   for(let j=0;j<len;j++)add([d[0]*s,d[1]*s,d[2]*s],center,t0+fireRise,j/len,i*.46+b,huge?7:shape===2?4:shape===3?5:shape===4?6:0,color)
  }
 });
 // Gold and silver fountains ringing the campfire.
 const fountains=plaza&&(score===fireScore||score.fountain);
 if(fountains)for(let k=0;k<8;k++){
  const q=(k+.5)*tau/8,foot=[2.45*sin(q),.1,2.45*cos(q)],c=new T.Color(k%2?'#ffd257':'#bfeaff');
  for(let i=0;i<(cheap?36:80);i++){
   const a=i*2.4,r=.75*sqrt((i%23)/23);
   add([r*sin(a),5.2+2.3*((i*.618)%1),r*cos(a)],foot,(i*.0371)%1,0,i+k*.3,2,i%7===0?new T.Color('#ffffff'):c)
  }
 }
 const g=new T.BufferGeometry();
 for(let [k,arr,stride] of [['position',verts,3],['origin',origins,3],['spark',params,4],['tint',tints,3]])g.setAttribute(k,new T.Float32BufferAttribute(arr,stride));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{age:{value:0},density:{value:1},motion:{value:reduced?0:1},boost:{value:1}},
 vertexShader:`
 attribute vec4 spark;
 attribute vec3 tint,origin;
 uniform float age,density,motion,boost;
 varying vec4 ink;
 varying float soft;
 void main(){
  float t0=spark.x,trail=spark.y,seed=spark.z,kind=spark.w;
  vec3 point=origin;float alpha=0.,size=1.;soft=0.;
  if(kind<.5||kind>3.5){
   float t=age-t0-trail*.2;
   bool willow=kind>3.5&&kind<4.5,huge=kind>6.5;
   float life=(huge?3.1:willow?2.9:kind>5.5?2.2:1.85)+.2*sin(seed);
   float u=max(t,0.);
   point=origin+position*(1.-exp(-(huge?2.4:willow?2.1:3.3)*u));
   point.y-=(huge?.42:willow?.75:kind>5.5?.22:1.05)*u*u;
   alpha=step(0.,t)*(1.-smoothstep(life*.5,life,t))*(1.-trail*.85);
   if(kind>4.5&&kind<5.5&&t>.75)alpha*=mix(1.,step(.35,fract(sin(seed*37.+floor(age*22.))*43758.5))*1.9,motion);
   size=(huge?1.9:1.25)*(1.-.6*trail);
  }else if(kind<1.5){
   float a=(age-t0)/RISE_S-trail*.035;
   float e=clamp(a,0.,1.);
   point=mix(position,origin,vec3(e,e*(1.6-.6*e),e));
   point.x+=sin(a*31.+seed)*.05*motion;
   alpha=step(0.,a)*step(a,1.)*(1.-trail/19.);
   size=1.1-trail*.04;
  }else if(kind<2.5){
   float u=fract(age*.95+t0);
   float s=u*1.05;
   point=origin+vec3(position.x*s,position.y*s-4.9*s*s,position.z*s);
   alpha=(1.-u*u)*smoothstep(0.,.25,age)*(1.-smoothstep(5.6,6.6,age))*motion;
   size=.75;
  }else{
   float t=age-t0;
   alpha=step(0.,t)*exp(-t*7.)*.55*motion;
   size=trail*7.;soft=1.;
  }
  ink=vec4(tint,alpha);
  vec4 mv=modelViewMatrix*vec4(point,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(boost*density*size/max(.2,-mv.z),1.,soft>.5?420.:30.);
 }`,
 fragmentShader:`
 varying vec4 ink;
 varying float soft;
 void main(){
  float r=length(gl_PointCoord-.5)*2.;
  if(r>1.||ink.a<.01)discard;
  if(soft>.5){gl_FragColor=vec4(mix(ink.rgb,vec3(1.),.35),ink.a*(1.-r)*(1.-r));}
  else{
   vec3 col=mix(vec3(1.,.97,.85),ink.rgb,smoothstep(.08,.42,r));
   gl_FragColor=vec4(col,ink.a*(1.-smoothstep(.5,1.,r)));
  }
  #include <colorspace_fragment>
 }`});
 m.vertexShader=m.vertexShader.replace('RISE_S',fireRise.toFixed(2));
 const points=new T.Points(g,m);
 points.position.set(ax,ay,az);
 // Watched from afar (the entrance bridge), the plaza show goes up higher and wider.
 const zoom=plaza?1+.9*clamp((Math.hypot(pos.x-ax,pos.z-az)-45)/25,0,1):1;
 points.scale.setScalar(zoom);m.uniforms.boost.value=zoom;points.rotation.y=-angle;
 points.frustumCulled=false;points.renderOrder=19;
 scene.add(points);
 shows.push({points,start,own,reduced,nearRoof:lift>0,events,x:ax,z:az});
 fireSound(events,(performance.now()-start)*.001,ax,az,fountains)
}
// Aerial shells rendered sample by sample: a falling roar and a long low rumble. No pitched oscillators.
let fireBus=null,fireSamples=null;
// Real recordings (CC0, "25 CC0 bang / firework SFX" by rubberduck, slowed and
// given a soft tail). The synthesized set stands in until they have loaded.
const fireFiles={big:['fw-boom1'],boom:['fw-boom2','fw-boom3'],crackle:['fw-crackle1','fw-crackle2']},fireReal=new Set();
function fireFetch(ctx){
 if(typeof fetch!=='function'||!ctx.decodeAudioData)return;
 const own=fireSamples;
 for(const [kind,names] of Object.entries(fireFiles))Promise.all(names.map(n=>
  fetch(n+'.mp3').then(r=>{if(!r.ok)throw new Error(n);return r.arrayBuffer()}).then(d=>ctx.decodeAudioData(d))
 )).then(list=>{own[kind]=list;fireReal.add(kind)}).catch(()=>{})
}
function fireRender(rate){
 const R=()=>Math.random()*2-1;
 function buffer(sec,fill){
  const d=new Float32Array(Math.floor(sec*rate));fill(d);
  let peak=0;for(const v of d)peak=max(peak,abs(v));
  const fade=Math.floor(rate*.08);
  for(let i=0;i<d.length;i++)d[i]*=.95/(peak||1)*min(1,(d.length-i)/fade);
  return d
 }
 // A soft-edged burst of dark noise that rolls away into a smooth tail. Separate
 // echoes and hard clicks are left out: together they ring like struck metal.
 const boom=()=>buffer(4.5,d=>{
  let a=0,b=0,c=0,e=0,f=0,g=0,roll=0;
  for(let i=0;i<d.length;i++){
   const t=i/rate,n=R();
   const cut=170+1500*Math.exp(-t/.07),k=1-Math.exp(-tau*cut/rate);
   a+=k*(n-a);b+=k*(a-b);c+=k*(b-c);
   const j=1-Math.exp(-tau*75/rate);
   e+=j*(R()-e);f+=j*(e-f);g+=j*(f-g);
   roll+=(1-Math.exp(-tau*7/rate))*(R()-roll);
   const rise=1-Math.exp(-t/.006);
   const body=c*3.2*Math.exp(-t/.16)+g*26*Math.exp(-t/.5);
   const tail=(b*.5+g*9)*(1-Math.exp(-t/.25))*Math.exp(-t/1.3)*max(0,1+roll*14);
   d[i]=(body+tail*.35)*rise
  }
 });
 // Mortar thump, then the faint tearing hiss of the climbing shell.
 const lift=()=>buffer(1.1,d=>{
  let low=0,a=0,b=0;
  for(let i=0;i<d.length;i++){
   const t=i/rate,n=R();
   low+=(1-Math.exp(-tau*170/rate))*(n-low);
   a+=(1-Math.exp(-tau*5200/rate))*(n-a);b+=(1-Math.exp(-tau*1500/rate))*(n-b);
   d[i]=low*7*Math.exp(-t/.06)+(t<.012?n*.5*(1-t/.012):0)+(a-b)*.16*min(1,t/.08)*Math.exp(-t/.4)
  }
 });
 // Hundreds of tiny separate snaps.
 const crackle=()=>buffer(2.4,d=>{
  for(let k=0;k<420;k++){
   const at=Math.floor(Math.pow(Math.random(),1.5)*2.1*rate),len=Math.floor(rate*(.0008+.004*Math.random()));
   const loud=Math.pow(Math.random(),3)*(1-at/d.length);
   let last=0;
   for(let i=0;i<len&&at+i<d.length;i++){const n=R();d[at+i]+=(n-last)*loud*Math.exp(-5*i/len);last=n}
  }
 });
 // Ground fountains: a rough rushing hiss with sputters.
 const fountain=()=>buffer(6,d=>{
  let a=0,b=0,rough=0;
  for(let i=0;i<d.length;i++){
   const t=i/rate,n=R();
   a+=(1-Math.exp(-tau*6500/rate))*(n-a);b+=(1-Math.exp(-tau*900/rate))*(n-b);
   rough+=(1-Math.exp(-tau*28/rate))*(R()-rough);
   const pop=Math.random()<14/rate?R()*3:0;
   d[i]=((a-b)*(.55+rough*5)+pop)*min(1,t/.5)*min(1,(6-t)/1.2)
  }
 });
 return {boom:[boom(),boom(),boom()],lift:[lift(),lift()],crackle:[crackle(),crackle()],fountain:[fountain()]}
}
function fireLoad(ctx){
 if(!fireBus||fireBus.context!==ctx){
  // Distance is applied after the compressor, which would otherwise even it out again.
  fireBus=ctx.createDynamicsCompressor();fireFar=ctx.createGain();fireBus.connect(fireFar);fireFar.connect(parkOutput(ctx,'ambience'));
  fireSamples={};
  for(const [key,list] of Object.entries(fireRender(ctx.sampleRate)))fireSamples[key]=list.map(data=>{
   const b=ctx.createBuffer(1,data.length,ctx.sampleRate);b.getChannelData(0).set(data);return b
  })
  fireReal.clear();fireFetch(ctx)
 }
}
// Full volume within 20 m, then quieter the further away you stand.
let fireFar=null;
const fireLevel=d=>clamp(Math.pow(20/max(d,20),1.2),.08,1);
function fireHear(){
 if(!fireFar||!shows.length)return;
 const d=Math.min(...shows.map(s=>Math.hypot(pos.x-s.x,pos.z-s.z)));
 fireFar.gain.setTargetAtTime?.(fireLevel(d),audioCtx.currentTime,.2)
}
function fireSound(events,elapsed,x,z,plaza){
 const ctx=audioCtx;
 if(!sound||document.hidden||!ctx?.createBuffer||!ctx.createDynamicsCompressor||!ctx.createBiquadFilter||ctx.state!=='running')return;
 fireLoad(ctx);
 const dx=x-pos.x,dz=z-pos.z,r=Math.hypot(dx,dz),muffle=clamp(1-(r-20)/110,.35,1);
 const side=clamp((dx*cos(yaw)+dz*sin(yaw))/max(r,6),-1,1);
 const now=ctx.currentTime-elapsed;
 function play(kind,at,volume,rate,cut,pan){
  if(at<ctx.currentTime)return;
  const list=fireSamples[kind],s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
  s.buffer=list[Math.floor(Math.random()*list.length)];s.playbackRate.value=rate;
  f.type='lowpass';f.frequency.value=cut*muffle;g.gain.value=volume;
  s.connect(f);f.connect(g);
  if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=clamp(pan,-1,1);g.connect(p);p.connect(fireBus)}
  else g.connect(fireBus);
  s.start(at)
 }
 events.forEach(e=>{
  const vary=.88+Math.random()*.24,pan=side*.6+e.side;
  play('lift',now+e.foot,.45,vary,7000,pan*.5);
  // Sound arrives a moment after the flash.
  const at=now+e.t+min(.25,r/343);
  const real=fireReal.has('boom'),big=e.big&&fireReal.has('big');
  play(big?'big':'boom',at,e.big?.95:.65,real?vary:e.big?vary*.8:vary*1.08,e.big?9000:12000,pan);
  if(e.crackle)play('crackle',at+.6,fireReal.has('crackle')?.42:.6,vary,11000,pan)
 });
 if(plaza)play('fountain',ctx.currentTime+.02,.2,1,9000,side*.6)
}
// Dusk while shells are in the sky, plus a coloured flash on the ground.
// Runs after the park clock and weather, which reset these values every frame.
let fireDusk=0,fireDuskAt=0;
const fireNightSky=new T.Color(0x0d1736),fireFlash=new T.Color(),fireTint=new T.Color();
const fireAmbient=scene.children.find(o=>o.isAmbientLight);
const fireRidge=zones.out.children.slice(0,4).map(o=>o.material);
function fireLight(){
 const now=performance.now(),dt=clamp((now-fireDuskAt)*.001,0,.1);fireDuskAt=now;
 const outside=openSky(pos.x,pos.z,level);
 const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x));
 let target=0,flash=0;fireTint.setRGB(0,0,0);
 for(const show of shows){
  const el=(now-show.start)*.001,end=fireLife*.001,d=Math.hypot(pos.x-show.x,pos.z-show.z);
  if(el>=end||d>110)continue;
  target=max(target,(show.own?1:.85)*ease(el/.8)*ease((end-el)/1.6));
  if(show.reduced)continue;
  for(const e of show.events){
   const u=el-e.t;if(u<0||u>.9)continue;
   const k=Math.exp(-u*5.5)*(e.big?1:.65)*max(.25,1-d/100);
   flash+=k;fireTint.r+=e.color.r*k;fireTint.g+=e.color.g*k;fireTint.b+=e.color.b*k
  }
 }
 fireDusk=outside?fireDusk+(target-fireDusk)*(1-Math.exp(-dt*5)):0;
 const n=showNight.value=fireDusk<.004?0:fireDusk*(1-parkDay.value);
 if(!n)return;
 const m2=n*clamp(parkDay.value,0,1);
 lightLevel.value*=1-.55*m2;
 sun.intensity*=1-.75*m2;hemi.intensity*=1-.5*m2;
 hemi.color.lerp(fireNightSky,.45*n);hemi.groundColor.lerp(fireNightSky,.55*n);
 if(fireAmbient)fireAmbient.intensity*=1-.4*m2;
 scene.background.lerp(fireNightSky,.9*n);scene.fog.color.lerp(fireNightSky,.88*n);
 for(const m of fireRidge)m.color.multiplyScalar(1-.75*m2);
 if(flash>.01){
  fireFlash.setRGB(fireTint.r/flash,fireTint.g/flash,fireTint.b/flash);
  const k=min(1,flash);
  hemi.color.lerp(fireFlash,.7*k);hemi.groundColor.lerp(fireFlash,.45*k);hemi.intensity+=1.15*k;
  scene.fog.color.lerp(fireFlash,.1*k)
 }
}
// A large button on the plaza, so the fireworks are easy to find.
const fireButton=document.createElement('button');
fireButton.id='plazaFire';fireButton.type='button';fireButton.hidden=true;
fireButton.onclick=()=>playShow();
document.getElementById('hud')?.append?.(fireButton);
let fireSpot=0;
function fireStep(){
 fireLight();fireHear();
 const show=entered&&onPlaza(pos.x,pos.z,level)&&visitorUnderSky()&&!ride&&!modal.open&&!audioPanel.open&&chatBox.hidden;
 if(fireButton.hidden!==!show)fireButton.hidden=!show;
 if(!show)return;
 // Sit just under the visit journal, whatever size the layout gives it.
 if(fireSpot++%30===0){
  if(sound&&!fireBus&&audioCtx?.state==='running'&&audioCtx.createDynamicsCompressor&&onPlaza(pos.x,pos.z,level))fireLoad(audioCtx);
  // #hud is inset from the screen edges, so measure from the button's own parent.
  const r=$('task').getBoundingClientRect?.(),o=fireButton.offsetParent?.getBoundingClientRect?.(),seen=r?.height>0;
  fireButton.style.left=(seen?r.left-(o?.left||0):12)+'px';let top=seen?r.bottom-(o?.top||0)+10:96;
  const wall=$('treeCards'),w=wall&&!wall.hidden?wall.getBoundingClientRect?.():null;
  if(w?.height>0)top=max(top,w.bottom-(o?.top||0)+10);
  fireButton.style.top=top+'px'
 }
 const left=Math.ceil((nextShow-performance.now())/1000),text=left>0?'🎆 '+left+' 秒':'🎆 放煙火';
 if(fireButton.textContent!==text)fireButton.textContent=text;
 fireButton.disabled=left>0
}
function watchShow(p,data){
 const v=safeShow(data);if(!v||v[0]<=(p.lastShow||0))return;
 const [seq,ms,x,z,l,a]=v,now=performance.now();
 p.lastShow=seq;
 if(now<(p.showAfter||0)||shows.length>=(mobile||lite?2:4)||Math.hypot(pos.x-x,pos.z-z)>38||!openSky(pos.x,pos.z,level))return;
 if(Math.hypot(p.tx-x,p.tz-z)>ms*.006+2)return;
 p.showAfter=now+fireWait-ms-200;
 skyBloom(x,z,l,a,now-ms,false)
}
function playShow(){
 const now=performance.now();
 if(!visitorUnderSky()){toast('請到迎啟橋、戶外廣場或無憂園外側欣賞煙火');return}
 if(now<nextShow){toast('再等 '+Math.ceil((nextShow-now)/1000)+' 秒就能放煙火');return}
 if(auto)stopAuto();
 if(onPlaza(pos.x,pos.z,level)&&Math.hypot(pos.x,pos.z-site.plaza)>2.5)yaw=face=Math.atan2(-pos.x,pos.z-site.plaza);
 const angle=Math.atan2(sin(yaw),cos(yaw));
 if(sound){try{prepareSound();audioCtx?.resume().catch(()=>{})}catch{}}
 nextShow=now+fireWait;myShow={seq:++fireSeq,start:now,place:[pos.x,pos.z,level,angle]};
 skyBloom(pos.x,pos.z,level,angle,now,true);session?.send?.();broadcast()
}
function tickShows(){
 const now=performance.now();
 for(let i=shows.length-1;i>=0;i--){
  const {points,start}=shows[i],elapsed=now-start;
  if(elapsed>=fireLife){
   scene.remove(points);points.geometry.dispose();points.material.dispose();shows.splice(i,1);continue
  }
  points.visible=openSky(pos.x,pos.z,level);
  points.material.uniforms.age.value=elapsed*.001;
  points.material.uniforms.density.value=clamp(view.height*.21,95,290)
 }
}
function showTilt(){
 if(!myShow||!shows.length||!openSky(pos.x,pos.z,level))return 0;
 const t=(performance.now()-myShow.start)*.001;
 if(t>=8)return 0;
 const active=shows.find(o=>o.own&&!o.reduced);
 if(!active)return 0;
 const ease=x=>(x=clamp(x,0,1),x*x*(3-2*x));
 return clamp((active.nearRoof?.61:.4)-pitch,0,.86)*ease(t/.95)*ease((7.6-t)/1.5)
}
function runMotion(kind=0){
 if(!entered||modal.open||!chatBox.hidden)return;
 displayTools(false);
 if(kind===6){playShow();return}
 if(me.bowing){toast('等這個動作結束再試一次');return}
 if(['KeyW','KeyA','KeyS','KeyD'].some(k=>held.has(k))||Math.hypot(...axis)>.02){
  toast('停下腳步後即可做動作');return
 }
 if(auto)stopAuto();
 face=yaw;
 if(me.bow(kind)){
  $('bow').classList.add('bowing');$('motionText').textContent=gestures[kind];
  if(fp||lookout||!avatarVisible)toast('正在'+gestures[kind]);
  session?.send?.();broadcast()
 }
}
function bowOnce(){runMotion(0)}
function motionMenu(){
 if(!entered||modal.open||!chatBox.hidden)return;
 show('動作','<div id="motionGrid"></div><p id="motionHint"></p>','雲遊山境　／　互動');
 const grid=$('motionGrid'),signs=['🙇','👋','🙏','👏','👍','🙌','🎆'];
 [...gestures,'放煙火'].forEach((label,i)=>{
  const b=document.createElement('button'),key=i?String(i):'B';
  b.type='button';b.setAttribute('aria-keyshortcuts',key);
  b.innerHTML='<span aria-hidden="true">'+signs[i]+'</span><strong>'+label+'</strong><kbd>'+key+'</kbd>';
  grid.append(b);
  if(i===6){
   const outside=visitorUnderSky(),hint=$('motionHint');
   const refresh=()=>{
    if(!grid.isConnected||!modal.open)return;
    const left=Math.ceil((nextShow-performance.now())/1000);
    b.disabled=!outside||left>0;
    hint.textContent=!outside?'放煙火請到迎啟橋、戶外廣場或無憂園外側。':left>0?'再等 '+left+' 秒就能放煙火。':'煙火在前方綻放，附近的旅人也能看見。';
    if(outside&&left>0)setTimeout(refresh,500)
   };
   refresh()
  }
  b.onclick=()=>{hide();runMotion(i)}
 })
}

function changeView(){if(jadeLens.index>=0)return leaveLens();displayTools(false);fp=!(fp||lookout);lookout=false;toast(fp?'第一人稱視角':'第三人稱視角');$('camera').firstElementChild.classList.toggle('on',fp)}
let drag=null;const view=$('view');
const looking=()=>document.pointerLockElement===view;
function releaseLook(){
 if(looking())document.exitPointerLock?.()
}
function lockLook(e){
 if(!entered||e.pointerType!=='mouse'||(e.button!==0&&e.button!==2)||modal.open||!chatBox.hidden||looking()||!view.requestPointerLock)return;
 if(!guideCard.hidden&&!guidePage.hidden)$('foldGuide').onclick();
 drag=null;
 try{view.requestPointerLock()?.catch(()=>{})}catch{lookDenied()}
}
function lookDenied(){if(!looking()&&entered)toast('可按住滑鼠拖曳轉動視角')}
function moveLook(e){
 if(!looking()||!entered||modal.open||!chatBox.hidden)return;
 let dx=e.movementX||0,dy=e.movementY||0;
 if(!dx&&!dy)return;
 if(auto)stopAuto();
 yaw+=dx*.00245;pitch=clamp(pitch-dy*.00245,-1.11,1.46)
}
document.addEventListener?.('mousemove',moveLook);
document.addEventListener?.('pointerlockchange',()=>{
 drag=null;
 if(looking()){
  if(modal.open||!chatBox.hidden||document.hidden){releaseLook();return}
  toast('滑鼠轉視角 · WASD 移動 · Esc 放開游標')
 }
});
document.addEventListener?.('pointerlockerror',lookDenied);
view.oncontextmenu=e=>e.preventDefault();
view.onpointerdown=e=>{
 if(jadeLens.index>=0){
  if(e.button===0&&!jadeLens.drag){jadeLens.drag=[e.clientX,e.pointerId];view.setPointerCapture(e.pointerId)}
  return
 }
 if(e.button===2)return lockLook(e);if(looking()||e.button>0)return;drag=[e.clientX,e.clientY,e.pointerId];view.setPointerCapture(e.pointerId)};
view.onpointermove=e=>{
 if(jadeLens.index>=0){
  const d=jadeLens.drag;
  if(d&&d[1]===e.pointerId){
   jadeLens.aim=clamp(jadeLens.aim-(e.clientX-d[0])*1.44/innerWidth,-.46,.46);
   d[0]=e.clientX
  }
  return
 }
 if(looking()||!drag||drag[2]!==e.pointerId)return;if(docentTap&&Math.hypot(e.clientX-docentTap[0],e.clientY-docentTap[1])<=7)return;const direction=e.pointerType==='touch' ? .0055 : -.004;
yaw+=(e.clientX-drag[0])*direction;pitch=clamp(pitch-(e.clientY-drag[1])*direction,-1.11,1.46);drag=[e.clientX,e.clientY,e.pointerId];if(auto)stopAuto()};
view.onlostpointercapture=e=>{
 if(jadeLens.drag?.[1]===e.pointerId)jadeLens.drag=null;
 if(drag?.[2]===e.pointerId)drag=null
};
view.onwheel=e=>{if(jadeLens.index>=0)return;pitch=clamp(pitch-e.deltaY*.0011,-1.11,1.46)};
const stick=$('stick');function stickMove(e){let r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,k=max(r.width*.33,Math.hypot(x,y));axis=[x/k,y/k];$('nub').style.transform='translate('+axis[0]*30+'px,'+axis[1]*30+'px)'}
stick.onpointerdown=e=>{stopAuto();stick.setPointerCapture(e.pointerId);stickMove(e)};stick.onpointermove=e=>{if(stick.hasPointerCapture(e.pointerId))stickMove(e)};stick.onlostpointercapture=()=>{axis=[0,0];$('nub').style.transform=''};
onkeydown=e=>{if(audioPanel.open||e.isComposing||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName)||!entered||$('panel').open||e.metaKey||e.ctrlKey||e.altKey)return;if(jadeLens.index>=0){
 if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault?.();if(!e.repeat)selectLens(jadeLens.index+(e.code==='ArrowLeft'?-1:1));return}
 if(e.code==='Escape'){if(!sourcePanel.hidden)showSource(false);else leaveLens();return}
 if(e.code==='KeyL')return
}if(/^Digit[1-6]$/.test(e.code)){if(!e.repeat)runMotion(Number(e.code.at(-1)));return}if(e.code==='KeyQ'&&!e.repeat&&!$('feedDeer').hidden&&chatBox.hidden){e.preventDefault();$('feedDeer').click();return}if(e.code==='KeyX'&&!e.repeat&&!$('santaMenu').hidden&&chatBox.hidden){e.preventDefault();stepGuests.hello();return}if(e.code==='KeyF'&&!e.repeat&&!$('treeCards').hidden&&chatBox.hidden){e.preventDefault();$('treeCards').click();return}if(e.code==='KeyT'){if(!e.repeat)drawWords();return}if(e.code==='KeyB'){if(!e.repeat)bowOnce();return}if(e.code==='KeyL'&&!e.repeat){if(looking())releaseLook();else lockLook({pointerType:'mouse',button:0});return}if(e.code==='Escape'&&looking()){releaseLook();return}if(e.code==='Escape'&&!guideCard.hidden){closeGuide();return}if(/^(Key[WASD]|Arrow)/.test(e.code))stopAuto();held.add(e.code);if(e.repeat)return;let id={KeyP:'wish',KeyM:'mapBtn',KeyE:'guide',KeyV:'camera',KeyH:'help',KeyR:'home',KeyG:'auto',KeyC:'people'}[e.code];if(id)$(id).click()};
onkeyup=e=>held.delete(e.code);onblur=()=>{releaseLook();held.clear();axis=[0,0];look=[0,0]};

const aim=$('aim');
try{aim.hidden=localStorage.getItem('andong-aim')!=='on'}catch{aim.hidden=true}
function aimSetting(parent){
 const b=button('',()=>{
  aim.hidden=!aim.hidden;look=[0,0];$('eyeNub').style.transform='';
  try{localStorage.setItem('andong-aim',aim.hidden?'off':'on')}catch{}
  paint()
 },'item',parent);
 function paint(){b.innerHTML='右側視角搖桿<em>'+(aim.hidden?'已隱藏':'已顯示')+'</em>';b.setAttribute('aria-pressed',String(!aim.hidden))}
 paint()
}
function turnStick(e){
 let r=aim.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2,rad=r.width*.336,d=Math.hypot(x,y);
 look=d<4?[0,0]:[x/max(rad,d),y/max(rad,d)];
 $('eyeNub').style.transform='translate('+look[0]*rad+'px,'+look[1]*rad+'px)'
}
aim.onpointerdown=e=>{stopAuto();aim.setPointerCapture(e.pointerId);turnStick(e)};
aim.onpointermove=e=>{if(aim.hasPointerCapture(e.pointerId))turnStick(e)};
aim.onpointercancel=aim.onlostpointercapture=()=>{look=[0,0];$('eyeNub').style.transform=''};

// A continuous route uses the same floor and collision rules for manual and guided walking.
let roadPitch=-.095,roadHeading=0,level=0,look=[0,0],route=[],targetStop=-1,touring=false,rest=0,stalled=0;
const destinations=[
 [bridgeX(99),99,0,0],[bridgeX(57),57,0,-.41],[0,46.55,0,0],[-1.25,5.5,0,.107],
 [0,-11,0,0],[0,cz-33.74,1,pi],wingDestination('culture',.45),wingDestination('heritage',1.6),wingDestination('museum',1.6),
 [0,3.32,2,0],[0,-8.55,2,0],wingDestination('family',1.5),wingDestination('lounge',1.65),[-10,6.8,0,-.6],
 [21.8,11.26,0,pi],[26.5,9.85,0,0,.08]];
const guidePosts=destinations.map(([x,z,l],i)=>{
 let [dx,dz]=[[.80,-2.3],[-1,-2.1],[1.83,-1.3],[2.73,-1.35],[-1.6,-1.9],[1.45,-.13],[1.4,-1],[-1.5,-1],[1.75,-1.38],[3.38,-1.44],[.53,-1.15],[1.3,-1.7],[-1.4,-1.6],[1.45,-1.28],[-1.69,.62],[1.75,-1.88]][i];
 if([6,7,8,11,12].includes(i)){
  const a=destinations[i][3];[dx,dz]=[dx*cos(a)-dz*sin(a),dx*sin(a)+dz*cos(a)]
 }
 if(i<2)x=bridgeX(z+dz);
 return {x:x+dx,z:z+dz,l,style:(i+1)%2}
});

// Each stationary guide occupies a vertical cylinder on its own floor.
// Reserve a little extra clearance for the path planner's half-metre grid.
const postCells=new Uint8Array(3*96*192);
const postCell=(x,z,l)=>(l*192+Math.floor(z)+63)*96+Math.floor(x)+48;
for(let [i,p] of guidePosts.entries()){
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)postCells[postCell(p.x+dx,p.z+dz,p.l)]=i+1
}
function touchesGuide(x,z,l,buffer=0){
 const n=postCells[postCell(x,z,l)];
 if(!n)return false;
 const p=guidePosts[n-1];
 return (x-p.x)**2+(z-p.z)**2<(.63+buffer)**2
}
function huaienWall(x,z){
 return x>22.68&&x<30.34&&z>.65&&z<7.21||x>20.62&&x<30.12&&z>12.5&&z<13.14
}
function frontWall(x,z){
 if(z<3.5+stairOffset||z>14.7+stairOffset||abs(x)<5.08)return false;
 const r=flightRadius(x,z);
 return r>32.44&&r<33.59&&stairAngle(x,z)<.553
}
const journey=[0,1,2,3,4,11,14,12,13,6,5,7,8,9,10];
const stairAngle=(x,z)=>Math.atan2(abs(x),z-flightZ);
function atStair(x,z){
 let r=flightRadius(x,z);
 if(r<=28.89||r>=32.86)return false;
 let a=stairAngle(x,z);return a<.81
}
function onGrand(x,z){return abs(x)<=grand.half&&z>grand.top&&z<=grand.foot}
function rising(x,z,l){return l===1&&(atStair(x,z)||onGrand(x,z))}
function roomAt(x,z,l){
 const r=Math.hypot(x,z-cz),a=Math.atan2(x,cz-z);
 if(l===2)return 'upper';
 if(!l&&r<hallR)return 'hall';
 if(inTheatre(a,r))return 'conference';
 return wingAt(a,r,l)?.key||(l===1?'gallery':'out')
}
// 18 + 19 cantilevered treads and a four-tread rest.
function flightProgress(t){return clamp((t-clamp(t-18,0,4))/37,0,1)}
function ground(z,x=pos.x,l=level){
 if(l>=0&&l<2&&onEast(x,z)){const a=eastA(x,z);if(abs(a)>landingArc)return flightY(a,l)+.025}
 if(l===3)return 2.42;
 if(l===2)return heights[2]+.025;
 if(l===1&&onGrand(x,z))return landingY+.025+grandProfile(z);
 if(l===1&&atStair(x,z))return landingY+.025-(landingY-heights[0])*flightProgress((stairAngle(x,z)-.165)*41/.435);
 if(!l&&z<=hallZ-hs.front&&z>=hallZ-hs.back&&abs(x)<=hs.half+hs.run)return heights[0]+.025+hallHeight(x,hallZ-z);
 if(z<cz-16){
  const a=Math.atan2(x,cz-z),r=Math.hypot(x,z-cz);
  if(inTheatre(a,r))return heights[0]+.025+theatreRise(r)+conferenceHeight(a,r);
  if(l===1&&onRamp(a,r))return rampHeight(r)+.025
 }
 if(l===1){
  const link=abs(x)<5.42&&z>7.21?clamp((z-7.21)/2.10,0,1):0;
  return heights[1]+.025+.8*link
 }
 if(abs(x)>30&&z>=30)return clamp((40-z)*.24,0,2.4)+.033;
 return z>=site.foot?.037:z>=site.crest?(site.foot-z)*.3+.078:2.42
}
function floorAfter(x,z,l,ox,oz){
 if(abs(x-eastX)<wellR&&abs(z-cz)<wellR)return eastLevel(x,z,l,ox,oz);
 if(l<2&&z<cz-16&&abs(x)<9.8){
  const r=Math.hypot(x,z-cz);
  if(inTheatre(Math.atan2(x,cz-z),r))return +(r>=theatre.split)
 }
 // The curved flights connect only ground and mezzanine. The straight
 // flight changes floor at its top nosing, in both travel directions.
 if(abs(x)<grand.half-.36&&abs(ox)<grand.half-.36){
  if(l===1&&oz>grand.top&&z<=grand.top)return 2;
  if(l===2&&oz<=grand.top&&z>grand.top)return 1
 }
 if(!l&&!atStair(ox,oz)&&atStair(x,z)&&stairAngle(x,z)>.612)return 1;
 if(l===1&&atStair(ox,oz)&&!atStair(x,z)&&stairAngle(ox,oz)>.612)return 0;
 return l
}
function woodlandZ(x){const t=clamp(abs(x)/32,0,1);return -59.76+4.72*t*t+.45*sin(x*.16)*sin(t*pi)}
function rampHeight(r){return heights[1]-.625*clamp((r-20)/10,0,1)}
function wingClear(w,a,r,x,z){
 const da=abs(a-w.a),side=(w.half-da)*r;
 const u=(x*cos(w.a)+(z-cz)*sin(w.a))/min(1.21,w.mid*w.half/6*.9);
 const v=((cz-z)*-cos(w.a)-x*sin(w.a)+w.mid)/min(1,(w.outer-w.inner)/14*.91);
 if(w.key==='culture')return !(abs(u)<5.75&&abs(v+3.35)<.99);
 if(side<.43||r>w.outer-.44)return false;
 // Doors follow the inner arc. Leave the approach clear on both sides.
 if(r<w.inner+.45)return abs(da-w.half*.63)*w.inner<1.15;
 const U=abs(u);
 if(w.key==='family')return U>5.2||v>2.5-sqrt(5.5**2-min(4.65,U+.31)**2)+.76;
 if(w.key==='museum')return !(u< -2.24&&u> -3.98&&v<-.72&&v> -3.95)&&(U>2.91||v> -1.32)&&v> -5.37;
 if(w.key==='lounge')return v> -1.34||U>2.91&&v> -5.65;
 return !(u< -3.0&&v> -3.50&&v<2.91)&&!([-2.43,-.28,1.87].some(z=>abs(v-z)<.64)&&u> -2.88&&u< -1.96)&&v> -1.97+.066*U*U
}
function theatreClear(a,r,l){
 const t=theatre,d=(t.edge-abs(a))*r;
 if(r<t.inner+.43||r>t.outer-1.48)return false;
 if(d<.44)return l===0?r>22.26&&r<23.74:r>33.06&&r<34.11;
 if(l!==+(r>=t.split))return false;
 if(r>=t.split&&r<24.17&&abs(a)<.241&&abs(abs(a)-t.aisle)>.03)return false;
 if(!l)return conferenceAccess(a,r);
 if(r<23.91||r>32.98)return true;
 return abs(abs(a)-t.aisle)*r<.58
}
function canGo(x,z,l=level,ignoreGuide=false){
 if(!l&&winterSolid(x,z))return false;
 if(l<0||l>2||abs(x-eastX)<coreEdge&&abs(z-cz)<coreEdge&&!eastClear(x,z,l))return false;
 if(!ignoreGuide&&touchesGuide(x,z,l))return false;
 let ax=abs(x),r=Math.hypot(x,z-cz);
 if(l===3)return false;
 if(l<2&&r>theatre.inner-.5&&z<cz+13){
  const a=Math.atan2(x,cz-z);
  if(abs(a)<theatre.edge+.47/r&&r>theatre.inner-.45&&r<theatre.outer+.43)
   return theatreClear(a,r,l);
  if(l===1&&onRamp(a,r))return r<34.61&&abs(a)<theatre.ramp-.35/r;
  if(l===1&&abs(a)<.38&&r>20.6&&abs(a)<theatre.ramp+.36/r)return false;
  const w=wingAt(a,r,l,.44);
  if(w)return wingClear(w,a,r,x,z);
  if(!l&&r>35.6&&abs(a)<.3)return z>woodlandZ(x)-1.25;
 }
 if(l===1&&z>7.21&&z<9.55+stairOffset&&abs(ax-5.44)<.38)return false;
 if(l===1){
  const theta=Math.atan2(x,cz-z);
  if(abs(r-hallR)<.36&&(z<cz||ax>1.95))return false;
  if(r<balconyEdge(theta)+.42||gallerySeat(theta,r))return false;
  if(ax<grand.half+.42&&z>grand.top-.23&&z<grand.foot){
   return ax<grand.half-.36&&z>grand.top&&z<=grand.foot
  }
 }
 if(l===2&&z>grand.top&&ax<grand.half+.42)return false;
 if(l===1&&atStair(x,z)){
  const r=flightRadius(x,z),a=stairAngle(x,z);
  if(a<.165)return r<32.39;
  if(a>.612&&a<.789)return true;
  return r<32.22&&a<.789&&r>29.97
 }
 if(l===1&&z>=9.3&&z<=9.9+stairOffset&&ax>=grand.half+.42&&ax<5.05)return true;
 if(!l){
  if(ax>37.35||z>115.48||z< -61.35)return false;
  if(z< -52.1&&ax<30.6){
   return abs(z-woodlandZ(x))<1.42||ax<1.28&&z>woodlandZ(x)-1
  }
  if(z< -59.4)return false;
  if(ax>=30.6||z<=-52.1)return true;
  if(Math.hypot(ax-4,z-107.9)<.64||abs(ax-29.2)<1.05&&z>43.6&&z<106.65)return false;
  if(z>=44&&z<site.gate&&nearGrove.some(([u,v])=>Math.hypot(x-u,z-v)<.76))return false;
  if(z>=site.gate)return true;
  if(z>=site.head)return abs(ax-site.bank)<.68||inBridge(x,z);
  if(z>=site.foot)return true;
  if(z>=site.crest)return ax>4.25&&ax<9.68;
  if(frontWall(x,z)||huaienWall(x,z))return false;
  if(abs(z-8.95)<.85&&x<0&&[24.13,25.64,27.15,28.66].some(u=>abs(ax-u)<.82))return false;
  if(flightRadius(x,z)>29.42&&flightRadius(x,z)<32.48&&ax>6.25&&ax<10.9&&z>4)return false;
  // Keep the low portion of the flights solid, with an open central passage.
  if(atStair(x,z)&&z>3.55&&stairAngle(x,z)>.344&&stairAngle(x,z)<.81)return false;
  if(z>12.78&&ax>20.05&&z<site.crest)return false;
  if(Math.hypot(x/2.10,(z-2.14)/1.56)<seatScale||abs(ax-7.4)<2&&abs(z-1.37)<.78)return false;
  const hr=Math.hypot(x,z-hallZ);
  if(abs(hr-hallR)<.49&&(z<hallZ||ax>2.10))return false;
  if(hr<hallR)return hallAccess(x,hallZ-z)&&hr<hallR-.48||ax<=2.1&&z>hallZ
  }else if(r>28.89&&!(l===2&&z<=cz-1&&r<36.05))return false;
 if(l===2){
  if(Math.hypot(x,z-cz+30.63)<2.26||Math.hypot((x-5.1)/2.21,(z-cz+33.78)/1.42)<1)return false;
  if(r<5.28)return false;
  if(Math.hypot(x+25.8,z-cz)<2.93||Math.hypot(x,z-cz+25.8)<2.73)return false;
  if(Math.hypot(ax-13,z-cz+29.9)<3.34||Math.hypot(ax-10.1,z-cz+23.7)<1.38)return false;
  let ang=Math.atan2(x,z-cz),d=abs(Math.atan2(sin(ang*6),cos(ang*6)))/6;
  if(r>18.55&&r<21.05&&d>.037)return false;
  if(r>16.78&&r<17.69&&d>.117)return false;
  if(r>17.79&&r<18.97&&ang>2.49&&ang<2.74)return false;

  let a=(Math.floor(ang*18/tau)+.5)*tau/18;
  for(let R of postRings){
   const b=upperPostAngle(a,R);
   if(Math.hypot(x-R*sin(b),z-cz-R*cos(b))<.83)return false
  }
  // The low prayer cushions share the floor. Walk, camera and pathfinding all ignore them.
  return true
 }
 if(z>=cz&&ax>4.4)for(const R of postRings)if(abs(r-R)<.92){
  const a=upperPostAngle((Math.floor(Math.atan2(x,z-cz)*18/tau)+.5)*tau/18,R);
  if(abs(R*sin(a))>=5.5&&Math.hypot(x-R*sin(a),z-cz-R*cos(a))<.88)return false
 }
 return true
}
function moveTo(x,z){
 let l=floorAfter(x,z,level,pos.x,pos.z);
 if(!canGo(x,z,l))return false;
 if(abs(ground(z,x,l)-ground(pos.z))>.39)return false;


 pos.x=x;pos.z=z;level=l;return true
}
function station(){
 let nearest=0,best=Infinity;
 for(let [i,[x,z,l]] of destinations.entries())if(l===(level===3?0:level)){
  let d=(pos.x-x)**2+(pos.z-z)**2;
  if(zone===stops[i][6]&&zone!=='out'&&zone!=='upper')return i;
  if(zone==='conference')return 5;
  if(level===2)return Math.hypot(pos.x,pos.z-cz)>19.35?9:10;
  if(d<best){nearest=i;best=d}
 }
 return nearest
}
function resetView(){yaw=face=0;pitch=.026}
// A* at 50 cm spacing, with interpolated collision checks and no diagonal corner cutting.
const stride=192,plane=stride*376,N=plane*4;
const codeAt=(x,z,l)=>l*plane+(z+128)*stride+x+90;
const unpack=k=>[(k%stride-90)*.5,(Math.floor((k%plane)/stride)-128)*.5,Math.floor(k/plane)];
// Cache the fixed directed edges. Moving visitors only affect the choice of end point.
const walkable=new Int8Array(N),testedLinks=new Uint8Array(N),passableLinks=new Uint8Array(N),floorLinks=new Uint8Array(N);
let searchGrid;
function clearLink(x,z,l,h,X,Z,L,n,diagonal){
 if(L<0||L>2)return false;
 if(!free(n,X,Z,L)||abs(ground(Z,X,L)-h)>(onEast(x,z)&&onEast(X,Z)?.64:l&&L&&(rising(x,z,l)||rising(X,Z,L))?.59:.39))return false;
 if(diagonal&&(l!==L||atStair(x,z)!==atStair(X,Z)||!free(codeAt(X*2,z*2,l),X,z,l)||!free(codeAt(x*2,Z*2,L),x,Z,L)))return false;
 if(l<2&&(z< -7||!l&&z>=site.head-1&&z<=site.gate+1)){
  for(let q=1;q<10;q++){
   const u=x+(X-x)*q*.1,v=z+(Z-z)*q*.1;
   if(!canGo(u,v,floorAfter(u,v,l,x,z)))return false
  }
  return true
 }
 return canGo((x+X)/2,(z+Z)/2,floorAfter((x+X)/2,(z+Z)/2,l,x,z))
}
function free(k,x,z,l){
 if(!walkable[k]){
  let open=canGo(x,z,l)&&!touchesGuide(x,z,l,.105);
  if(open&&l<2&&z< -7&&Math.hypot(x,z-cz)>theatre.inner-.5)
   for(let [u,v] of [[.065,0],[-.065,0],[0,.065],[0,-.065]])if(!canGo(x+u,z+v,floorAfter(x+u,z+v,l,x,z))){open=false;break}
  if(open&&l===1&&atStair(x,z)){
   let a=stairAngle(x,z);
   if(a>=.165&&a<.612&&abs(x)>2&&flightRadius(x,z)<(abs(x)<3.5?31.05:30.23))open=false
  }
  walkable[k]=open?1:-1
 }
 return walkable[k]===1
}
function plan(dest,beside=false,peer=null,origin=null){
 const [tx,tz,tl]=dest;
 if(!canGo(tx,tz,tl))return [];
 const nearStage=(x,z,l)=>!l&&z<cz-4&&z>cz-24&&abs(x)<9;
 const {parent,cost,closed}=searchGrid??={parent:new Int32Array(N),cost:new Float32Array(N),closed:new Uint8Array(N)};
 const heap=[];let occupiedAtGoal=0;
 cost.fill(0);closed.fill(0);
 function push(k,h){let i=heap.length;while(i){let j=(i-1)>>1;if(heap[j][1]<=h)break;heap[i]=heap[j];i=j}heap[i]=[k,h]}
 function pop(){
  let k=heap[0][0],a=heap.pop();
  if(heap.length){let i=0;while(2*i+1<heap.length){let j=2*i+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;if(heap[j][1]>=a[1])break;heap[i]=heap[j];i=j}heap[i]=a}
  return k
 }
 const [sx,sz,sl]=origin||[pos.x,pos.z,level];
 let start=0,near=1;
 for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
  let x=Math.round(sx*2)+i,z=Math.round(sz*2)+j,k=codeAt(x,z,sl),d=Math.hypot(sx-x/2,sz-z/2);
  if(d<near&&free(k,x/2,z/2,sl)&&abs(ground(z/2,x/2,sl)-ground(sz,sx,sl))<.39&&(!nearStage(sx,sz,sl)||straightWalk([sx,sz,sl],[x/2,z/2,sl]))){start=k;near=d}
 }
 if(!start)return [];
 push(start,0);parent[start]=0;cost[start]=.01;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 while(heap.length){
  let k=pop();if(closed[k])continue;closed[k]=1;
  let [x,z,l]=unpack(k),h=ground(z,x,l);
  // A rendezvous ends on a reachable tile with an unobstructed final gap.
  // Never add the other avatar's exact coordinates to the walking route.
  const close=l===tl&&(beside?besideSpot(x,z,l,dest):nearStage(tx,tz,tl)?Math.hypot(tx-x,tz-z)<.98&&straightWalk([x,z,l],dest):Math.hypot(tx-x,tz-z)<.39);
  if(occupiedAtGoal&&++occupiedAtGoal>240)return [];
  if(close&&beside&&spaceTaken(x,z,l,peer)){
   if(!occupiedAtGoal)occupiedAtGoal=1
  }else if(close){
   let result=beside?[]:[dest];for(let a=k;a;a=parent[a])result.push(unpack(a));return result.reverse()
  }
  for(let b=0;b<8;b++){
   const bit=1<<b,known=testedLinks[k]&bit;
   if(known&&!(passableLinks[k]&bit))continue;
   const i=dirs[b][0],j=dirs[b][1],X=x+.5*i,Z=z+.5*j;
   const L=known&&!(floorLinks[k]&bit)?l:floorAfter(X,Z,l,x,z);
   const n=k+i+stride*j+(L-l)*plane,g=cost[k]+(i*j?1.4142:1);
   if(L<0||L>2)continue;
   if(closed[n]||cost[n]&&cost[n]<=g)continue;
   if(!known){
    testedLinks[k]|=bit;
    if(!clearLink(x,z,l,h,X,Z,L,n,i*j))continue;
    passableLinks[k]|=bit;
    if(l!==L)floorLinks[k]|=bit
   }
   parent[n]=k;cost[n]=g;
   let side=X===0?(tx<0?-1:1):Math.sign(X);
   let via=L===tl?[tx,tz]:L===2?[0,grand.top]:L===0?[side*21,4+stairOffset]:tl===2?[0,grand.top]:[side*21,4+stairOffset];
   if(L===1&&atStair(X,Z)&&stairAngle(X,Z)>.165&&tl>=1)via=[0,grand.foot+.5];
   if(L!==tl&&tx>10&&X>10&&Z<cz+13&&tz<cz+13)via=[eastX-stairTrack,cz];
   push(n,g+2*Math.hypot(X-via[0],Z-via[1]))
  }
 }
 return []
}
// Use the exact pointer position when visible. Only retain grid waypoints
// required to get around walls, railings, water or a change of floor.
function straightWalk([x,z,l],[X,Z,L]){
 if(l!==L||!canGo(X,Z,L))return false;
 const dx=X-x,dz=Z-z,n=max(1,Math.ceil(Math.hypot(dx,dz)/.055));
 let px=x,pz=z,y=ground(z,x,l);
 for(let j=1;j<=n;j++){
  const nx=x+dx*j/n,nz=z+dz*j/n,ny=ground(nz,nx,l);
  if(floorAfter(nx,nz,l,px,pz)!==l||abs(ny-y)>.23||!canGo(nx,nz,l))return false;
  if(j>2&&j<n-2&&touchesGuide(nx,nz,l,.045))return false;
  px=nx;pz=nz;y=ny
 }
 return true
}
function pointRoute(dest){
 let here=[pos.x,pos.z,level];
 if(straightWalk(here,dest))return [dest];
 const raw=plan(dest),path=[];
 for(let j=0;j<raw.length;){
  let k=j;
  while(k+1<raw.length&&raw[k+1][2]===here[2]&&raw[k][2]===here[2])k++;
  while(k>j&&!straightWalk(here,raw[k]))k--;
  here=raw[k];path.push(here);j=k+1
 }
 return path
}
let roadLabel='',walkMark,lookout=false;
function markFloor([x,z,l]){
 if(!walkMark){
  walkMark=mesh(new T.RingGeometry(.245,.296,48),plain(0xffe2a0,{side:T.DoubleSide}));
  walkMark.rotation.x=-pi/2;
  mesh(new T.CircleGeometry(.084,32),plain(0xffffed),walkMark)
 }
 walkMark.visible=true;walkMark.position.set(x,ground(z,x,l)+.105,z)
}
const MEET=-4;
let meeting=null;
function besideSpot(x,z,l,dest){
 const [X,Z,L]=dest,d=Math.hypot(x-X,z-Z);
 return l===L&&d>=.95&&d<=1.65&&abs(ground(z,x,l)-ground(Z,X,L))<.81&&straightWalk([x,z,l],dest)
}
function spaceTaken(x,z,l,peer){
 if(!peer)return false;
 for(const other of peers.values()){
  if(other!==peer&&other.level===l&&Date.now()-other.seen<2300&&Math.hypot(other.tx-x,other.tz-z)<.83)return true
 }
 return false
}
// Keep a safety margin along shortcuts and preserve the stair and theatre aisles.
function broadSegment(a,b){
 const [x,z,l]=a,[X,Z,L]=b;
 if(l!==L||rising(x,z,l)||rising(X,Z,L)||l<2&&min(z,Z)<cz-18)return false;
 const d=Math.hypot(x-X,z-Z);
 if(d<.2||!straightWalk(a,b))return false;
 const u=.125*(z-Z)/d,v=.125*(X-x)/d;
 return straightWalk([x+u,z+v,l],[X+u,Z+v,L])&&straightWalk([x-u,z-v,l],[X-u,Z-v,L])
}
function smoothMeeting(raw){
 const path=[];
 for(let j=0;j<raw.length;){
  const here=raw[j];path.push(here);
  let k=j+1;
  while(k+1<raw.length&&k-j<12&&raw[k][2]===here[2]&&raw[k+1][2]===here[2]&&!rising(...raw[k]))k++;
  while(k>j+1&&!broadSegment(here,raw[k]))k--;
  j=k
 }
 return path
}
function meetingRoute(dest,peer=null){
 const [x,z,l]=dest,dx=pos.x-x,dz=pos.z-z,d=Math.hypot(dx,dz);
 if(l===level&&d>1.65&&d<10&&broadSegment([pos.x,pos.z,level],dest)){
  const end=[x+dx*1.4/d,z+dz*1.4/d,l];
  if(besideSpot(...end,dest)&&!spaceTaken(...end,peer))return [end]
 }
 return smoothMeeting(plan(dest,true,peer))
}
function meetingDistance(){
 if(!route.length)return 0;
 const [x,z,l]=route[0];
 if(meeting.path!==route){
  meeting.path=route;meeting.lengths=[0];
  for(let i=route.length-2;i>=0;i--){
   const [a,b,L]=route[i],[u,v,U]=route[i+1];
   meeting.lengths.push(meeting.lengths.at(-1)+Math.hypot(a-u,b-v,ground(b,a,L)-ground(v,u,U)))
  }
 }
 return meeting.lengths[route.length-1]+Math.hypot(x-pos.x,z-pos.z,ground(z,x,l)-ground(pos.z))
}
function stopAuto(){
 leaveLens();
 if(jadeView.orbit){jadeView.orbit=false;cam.fov=cam.aspect<.8?72:58;cam.updateProjectionMatrix()}
 if(meeting)$('walkLabel').textContent='步行';
 meeting=null;
 if(walkMark)walkMark.visible=false;
 if(auto)updateTask();auto=touring=false;targetStop=-1;rest=0;route=[];stalled=0;
 $('autoText').textContent='漫遊';$('auto').firstElementChild.classList.remove('on')
}
// First reach the chosen end of the arc by the normal walkable grid.
// The exact polar centreline avoids lateral steps between the two railings.
function upFlight(s){
 const spot=a=>[s*31.11*sin(a),flightZ+31.11*cos(a),1];
 if(!walkTo(-2,false,spot(.665),s<0?'左側懸臂梯上母殿':'右側懸臂梯上母殿'))return;
 for(let k=1;k<=25;k++)route.push(spot(.665-.02*k));
 route.push([s*4.62,16.02,1]);
 for(let k=8;k>=0;k--)route.push([s*.512*k,16.09,1]);
 for(let z=grand.foot;z>grand.top+.01;z-=.5)route.push([0,z,1]);
 route.push([0,grand.top-.34,2]);
 route.push([0,grand.top-1,2]);
 roadHeading=0;roadPitch=.035
}
function walkTo(i,all=false,destination=destinations[i],label="園區道路",peer=null){
 if(ride){toast('電梯抵達後即可步行');return false}
 displayTools(false);
 const nextRoute=i===-2&&label===backTrailTitle?backTrailRoute():i===-2&&label===circuitTitle?circuitRoute():i===MEET?meetingRoute(destination,peer):i===-3?pointRoute(destination):plan(destination);
 if(i===-3&&!nextRoute.length){toast('請點選可通行的地面');return false}
 stopAuto();lookout=false;if(i!==-3)hide();route=nextRoute;
 roadLabel=label;
 if(!route.length){toast(i===MEET?'目前走不到對方身旁，請稍後再試':'找不到可走路線，請先往走道中央移動');return false}
 roadPitch=destination[4]??-.095;roadHeading=destination[3]||0;targetStop=i;auto=true;touring=all;
 $('autoText').textContent='暫停';$('auto').firstElementChild.classList.add('on');
 if(i===-3){markFloor(destination);return true}
 toast('步行前往'+(i===MEET?roadLabel+' 身旁':i===-2?roadLabel:stops[i][0]));return true
}
function meetTraveler(key,peer){
 if(!entered||!peer||peers.get(key)!==peer||!Number.isFinite(distanceTo(peer))){
  hide();toast('這位旅人已離線或正在重新連線');return
 }
 const dest=[peer.tx,peer.tz,peer.level];
 if(besideSpot(pos.x,pos.z,level,dest)&&!spaceTaken(pos.x,pos.z,level,peer)){
  stopAuto();hide();face=yaw=Math.atan2(peer.tx-pos.x,pos.z-peer.tz);toast('已在 '+peer.name+' 身旁');return
 }
 if(walkTo(MEET,false,dest,peer.name,peer)){
  meeting={key,peer,dest,wait:.8,elapsed:0};
  $('autoText').textContent='停止'
 }
}
function checkMeeting(dt){
 const m=meeting,p=m.peer;
 const end=msg=>{stopAuto();toast(msg);return false};
 if(peers.get(m.key)!==p||Date.now()-p.seen>6000)return end(p.name+' 已離線，已停止步行');
 if(!Number.isFinite(distanceTo(p)))return false;
 m.elapsed+=dt;m.wait-=dt;
 if(m.elapsed>120)return end('旅人仍在移動，請重新選擇同行旅人');
 const dest=[p.tx,p.tz,p.level];
 if(besideSpot(pos.x,pos.z,level,dest)&&!spaceTaken(pos.x,pos.z,level,p)){
  face=yaw=Math.atan2(p.tx-pos.x,pos.z-p.tz);
  return end('已走到 '+p.name+' 身旁')
 }
 // Distant movement need not trigger a new search on every network update.
 const drift=Math.hypot(p.tx-m.dest[0],p.tz-m.dest[1]);
 const changed=p.level!==m.dest[2]||drift>max(1.2,distanceTo(p)*.28);
 if(!route.length||(changed&&m.wait<=0)){
  const next=meetingRoute(dest,p);
  if(!next.length)return end('暫時無法走到 '+p.name+' 身旁，請稍後再試');
  route=next;m.dest=dest;m.wait=.8;stalled=0
 }
 return true
}
function toggleAuto(){if(auto)return stopAuto();let i=journey.indexOf(station());walkTo(journey[(i+1)%journey.length],true)}
function approachAngle(target,dt){yaw+=Math.atan2(sin(target-yaw),cos(target-yaw))*min(1,dt*4.9)}
function stepTour(dt){
 if(rest>0){
  if(speech&&cardStop===targetStop)return [0,0];
  rest-=dt;
  if(rest<=0){let next=journey[journey.indexOf(targetStop)+1];if(touring&&next!==undefined)walkTo(next,true);else stopAuto()}
  return [0,0]
 }
 while(route.length&&Math.hypot(route[0][0]-pos.x,route[0][1]-pos.z)<.015&&level===route[0][2])route.shift();
 if(meeting&&!checkMeeting(dt))return [0,0];
 if(targetStop===jadeRoute){
  if(!route.length&&!jadeView.orbit)circleJade();
  if(jadeView.orbit){
   if(route.length)return followJade(dt);
   stopAuto();yaw=face=0;pitch=fp?.13:.035;toast('已繞行一周');return [0,0]
  }
 }
 if(!route.length){
  let i=targetStop;
  if(i>=0){yaw=face=destinations[i][3];pitch=fp?(i===10?.38:i===2?-.06:i===13?.37:.08):i===5?-.12:i===2?-.138:i===3?.035:.025;toast('抵達'+stops[i][0])}
  if(i===-2&&roadLabel===jadeStop){stopAuto();startLens();return [0,0]}
  if(i===-2){lookout=roadLabel===winterCourt.title||roadLabel===domeSpot||roadLabel==='回望迎啟橋'||roadLabel==='正面大樓梯上方';yaw=face=roadHeading;pitch=roadPitch;toast('已抵達'+roadLabel)}if(touring)rest=3.1;else stopAuto();
  if(i>=0)visitGuide(i);
  return [0,0]
 }
 let [x,z]=route[0],goal=route[min(route.length-1,meeting?1:5)],dx=x-pos.x,dz=z-pos.z;
 if(onEast(pos.x,pos.z))goal=route[min(2,route.length-1)];
 if(targetStop!==-3||onEast(pos.x,pos.z))approachAngle(Math.atan2(goal[0]-pos.x,pos.z-goal[1]),dt);
 let rise=ground(goal[1],goal[0],goal[2])-ground(pos.z);
 if(targetStop!==-3||onEast(pos.x,pos.z))pitch+=((onEast(pos.x,pos.z)?clamp(-.16+rise*.74,-.55,.32):clamp(.012+rise*.17,-.23,fp?.36:.16))-pitch)*dt*3;
 let dist=max(.0001,Math.hypot(dx,dz));return [dx/dist,dz/dist]
}
// Above eye-level obstructions stop the camera. Bridge railings and path
// boundaries still stop a walker but no longer shorten the camera boom.
let boom=cam.aspect<.8?3.86:4.48,eyeY=NaN,avatarVisible=true,stairTilt=0;
function eyeHeight(){return styleId===1?1.53:1.63}
function grandSide(x,z,y){
 return z>grand.top&&z<grand.foot&&abs(abs(x)-grand.half-.145)<.235&&
        y<landingY+grandProfile(z)+1.10&&y>landingY+grandProfile(z)-.5
}
function cameraBlocked(x,z,eye){
 if(!level&&(treeSolid(x,z,-.29)||eye<4.7&&campSolid(x,z,-.5)))return true;
 let ax=abs(x);
 if(level===0||level===3){
  if(ax>=20.25&&ax<=30.28&&z>12.97&&z<33.71&&eye<14.8)return true;
  if(frontWall(x,z)||huaienWall(x,z))return true;
  if(z>=10.8+stairOffset)return false;
  if(flightRadius(x,z)>28.89&&flightRadius(x,z)<32.86&&stairAngle(x,z)>.344&&stairAngle(x,z)<.55)return true;
  if(eye>3.45&&Math.hypot(x/1.55,(z-2.14)/1.04)<jadeScale)return true;
  if(Math.hypot(x/2.10,(z-2.14)/1.56)<seatScale)return eye<=3.45;
  if(z>10.14&&ax>20.05)return false
 }
 if(level===2){
  const r=Math.hypot(x,z-cz);
  // These parapets are below the camera, but still stop the visitor.
  if(r<5.28||z<cz-1&&(r>=36.05||Math.hypot(ax-13,z-cz+29.9)<3.34))return false
 }
 if(!level&&zone==='hall'&&Math.hypot(x,z-hallZ)<hallR-.5)return hallZ-z>hs.back-.52;
 if(level===1){
  const radius=Math.hypot(x,z-hallZ);
  if(abs(radius-hallR)<.28&&(z<hallZ||abs(x)>1.95))return true;
  if(radius<15.9)return false;
 }
 if(level<2&&zone==='conference'){
  const r=Math.hypot(x,z-cz);
  if(inTheatre(Math.atan2(x,cz-z),r))return r>34.56||r<theatre.inner+.84||ground(z,x,level)+1.09>eye
 }
 if(level>=1&&grandSide(x,z,eye))return true;
 if(level>=1&&abs(x)<grand.half+.43&&z>grand.top&&z<grand.foot+2){
  if(level===2||onGrand(pos.x,pos.z))return landingY+grandProfile(z)>eye-.24
 }
 if(level===1&&abs(x)<5.21&&z>grand.foot&&eye>landingY+1.14)return false;
 if(level===1&&atStair(pos.x,pos.z)){
  if(frontWall(x,z)&&eye<(stairAngle(x,z)<.395?9.13:7.25))return true;
  let a=stairAngle(pos.x,pos.z),r=flightRadius(x,z);
  return (r>32.77&&!(level===1&&a>.56))||r<29.77&&a>.165&&a<.61||stairAngle(x,z)>.80
 }
 if(atStair(x,z))return false;
 return !canGo(x,z,level,true)||ground(z,x,level)>eye-.25
}
let framingDome=false;
function followCamera(dt){
 if(jadeLens.index>=0)return focusCarving(dt);
 if(lookout&&roadLabel===domeSpot){
  framingDome=true;
  const desired=clamp(Math.atan(.347/cam.aspect)*360/pi,33,96);
  cam.fov+=(desired-cam.fov)*(1-Math.exp(-5*dt));cam.updateProjectionMatrix()
 }else if(framingDome){
  framingDome=false;
  if(!jadeView.orbit){cam.fov=cam.aspect<.8?72:58;cam.updateProjectionMatrix()}
 }
 let length=cam.aspect<.8?3.86:4.48,ux=-sin(yaw),uz=cos(yaw);
 if(abs(pos.x-eastX)<4.5&&abs(pos.z-cz)<4.5)length*=clamp((eastR(pos.x,pos.z)-walkEdge-.03)/1.52,0,1);
 const eyeView=jadeView.orbit||fp||lookout||!!ride||onEast(pos.x,pos.z);
 const target=(ride?ride.y+.025:ground(pos.z))+(eyeView?eyeHeight():1.98)+(eyeView?0:max(0,-pitch)*2.9);

 if(ride||!Number.isFinite(eyeY)||abs(target-eyeY)>2)eyeY=target;
 eyeY+=(target-eyeY)*(1-Math.exp(-15*dt));
 if(!eyeView){
  const blocked=d=>cameraBlocked(pos.x+ux*d,pos.z+uz*d,eyeY);
  for(let i=1;i<=32;i++){
   let hi=length*i/32;if(!blocked(hi))continue;
   let lo=length*(i-1)/32;
   for(let j=0;j<6;j++){let m=(lo+hi)/2;if(blocked(m))hi=m;else lo=m}
   length=max(0,lo-.18);break
  }
  boom+=(length-boom)*(1-Math.exp(-(length<boom?24:4.1)*dt));
  boom=min(boom,length+.12);
  avatarVisible=boom>(avatarVisible?.71:.96)
 }
 let d=eyeView?(entered?stepGuests.mealOffset(ux,uz,eyeY):0):boom;
 me.root.visible=!eyeView&&avatarVisible;
 cam.position.set(pos.x+ux*d,eyeY,pos.z+uz*d);
 // Keep the player in the frame when the camera boom shortens next to a stair wall.
 const closeStair=!eyeView&&avatarVisible&&(level===1&&rising(pos.x,pos.z,level)||stageName(pos.x,pos.z,level));
 const tilt=closeStair?clamp(.38-Math.atan2(max(0,eyeY-ground(pos.z)-1.16),max(d,.1))-pitch,-.31,0)*clamp((3.12-d)/1.54,0,1)*clamp((.52-pitch)/.32,0,1):0;
 stairTilt=eyeView?0:stairTilt+(tilt-stairTilt)*(1-Math.exp(-9*dt));
 // Follow the gesture briefly, without changing the player's selected pitch.
 const bowTilt=me.bend*(eyeView||!avatarVisible?.32:.14);
 cam.rotation.set(max(-1.43,pitch+stairTilt-bowTilt+showTilt()),-yaw,0,'YXZ');sky.position.copy(cam.position)
}
let stairTip=false;
function tick(dt){
 let x=0,z=0;
 if(ride)rideEast(dt);else if(!modal.open&&!audioPanel.open){
  let f=+held.has('KeyW')-held.has('KeyS')-axis[1],s=+held.has('KeyD')-held.has('KeyA')+axis[0];
  yaw+=dt*(1.58*(+held.has('ArrowRight')-held.has('ArrowLeft'))+look[0]*2.2);
  pitch=clamp(pitch+dt*(1.14*(+held.has('ArrowUp')-held.has('ArrowDown'))-1.42*look[1]),-1.11,1.46);
  if(auto)[x,z]=stepTour(dt);
  else{x=f*sin(yaw)+s*cos(yaw);z=-f*cos(yaw)+s*sin(yaw)}
  // Follow the curve when walking along a flight. Radial input still lets
  // the player leave through the landing, without snapping to a waypoint.
  if(!auto&&level===1&&atStair(pos.x,pos.z)&&!onGrand(pos.x,pos.z)&&abs(pos.x)>2.08){
   let r=Math.hypot(pos.x,pos.z-flightZ),ux=pos.x/r,uz=(pos.z-flightZ)/r;
   let tangent=uz*x-ux*z,radial=ux*x+uz*z,a=stairAngle(pos.x,pos.z);
   if(a>.165&&abs(tangent)>.72*abs(radial)&&a<.724&&!(a>.60&&z>abs(x))){
    let inward=clamp((31.27-r)*.95,-.42,.42)*min(1,Math.hypot(x,z));
    let along=Math.sign(tangent)*Math.hypot(x,z);
    x=uz*along+ux*inward;z=-ux*along+uz*inward
   }
  }
  const winding=onEast(pos.x,pos.z);
  // Forward/backward walking follows the bend. Side input remains available.
  if(winding&&!auto&&abs(eastA(pos.x,pos.z))>.31){
   const a=eastA(pos.x,pos.z),r=eastR(pos.x,pos.z),along=x*sin(a)+z*cos(a);
   if(abs(along)>.68*Math.hypot(x,z)){
    const correction=clamp((r-stairTrack)*1.65,-.63,.63)*abs(along);
    x=along*sin(a)+correction*cos(a);z=along*cos(a)-correction*sin(a)
   }
  }
  let speed=jadeView.orbit?1.83:winding?2.42:5.9,ox=pos.x,oz=pos.z;
  let limit=auto&&route.length?Math.hypot(route[0][0]-ox,route[0][1]-oz):.45;
  let k=min(limit,speed*dt)/max(1,Math.hypot(x,z)),n=Math.ceil(k/.098);
  for(let j=0;j<n;j++)if(!moveTo(pos.x+x*k/n,pos.z+z*k/n)){
   moveTo(pos.x+x*k/n,pos.z);moveTo(pos.x,pos.z+z*k/n)
  }
  if(winding&&!auto&&onEast(pos.x,pos.z)&&abs(eastA(ox,oz))>.31){
   const turn=eastA(pos.x,pos.z)-eastA(ox,oz);yaw-=Math.atan2(sin(turn),cos(turn))
  }
  zone=roomAt(pos.x,pos.z,level);
  walkSpeed=Math.hypot(pos.x-ox,pos.z-oz)/max(.0001,dt);
  if(walkSpeed>.1){
   lookout=false;
   if(chairPreview?.visible)chairPreview.visible=false;
   let direction=Math.atan2(x,-z);
   if(auto&&targetStop===-3&&route.length>1){
    const near=Math.hypot(route[0][0]-pos.x,route[0][1]-pos.z);
    const next=Math.atan2(route[1][0]-route[0][0],route[0][1]-route[1][1]);
    direction+=.5*clamp(1-near/1.05,0,1)*Math.atan2(sin(next-direction),cos(next-direction))
   }
   face=direction
  }
  if(!auto&&!stairTip&&level===0&&z<0&&pos.z>14&&pos.z<29&&abs(pos.x)<19){
   stairTip=true;toast('穿過廣場，從清水模牆兩側上樓')
  }
  if(auto&&route.length&&walkSpeed<.02){stalled+=dt;if(stalled>.44){stopAuto();toast('請往走道中央移動後再選站')}}else stalled=0
 }else walkSpeed=0;
 const wasBowing=me.bowing;
 me.update(pos.x,pos.z,-face,walkSpeed,dt,level);
 if(ride)me.root.position.y=ride.y+.042;
 if(wasBowing&&!me.bowing){$('bow').classList.remove('bowing');$('motionText').textContent='動作'}
 followCamera(dt);
 if(station()!==routeState)updateTask();
 if(!ride){watchGuide(dt);if(entered)showDocents(dt)}else eastPrompt();
 if(meeting){
  const label='走向 '+meeting.peer.name+' 身旁';
  if($('mission').textContent!==label)$('mission').textContent=label
 }
 else if(auto&&targetStop>=0)$('mission').textContent='步行至'+stops[targetStop][0];
 for(let [key,l,X,Z,w,d] of rooms){
  let g=zones[key];g.visible=level!==2;
  if(l===level&&prints[key]&&Math.hypot(X-pos.x,Z-pos.z)<12)warmPrints(key);
  if(g.spot)g.spot.intensity=g.spot.powerAtSource*clamp(1.4-Math.hypot(X-pos.x,Z-pos.z)/max(15,d*2),0,1)
 }
 zones.upper.visible=true;updateAltar();
}

// [offset in source audio, topic, short caption]. Cue points lie in recorded pauses.
const chapters={
 bridge:[[0,'蓮花池','從迎啟橋望向水面，這裡也叫養龍池。'],[5.67,'橋上的龍心','蜿蜒的橋身像龍，圓形橋面上的太極就是龍心。'],[13.36,'橋的寓意','走過這座橋，寓意走上明心見性的大道。']],
 trees:[[0,'四季羽葉','看看兩岸的落羽松，葉片細緻，入冬漸紅。'],[8.06,'品格與生命','挺立的樹幹比喻經得起考驗的品格。']],
 waterfall:[[0,'三層瀑布','沿著水聲往前看，階梯中央有三層流水。'],[6.52,'雲霧中的龍','青綠色的蛇紋石，像雲霧中的祥龍。']],
 buddha:[[0,'黃玉與石座','黃玉彌勒佛笑迎來客，佛身約重九噸。'],[12.12,'笑容與胸懷','大肚能容，滿腔歡喜。'],[18.92,'五位孩童','找找佛像身旁象徵福、祿、壽、喜、財的孩童。']],
 hall:[[0,'圓形演藝廳','圓形的龍華廳，能容納約一千五百人。'],[6.63,'聲音與對流','上方的吸音障板能減少回音，大吊扇帶動對流。'],[12.12,'牆面與地板','從合抱意象到磨石子地板，都有修道的寓意。']],
 conference:[[0,'合抱之木','國際會議廳的設計取材自合抱之木。'],[4.9,'人才培育','十年樹木，百年樹人。這裡也是交流的場所。']],
 culture:[[0,'開道足跡','從道務地圖和老照片，認識安東道場的開道歷程。'],[11.48,'功德牆','牆上記錄著許多人為園區付出的心力。']],
 heritage:[[0,'三聖像與老前人','從三聖像和四位老前人的雕塑看道脈源流。'],[7.12,'飲水思源','回望前人闡道的足跡，記得飲水思源。']],
 museum:[[0,'厚德書房','走進書房、禪房與茶席，認識厚德大帝。'],[7,'文物與教導','透過館內文物，體會靜心與學習的意義。']],
 corridor:[[0,'花崗石柱','廊道的愿行柱象徵頂天立地的精神。'],[7.21,'門窗意涵','六扇門和三十六樘窗，連結六度波羅蜜。'],[15.92,'無憂園','從空中看無憂園，就像一朵盛開的蓮花。']],
 temple:[[0,'自性光明','老母殿用光明象徵自性覺醒。'],[4.85,'慈光座','六層彌勒慈光座傳達一本散萬殊的意涵。'],[11.18,'參訪禮儀','入殿請保持肅靜，依現場規定參訪。']],
 family:[[0,'故事館','一樓左側是親子故事館。'],[5.66,'繽紛書牆','木質空間和繽紛書牆，讓孩子自在閱讀。'],[10.48,'家訓傳承','透過親子互動，讓孝、悌、慈融入生活。']],
 lounge:[[0,'自然採光','休息室位在一樓右側，窗外可見綠意。'],[11.8,'交流空間','這裡能接待貴賓，也能舉行小型會議。']],
 stairs:[[0,'清水模','清水模保留混凝土樸實的表面。'],[5.72,'愿行柱','內外圈各有十八支愿行柱。'],[18.73,'懸臂樓梯','從兩側沿著弧牆向上走，在中央會合。']],
 zen:[[0,'禪苑','禪苑提供安定身心的禪修體驗。'],[6.19,'迎賢樓','迎賢樓規劃展示、會議和教育空間。']],
 huaien:[[0,'懷恩堂','懷恩堂是獨立建築，平常不列入一般導覽。'],[7.2,'參訪洽詢','如有需求，請先向園區辦公室洽詢。']]
};
function docentDistance(i){
 const p=guidePosts[i];if(!p||p.l!==level)return Infinity;
 return Math.hypot(pos.x-p.x,pos.z-p.z,ground(pos.z)-ground(p.z,p.x,p.l))
}
function docentVolume(d){let v=clamp((11-d)/8,0,1);return v*v*(3-2*v)}
// Only instantiate guides within sight. The regular uniform is worn year round, including winter.
let docentTime=0;
const tagView=new T.Vector3();
function fitDocentTag(m,d){
 const tag=m.tag;
 tag.visible=d<6;
 if(!tag.visible)return;
 sizePlate(m);
 // Nudge only the sprite anchor. Keep the avatar at its actual location.
 cam.worldToLocal(m.root.localToWorld(tagView.copy(tag.position)));
 const depth=-tagView.z;
 if(depth<=cam.near){tag.visible=false;return}
 const pixels=innerHeight*cam.projectionMatrix.elements[5]/(2*depth);
 const offset=tagView.x*pixels, width=tag.scale.x*m.root.scale.x*pixels;
 const edge=innerWidth/2-6-width/2;
 tag.visible=Math.abs(offset)<innerWidth/2-2;
 tag.center.x=.5+clamp((offset-clamp(offset,-edge,edge))/width,-.62,.62);
}
const spoken=$('spoken'),talkPoint=new T.Vector3();
let phrase='',phraseSize=0;
function resetWords(){
 phrase='';spoken.hidden=true;spoken.textContent='';
}
function readWords(key,time,start=0){
 const rows=narrationWords[key],at=Math.round(time*100);
 const row=rows.findLast(r=>r[1][0]<=at);
 if(!row)return;
 const [letters,times]=row;
 const end=times.findLastIndex(t=>t<=at)+1;
 // A chapter may start in the pause before its first syllable.
 if(start>0&&times.at(-1)<start*100-38)return;
 const first=max(0,times.findLastIndex(t=>t<=start*100));
 const line=letters.slice(first,end).join('');
 if(!line||line===phrase)return;
 phrase=line;phraseSize=letters.slice(first).join('').length;
 spoken.textContent=line;
 const caption=$('caption');
 const full=letters.slice(first).join('');
 if(caption.textContent!==full)caption.textContent=full
}
function positionWords(){
 if(!speech||!phrase||cardStop<0||!guidePage.hidden||modal.open||!chatBox.hidden||expanded)return false;
 const p=guidePosts[cardStop],m=p?.model;
 if(!m?.root.visible||stops[cardStop][6]!==zone||docentDistance(cardStop)>9.5)return false;
 const h=m.tag?.visible?m.tag.position.y+m.tag.scale.y*.5:2.15;
 talkPoint.set(0,h+.035,0);m.root.localToWorld(talkPoint);
 cam.updateMatrixWorld();talkPoint.project(cam);
 if(talkPoint.z< -1||talkPoint.z>1||abs(talkPoint.x)>.99||abs(talkPoint.y)>.99)return false;
 const x=(talkPoint.x+1)*innerWidth/2,y=(1-talkPoint.y)*innerHeight/2;
 const compact=innerWidth<=800||innerHeight<=540;
 const unit=compact?14.5:15.5,width=min(innerWidth-24,Math.ceil(min(12,phraseSize)*unit)+32);
 const left=clamp(x-width/2,10,innerWidth-width-10);
 const top=y-16,need=phraseSize>12?71:49;
 if(top<need+10||top>innerHeight-78)return false;
 const inlineGuide=innerWidth<=800||innerHeight<=540||mobile;
 const cardBottom=(inlineGuide?12:76)+(guideCard.classList.contains?.('noted')?52:107);
 if(left<min(380,innerWidth-50)&&top<need+cardBottom)return false;
 spoken.style.width=width+'px';
 spoken.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0) translateY(-100%)';
 spoken.style.setProperty?.('--tail',clamp(x-left,17,width-17)+'px');
 return true
}
function showDocents(dt){
 docentTime+=dt;
 for(let [i,p] of guidePosts.entries()){
  let d=docentDistance(i),active=d<15&&!rising(pos.x,pos.z,level);
  if(!active){if(p.model)p.model.root.visible=false;continue}
  if(!p.model){
   let model=p.model=traveler(1,true);model.appearance(p.style);
   model.root.name='導覽員 · '+stops[i][0];
   model.root.rotation.y=Math.atan2(p.x-pos.x,p.z-pos.z)
  }
  const m=p.model,speaking=cardStop===i&&speech;
  m.root.visible=true;m.update(p.x,p.z,Math.atan2(p.x-pos.x,p.z-pos.z),0,dt,p.l);
  m.torso.rotation.z=.022*sin(docentTime*1.8+i);
  m.arms[0].rotation.z=speaking?-.88-.12*sin(docentTime*4):-.14;
  m.arms[0].rotation.x=speaking?.91:.14;
  m.arms[1].rotation.x=.42;
  if(d<6&&!m.tag)nameplate(m,'導覽員');
  if(m.tag)fitDocentTag(m,d);
 }
 spoken.hidden=!positionWords();
}
// Intersect the same walking surfaces used for collision and route planning.
// A flight can be seen from either landing. Do not pick a roof or a floor below a wall.
function floorHit(ray){
 const o=ray.origin,v=ray.direction;
 // At the foot of the grand stair the upper treads are above eye level.
 if(level===1&&abs(pos.x)<4.98&&pos.z>grand.top&&pos.z<13.74+stairOffset&&v.z<-.05){
  for(const [z0,z1,slope] of [[grand.foot,restStart,grand.riser/grand.tread],[restStart,restEnd,0],[restEnd,grand.top,grand.riser/grand.tread]]){
   const t=(landingY+.025+grandProfile(z0)+(z0-o.z)*slope-o.y)/(v.y+slope*v.z);
   const x=o.x+t*v.x,z=o.z+t*v.z;
   if(t>0&&t<27&&z<=z0&&z>=z1&&onGrand(x,z)&&canGo(x,z,1)&&v.y+slope*v.z<0)return [x,z,1]
  }
 }
 if(v.y>=0&&zone!=='conference')return null;
 const onFlight=rising(pos.x,pos.z,level);
 for(let d=.1;d<100;d+=.1){
  const x=o.x+d*v.x,z=o.z+d*v.z,y=o.y+d*v.y;
  if(y<-.12||level>=1&&grandSide(x,z,y))return null;
  let l=level;
  if(level===2&&onGrand(x,z))l=1;
  else if(level===1&&onGrand(pos.x,pos.z)&&z<=grand.top&&y>heights[2]-.45)l=2;
  else if(!level&&atStair(x,z)&&stairAngle(x,z)>.35&&y>heights[0]-.1)l=1;
  else if(onFlight&&atStair(pos.x,pos.z)&&!atStair(x,z)&&y<heights[1]-.5&&z>0&&!onGrand(x,z))l=0;
  if(l<2&&zone==='conference')l=floorAfter(x,z,l,pos.x,pos.z);
  if(onEast(x,z)&&abs(eastA(x,z))>landingArc){
   if(l>0&&eastA(x,z)<-landingArc&&abs(eastA(pos.x,pos.z))<=landingArc)l--;
   if(l===2)return null
  }
  const h=ground(z,x,l);
  if(y<=h){
   if(h-y>.4||!canGo(x,z,l))return null;
   let a=d-.1,b=d;
   for(let j=0;j<8;j++){
    const t=(a+b)/2;
    if(o.y+t*v.y>ground(o.z+t*v.z,o.x+t*v.x,l))a=t;else b=t
   }
   let X=o.x+b*v.x,Z=o.z+b*v.z;
   return canGo(X,Z,l)?[X,Z,l]:[x,z,l]
  }
  if((frontWall(x,z)||huaienWall(x,z))&&y<(stairAngle(x,z)<.395?9.095:7.225))return null;
  if(level===1&&stairAngle(x,z)<.165&&flightRadius(x,z)>32.76&&y<9.095&&y>6.76)return null;
  if(!l&&abs(x)>20.22&&abs(x)<30.3&&z>13&&z<33.74&&y<15)return null;
  if(l<2&&((!l&&zone==='hall'&&abs(x)<hs.half+.24&&hallZ-z<hs.back-.58&&y>heights[0]+hs.rise)||(zone==='conference'&&inTheatre(Math.atan2(x,cz-z),Math.hypot(x,z-cz))&&y>h+.04)))continue;
  if(y<h+3.8&&!canGo(x,z,l,true)){
   if(!l&&z>=site.crest)continue;
   if(!atStair(x,z)&&Math.hypot(x,z-cz)<29)return null
  }
 }
 return null
}
let docentTap=null;
function beginTap(e){
 if(jadeLens.index>=0){docentTap=null;return}
 docentTap=!looking()&&e.button===0&&e.isPrimary!==false?[e.clientX,e.clientY,e.pointerId]:null
}
function trackTap(e){
 if(docentTap&&(e.pointerId!==docentTap[2]||Math.hypot(e.clientX-docentTap[0],e.clientY-docentTap[1])>7))docentTap=null
}
function endTap(e){
 trackTap(e);
 if(!docentTap)return;
 docentTap=null;
 if(!entered||modal.open||!chatBox.hidden||looking()||held.has('KeyW')||held.has('KeyA')||held.has('KeyS')||held.has('KeyD')||axis[0]||axis[1])return;
 if(ride)return;
 cam.updateMatrixWorld();
 const ray=new T.Raycaster();
 ray.setFromCamera({x:2*e.clientX/innerWidth-1,y:1-2*e.clientY/innerHeight},cam);
 if(atEastDoor()&&ray.intersectObjects([...eastDoors[level],eastSigns[level]],false).length)return eastMenu();
 if(stepGuests.tap(ray)||treePost.tap(ray))return;
 const i=guideNearby(),npc=guidePosts[i]?.model;
 if(npc?.root.visible&&ray.intersectObject(npc.root,true).length)return guide(i);
 if(!level&&jadeView.obj&&Math.hypot(pos.x,pos.z-2.14)<9&&pos.z>3&&ray.intersectObject(jadeView.obj,false).length)return jadeClose();
 if(level===1&&prints[zone]){
  const hit=ray.intersectObjects(prints[zone],false)[0];
  if(hit){
   const idx=hit.object.userData.idx;
   return openPrints(zone,zone==='culture'?idx*2+Number(hit.uv.y<.449):idx)
  }
 }
 const target=floorHit(ray.ray);
 if(target)walkTo(-3,false,target);
 else if(ray.ray.direction.y<-.04)toast('請點選可通行的地面')
}
view.addEventListener?.('pointerdown',beginTap);
view.addEventListener?.('pointermove',trackTap);
view.addEventListener?.('pointercancel',()=>docentTap=null);
view.addEventListener?.('pointerup',endTap);

// CC0. Kenney Impact Sounds (wood), Fantozzi's Footsteps (stone).
// https://kenney.nl/assets/impact-sounds
// https://opengameart.org/content/fantozzis-footsteps-grasssand-stone
const recordings={"wood": ["dvPczsa+urWwraqopaKgnp2bmpmYl5aWlZWUlJOTk5OTkpKSkpKSkpKTk5OTk5SUlJSVlZWWlpaXmJmam5ydnqCipairrrK5v8vkWkc9Ni8sKSUiHx4cGxkYFhUUEhEQDw8ODQ0MDAwLCwsKCgoKCgkJCQkJCQkJCQkKCgoKCwsLCwwMDQ0NDg4PDxAREhMUFRYYGRobHB0fICIkJykrLTA0ODxBSVNl69fNxsC9ure1srCurayrqqmoqKempqWlpaSkpKSkpKSkpKSkpKSkpaWmpqenqKipqaqqq6usrK2trq6vsLGys7S1tre3uLm6uru7vL29vr6/v7+/v8DAwL+/v7+/v76+vr29vby8u7u6urm5uLi3t7a1tbS0s7OysrGxsLCvr6+vr66urq6urq6urq6urq6urq6urq+vr7CwsbGysrO0tbW2t7i5uru8vb6/wcPFyMrNz9TZ3eXvfGxiXFdSTkxJR0VCQD89PDs6OTg3NjU1NDMyMjExMDAvLy8vLi4uLi4uLi4uLi4uLi4uLi8vLy8wMDEyMjM0NTY2Nzg5Ojs9Pj9AQkRHSUtNUFVZXmVufu/m3tnV0M7LycfFw8G/vr28vLu6ubi4t7a2tbS0s7OysrGxsbGwsLCwsLCwsLCwsLCxsbGxsrKzs7S0tbW2tre4uLm6u7y9vb6/wcLExsjJy83P0dXZ3eLq9HptZmBcWVZUUU9OTUxKSUhGRURCQUA/Pz4+Pj09PT09PDw8PDw8PDw8Ozw8PDw8PDw9PT09Pj4+Pj8/P0BAQUFCQ0RFRkdISElKS0tMTU1OT1BRU1VWWFpcXV9hZGdpa21vc3d7/vn07+3r6efl5OLh4N/e3t3d3Nzb29va2tnZ2NjX19bW1tXV1dXV1NTU1NTU1NTT09PT09LS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tPT09TU1dXV1dbW1tbX19fY2NnZ2tvc3N3e39/g4eLj5OXm5+nq6+3v8vX5/X16dnRxb25tbGtqaWhmZWNiYF9eXl1dXFxcXFxbW1taWlpZWVhYWFhXV1hYWFhYWVlZWVlZWlpaWlpaWlpbW1xcXV1eXl9fYGFhYmNjZGVmZmdoaWprbG1ub3Bxc3R1dnd4eXt8fX7+/fz7+vn49/f29fX09PPz8vLx8fDw7+/v7u7u7e3t7e3s7Ozs7Ozr6+vr6+rq6urp6enp6ejo6Ojo5+fn5+fm5ubm5ubm5eXl5eXl5eXl5eXl5eXl5ebm5ubm5+fn5+jo6Onp6urr6+zt7e7v8PHy9PX3+fr8/f99fHp5d3Z0cnFvbm1tbGtqaWhoZ2dmZmVlZGRjY2JiYWFhYWBgYGBgYGBgYGFhYWFiYmJjY2RkZWVmZ2doaWlqa2xtbW5vcHJ0dnd5e33//fz6+Pf19PLx8O/u7e3s7Ovq6urp6eno6Ojo6Ojn5+fn5+fn6Ojo6Onp6erq6uvr7Ozt7u7v8PHy8/T19vj5+vv9/n59fHt5eHd2dHNycXFwcG9vbm5ubW1tbWxsbGxsbGxsbGxsbW1tbW5ubm5vb29wcHFyc3R1dnd4eXp7fH1+//79/Pv6+fj39vX08/Lx8PDw7+/u7u7u7e3t7e3t7Ozs7Ozs7Ozt7e3t7e3u7u7u7+/w8PDx8vPz9PX29/j5+vr7/P3+/359fHt6eXl4d3Z1dXRzcnJxcHBwb29vb25ubm5ubm5tbW1tbW1tbW1ubm5ubm5ubm9vb29wcHBxcXJyc3N0dXV2dnd3eHl5ent7fHx9fX7//v79/fz8+/v6+vn5+fj49/f39vb29vX19fX09PT09PT09PPz8/Pz8/Pz9PT09PT09PT09fX19fX19vb29vf39/f4+Pj5+fn5+vr6+/v7+/z8/P39/f7+/v7/fn5+fn19fXx8fHx7e3t7e3p6enp6eXl5eXl5eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHh4eHl5eXl5eXp6enp6ent7e3t8fHx8fX19fX5+fn7///7+/v79/f39/Pz8/Pv7+/v7+vr6+vr6+vn5+fn5+fn5+fn5+fn5+fn5+fn5+fn6+vr6+vr7+/v7+/z8/Pz9/f39/v7+//9+fn5+fX19fHx8fHt7e3t6enp6enl5eXl5eXl4eHh4eHh4eHh4eHh4eHh4eHl5eXl5eXl6enp6ent7e3t8fHx8fX19fn5+fv///v7+/v39/fz8/Pz7+/v7+/r6+vr6+vn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fr6+vr6+vv7+/v7/Pz8/Pz9/f39/v7+/v///35+fn59fX19fXx8fHx8e3t7e3t7enp6enp6enp6enp5eXl5eXl5eXl5eXl6enp6enp6enp6enp7e3t7e3t7fHx8fHx8fH19fX19fX5+fn5+fn7////+/v7+/v7+/v39/f39/f39/f38/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz9/f39/f39/f39/f39/v7+/v7+/v7+/v7//////35+fn5+fn5+fn5+fn5+fn19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1+fn5+fn5+fn5+fn5+fn5+fv/////////+/v7+/v7+/v7+/v7+/v7+/v7+/f39/f39/f39/f39/f39/f39/f39/f39/v7+/v7+/v7+/v7+/v7+/v7/////////fn5+fn5+fn5+fn5+fn59fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fn5+fn5+fn5+fn5+fn5+//////////7+/v7+/v7+/v7+/v7+/v7+/v7+/f39/f39/f39/f39/f39/f39/f39/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7//////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv////////////////////////////////////////////7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+//9+fn5+fn5+fn5+fn5+fn7///9+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/fv///37//37////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////+/f38/Pv7+vr6+fn5+Pj49/f39/b29vb29vb29fX19fX19fX19fX19fX19fX19fX19vb29vb29vb29vf39/f39/f3+Pj4+Pj4+Pn5+fn5+fn6+vr6+vr7+/v7+/v8/Pz8/Pz8/f39/f39/f7+/v7+/v7/////fn5+fn5+fn59fX19fX19fX19fHx8fHx8fHx8fHx8e3t7e3t7e3t7e3t7e3t7e3t7e3t6enp6enp6enp6enp6enp6enp6enp6enp6enp6enp6enp6enp6enp6enp6enp6enp7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t7e3t8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fH19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7///////////////////////////////////////////////////////////////////////////////////////////////8=", "7uHQxby2sKyppaGenZybmpmZmJiXl5aWlpaVlZWVlZWVlZWVlZWVlZWWlpaWl5eXmJiYmZmZmpqam5ubnJycnZ2enp+hpKeqrbK5wdFvSz01LiomIh8dGxkXFRQSEA8ODQ0MCwsKCgkJCAgHBwcGBgYGBgYGBgYGBgYGBgcHBwgICAkJCgoLCwwNDQ4PDxASExQWFxkaGx0eICIlKCotMDU6P0hVcdzNxL66trKvrayqqaempaSioqGgn5+fnp6enp6enp6enp6enp6fn5+fn6CgoaKio6SlpaanqKipqqqrrKytrq6vsLGys7S1tre4uLm6urq7u7u8vLy8vLy8vLy7u7u6urm5uLi3trW1tLOysbCwr6+urq2traysq6uqqqmpqaiop6enp6ampqampaWlpaWlpaWlpqampqenp6eoqKmpqaqrq6ysra6ur7Cxs7W2uLm7vb7AxMfLztXc5/tqXVZPS0hEQT49Ozk4NjUzMjAvLi0tLCsrKikpKCgnJycmJiUlJSQkJCQjIyMjIyMjJCQkJCQlJSUlJiYnJycoKSkqKissLC0uLi8wMTM0Njc5Ojw9P0JFSEtPVFtjcPXm3NbQzcrHxMG/vry7uri3trW0s7KxsLCvr66urq6tra2trKysrKysrKysrKysrK2tra2trq6urq+vr7CwsbKztLW2tre4ubq7vL29vr/Bw8XHycvN0NTX29/l6/R+cmtmYV1bWFVSUE5NTEtKSUhHRkZFRERDQ0JCQUFAQEBAPz8/Pz8/Pz8/QEBAQEBAQEBAQUFBQUJCQkNDRERERUVFRkZGRkdHSEhISUlKSkpLS0tMTE1NTU5OTk5PT09QUVFSU1RUVVZWV1hZWVpbXF1eX2BiY2VnaGprbW9ydnp9/fn18e/t6+nm5OPh397d3Nva2tnY19bV1dTT09LS0dHR0NDPz8/Pz8/Ozs7Ozs7Ozs7Ozs7Ozs7Pz8/Pz9DQ0NHR0tPT1NTV1tbX2NjZ2tvb3N3e3t/g4ePk5ufp6uzt7vDy9fj7/X57eXd0cnBvbm1sa2tqaWloZ2dnZmZlZWRkY2NiYmFhYWBgYGBgYGBgYGBgYGBgYGBgX19fX19fYGBgYGBgYF9fX19fX19eXl5eXl5fX19fX19fX19fX19fX19fX19fYGBgYWFiYmNjZGRlZmZnZ2hpaWprbG1ub3BzdXd5e33+/Pr49vTx8O7t7Ovq6ejm5eTj4uHg4N/f3t7e3d3d3Nzc3Nvb29vb29vb29vb3Nzc3Nzc3N3d3d7e3t/f4OHi4+Tl5ufo6err7O7v8PP1+Pr9fnx5d3VzcXBubm1sa2ppaWhnZmZlZGRjY2NjY2NjY2NjY2NjY2NjY2RkZWVmZ2doaWlqamtrbG1tbm9xc3V2eHp8fv79+/r5+Pf29PPy8O/u7u3t7Ozr6+vr6+vr6+vr6+vr6urq6uvr6+zs7e7u7/Dx8vP09PX29/j5+/3+fXx6eHd1dHNycXFwcG9ubm1sbGtqamlpaWloaGhoaGhoaGhoaGhoaGhoaWlpampqa2tsbG1tbm5vb3BxcnN0dXd4eXt8fX7+/fz7+fj39vX08/Lx8O/v7u7t7e3s7Ozr6+vr6+rq6urq6urq6urq6urq6urq6uvr6+vs7Ozs7e3t7e7u7u/v8PDx8vLz9PX19vf4+Pn6+/v8/f3+/35+fXx8e3p6eXl4eHd3dnZ2dXV1dHR0c3Nzc3JycnJycnJxcXFxcXFxcXFxcXFxcnJycnJycnNzc3NzdHR0dHV1dXV2dnZ3d3d4eHh5eXp6ent7e3x8fX19fn7///7+/f39/Pz8+/v7+vr6+fn5+Pj4+Pf39/f39vb29vb29vb29vb29vb29vb29vb29vf39/f3+Pj4+fn5+vr6+/v7/Pz8/f3+/v7/fn59fX18fHt7e3p6enl5eXh4eHd3d3d3dnZ2dnZ2dXV1dXV1dXV1dnZ2dnZ2dnZ3d3d3eHh4eHl5eXp6ent7e3x8fX19fn7///7+/f39/Pz8+/v7+vr6+fn5+fj4+Pj49/f39/f39/f39/f39/f39/f39/f39/j4+Pj4+fn5+fr6+vr7+/v7/Pz8/f39/v7+/v9+fn5+fX19fHx8fHt7e3t6enp6enl5eXl5eXl4eHh4eHh4eHh4eHh4eHh4eHh4eXl5eXl5eXl6enp6ent7e3t7fHx8fH19fX19fn5+fv////7+/v7+/f39/f39/fz8/Pz8/Pz7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v8/Pz8/Pz8/Pz8/P39/f39/f39/f7+/v7+/v7+/v////9+fn5+fn5+fn5+fX19fX19fX19fX19fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx9fX19fX19fX19fX19fX1+fn5+fn5+fn5+fv////////7+/v7+/v7+/v7+/v79/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/v7+/v7+/v7+/v7+/v//////fn5+fn5+fn5+fn59fX19fX19fX19fX19fX18fHx8fHx8fHx8fHx8fHx8fHx8fHx8fH19fX19fX19fX19fX19fn5+fn5+fn5+fn7///////7+/v7+/v7+/v7+/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/v7+/v7+/v7+/v7+/v//////////fn5+fn5+fn5+fn5+fn5+fn5+fn19fX19fX19fX19fX19fX19fX19fX19fX19fX1+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+/37/////////fv///////////35+/37///////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////8=", "++3azcW9ubOvrKmmo6CenZybmpqZmZiYl5eXlpaWlpaWlpaWlpaWlpaWlpaXl5eXmJiYmJmZmZqampqbm5ucnJ2dnZ6en5+goKGipKaoq62xtrzF0n5SRDs0LysoJSIfHRwaGRcVFBMREA8ODg0MDAsLCgoJCQgICAcHBwcGBgYGBgYGBgYGBgYGBwcHBwgICAkJCQoKCwsMDA0NDg4PEBESExQWFxgaGxwdHyEjJikrLjE2Oz9JVXTbzMO8uLSwraupqKako6Ggn56dnZybm5qamZmYmJiXl5eXl5aWlpaWlpaWlpaXl5eXl5iYmJiZmZmampubm5ycnZ2enp6foKChoqOkpaanqKmqqqusra6vr7Gys7W2uLm6vL2+v8HDxcfJysvMzc7P0dPV1tjZ29vc3d3d3Nzb29rZ2NfW1dPS0dDPzs3MzMvKycjHxsXEw8LBwMC/v7++vr69vb29vLy8vLy8vLy8vLy9vb29vr6+vr+/wMDBwsPExsfIysvMzs/S1djb3uTq8n1vaGBcWFRQTkxKSEZFQ0E/Pj49PDs6OTk4NzY2NTQzMzIyMTEwMC8vLy8uLi4uLi4uLi4uLi4uLi4uLi4uLi4uLy8vLy8wMDExMjIzNDU1Njc4OTk6Ozw9Pj9AQUNFR0lLTVBTV1tfZ29+8Ojg3NjU0M7MysjGxMLBv76+vby7urq5uLi3t7a2tbW0tLOzs7KysrGxsbGxsbGxsLCxsbGxsbGxsbKysrKzs7S0tbW2tre3uLi5ubq7u7y9vr6/wMLDxcbIysvMztDS1djb3uTq8n5waWNeW1hVUlBOTUxLSkhHRkVDQkFAPz8+Pj09PT08PDw8Ozs7Ozo6Ojo6Ojo6Ojo6Ojo6Ojo7Ozs7Ozs8PDw8PT09PT4+Pz9AQUFCQ0RFRkdISElKS0xNTk9QUlRWWFpcXl9iZWhrbnN6/ffw7Onl4t/e3Nva2djX1tXU09LR0M/Pzs7Nzc3MzMzMzMvLy8vLy8vLy8vLy8vLy8vLy8vLy8vLzMzMzM3Nzc3Ozs7Oz8/Pz9DQ0dHS09PU1NXV1tfX2NnZ2trb29zd3d7e39/g4eLk5ebn6Onq6+vs7e7u8PHz9fb4+vz+fn17enh3dnV0cnFwb25tbWxramppaWhoZ2dmZmZlZGRjYmJhYGBgX19fX19fXl5eXl5eXl1dXVxcXFxcXFxcXFxcXFxcXFxcXFxcXFtbW1tbXFxcXFxdXV1eXl5eXl5fX19fX2BgYWFiY2RlZmdnaGlpampra2xtbW5vcHJ0dnl7fX7+/Pv6+fj39vXz8vDv7u3s6+rp6ejo6Ojo6Ojo5+fn5ubl5OTj4+Pj4+Pj4+Pj4+Tk5OTk5OTk4+Pk5OTk5OXl5ubm5+fo6Ojo6enp6enq6urr6+zs7e3u7u/v8PDw8fHy8/P09PX29/f4+fr6+/z8/f3+/v7/fn5+fn19fHx7e3p6eXl5eHh4eHh4eHh3d3d2dnZ1dXV0dHR0dHR0dHR0c3NzcnJycXFxcXBwcHBwcHBwcHBvb29vb29vbm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm5ubm9vb29wcHBwcHFxcnJzc3N0dXV2dnd4eHl5ent7fH19fv/+/v38+/v6+fn49/f29fX09PPy8vHx8PDw7+/v7u7u7u7u7e3t7e3t7e3t7e3t7e3t7e3t7e3t7u7u7u7u7u/v7/Dw8PHx8vLz9PT19fb39/j5+fr7+/z9/f7/fn59fHx7enp5eXh4d3Z2dXV1dHRzc3NycnJxcXFxcXBwcHBwcHBwcHBwcHBxcXFxcXJycnJzc3R0dHV1dnZ2d3d4eHl5enp7e3x8fX1+fv/+/v39/Pz7+/r6+vn5+Pj49/f39/b29vb19fX19fX19fX19fX19fX19fX19fb29vb29/f3+Pj4+Pn5+fr6+/v7/Pz8/f3+/v7/fn5+fX18fHx7e3t6enp5eXl5eHh4eHd3d3d3dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2dnZ2d3d3d3d3eHh4eHl5eXl6enp6e3t7fHx8fH19fX5+fv///v7+/f39/fz8/Pv7+/v6+vr6+vn5+fn5+fj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj5+fn5+fn5+vr6+vr6+/v7+/v8/Pz8/P39/f39/v7+/v///35+fn5+fX19fX19fHx8fHx8e3t7e3t7e3t7enp6enp6enp6enp6enp6enp6enp6enp6enp6enp6enp6ent7e3t7e3t7e3t7e3x8fHx8fHx8fHx9fX19fX19fX19fn5+fn5+fn5+fv////////7+/v7+/v7+/v7+/v79/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f3+/v7+/v7+/v7+/v7+/v7+/////////35+fn5+fn5+fn5+fn5+fn19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX5+fn5+fn5+fn5+fn5+fn7//////////v7+/v7+/v7+/v7+/v7+/v7+/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/f39/v7+/v7+/v7+/v7+/v7+/v7/////////fn5+fn5+fn5+fn5+fn5+fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1+fn5+fn5+fn5+fn5+fn5+/////////////v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v39/f39/f39/f39/f39/f39/f39/f3+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+//9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv9+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////w==", "d+jVysK9uLOvraqnpaKfnp2bmpmYl5aWlZSTkpGRkJCQj4+Pj4+Pj5CQkJGRkZKSk5SVlpeYmZqcnZ6foqSnqayvtbvF12ZLPjcxLSonJCIfHh0cGhkYFhUUEhEQDw8ODg0NDQ0MDAwMDAwLCwsLCwsLCwwMDAwNDQ0ODg4ODw8QEBESExQVFhcYGRobHB0eHyAiJCUnKCosLjE1OT1CSlRhfejd2NPPzMnGwr+9u7m3tbSysbGwsK+vr6+vsLCwsLCxsbGysrOztLW2tre3uLi5urq7vL29vb6+v7+/wMDBwsPExMXFxcXFxMTDw8LBwcDAv7+/v76+vr28vLu6ubi3trW0tLOzs7KysrKxsLCvr66urq2traysrKysrKysrKysrKysrKysrKysrK2tra2ur6+wsbKztLS1tba3uLi6u7y+wMPGyczP0tbZ3eDm7fpxZl1XUE1JRkRBQD8+Pj09PDw7Ojk4ODc2NTQzMjIyMjIyMjMzMzMzMzMzMzMzMzM0NDU2Njc4OTo7PDw9Pj9AQUJERkhKTE5RVVldY2x49uvj3dnV0c7MysjGxcPCwL++vb28u7u6urm5uLi3t7a2trW1tbW1tbW1tra2tra2tra2tre3t7i4ubq7u7y9vr6/v8DBwsPExcbIycvMztDT1tnb3eDj6Ozx+npwamVgXVpXVFJQT05OTU1NTExLS0pJSEdHRkZGRkZGRkZGRkdHR0dHR0dHR0dHR0hISEhJSUlJSUlJSUpKS0tLTExMTU1OTk9QUFFSU1RUVFVVVlZXV1hZWltcXF1eXl9fYWJjZGVmaGprbW9ydnl8//z7+ff29PPy8O/u7evq6Obj4d/e3d3c3Nzb29vb29va2tnY19bV1dXV1dXV1dXU1NTU1NXV1dXV1dXV1dXW1tbX19jZ2dra2tvb29zc3N3e3+Dh4+Tm5+jp6urr7O3u7/H1+fx+e3h2dXNzcnFwbm1sa2pqaWhoZ2ZlZGNiYWBgYGFhYmNkZWZmZmZlZGNiYmFhYWFiY2RlZmdnaGhoZ2dmZmZmZmZmZWVlZmZmZ2dnaGhoaGhoaGhoaGlpaWpqamtra2tra2tsbG1tbm9wcHFyc3NzdHR0dXZ3eHl6e3x9//38+vn39vTy8O/u7u3t7ezs6+vq6ejn5uXk5OTk5OXl5eXl5OTj4uHg4N/f3+Dg4uPl5ufn5+fn5ubm5ubn6ers7e/y9ff5+/z9/f38/f3+fnx6eHVycG5tbGtra2tra2tramppaWhoaGdnZmZnZ2hoaWpqa2tra2tra2pqa2tsbW9xdHZ4eXt7e3t7e3t7fH7+/Pn39fPx8PDw8PHy8vPz8/Lw7+7t7Orp6enp6uvs7u/x8vLy8fDw7+7u7u/w8vT3+fz/fHt6ent8fX5+fn59e3l2c3BubWxsbG1ubm9vb29vb25tbWxra2tra2xtbW5vcXJzdHR0dHNxcHBwcHFzdnl8//z7+vn5+fr7+/v7+/r49vTy8fDv7u7u7u/w8PDw8PDv7u3t7Ozs7O3t7u7v8PDx8fHw8PDw8PDw8fLz9PX29/j5+vr7+/v7+/z8/f7/fn18e3p6eXl5eXl5eHh3d3Z1dXR0dHNzc3N0dHNzc3Nzc3Nzc3Nzc3Nzc3N0dHR0dHV1dXV2dnZ2d3d3d3h4eXl5eXp6ent7e3x8fH19fX5+fv/+/v7+/v39/f38/Pz7+/v7+vr6+vr6+fn5+fn5+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pj4+Pn5+fn5+vr6+vr6+/v7+/z8/P39/f7+/v7//35+fn59fX18fHx7e3t6enp6enp5eXl5eXh4eHh4eHd3d3d4eHh4eHh4eHh4eHl5eXl5eXp6ent7e3x8fHx9fX19fX5+fv/+/v79/fz8/Pz7+/v7+/v6+vr6+fn5+fn4+Pj4+Pj5+fn5+fn5+fn5+fn5+fr6+vr7+/v8/Pz8/P39/f3+/v7//35+fn19fXx8fHx7e3t7e3p6enp6eXl5eXl5eXh4eHh4eHh4eHh4eHh5eXl5eXl5eXp6enp6ent7e3t8fHx8fX19fX5+fn7///7+/v7+/f39/fz8/Pz8+/v7+/v7+/v6+vr6+vr6+vr6+vr6+vr6+vr6+vr6+vv7+/v7+/v7+/v8/Pz8/P39/f39/f3+/v7+/v7+////fn5+fn5+fn5+fX19fX19fX19fX18fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx9fX19fX19fX19fX19fX5+fn5+fn5+fn5+fn5+//////////7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7//////////35+fn5+fn5+fn5+fn5+fn59fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fn5+fn5+fn5+fn5+fn5+fv/////////+/v7+/v7+/v7+/v7+/v7+/v79/f39/f39/f39/f39/f39/f39/f7+/v7+/v7+/v7+/v7+/v7+/v///////////35+fn5+fn5+fn5+fn5+fn5+fn19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX1+fn5+fn5+fn5+fn5+fn5+fn5+fn5+///////////////////////+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7/////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv9+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////w==", "+uvZzcW+ubSwraqnpKKfnpybmpqZmJiXl5eXlpaWlpaWlpaWlpaWlpaXl5eXl5eYmJiYmZmZmpqampubm5ycnZ2enp6fn6CgoaKjpKWmqKqsr7O4vcbR7VtLQDo1MCwpJiMgHh0bGhkXFhUTEhEQDw8ODg0NDAwLCwoKCgkJCQkJCAgICAgICAgICAgICAgICQkJCQkKCgoLCwwMDA0NDg4ODxAQERITFBYXGBkaGxweHyAjJScpKy0wNDg9QktWbuDQyMG8ubWyr66sq6mopqWjoqGgn5+enp2dnJycnJubm5ubmpqampqampqampqampqbm5ubm5ycnJycnZ2dnp6en5+foKChoqOjpKWlpqenqKmpqqurrK2urq+wsbKztLW2t7i5uru8vL2+v8DBwsPExcbHx8jIycnJysrKy8vLy8vLysrKycnIyMfGxsXFxMPDwsLBwcDAv7++vr69vb29vLy8vLy8u7u7u7u7u7u7u7u7u7u7u7u7vLy8vb29vb6+vr6/v8DBwcLExcbHyMrLzM3P0dTW2dze4+nv+3ZsZV9bWFRRT01LSkhGRUNCQD8+PT08Ozo6OTg4Nzc2NTU0NDMzMjIxMTEwMDAwLy8vLy8vLy8vLy8vLy8vLy8vLy8vMDAwMDExMTIyMzM0NDU1NjY3Nzg5OTo7PDw9Pj9AQUJERkdJSkxOT1JWWV1haHB98+vk39vY1dLPzszKycfFxMLBwL++vr29vLy7u7q6ubm5uLi3t7e2tra2tbW1tbW1tbW1tbW1tbW1tbW2tra2tre3t7i4uLm5ubq6u7u8vL29vr6/v8DBwsPExcfIycrMzc7P0dTW2Nvd3+Po7fP8eHBrZmJfXVtZV1VUUlBPTk1MS0tKSUhIR0dGRUVFRERDQ0JCQkFBQUBAQEBAQEBAQEBAQUFBQUFBQkJCQkJDQ0REREVFRkZHR0hISUlKSkpLS0xMTU5OT1BRUlNUVVZXWFlaW1xdXl9gYmVnaWxucHN2eXt9/vz59/Tx7+3r6ujn5uXk4+Li4eDg39/f3t7d3d3c3Nvb29vb29va2tra2tra2tra2trZ2dra2tra2tra2tra2tra2tra2tra2tvb29vc3Nzc3Nzc3Nzc3Nzc3Nzd3d3e3t7e3t/f39/f39/f39/g4OHh4uPj5OTl5ebm5ufn5+jp6err6+zt7e7u7/Dw8fLz9PX2+Pn7/P5+fXt6eHd2dXNycXFwb29ubW1sbGtqamlpaWhoZ2dmZmZlZWRkZGRjY2NjY2JiYmJiYmJiYmJiYmFiYmJiYmJiYmJjY2NjY2NkZGRlZWVmZmZnZ2dnaGhoaGlpampra2xsbW1tbm5vb3BwcXJyc3R1dXZ2d3h4eXp6e3x9fn7//v79/fz8+/v7+vr6+fn4+Pf39vb19fX19fT09PT08/Pz8vLy8vLy8vLy8vLy8vHx8fHx8PDw8PDw8PDw8PDw8PDw8PDw8PDw8PDw8PDw8PDw8PDw8PDv7/Dw8PDw8PDw8PDw8PDw8PDw8PDx8fHx8fHx8vLy8vPz8/T09PT19fX29vb39/f4+Pn5+fr6+/v8/P39/v7//35+fX18fHt7enp5eXh4d3d2dnV1dXR0c3NzcnJxcXFxcHBwcHBvb29vb29vb29vb29vb29vb29vb29vb29vcHBwcHBxcXFycnJzc3N0dHV1dnZ2d3d4eHl5enp7e3x8fX1+fv/+/v39/Pz7+/v6+vn5+fj4+Pf39/b29vb19fX19fT09PT09PT09PT09PT09PT09PT19fX19fX29vb29/f3+Pj4+Pn5+fr6+/v7/Pz8/f39/v7+/35+fn19fXx8fHx7e3t6enp6enl5eXl5eHh4eHh4eHh4eHd3d3d3eHh4eHh4eHh4eHh4eXl5eXl5enp6enp7e3t7fHx8fH19fX1+fn5+///+/v79/f39/fz8/Pz7+/v7+/r6+vr6+vr5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fr6+vr6+vr7+/v7+/z8/Pz8/f39/f3+/v7+/v//fn5+fn59fX19fXx8fHx8fHt7e3t7e3p6enp6enp6enl5eXl5eXl5eXl5eXl5eXl5eXl5eXl5eXp6enp6enp6enp7e3t7e3t7e3x8fHx8fHx9fX19fX19fn5+fn5+fn7//////v7+/v7+/v7+/f39/f39/f39/f39/fz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz8/Pz9/f39/f39/f39/f39/f39/f3+/v7+/v7+/v7+/v7+/v7+//////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fX19fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv/////////////////+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7+/v7/////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn7///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////9+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv///////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////35+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fn5+fv//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////"], "stone": ["////fv9+/35+/vz49PTy9fr+dnJuamJhZmhw9/Tu83RzZl1tenfk08/Oy8vMzdhoUElCSE5NWPrezcXIxsvP12VRV15lYGD52s7P6UkvIBYNCgsSKq+VioOAgISJj5uuVzA1xaWal5ianqWqsL9dNSgeFxANCwkJCQsNEBYbHR4gIyQnKzhGRkc2Kh4YHCYtRNS4pZqUmJ+ltEc1KyMeGBgcGRkkKCIqLzBTtKOjqqOn1ElNVlA9Pj1G7dbKvq6koKWlnJeWlpiWlpeVl5SPj5CPkJKUlZWVl5ydnpybm5ycmpycnqWgnqOhn6GkqaqrqKeqqau3v9dzSjw3LC0qIR4cHR4fHhkZGhcZGhkcHBwcGRcYGRsdHRsYGxkVFxscGhgZGRgZGRcWFxYVFxYUFhgcHhseJB8hLywoMTE0QTQ3UP7wRz1MY87Md9jPv7autbapr7WemJ2hn5yhqaehnJqhsayop6Kdoa22rqOcm6KfnaCdnqSjpaysrbk9LEvDuLO21bm4u56ZmaVIPs3I2MQ9HyA4vqCr2TwwOSsrOzg9zkj4q6xaKBoWI6+gnaZGrJufnLQhGyFuRSAnGRgUFyk1Lx04m5agpKWjtN2uueuwm6g5L+pGJCQoNTgz4r24vU69nZmuzbG1rUQkO7q1Ui7DvjkwKRscMqyqOSEdv5it1s2urTMlqp8qDgwhucSml78qHBg+qI+MHxK/YisfLK0tFF2VrTsnHCw/tsAgJTe9lpK/ExIqtcJwr5WY0zkuLJ6b4kAUHTQ5mZt7n6Cttd2VkTg1TCoiHB8rGg4VEzmrX5KLk6jimI2QlaizmastHBYeFgwYEAgeOK2XqpuTn6Cmq6ezslk52CkdGzpzu561HwweoK++ubfZS6udtFFV3VllsK3derU+KnmkvyMpxKXVSam8HyK/wT4eZaSerllAJB65pFwm+ZsuGjKwyTjtOiUNF5+eriovNxkfnImKVyhPb7dLmp4wy63GHhIdJ76bo7rJrLocFx46QDQwLzslPqxdvKOjtkSfmKWnvyIhLLaur7o+GhQfJD3P0M2zpaypqKZjKCkqMURYPi8uKkS6qp2puTcjq6bEIBsnOxoisJ2Zq9fDWZ+iq6pLwh0etbW0RCxCFgwUr6HJrbCdn6yan769761EGiJFrLc1uLVNNxkzpLiu6ig5PuWexlWooK6/rtbKTTkzKCIsKMKo0q6tsrUurqW7qFsgKysxXTWwzjStVTC7paG/LyUsU66c1SE6Oc1sSp+jqCkUGy3FuK7UJx62mp7b0J2gp7nuIQ4ZJC43L7KnQUZdRECuvyjGo56rS7jCLzE7xK0uGhceR6KnoKutay1N67SnMB0sL31LvqQ+JPu7TSk5PFGtqZqar8gzIM+vtCEY/7nsGDWnnKU5spicPTFcOxkdSLVbRi8kwcnMsWkwJS5DnpWaqK2tLS4gODsgIzrfra+usEBLOtBMPrvSzTgztzc+zOCkuDw3ODQxycHHTi2zmpmgSzwuHx0lc9vQzUH3uqWl+Uk8LTJJtaq/N0M/z7nHscc+QDRf0FfJMUjO0q+urMQyOzhA0nbQrKrIvs05NCQ4zUnZzdC/z8m4udxTWzlH7U1bzcH2OE+xrbTQUz4mKru8wk54uT1KsqepXysvKzMyTLHIY2zWxuCuvE9aLzFtvra9tss73DRPc2u7QC8uTVnNwbq01+neODlcQFi1xNk/LURLyrfAusdVWu5USj3l6O5pTdrSvsJCS95HydFkvk00NdKss0tO2UMqJS7crrGzrcm90Dm8Pz/uKcnPNqzW/7n+wsNnMk/Qxcdw1FQ1Jy5odLazQUNDUUlH+1hAMzfVr6uxutNHRVbo08XO2WBqwrz4PlnbPi89WUY8S27Oyryyz8fCZuDxTD43NTlLvrCz2TU+08i6r7S5wGpETz8+a0paMy+8r8ZPQz9Q9Mu7uu9J6nHQwsLpa7i43zQ1TTMvPUjhrq/AzV293Dk+UcbQPDrOrK6/TDFGSC9b3vdONVI9Sr6wqqSorrrFwm5LQi8jJy1pvM68sOIqJTmwsO/Tr6GlvEU0ZzwuNi84OENoT7yzZV9qvLjLv2FBR2DM9eraS2ZOPVJCTEs2SFVbxrrCz9++yG7W1ElFWk78cMfTXmk/vdBI5t3Fyl3qxFQ9U3jXTk3N20XewcXIXdt83jwpTdv03UhO28+wv0zj/MpeY77r1s9WPzxJTj5CQzv8aGy/ydvUurrvRlDgyMz6Xj5EU0Zm1e9LPEe8uLXN7FIyQkbMuVxRzbW1ube/yERW8zhV6UtkPDVXTVA6PlXlrLetqry04U1NOTIsPVj22Mu/W2nKTEhXSfnBusNxyrC6VHFuWUrt6zFAUFXUeNFNRsDiTsp12tNowOTBvmDpP0ZMSO7aflfR1009XXxDXE4/Qk+wzjOvuKGk0bErKCcl0lBJSznavb25zss6OFviumXEyUhDRMNxRUtIVkpWbmTNv66rtbJaNDIwPTo+OEjve7uxt8jV0sXP08ddMjBLVEhpXVL0PD3my8HM8NXEuLa+ucf7Stq1/Ts4OUE+PvtPa+I8NShIs7qyqKGrv2RfyUQ9VDVAQixJxOZMQkNZz2G6rse8eEXQ3Ne9WUU+LTJRbMS96t3azcrY0W295D4+OH14cGU50a/HsrjHzC0+UlngTtdl18HYOz46Or65p7lFQDAuTrOuv/TVX0k82EQmLyk+4M7J6tzX02O+urDRO76wub3XV/E5MGLO7DU6vrx1UHBvXurMW05GRlnJvsDD+XZcdcDexq1VOUJAv7OutOvVvcDhQTy81zs/Ts9OPj4uO/Y/5N/YtL2/tc9JPj9uxs7fPjxKR3c+cNM6RkfYttPtNijeqbtfVnxz8cDM0F09TUBA3UdSWEFP27q/bW85MEzKubCzsMO/wfPPOConIihSwKqhqa7PaVk1OUzwxLbEueozQDQpN9pKRsSwpqxmS8fCzXtI4NhBWdfn523/T07Y3N0+NG/PRVRXTHi6trKz1+xCLjg6OV/ItrLBVz5fZPDLN0K5tLG4wHU9Nig7UT5sKi/gXbqxuLbQT2fbTkXOzNTMxsZb6dBWQ0dM8ks7Tt3UUtvNXUw86q/by8rlttvFuvNqNztQREtWXG48OzxVa2y3xci91d72PDvDrbjP/vTGXElQSF5OQ05ZXVdi/sW/6mn7TVw6O+67tLnA0MBe+sxPSjtDbU9cbEVRSL64t71Lu8XOys66XjE0Pzc6Y/E+Wfr3tcjfykc9ScPH70/huHlLQly1v05twtttTz4yQks1OEHG41vDyfD16H5t1s3Hys/OwMXF9Tk+PTtBVd10TePT0MC/vrjESXq/vK+uWEFIRudLTFVCRkc5RkJO5WvJ2rStuMnJzkhcVObFX0RTWFh660pAUmlS/djwYm9dXFtj1cfDzttYRUhHPD9TTtXAyWpHUFFO38pod01mXkdJP9u3387FVcnfytDkzF5GP05jX1RHPEdOcOPmx+HQcEtr4N99yLa4+UHex+jVxNdOQj1UaF9KQkpKyLHA5E5Q2ezazd5i3crj3VBe20lN2Me+zdfp7/HP001cWk5BUMq0tlxATu53/GPT01fkzW7UtsxOWFJEZ1zc51dQPv+7urjNX0Y22sdCTUk4SsTC28/rUkxMzb685OXKz1E5QT9JfTpMx0lIO0XHurb7dO/OyERLWdzKOjDfuLG/3tlMRD1PyL7DycxZUHtgUj9d7frzSlBjRUI1XbK2ujpBz8y5Wlt868VXLTlabk9vtrW4wNdIOVbP09PdYEVc0nguHzDF0MW3tbnpT0BpylVnzLG7SzxDXezSUENYRXW+vM74xdhaz+D6RzM+Qkhi1MfQycHV6cu0vMLDb1rdTVJiQ0ZGQj9CcdfJ005QVWRVcdS/wNXIwM9Zed7r9uPe/VJO3GRKTD5FfdhX3t5ezl1NbnDg19K+xFhMX9jYyvdZ7djIy9tc1tVCPkVMRVtZVsh7TEdPv7/Pr7fJzk9bS+/EyNB118plSU1wSzIvQruxt809Lzpu3n7fRkBk5nrW3FVeYklSzcLAubjTTlBZRkZT3Hhm+lhsSzlAU23M093aUvzNWGTa1sjuRUYwNF3CrLG920VKUcKrrbZrOzY7bU9f01hPS0fgWVE5PuBMvaumssprUVgzJCo2zKiwlqK5wjM9LSkgIC5Pt6zLw9/XTjvOcN09PFbTtr6/ur680mlPOkQ/ODFFvdhbbe275kdGPUv86+7Ku8O/wc28VjE2Q13ExMi6vHdFMTxTUWdZ4NPO5+bd6OF+2dtLYGFa8HhfTWC+wcPIyd0/NzfKu7+6ckxFP9zGu9Y7Mz/P0Ma7weVQSGZKWdLfvtpJTDxEWWi+s7Wtx09CQEhn9u3NZtdLP0g9Sjo50ra2xUBqwsu/3k1cVUftXOnNZlpKbmpLWExM0MrJwuN7SEbeVUlp1dBn3us+P1zkxcjY52BVXXN43s3SVVjj3cvOU0dJaNjOur33SE5nz9tbT09UVFnw0cC80GlzU2pjVXPHy8xzPj5ST25mTPfaXnjs39nsa0ZC/s7h7FZf6NbJcE1d11fN0c67e/xaUupnRGZLVtLc0E1DR9rixLvQ6zo/38S60EhIOD/ZzLzIdmhOdsrC5lBfWWfW293VUkRz6mv7VWhUVMXoV05Wzc77Y2tWTlF5z7vAyutj/GNkX3voz9VQRkjdfUpcY9xqXOf1aObW0d7d0efmX2z+bsnNaVxOPEV+2srKYktwyr7Iys7mS1PdyelHQz9GTVv64OptWVnVzcbN4uNwWVpkV3Np2uNX6d3YUEplc+pjUPhbXeNl3OJiclBIaGNV1tHT5mfd4HDX5P3wVVpP+M/YyMvzaHdmV2ZaXett0sxo8txuU0VL3L3C2tz6eeHWzupbYHHx09DbYUdpe1B1dmNZX3Jo3nNPYdxvaMnEzN1SSE9p0sHdR1be2d5DP+bQ1eNeWltTV+FrWNrfa2h0683T4tFpbWtNR01g2c3a9FhUS1v77cbF0N3pZHjh62hZZ2pOVenn4t/6bGle8c3wTUdhysC/zFpMe99vYObTfERe+0Xh0e/eXk1QUVjnbPj1S1rueXLfxcXm1d5dWlvucmdOQVV8WuHWZlNQ2tti1dbn5ebP1Wff91ZcTVBkREt1XHRf077czMdvT0db2tjdztvUxM3i7zw4RkjExcW35UhITc6+xtxQTtLsW01N9OXuWk1ETVP+yru/2E1Cx+bGs7u5MCo9P8HOTmlIV19R0++9xVBhScbAW01T+dPESD/VX1bt+t7Wz83b3ubI8E/U4sh8PENKaszS0exRTkZez8ja/lNSatG/1t5jOkldb9DPyvDa0k9LW/DLz15S0M9y9EZBT0dO48XIdUI9WFDeucv73d/Y6tfXVFJK8b3gTEVEPkbXxMve6Eo85bi3vWFQVkpfas3dX10+R93nVFTnwNf302ZZ5sz+5c5VRF5eVdzZ0tpX3N9afOTX09XU3ttoTHtPW9JLRE5RVF/w3cnK2+Pze05v1NTufMbD8XPgVkk9Tutubd5+T87LY1xSVtHW9nhPXdx2UWPP1GJEa8fEydJ0ZdhS2LzEzkg7S0pWz1BH6Mj54chOSk9aX9G0u/BFRz9F19DU2js1T1hmzbWusdU/V01P1Vxfz8bZTj86OlDdWj48Sc/I1rzOUM/CvMPvSEZUY+PDvMBtRDQ3zcv3XVjR13nz22debNfMx8lbQklaVXbe2Odh7fzU+l1eW9DH2mLexc7cckZD51tOWti/yVNAbdxq+2xNXfNbW29r6m1ISfPmeElUy8C21Fd5SUD6XV7Au8N0UEc/QeLH02RQUFVLRFBWbcPIdEZIyMVdS9zEx/bly/Xey8jH0EVbR0bIzFs/S3vs7VtE99FKY83Av9Pr0ubw6k5s21f4yM/q6VFGTnjNyc/Q3kpJcN7WZ3bZckU0PXPt08G2s9db49C+2VzBxWA9OV/Hv+05PTk1N0jDz81hSqyv2vQvzMgzRVG6xFVVOl681GAzSc12w03Pwj49a8jO5UJJ011CXOjNcNq2tLdbQENBTnPF3UlERWHZTVxRT3BNU72rr75qPk/X28PAz+xHR0tdx9xLPl3ZSFnaTE5yzsXLxkpNz+jOvcXmU0hybkpHWWPfYE5NQkc+WtfBs85SSVD4Ud26tcJPOUBKy9ZLW1jsauLG1EhFOkTt3bzSTVF6z87Y0tNrSkp9XWTKustWTEjWRi46yK6u2D5G8uNc2WV03ODS399eVl5OVGvlzc9bztJFVNvKwNRMVPHc099gVkrOw0c8R0DKrK/GW05DUmPDttJmfPrj40s8RExIat7ow794SGLczL7PysTMdkA8SdvN4/1LTWRMUGX1V17aX9PK9uXP5X7w+lZQ+VxdVmzl+PtsSmB3XGfT2fT35XH+60xNatrt1tNUYMzwQTxev+JL3s7UUEVN/d7d3dzO1u1GWNtuXlZofdDaTk9ZZNdTWdnHxUhU6dTHZ2DTzdU/PkdcyHlCS8q4aEFLYs/H61Tu0O3v8fzU0E1D6M3YyFN81F7R+1jwWeLuPuvQX+1OU1TOwHj6XXTmfuvL0lVNXWbR6kX1z+xxWnv3Xmrg1snLcmbq2Ftezt3P3ftpavZRXVtk4tLQbFBRSmjQy8XN1d3iUFro/uBeTtzS3eliYE5SWGLR1mpgb+vp6XNr6nNn92xjZHdmWG/0Wl5pcn1iXmtz+tDvbe5fZ3f+7nBqbFVob/D8bHxv7HtjbPz2++lzac3pb/Jjb/v88XR94fpwaFve9P/W5+zdaWt6Y2N96PbZz+dsbl3t2trc+OT17vhrb2/9XGTv5tnb7mRf5Phiz9lzWVBjevV39+3t8HRq/Ghb5Htg3s7ZXV9jcl9ZcufZ/m18/1lSYU9P6NnfYlPn6lzsa/LcZ17x9HVpZe308mBc4919cW3+Z1nwXFnKyVtFWMXHVE384uv2ZerNz+5ZdNz9XPPX2O1ddvV98t3e5OzgcV5i6tzp7N7g3/f26f3tbGX/69bR+/p58G5bdlld2NpgaNt52mBbXWPmXXP6cujlXVRg6epecmdaWWh4a+NfWO3lZl9qcmdmYG/sfvT09F5Tdm/u7frjXmdiU2pnW+zw5uBvavpmXPrQzM/e1dxeeXft3e5wb+LoYXPm59Pjan1yb2993erYz9rb9m9kTmnv385nWlpQWmrt3dDW3F5d+8/UXk5U7uxyVE5031db28bD6lLubU5t2uL2Vlhl3Odq3N9XXE5DT2Ft4uvQxd1tYF1rYFH85dXXXlpY+uLm7OtcV19l7eva3eN78O17bV5mY/zg2uB5Tk5hYGB85djY3N/l3eBlVWRpcGtt1t774nBv/OnuZO3f7mdn29haUeLY/X1r8tLXaXPkcfR2+OjR4G9uX1JOYeXY1+Hp4Htsa+DJzvn54VtPTnDTdGvo9urfT1NnXvLh2Onf5U1H791d7dnW31tPR0zn9ln70cjPYUtba+73b9zU1txdTWVrXPrq5eplX19Ta9/o4vl9eVpZ+2157ufg4tXkZlppemZOXt3le15s9/v/8fDt3dHZd/rvb2Fmeupi5N/7Xk7vdVv23drU2nxZVHl923r/6Xv682NWWVRkfeTay8vU205IVlhf88vH0WpdUlr69uLrY2Pu69xkVnRm0M/X3W/z6E5QWW7e5NPJ2/5bQD0/SXDyycbf48/Jc1dz23Lr09jY2N9aWWp81eJTXlBGTlNd3dTZ2d3kd3Xcblxseunb7nDPztxiTFBZZl9OXPDp3tdz0c5s4s3qTE5PXHdqX3jd2f1X+9vnbGNaXubR3WX97mRfbtrW/mDufNXZ4MvJ11pOT31gZ+FuYOpbXHxi53ryztPaZl/bX1zj5N5ybOljVVh8YXLJxfRVddlSTFVe5nhjfHhvWVpea9Pf9mJRZm1i3tFse+Rt891XTElf2tzo9HD6+O5rWtbZ0u9t7O/wbWhyZXfg2tfuaHlcXmfj/3LkbXz57ejk5tdg4dPW0n1faOpdY2pdXnBt5974e1r9bV7a2dr4WGXf6WRafW91ztPj0D81Tdi9vtLjZVtQQkNd5uPY3uN06OBHVXHp4nHZycfWUUlPUlFa1MLS9VdX+v9c29DSfWzhYmXtY3hn89VbU2pcbO5wyMne5EdY4mfP7Utq2+9aXWbe39rY6uv+W3Bja9/a71dd4HVgZFDm7HLaXF5y5eBpVG7kddjU3szW71dLZdxzcHJXVVv9aFtMY9zO5l9L4Xdaydhg2tDJ0Gdta/NOSO3bZVlKQ0/A093aycdPRGXW29z/3NDn1GxRPUjK5WJOXdZYc9Jn5s3LdFbayvhL8eHw3GxX/vdobfFzT1zr1tfe3lJM2cbN/Vdc1/pUVvzcT0Xlz9bSWF5uXlNf1M1lXOT3T0rmytjZ3udYXNpTSl/b492/4EVFTvBdX9fb8u5sX2ZxXdja8fHRyXtcS1nD0e38aF1LStHM5l5r6Wvr2MjQUFh8bvR649B8fl1z12pjcGn0ZVpyUtnb6M/OTULq0sxiVt1TUln82mlw2nFpWnLIanx07FxkalzX5dltTU7f1tpTVH5d481GVMrJ6ztmus14P1bZTk3+ZOC/wl5C58nmd+j3XmNr2G1OXGxpWezHy2lORFbazLvWXs5QP+FmZ/Ru3FXevt5HPlXH5E5Ve2zZXkxw3dTm3dfbfG/iz/DgW83PPnhVRuvKzEZBycxdRke3wz9GRWjM+M7OVt3gWVDgvMVONVbVVT7pu7hN6r5l3lVfTlTNy11PWOZjSUNTyWhdaXDNze7d637q3uRa3N/AXzdIztVrQkl0577EV0PTuctgP0zf2NnqZvfF00VLW2BLZcJzU8/H+zzXxcnNTU9VUd/e1d9Sz8tNPVxmXOthb2XTwm1b6NDNWWB95OdHTM7OxdnmU1fsXVT94O3kRlX4cub369z/YWNq6ePO6dfM089yXXtXXvRc/mVabOf93u7w7lr+6mb01NTXzWJUTmbpSldPV+70cF1W3uVeVmLd7FxR+9bk6t/odHJoW/ftb2FQ6c9Vem9n92Zt+l1243VbXfb46FRY2/fwePf47+DfZmJ83O743vd+5eLtcGPq3t/94N3pYHvccPXpde7qbF9W7+Te5WxtbNfga1/h3XnuZ3Pd5WvobW735OZo8N/39Gxl63vx6HB6fPNgWV5v4ONp9Xhp/ed1ZGjf3PZ44+pr693qbuXecPj6ffttXm3wZ+3bZlz23NZWX+Pu6vNrX+bf7mJaXursdF5i5972XF9ZfutdX3NwcGdcZ2Hq4vFqYv1tY3Nfb/Nt5OFi+W9c4vhd93BraWZ7eHDo7Xl8a3Z48u/09err4N1rfuh2X/7q8PTo7v34aOnsanJ95Ot1e+3g1+D93NTc3uDtemVfVlBVUlZRTlFWXnVc8djXys3Pz9LP2Ofg2/xncmxZY2d1a2bv6OPn2tjX3N3b5Hr57l1jc11bcmdXYXdkZ/H0bfDh6nry8Gz9cFxcY2dXU2xpV2RuXm5xZXZrc+3s7e7/cW79/fx2bWhy9WZuc+nu+vPw5+bd7XTw6efk9+jl5+Dr6uXv4uDw7uPd3O3y9ebj5Hf3e3rqY2JuZ2z4Z1xw9XL1+mFobv/2aG7z/HRuXF5t8vZrWl90bv1wXHvr631k9/T93+ZgY3zw//Bxa+Xke21q/3z27Hjy5etud3hr8/V9c3vl6ndvZuv5eeX5c/vp9X5p7uN9cWlofWVr6PB0+vV8dPLn9W1p8XNn8e7qa218am/r6HxwbvPqdPby7/R99W5q9Xt0dGly8Xb+7nDy82rzeWvt/3vrfXDye/VwbXJw+/d2ZfTo7fV0+PZsc+5y++3m5G515Ojw7vP09Xjw/XTid3PjfXF1dPtnc/Vue3355PH77e/+ZfTvZnj8enZo++dvdPXu6v567f1w5utobeXkZFt2ePB2XWttcXh1cXX64OFsZOfm5m7x5Fz13HD1X1787u9mYOr89O1mbujo+3Zr9fPj6Wbz6/9xcf3v+evpbn1zfXVtb/zt9vny/XX4/XNze/l1fm947X5x+25w9/b0dfV6fHtxcnj3++94b/zu62xpbXj9b+zpb/58fHFt+HtpcvN5dXv+c3N+bXv7/3BqdXf59Xv263twfP3xdXT+ef3xen78e+7+eHp3df1+dnl8+Wtvfnz6+Hht8vj8//L8efR9cnbu+Pz18nl7eG3++P/88vd3/n78fX18fvP1+v5+ePT9e/dw+u94++/87n15eHH87Xp9+v3r+W10+ft7d/J6c/f3ff59ffP8fHb5en3z+Pt9dfr+cn708vbu/nH083p9fnR8+3z/eX3weW57fvh7e/P9/PH++fl5+fb9fPv9+/t7/ntz9v17fHp8eXX+/f3z+Hz//v729PD5fPHzeHn59nv78v5+fPh+df53evT+fPx+fXb8//x5/X149Xt3ff36efz6d3f++vz69P3/fnx4ff58fnV5/X17dnZ6dX1+d3Z+/334/3vz9359/v18/vf69/18fn57e/18fft7d3x6ev1+eH3/d3n8/H3/fnt8eHT+/Xd2e/99dnd9eHt+fP57eXx++X589v58fn19dn19enx6ff5+/fx+/Xt+/P79ffr4fn35fn78/f3//v/+/n58/f7+fv78/vz+//r7//7+/P19/P39/n5+fH19fv/+/378/P59fv3+/v59fX3+fn7/fH1+fX1+fn57fX5+fv/+////fn79fv////3+/X7//f39fn7//37+fv7+/v9+fn3+/n7///7/fv//fv7+//5+fv7///9+/n7//n7////////+fv9+fv///37+/37///9+//5+////fv//fn7/fn7//37//37/fv9+fv9+//7/fv//fv///37/////fn7//37//////37///////9+////fv//fn7///9+//9+////////////////////////", "/////////35+fn5+fX5+//7+/////fz+/v5+fXt8e3p6fXx4eP38efv4fP76+fHv7vh89/l3c/35c3b9fnBtdnRwd3p2//16a21+bWh3/H3+/Hp68/x09+7u/3Pv+Gx49fx5fXx3/vV3am57a1lp6V9ScX1aXnvq525s9GhYW15bZmpl7vVjdPP4+Pf339nd8F9YVU9NVmNUTVdXUE1ESV96c2T452hfZmD90MvcenZnZGn0zcDBvrzL0MjMybu7vLi1r6+xs7S3t7SysLO0t8HJwMPIuLa8ubq9wMK/vbewsrOytbaztb6/xsy/wcXH0MXM3tXu4ulLOjoyLSssMS0tLywqKS0tLDIuKiosKyopKSkpKCwrKCooJyUkJicoJyQhJCQgJSYiJCckJCwrJy8wLDMvMzc4PDc8Tl5cSk5T4MHzWGjWvsO6rK7AvLKvr7Orqq6sqKitqqiko6ioqailo6Okpq2vo6GipqujpqiesrWrvreenaOq80lJrp2bm7S0uUK4u6qjNj2UnhQgo3EdHjG3sLSgkrASFyUrLCvWo6HyGhUwSR6gjLpIHQ0pLi+2Ih0cESVrMtqmo5ulsK6+n57DNScqIys1Jh0XHSQmabO0sqGfJ/KrIMaknZCzuJ7IPCYZIjYlLPo8LC4uwp6fvGm+Zy8wO87bRcPqOj0sLDs9MzY4O8C0xcPdOEK/u6aepqzCXj03OTc7LB8dHyYvQ9G5vMHzaV04SdHLv9ffwMLDrK3Av9s9RtRkR0k8PTUrPvXtx6+osbO0SnLFOjc6SLexuuI2LikoZMpHOh9ol56lwyk1Kym/2rudm5eeOR0eJE22qbYuIB8eLdbsxNws1aOglpuenlgrNkauqLrrKB0ZIETsbUvRrbKvnJqn3C5AVSs7xXs0Hx01SfGolo6Sm64vJxwbu52amsMnIBYZMebLSlK5yGW42TYrIjfoxqunmJOpuLKwyB4mNhcQERMfKjpLLj66o5qWlJ2nvCEbHidJvay6tM1Hy0k0NEY+Wq2roZ+opl0qMy9GPk+xxjpQPC02Pei+a86ryky3qc0yWnVF/MpDOTFmq8lNbVNMzcvbOi0zSlhJvq9fMuHTWEm0prqxvy0jJCo0Wlo6va9KJy2rqbFMKlXTWj2pn1IhHSY9HiqdnaWrt1UfFCLXoKGcmKG4Ki4tHCC1nJ2vzFdMOi0+MGe1ZSsvxqy1wqKcsLy4NDBHP823u8ErGi0mGyj1m5Kep616LCheQDm0np6trVYrKyQy7h8jvsLl3bWl2DRuPE68SDAwIC32r52jtGBRPCvcx0MzIilBzri+pp6+RmcyLUw6Nkjepq14uNggHS5QSU2tprjB0L1mLd/H9si4sK5ONt5BJykrQrC7uK/OzatHJjPP52evnqZKPbCcqTkZHS4jNp+exD0wR0g2dC4cvpyel5j0JTLUn748xDYdGx4iHyi8razRrpmeTiojKDqvqUPNtF4uHiVZHR+lo9K2pqCZrDElLx42nKzJ2Tk8NCo1IhYXKrGem6afp0m3ncxIy7rSPF3OzstSOdUpIMyxpaGuvTtFxzqvmJ1bMUkmGycgFhxGqZyboaKgrFQuQbmurrhMKyYiI/SfprfcNy4u7sw5ONOfqTfTuRgW/8knL6mXo/tOeqhHJTqyTx0x/C8cGMi4ITSym57fVLKgvS1Vn6fBq7uuyiorGxcbGzh0tU1Wr6617re5Ki68+ls5y7crZp+zOB9KoapMUL7OvywfR65PIB30nZuorqKoPilJMi7QQEqvvLvYKDikuDsvMKeoLCAdIB0bPZKBh6oqLicfHBYyvk+klqCbnOXMzHk3SkAuOk03GRwu4qGfpKmcn3M7rTQUDx8mJa6cmrW6nJ46IikpKEO0m6RYO0s4Ucs6x0lIKCKpmqa+NCUQDBAmq6mekZu5NTWtpDAUGHy/vZyZn7tEIUIwKeg0OzpKoJygk5qyyx8RFBojRislQfewlpGerzAmHx6qoMK7KS4zNZ6dlI4wIcRgIyOcmkkVDQ4TLaWjs6KSj6jIoaA6GxEiqCkhLRgcKd2bnpuSuc+boTofV50uGBcY2jsuNb7vLb8wLqCfnLJao6mltblQMSYdICy1rUokxKJZJyesnS4iODTtuthLU8Cdoaesppe0WS0eSr2uziYlJBweGyXKzdwwUbqll5SdUTjFTte1s+wvLCwoKb6uXjpeLRwvRqKjbLy5ycrNxGcqPLSuvjo2MDPCqbivTSPNvd4oL6nHrr4dMiUhPibWSl2n3luqmJ66RiRWpJOTwSodJBQLx74xTDqpoZ+NpC8pINTNtaK6GxEeJzA4OrbMX6GQkZyny0xKwLQvQMY0LiwpPOlUPTsrMEM3q75nnJ+rQiYjOMdSrrjVJye0p5enP9gwO87dZjIrLCwwMjtDOSklsp2cmVg4zb1bNkRwxNs5M/vFtLOzwWE6Ii4tHiNITrKkqaTMLT5M87C1rK1OSN7furFzrNkoOiUuPC4rMUu31r6ktLSy3VJL0bfXTmg+LT031rfWrqCqui8tx89UXsw4Q2MtRiglUDHqtqKat83MOisnPqi9UL7Osr4rPMi0sysoKDEyNqaemqAvMzo+rkwyXE6/W0/CXMVIS7Q2LD2wrkQ/OuhKRcTxvLxFNkrAza2lXkHyTMNANi4vOzZGu6WpprSv7C4rOlIsQtk3PDlSyrKlsLHFNzEcHCk+supUqaGqv7jPMDfCo5+4SDovNWzlOFJkTsy/szckJi24uTIvOq+crV0wHiBfq6mlrcvHt6utsV4u3mdbPSovK0BALigpPUPByLqepKeurtQutbrTtkszKC/Hz/VSO03JzTctO8nbLj0zO0w/sK6smae8uNneLC+zqcxE2NrdNERMLCceLD8yMMbYW2XLm5u3wK7EMywzw6+vv1HTr7DeKiUsHSZZfrvDurdSu7NPxu89QCo/3lDCy8XCsLbCvsm0uWhJNi8tNjc95/ltOjLFsj48Ste9rae2VC9Az7vCu8csLFh30WlE0cO1xkl4S2rYOVPTtq9L3768yDAoNcZ0WLHK+lQ6Oz68zE3+z66ox27IYj8xKjqwr0YvNOK9xtM/P0hHRbqtyT5KSM2puMIzL0dA22vu8L2zR0Y3JjwpGyJJo6CmpZ6grr85NUHLrJ6nYzxLNCc3KS0yLc/QYS4iIB47ua+nq62dnJynu7xJQkX2u7+8LxodIzBNPDNc/727vbhG+7q9ubWxrq+/Py4pIj+3ub81KTA0Ot6wuNfdWWHbuqmwrKWstLfHWlA3KycnKzozKiMlNUG5r62qqKWwvLmxrr505HTOWiwsOkE/TDs1PTBvtbu/9WK/aS4968WusMu9yFTJwU5MzeZUb0JMQSkv5reyyTs2OT7Tqay95DpJWjs4NTUsLWTOr6mjn7w/Oi4kHyUz67izsLy3t089MSzuvUBTvcfNT0i0xDs8My89RuNAPcfCu7mno8JBT0Je81XGyMW23jo+UDkoL1K9tOt+sK5aPlrTwcXI6vHWv7S+XmTQSdvXZ9tZS0VAvNxF1UPT0smzt7poRvv2V0ddt9f+2TtRTDQ4OVqvsrOuqq7LQTpN4vQ8PjQ6X1JVwcBBTO9UybvavLNKKjXZ70c6VM+zr7pqLDVDO8WxvbzUc0c7PEp0Tk5BXcXGy8/T1NNVMzZczGM6zba5tdc7Mis17cdn1bG6wc/Uwfw5NTQ+Pz/E7bNZa59GStNHtuE1NDTNr71MPtnEOxkeTNucnrmaqX7BPqqwKyIWGjxXTGg5aquvtLG8yS0dQK+qp7fP1NhONDdBQUVF5LO2vrm7rLFXLys1LykuNzvW0jU+ZL2zt66wtbfffsLG0eJcS3LcPTs1OjInVbmqn6Ky7kE7O0zI0e5RO1JbamlASPL659bYa1rrw7Gvsss1O0nvw049blJVyOhO6VVC4GRHUUJLXNnKT/mwuMnV2MtKTjs2WU1CPkN5vcRGNTE1WVzZv+K+eE65qKe7yshWW0sxNjo5OzdIXk4+RMKnn5ucq+g0JyVAwbCpxDwnKSwoS9H5zcKuq7vD6khdWH1GLCg9uK6fnKjRLCUoJi04V7SwtK3MODlCPFZmVr/Es63Ax99NPT04O0bfY1nMNy4yN1NPwq6wrKCmw000LzlpwMFSPTf2vb3EQzEkJT2/s6ururdWOTcrKTFOsKW2vdhGOi9YurW0u8nJREfuSEcsMdg7MuBTOlfV+Fs0K0O8pp+hoq7W2U4xPExXZlntQDQ8NjM8PW7AxrK9ybzOwr7K0G123d3Nx8teQz9ETT0/VcvLdtZRQdjY88bJW05M98xtT/5t+VI8SVLNtK+vtrKzdUtDNzo+RlTX/kcyKDc6R1lauLOwt8Ktr7rCWFA/PtvY3F5NSD1NTkRCRlRz4udqy95P29vJws1oP0tY0sLgZnjad+p6atfBxWdFNzRH9sq7xuxaS+zpYkY8QU+9qq3B2VBF+vk/PVFk4vnyzs7E0mVHPEjf1N7a69PN+kA7Q0Ni1ePRx9HR82fE713e7dzQwsvddVxKSmZHPUhOZc7Gvdw6ODtGary1vb78S+rlVlZLQXPUT1bA1E7k1rmtu105Plhxw9tB+dRKQDhMysrIekU/VMK7ztPVS1h3ZWNJYeZVUFHKrrbI2VJNVUlCWebFy2BQPz5LedjJwtr6+F9d3cvt983P2VQ+Pj1KzsPJyW1Q+lw9PXXHwuVaSVvB5VZWPk3PwMZiaGprUT9QYmJeZ83T9dd56dJeddfwWWfLz9DQSTI6SlTIvcv25+V5W01DTlbZucHC3VTb9Gz7bHfe3Phl0dNHPjtCRj5buaelrLlmMiwyTsu/vcLRbmBIOjMxO13czdLNwcHEzPlLTD86RnzDzeDO+WltQ1nfU2NUZtNvzrnKRklVbM7I3lpCO1feyupfWlNqTFvCw8fUbmJGX83Cv+RaUk5fSlHWx8VgSk3dvrvBb+fG70xOXdnW5kZA17q7yt5QU9vs6lBOxM9g2PZuz1s3PNq9uLltQE1MQT9GY7qus1M6P0zdzltaxtTu7lFFRDw3QVPZ0Ma+wfVeWdLMOTZaxr7YVPvNylZBTuttY2Q/Vb7tRVvt0XRBTtjQx8DZQjI3zLG3yNFSNztL2Lqutfg+RVdGTd9u5tdMzNs0aLm8xeFczrzXbGA/ScnHxMpTRz87P1LNvbm3xldxTEVR9dXJwe5tz1BJakhg8mbOXnrJe+dOPVhNO0A5Q1rRraapsMo3KSpIwMLZbExIycc5MTgxRT1PvLu2cULlU0xH9a+wp78vQExf2kpKQ0A74q/E4FU/Ny5N3FXezLevsb1RdDkwT+/j2bi6Pzxg0LxLOvbJzNDO7GXeytpXRjdF709F38fEwb7NR0XPwM3QbVxbalJIde9q11pKZ+DU8Xto6u1LUO28s99ITk/o6N24vV5HP0JaXnPHxthPS01PZ1NI7sK/xmBJTUvEuGJCad3a0b3POUJtym5BYcnGVUTs6lvJW37NTU5HPk3Ev2M0PV5PT1VY1bStrbnsP0NORkxgTktu2+vHwdh1OzVezMnLdV4/Lly0t7zKT2d74L5qQEd+v7O5125DPU/FwfA9Pvu7rrHXQmQ9PlRG3rvFeOG6zT8/Q2zrZsTJ28vg285y3FtDYd7Sz1xh1FhQadtmTl5SS27a09bm0tZdUkhUZFRRet1TRVtLP1TQtr7f7ltGNi9Mvbu/x20zL0Bh31td3czkXvXKylZLS1pZ/FpBXehp/MrMWmPNVV7j1L3G83v0aejaZeDjSVjk29vUy9Ds3udc6c3P/ExKzszq1/FWPz18x8K3vc5IRdnG0E09Q97Q0N3hfVtLSF/Zzu1gz8dRTd1bRk160tlPY+J7911V8dDfy8dhVWtsY1BSVNnCyPpd6N9RSFRPcP1cXWvmaVLbzVPy2VzoUz9SZ+rLztb9UVROVHx55N9kY03gv8ZePUJabWnv89JlUt/Ny3VPUkt81N5gW9rEzVpIWdLL1XXe1c/zVU/4ys7YZUk/a8bJa1n859/t2M7cUNjJvrzd00IoMNCqp+M8NjJNWt3Nzlxhx3VyYE7e0+fv6M/Tejw4y8jexsR8XNxPQkpq0ONo2dvaTjxW39fXfFJPcc3P59HdTVReXPRd++Vbbdvx3cbgYHrOS01kSvfgVWT7z8tn3n1SaPLOW07Rwcpad/dMW2fKyUxJUE5T4dpk3MrX6t3aduPmW97M8M/HTT5TzcXkXODcX1tMWenPzW5d5WDewW9Oyb9gRlv4XT88S+7Y2cvgT0dgcdbIy8rgWm7wU0BH4s9VSGZl19Jp+EA53brQ6dDSaFhLSPBwXM3dRmnWSVXFxc/6S05mYN7C0VZSSFn3Ve3Y1MXOX0xT483GalLJz1A+Q37Gz93L5z1CYVJb187Kz09O9+9OSd7LztPP8UxDTO3e1N9bU0tDVuXX0V1g7HtkZlht3l5YbHrP0FZU/nVWTvvP1Hr3zc5gXOVz187n2d1e5OpU28Hc+vRKXczXYWLdzeBRTlz1293Px8nCzVFNUmnV1N7o61lWdV7px8/m297PY0po2txmWWrl++9f6dRhVVdo99jp7tjM3NrTXevU911aTFRgbWjsyfpeWFByaGrvbtnQ/dJb3/tj10tm2OfcSknX59leWuVz42ZYRk/WbU5VZX5r33zt9OTfV1VWadHgbeX5fnxu69F+UVxtdmdc7NvU91/Z2FlNT1JbfdzoZvBr/vRpaulxUFp51dFeWXJp8Gv35fL2WktOXmp89t/m7flqV1PY4WXhXm3YeHpdXuvjae5pVFbnds7919FJ0WB121hdXk7p39tTb875z+Ht2uVhYtn/Yuda/eNYefj19el7/trk3Wt58XNy7Pzm3+raZl9593BaVlZZbnVqbujoYHzd29rtbGVrevl45G7w5m5zbW7b3vLgbmhrXVzh2GzQy2ZfVnB59NvO0vvP0eZeYXbv69nZ297W7E1zcE5VWOjPzdfa3eDgXFve4uPnb9bP08xtTd/hX05MUObX2uRXUVRX6MzXy81mZEo+Rm3pYFzS4OrmU2Pf0MncXu/j2Nl4X1VOYHZGR09a3M57SFb17vzd0srM9OVXZ+djxNFQ4t3sfEBHXFpRTFlpzcjbb13b22huamh54+hp5fxu9VNrflj291hm7NHX3d1v+83YX05TTE5XZVpQ32liVE/Z9lvX1uXq7Nnp6GBh6GZzUUdUXG1yY2jd4F/bzcnJ8GBcWOhsa+nS50pHUWnr3dXq38zT61pZXVFVW3bSycfc3dvXzux1XFNUYVxZc/793N1y5+rw9+Df7m7uyvHtztbLy3NYTUFIRlP5zcXGwtRgX+dp6etjY2n9a1JU+uXxX0lK08v4413exPjc32jVaE1cfPpbTUlS3+HuUlLndNTY2MXU4m3+2O5uaVxZXF94Ymxc49zr1G9hdvLa4NfWbW74WFxmVFRf5uj8bWhtXvnn6dfVc1r96XF0d+Xk23lbb2NZVFdt6e7qXlR55mth7uXqY31oVevu699p5NZvcHfpX1DdzuBeWlJPXXfpdWhl3uVUV9jPT1ft2Ovd12dsddTfen71dezs6O5a1d1sbFdg8tzV2t7f3OlaTV3h4+Toe9nYdWFd3dLpbntu6eFfVHfe2G5S1Nbu/WLt3/TqZmNvc/1ZWuvn5nxnZV5nbvBg3M51fWRc3tzeeGHi4lhLWubf39zj3mZVUkxg8OJ5aHf7cUls0F359PvcYVJVTWDq917u3ubS/N3Z+3JnWt/o5t1c3H5U3+3g6Fh07fPoXmr5/nxk/9PR7+libNXa3df9XmZs9Xbo2u//Z3dmemJg6Gzm0ev07mNaWmXo9HptbPt0aPTXe2tzYOnuZXB0ZVX2fFNfY+B3V3ji8nZaXWZu/Pj6buv28ehwbuHd6vfa3n725ehweufL2mfg6G5OUvrqZe/gZPx3am1sb2/k1+3z29L7TnRrUm3WfvB7891r6Pt2dFppcGxcU1vo+/XY42xsafP5fszW7GZk9V1Ra/Tw2N7Z2/V0Z/pde9Pa3uHe1mliflVlbvHbfXnlcO/f8tp0ZNjhefdtcO11emX6XFR7aPtlYuJ+ZWhVX35+b27i/m/zcWbd/WFgXePlYmBgVXlsV+z17eFeWODb5/xqe/10bHZ3bmn66ut8evxVYeno297f1GVc9nV9a3vobHvndHBsbuzl2NrZ2WF1bmbe93D7ffxbX9PY9utX+Mnp19lr6V9ed1r48Fpj7OHe/Wd4a1Nt+GDd53XvbHX+a/3q7Xtra3vr9XNkYWFcbHhq6t/zeuLjb1ddXlZ71tPP0nRUTlhaU2h2+tzZam/v6ndXeuXn3d3Z2OXyXFhtWWRda9ja2NzqaGpyaHD26N7X5/Tz+W9lYXJ+5tHa3Op49WlZWnPq8Obm/mhebmlY4ODw3fDsdF1g7/x5bltfX13s6X3c33V2YGdy52pffVpneVtq62j/9vbw8OdxcWXx4vjreXd9cPng8urscHzn/2Zub+pta+Dt5/5u5mny32f37tzbX/bg9vBw7+Pp4HFo8OTl92Bu6ub9Xmrj42dhenz9cl1p5eDn8HdpYPP+avb872hZa+vub25vaHX9ffZub/5xd3vydmz+fmx6Zmf+8vf58ev4fXx8+Ozw/X74+e3tZ2t18Hdw8fF5+3l7fe3w+vBv+vR68+Z6bfT9fu7v5vXy+Pb0a/D2c/xobX5qa+7wcWltfXBy+XZofW5t+e17bm17fnJ69HZec35e+exy9W5q+vD3eW5rcXlyeO36+ej/fux7cHJm/ez2eO/yeu3+aHNu7fF27OT0anPr7/L1eOzpc+/6e/vx7n717ffsbmPq62nx6vB9auzo9n51/+rq7e/q7n59+HBm6Xt07N7QY27obfFodXtkefDyfWzl5+3j5+h2efH9bGxgeORx+uV4fPhqa2picvJtcfnwem1+Zmd2Z3Ht+vl3eX5jYGZpb/Dp8P9wdWhdZ21pZmX//Xzs8Glu7u/29/P+9P7zdGnr+296fXj2/Gp5dnr/7/577e74e+v48vlr8+59bG/69mnw8O7e7+vqfGr1cG7w8OX8ePXx7ev+7+xvfG5t73r+6e79+/xoZ/l2bnV06u14a21r+vj45vR+c2pueHlybPh6e+727PTx8WZvcmRtdHn67/F6e3x9+3fv93X5ff3+dG90eXr89vx9dnXy6Ot4bGtt9u3q8fT9cGhr+vX38Px3+vT57O1+dXN5bXx4c3x78ur7cHv6bmz8+O/w8fh7eO/0bHD38Oj7ffR9+nR86Obxd3D08vrwfHzxdv57dO/ueHB8/fp6/Xv38H7z+Xn/enj5/XX6fnjzfHF7/n57fnl9/nd1eX14fHRwbm/+fnV3eHFyfvt8cHt+fP57e/z6enx9d370/nL+/nl+ef37/Pz//fv5+f59+ft7ff38+vp4ffx8+vj2/P13fPj8fX74/Pz/+H51+vx8+n17+/n7/Xl7+vr//vz9fvz6fPj8efz+fHt4/v37fnx8e/z5fXt++/58//77///9fH39/356eXv9+f19fX16ffj5/3p8/3x8/v5+ff58fPv9ff59e/9+/359+vz/fnv+/v9+fv7+fn7/fv5+fX59//7+/P99/3t9+/39fXv8fv////x9fn18/v/+/319fv7+fv7/fn5+//5+//9+////fv///35+//9+fv//////fn7///9+////fn7//37///////9+/////37/fn7///////////8=", "fn3//n59fXd4fXl8+/j7fHt2dPv8c//y9+3u83Nt9fz34ur39e3wfPvu5e7+fv16c3xyaWttfXxeYevubXzq9V5fe3188t3gb9/R4N7Y3/Zxfff35eNrblxU8PdfW01NWFM9LywuOEBO2bmuq6mpqq2xucO+saunpKWpr7S4u8Peb/r572FFOTMvLSwsKy0vMDM2MSspKSkpKissLi8uLi4xMS4uMTQ3QEI9OjIsLjAsLjQzNzs4O0I8OD9HRVVxUkhNT1/Nxs7R3/j798e+v7y9vLe1r66vq6yuq6usra2rqKikpKSlq6uqqqWlpqWnpqSkqKqpra+srKqqrKqsrq2wtLG0ubm6vL7Ax9XPzMrExdZfUkxEREY+P01SSUE/PDk5NjI0NTI4Ojc3Mi8wMSwqLS4vMi8tLjAwLzE1NDM4PDg0LiksLTJCVOhaS0s2OD87WtfLusjS0UY+Rzk6UkxFW1VazLuwsru+yVVIS2/U1Mi/yc7F0WVZ+8fEzMrHyb23v8u/u8nQ9kVQ2uTX0mZMatfOv7/T9m1JQkdDSE5Wbc7XXVZGQk5TYX5VXkxHXmbV0E5QS0zSwMFpPTk/Qj9BSFFPZc7dVlVESHL5zNBXPzQ3SFXVwdFgSD49SF1qz8C3tMPkSjQxPH7Q3snMUUlCQvzZybu9xNtCQlj5xsG7x9XD215KV+JkwbPY2Nfj1Vzjvr+8vcfXbPn74Nfp287O1MvK4U/+ymBPvrrQXGTGxXNMW1rqzHt203Lc0U5lzMO6xHZ5TD1V+O3Q/1XXzMXNeFNAQ1zTyN3UxcW/xttCODk3SjtEt8zKuMCyzD5DMDnUx77IWElNV0xkyXRg6Ur2yXBXWHbayMFdSEs/Rjs0OjE+2Me2x0g6P1PysbNUSVZoxsPEzTosR8rSzs3B7D/sz87L5vZeSz41NzdF6nLQyM/Q99TMeWTiycvmVUdQST9KPUHDU0f4UNzFuq+43Ht3Z0Q9SD1J2OrWx7/AVD9ER9PFw7/oTVdaXmlLQEtVSkjPvuLKxVd+vmhfc0vNWzVcwsbKvLjhPVW5udvryb+9v0w6LzBrvbKxt886PlI7a8beu8JX3cjcV0M7Psqxt7a+TjJNzcq0sv49NjVX/PnOWzo8VXTf3WlBRXHItK2wxEI3OT1cz81vSDg/TT5Rzsvh6sqwsuM7MzU2Z8a/zFRg8kM6Q9rC1elRPlLc2sXea9P4bFFLS8670lhx8cCzVzy9vc3CWEZFPkXgvspTPzgpOrGrxlvxQnq8ysJUTrG/QTswMD9BS21rtqy+ylgrOq+47MDET1HTTke4wkw+LTIzQMC8usLnzuM4SPLgu/Ja09VaM0NCKy53ytzNzehRzbG/YUzOZD7ErLBuOlpdRbrLQE0yTbfUxMI6MzI8uKqnueHOXd/MZTYwO0vKwM3F0ta/wFRCTtTMQFvCakA23qm3UztQREtqwbvBzmm+x1Q5Pba0RDh1vrxbx7g2PEcoKkG3qdJIPjjdvr3MP82+SmFZZbrFP1ZYPEGzsev6Sry8Pz00K+bP68zmqbE/UH7KRyo0Q8O1xLF8WbpIPsZkXDg/vEE6PEc/Jkytv7Gptb3ftrlORTvGvk1MKi1KJjDt1rO1rcA63Gn8uevrTDVM3rS7ZbvBV0E+Sj5Yvzg3ua2sZznl0z09RT0uMb62uME9OTrXrMNIwLK4Tz4sLszxw65+Li4yTsu/uWzCvb2wTD9QyNxBVzcuxq9H2KqrxLq+Ri0sMzW4/mNWzL1Z/TSvps5MM7SsNSQvKSI+q6taLS/Fy7imoKXlPrKmpq61xSIlPstBGSDpLyxEq6S+O0C/uKa4vUwmTspT3zYrND0uN9DWqqW9tZ+frMgzIiojHFm7ubA8NEjBpaK3MDtPLFGwsd9PwTkkI0VkRFCtnKGkaipOP04xIjA3y6LNXzM/sDslZbHA3tC5tqWr209AMVOuxkHIOj3DJTfeMk2rzb9uNKuvW7vA0DwqNG4qID3vR9avoq5KPevPME+1rZ2kqq8pKC0oTjMiMDbSqavOu6U4JLquUCsutrAtu7RdxT0jJy/5xLitu6q6Ii/MoqDHMCkqIzeqnaa9KSlquKCyLyQqTN5D3DceKbihpa2lwVU5ONpgOUq65DYsLTs3LiTqp5+f7TA9u5yq+L+yRBooqbZEs7ympSkRHTRFP6ufLRk7sqSkuq9VJCi4oajXPrWvM0nCPUg/LCLAnJydwjJCNMi/raodFzm4MBYUNbnJsJ6owylKnaq+x7KZoz4+PD0oRNMwMEFKKh8nNJ+To5m+Ghwo5VBFrkX8prI8HSUyW6mfnqvHaEIy7qnOvWwiJzfGOSAnNsnSXLHQVC0dbKeaj5SeNyE9LSwkOblt17xENC4rPsCxray/SCItuMzPsNIuMdiwrM4wIG6qSTC5lpGawh0gIxUbO9erqZqOvB0sOOkrKdfKt1srLzctMU2tp7jKUURV2FDEtqyenaJZTz0tYz0oJCAkJDLISvjA0KujurOoRh8iZKWkqa+xLBkeuqqo0bWcrbw1OVweGzwsHCCtoLKue6yxLSQaIq6el6M9P6qtOUuxv8s+Nysn0rpCGxU7u8uerlDanJKqOxEe/ixDMxsqUylDp5uanSoPHleLjpGFkqwcDgsMHRkdwJePsxcZFl3Ct5SOkK3UrMI1y6eqFQsgxKmuqp6ZqCQgHhUtrqM/GbyQny/uMzksKLMfGkWQjJv/G7t4IyApSDM93j0rMcKuJyz9uJufmKR6SylRojgQFyc8OSa0oDA197mZkJ+4LTXBqaQvHS9JMBslvqahx7hKU7UyumBJXc6xNkQ8PMgruJuglrpWbx4sMh4dHS6mq0siLsu2srqfptbXfLz4xtNVPzZIRi4mQzTstq6Ywz/NHx0ix56inMEsOWavrC4tqqpSrTIvuj1QHBEYL9R+mY2ZsMewpqiepHEkHBsVIzxrLx8cKnHetaGiq5+ipagz/KWvvT5CISInGk0+PM/9Ljy8vqmeoSoaQ7ieoceyTDxGJHMdEjBBrCcpqNG+q56fnIyKlzMOEAwovixhPjhAIyMqFx20lJmWjKMwTXtm6MykqrhLKxQbIxcuvaKfr6KvJSm+RbjBuKBKxq61pWAqGw4US8ukoqukpj0mPCqbrSOSmJirJR7TEhSvvyonKhkZLJmRm6qfUA5Xpa+UqxoPGZWPpTMeMh0fr6mejrkcHB00XjurrcJZv/EgIyTfpUM7ubqnnj8owCge0iy9lpaeKSwvIzmy5yYhLW23qpqdqJqtPSsSIVnNoKMoFC9mOUctQLRMtavoqqiipjUdIDvVrrZJIR8qPr+5sqSxqLZAu0y2nlkiHh0uztXXPC3vq7ZUyaKgOiI2spydoq0tJx4dHxtZuK2hrqGlPCtFv68uLLFEQMDDzk1nq7neUjG7S0WvTS4xQzvKpa3U0r7CO0RIK1fIRK+xqK06NSvvpbcmGyjJrFYu8NFDPL+sr6571jcoTS0xQjLO71BGtr4xN1a9u6e2rsMmJzC5yh8eJTaupp2pO8LcrrQ1LzRGGy+oqqPE2q7IKSIvxUonQbqo27WYrLDOUnsfKG7RvtFbSb+o4ERj18UuODDTrLevxrrPLDlZ1jgzP+zCy8e3u61l3LC9uDgu7bK/NC4uLiIlQDpIt6meuT/D4Ma/xaSh08DQLjArJCwiKTxdt6mqrrxdQy882K2onp6rQB4qLh8cHuCns0rfsKvOMU69tr289da4saqtrDkjHh8qOEYuLDrar8PHuMiurrmv10jGuLrpKyYpJikwQ1bGp7PNqqexaDg5ODpebq+vyEBA3N0xJzm6oqi8OyZI2084Hiw7P8WtoZ64PNuupqfS6lAnKizOq8DhQXOzyTomICEp56efm60tOby+fSw6u08+xNItJzOzrjY256+WpKacxy0pJikqKixjRitIp5etIxwYIpeRmpzENy4gHiotKjHCn56qsU8gHR/BnJeZrrg5MVAuLiQdGxcyqqiZnlk5uJ2dpkrJ3CEcGk2pt1Q2Ttc+072oqjs+KzLIOem1OTE0SrGird9YQTu9sLq0wDkhFRdEp6qomqPPQitb119lPjzCuD0vKT6ow0vAWV5kXrCp4yMjRLSnqatldEssPVXTSyomJmyinp261LY6PFlTzbbGvr1LKR8jJTLxOkO7xa+dl5GY8C8lHS1Va8SzLB4sKzE5IB08t6GblZWYrOlJJzEnHRkd56isREFJ2se8r9syOdnRz0eiqLvjOq7fKRsYLa6ckqAxJCw7McvaR9zNb0NIMzYvL0y8pq4vN2hCrajHq6K6W0xvwCIfVS1Luz+hnWMpGzK40tjhXrq3srzGXC0qJ9DEsaOsqMI3OTiovyA8LU7LOzU7vENQumKqop+iMisnI/+rmbAgEhEwqZGRn8IvVTkvW+att05BN1goHiQnT3D4wMKxuL6vwr60uN8qJzTLqqK0UEoyPVI3TGlUU05JPD5eRk+xrcBFLS7Msbu0q6nHMDA7R7O1u9FDPTUzOLmpq7ToPkJHQkk41MjEsK3IKSAqQtSzv/PdXUI8RfXEtsW+xMzK39tW30k6PEXewL7fOTBZUn2wu0w7PNrNfE0wL0HKr6+ryFzUSsi720UsRsvn31HcQDAqM9jWTTncsqKmWS42v6vHylsy/lzX5kDHzmFHPl5kRicoQ6+dnKpELz50zEk6wN7Xr7h0TU84R9pJ10kyzO9RrbHk5k7myMxPLzxp0bmnwUnQWTw8PkdX6Fg+ybPJRjY/1ts+Mmy0r6GrbmXKZkU7LyctPzy2qckrGhozp5uXn7rAOTrFyNY/T7xZOj4zJCI+UL6ze92/qp2tQTpZ+93PRT3hZEBJTk5K3W49OzctKzinko+YwigbJ1Q+bPA/VU9HzsZAMSsx36yktlo5N1jUyavDWkgvPUlGOVG5ubzITjtQvMVSYEfsv728y040O09BVb68VlDYT1Hcya6qyC4uMkOvrbvAWUhB+73CYCIbHzSvoJmc1kLVu7rL+0ROS0bsytg9LiYrRjEnK3Wcnd0kK7WnnqC3TSw1/su9Wz9sX0k2QCooSlzWzbm2cUBhvbxnYE84QGjFtcFAM1Cyoai8UTErMl5LRz84TsCxr7fKX0Q4OsqsrmJP3EZN69XOX1hHSUpw023UybeuyjtCQ0Y2LDe9qrA5H161p5iguDIcIDDBqrFuOEY4Nz8yS0s0Or2zebq6wa200uDNYDxXS0EwK09jzstv8UJyXD/bU2u7xejRz0hjub66vHNdQTlJZ9PEtcVWOjVAVeLtQj02Q8zGr7DDvcW7X1vLZ0IzS8Pq0cxNy889NkrVub/ov7zPOys27N1X7+vy083K0F9aQDE6y8O1q7K32DtOXzk1TN3Pzk5bzlJJODFFQ1+4srO7y8XgwOU2Pzc3Xse2v0QsIjyupqy+OStysr1LPEPBrqyzbjc1NTpGT8rK5+lT4by811M6OT1Kuq6wyuvvOkrsT0Y/RLGnvT08R054WsjuQE976FA1L06wnpyzMyYwWca91ev0SG5PKzY7OUE6Sb6mq8BqQEThx8vL2O1KOz9BUsPxRExDxchL8upXZM1wT21Qzr/Cw99cXE1ATUw89m068cfLztvN6WRPVce/xk9Na2vI0vvyTUZFeL2+3z9A6i02sqmhqWQvOVxgR1xHzbrG6TXxtNRLPzA91rzH58PBzE42PszVbr1LNdjtTsjFcErFyFbqREdt0LfpaLq8zUU8VMK+Wd9FNMS79kVOSkFeXevAx0w3YtxvucDEzUp3YeTHWUdVZ8O5v2U4PUlNYmLNsbC5yU4wNk1ixHxHbj9MvsbNUEB8e1dLSFRQ4bvJa9dZRN3IbeXUZWdTR/C2w0AyO1/STUXb1dfH5NzKTkznUlTU3/5OU11FXtDHzF1KR06/wc/Mb1VCRVrsSk/z/U5h10VDTMKmprllPj9TbsHMRzl21FdPPVlfLjXLyL+xtMTO60VZ1U5AQHrlau/r/FhbzLa/1tTbXf1ZOTzmxMXMVD9ISCIdUaecnbI+OH3btbFIX/RLz/VUSC4sMknS4MrKas3Lzc3FsNQ0WrvpPENOSU/Lvl47PHu9vb5y/mJEyNG/v0/G0un5PTYxQkFCyc/WynHj1+BPXsLDvlQ9cfnY2ltt1EpANk2+yMnITm69WV9g5OlNTmze4VdRRknOysfV6GxHVs27vshkPEjuS09w4uNqzba7ZUFPbE1FPuHSYMm1vz0yP+KztcDNQDw9SN7d/js9X09eys5NMUm9ura+2s/oWGJHR1/c0PtMec3pytJLX1xKSEFVysBta9vhfUZf6tvN3z88xay1x3FJ0O1KRzlUyttjUkzbxtVd7cTUzd97aexuStXZU1vc08zaTv3qS1Tf4m7kz97KxOjhSEpPV+3Sx8puUltc8PVgQTQ9z727u9tHMzFF3MbIycLK+VxOVOBoSElJecHC3FE/TmFVXl7vXVlU3sXT6OzwTUvnxbxmPV5wctdZ58nP5UxHStvK6vHbx8XUTz5X3mZb+OrZVE/dzsPE3WdQafzt0FdBUW/33urt0Vk8SeHK1uBiUuFbP2jlxsps3j03b9ndvrrJSjfou77RSjYwO8+9zbvbU106PWLc5k1Aw67P0c0/S2RVbljEvmTNb1jHzN5WREfZy8a/32ZLRUjPxW/wxcfmV05TTVlZTti4uz80aM53X3rp2s3Z3NH94ODz0nN86E9GTdj1WVJmx995ZE1yZmD128LX2+o+R1VHTElduMBv0l3t0Ffu42fQxNRWTV/izlk/Suv9Tk5j0d99W3DF3lls3s7L6dPVXmFcRURJ1rjI20/td0PaYNq3dvrJR9DDW0Q9Sf1sP1ln2bm83UA957652Ebe21dPV1znfFtuYnNrb+Te7cnQ5dP2RT9s6mc9POi9y//vWfrJzU9Q59LyPUvT6XNWRUng3ujEZj5Oa91v5MPL22vuXk/6WXzN31ZCQk9eVHzCytfxfdT629/Z1nHux8xdOkNaOe+5xVdMVV1ORd7ax7y7vLnG3Eo3RE5cV9/H/lpdSkdRVlx21cG822bwXt3X6t7L0ExBTVPVzVtUTDxfy8u8trvSSjU8SF2/0MK8Tz9BTGLdy9XV6fNsSD7yvdlZurXO5zQsPl7OuMXPtsHyPzhKPC4wXKieprBdLzhHNSw61KyovMnMRks7KTA+S/3Zu7WwvD8qJDD5saSvu79DQTYlMFu4qLBcNi0xRk3bs6yy0jYtQNuxr99PX1A6LjFLtau47E9PTEc+RNK4qrk8P1fnwMpgzr3WQzc2RMS/6FFQ0MLLd0RH0MTO6tvVQlDKXUnUwc53Pzc6OWq3tMC/vFpATz5Ac0/+x2dKSzxI4d6+tMD1XTw7RzhXyMXGyNlk5E1CR3n3y7K/3d9NQv9WREVH7cTJQni5wfJbzr3C7+tmUlRfRD7qwLtePFC+vExCWcvAx8XUz8xLRljvxNvO3FLAyDsxN126ydjC7mHO21xa6dfO1lxTWFxMRVVPTMK3aEdL2nRH0cvR2fxMPknd4L688HROR0FJTj8+Vc6+w+HYX09mWFvj1ttQQ21XV9xnQOnFc9302PVJVfzR72jgd2pw7V9N/dn8PT3HztrV2sjvVVNMSv93+eTbzc3CcmD6WejK12v6S0pefM/I83Pca2ViS0je5djPy8ThelNF3X79y3TmX0tLQWPM0tnO3GfW1VVWV/DTzsvtXVpgTUXvfF7J1FVVWOTX7Vxuz87ZflJp0Mvj28z6audPUs5gQ23VzeBe+/31zM3c5fb97OFc6udZaeVpUdjJ6Wnfe2be81dOSHfd/L/MTE5KX8fKaFBHT97n7/1KV+pNUlp16m3cZldoae9hXPJYW13l1l/Q91tgVlBU3ers+/J7Vlr5ZWb18nhY5/dd1Od35OhZc9d+WGjK4HH0eO9tYldUb2/d2OjN017x3epeb2BLz8z+2t/t4Or42trX+Vr93FVJ52Twz3FWVE/Xz+vLvr7YRjpUcldbVXH89M3Wy87zzXVeXEJcS03K/llIQ1Fm4NbP2OHMyNNYTfD4P0RPa9TN7vTQcmhzz8/O0FFMVkhOy+j+xctbT9vWUlBc3La9YU1MPThgw1bSqrzN7Ub350FXVFRcTL3X9cv7Xkc8TdR2zcLAv9JaWd9i5W5t5ulIQ+pj62h53mFf7XjOvszg/9jbZ2FEUcTwVFlBVk5Zwc7LzHtYRU5FP25bzrzDwWdKZk9O/tji3dr8T0zZ105MW05yWlFTU1Bxzs3a6tTO0U8+TlVIQ1DkzczK1+pSU/pLQk9e5dDMzexte0tNbejU0PrW5vTQX01jV05nWl/YzdPX4NTRUtrXbdTs4s1bX25K7G5P6dXFzlh1d0dz1XrUzdLrT19vaWxjU/DVzv31bE5bW2v93M/RamblVVj46Hbn5NrX6fFnXGfrfdvyU2BaUFji09fY1HlkeGJi4eru337R51d0bVzm9ufXXGfp4OZhaX38bOLqY/zU3G/fbHnwXmtta9JTSsna2PBMx2dC2thp2XFTXF353nxf5fjk3m3f2mFXXePdW2TpZmzeamd67/Bpan1x/vlo5n528H7r+nl7af7laWZmZGhpWubda+hnYPDu+Wdu7Hf73nrnbFtUWXtvZO31/d32eHZ17/dq79fgaHrzam1l8uTb3OXv/mFWY2Rq/ubu6tDR6WtuYWV78d7b6nNuaWz37Pp4c+71cOz1++509u3k8HP+Y2zvbWh+5G9l6G3qd1/kcGfvdmz4+d71aW1k92dncH559u745uzo8m9v6nV67mhsdn38bWz4623v+XrjfXh6cPbj4+3n7vXy82ltcvh3cPZtd/px/vBx9PJ76XB4bmX182l0+3XvdnLp9HVqW2toWnF469zvd/ZpY31sXXr/8eNyXXFvYv9mY/rr/2Zda/ZnWmF62Nfi3d12+GBQWlte7u508Hb+/mz7737h3/Ld33X9aVtYYOrqbH3o3vBfZHNz7+R15eb73f9obn72d2jw4dvW5nBqdG9lbG7u3Nzwe/FpXWN9a+bf7uXsc3v+bPNrcePr3u9re3r/YV9r5N7h3uHl7ub2bPz5b/7s6Or4+nFy3uz53eP3/W767G3o6Xl45Opudfrr4+7r+GdvZVtva3Xj7uLhcHtxZPDe4uTe2uN2b11aVk5XZGn7d25vZXJ3eeTo5Nzk/XplaG9aX3Nr+3Fv7WxiYmRqeHxzdnZwcHv1efzx+vHp8fft+nL1/mppbnloY19x+XT17vT7c3f8/H1+9vHt6O9w/fH06v527O/+cXB3d3d85/p+eXD1enbs+Xx+fP7+fXv47nty/Prz/PT5fPp6eHx0c3h6+fJ+/v599P55+Ht6fHp5dnZ9dGt6+fX6eX7z93j79X79+/X9ePz7+H549/55fXz+dXn9fv98dvr3e3x9ev59ePv7+/n4fnl9/P36+Pj1+/j+fn17+/3+fvv3fnr+enr8/Pn4/n3+/Pn7/fv7+Pr+fv/+/f7+/vz6e3d3fP39e378/356fP37eHj9/P58ff39fnt9e336/f39ff59eHl8/v58fn1+/3x8fH59ff9+/f9+//9+fv3+/////X5+fn59fv9+/v9+fn7+///+/v7+/v//fv/+fn7+fv7///3+", "/////////v/+/H56efv6/n12d3367vt0/XN3/3r/dv94cG/77e339vh8+WR78dvN19npXVd63ujczexVZF5Z6N7V52fk19jb29jh3t/i+f7k3m9VbW9sa1peYXhqVlRYSk37c1lRSTs6LCIcGBcYHi1Nr56alpWWl5qfpKy0vbWxsK+sqLCuq7vPbVHOb0pHU95LNSoiHR0gJSQlJCkuOVMrKy8pJiopJSMnPr+/y8BUOzE1va6uyTc+PzgyOcmpp7TGZbOs37PCraSqnrW8xketr7Odq72ovr6/q7TotbPJO7mWlputNTc4Lj4tP8XDZCoyPy4w4j4fHyAqY18vJzteyzgpRkMuPSknNT7BqrFbLSgbFSBIRs22sKW+1re7qqK1vs9VQC05xrCpreq9tq2surCZlq23qri5scCxu8Wzw0cuS0ZJS0E5UDxXp1gydcD6wl1bt0Iy18kpJVxdLS80LtwrMbhIOjtYXjYsTjw8v2POUyY2TDRLPUCpr2Y0JzroTcPZQyc7mpu7OCbM2CJQP0quv7W3N0/kWDYsUcmtvV/19tvMtsYtNtXPtjVDzMmuR0pbKy/fyq1aSL1ZadNot3lN0ikfKzBEyz89uquyRe7UzrnC0MG8qKY7L9e0q8G+tdTxYDoxLUq6u62qo6vE0kNLW7CmtdDdVyQhXbyyt6qcoLTVQ0K/t9e6qkwqIh0vQTw/3ry6srDCsLBOSysv1ufZxLOmr6+krUocHC8x0sbJxsa/UicUECfDpZ2amJSYujMmIDwrIiYXGzRoaLmgpJuesbPQ2DAdGhgbHzW4bru0r7UtOusrKy8qSNOtra+mszcXDgwWupOIg4mWoGklFwwOExwpSVEzUzojHSRFpp+lo6Slrqm8TjXLrcdaTrr1MDosNFBtu9DKuNBCODhHvr3VxVgyLS0wKCk4X0narqShp6zLO2yyvWE3UTssP1ZKRzApKDu8sq6wvKisSDu9pJGcNzFBHiciJ06xoKqsprRRJyAuYa6fnqW04k1Ev66z013Ev7asr8FSzrzH3kXarsbLPywkHikwxa2onZ+st7zfOSgwQNeloKCrwuFaPDM3LSEhJh5AuqSgnKEcJaaswjwzUTUtwLG8q6q6ODFr7GQvGhkYGClLyb2tmJWcr75CP0ktNh8cMxwVHTGnkpWoODhPKjIqJ76Yn8VDJBgbLx4kxrWoqbWuPCxiNR0oRdCjnbKzrjkiLzQuvqm0tU08MyAZGyPmnp6kpqndJiXspqKspaussy0mHhodITvEqZqeqbl+yWhoMESvdUtCKB0gTb6onZGUnJ/EOy4pTp6mrz8aGxEKFie6lpqUkqK3vKq0np5oLSAaKj5FrvMgIhwitaeel5zK3z/j2OmqxTX+7zYzPSEfKiPPS0qeqq+en5miNis8HhIZc62ltD4rSqenxrW9OzEeI9edqlszITVWKScuOzWkn7GjnqS7IiS1OR8cHWmnlY2Yry8bEAwUNr2blpahuzreKxoZH8qgnKErKto+ICFzrbMuP6yxrqS5VrGit1Nh2zYcHCUgIi0xv6a1pc5GoJ6kq1I8QTtEMUQ5IinooqfEZG7B5UhUOkPlb2u8o7xWMyc+5bq82bncyEXHqrC4+0dTNTpLt7tCNCpHt7rBP8GrfdV6PU5FXFhWyMPFLy2snqi+XXPkeMy2sbRDHyAkOMq2raSpcikqLDFOUd6knae5OitAOS9esaOiwEFiPi5fXjvCtsw0OsR+RTs+U+LCz8K7TD4vJDXDuq+zZsvIUkR8vFc2NjE2XfI+ONu8SlPkVNrEur3XWC86QC46Lz9jRfBl7a6uxc3PT8u1xk40KSgpLk29tuzewFHOq9VTTznNt7eqx8+uyzkyLjtI9OFXxvnwzvXIx+7XOiguUdOuoae9bcjHQT9PzE01QThjT1DGQ2bH27mzu8vcbUQ7VLvZQk46Tc/Av7+xtse85jY+PzAuNEnPuMPIqq7cy8zatrrZ0EU8TzAyTjA53O1SPjI/uqaostC9qcJK8ENXyNtKNz/At9jWZC4vSNjoWcnLPz1Kz8rAyFHIvMOu4TlcZGM8M01fRz1qeVnE2e5iRt/FZ+bcS8mzxs3K3vZPQDxKyMZENC0rNzk3MzG8r8K1sbGzx+5KTsi51j1HVzstMjcqPVU+vravrr+vrb/KQCkrLyMhMktY07SvvNbHu7unpra3t7TMMTUwJCIjIy5j/d+rr6yoy7Wss69YPEQvLzFI1X5cSvPeTdjIzruusrzEbD0uLjdAWs3VW03gxNXHr7G+xNLI1Uo+O0TvyNhKUDVExkxg1FTMSE6+1bm0zdy7psEuPmV5ZkVIPk59283Utrtn7UvaurzcRlk+NEA7XPbturepqre/T1FIMjpG8ttKQWTP19TLyXw/Z3NKTDtIPjrIwcu8ut5MZ0JH0l3UZUTxTciwvsTP0k4yPENIUU5BNEnxWMjTRkhd1cbBv7hhOGFKP37Er79FR1vlT0E/S/zoRTpJ7sXETlBJTetMa9I+SORb77i1vb2/Yj00PUhdvNEzVtdazrmxv8rUOky+zd1HOjcyODprrrp9auDKv6+uzdC+yz43UV1WTC882V7t0PXJz+N8w66xyOfpRi0uO2HlUk9aw7O82v3VzVU4PnvTz2Nj3M7XUXlrZWtSXEpa0mBwU0T4zNx+ysC9xkpASvDLW0dwzMvOwMvW7VZRQU7Jy9drac/deOdYS15DOFDSyM1a5995zci7wdl2PkNaXWRR0rzJy9l+09XP4ktaytpfVDxrxtPhWFBiVUNGWm9sa+XPzNbi7NTsaVhCUFldzMzCtL7SRywwN0Dl4cbD2c1ZOUJY4MnO2lpLbeZUdulc2Olm+07hzO9bW93J2UlPzWNRal7faVbH5Eza1+TM1N1qSD87QlnVzOfc58Kxv19JVkU7c761vepiWUtSX19cSjpC0LS1WkVr7eE/W7/f3llEedvY/j87SFZUdby2v8nYbHBg49FXcG5IbU4/X+XNwsvRUVPfTVFRVmRDXM3IxtJ06M3N6mX02+paTFNbPkPKyMO80/DqYOvc19PuZlpPR1ruTG/uafhiYuzLwMzWx8zZcFBdQEf5S05cUU5ESlbWxNHN7tvNe+ZZbszSXUNOUF7Y4tXZ7L/NUFpJOztJV3XjU8q+zbaztrduQUBHRD5CRTw5SVBdx87Uzbm+X86+vbtw3+NQ0s5QOzk/TG9SVt7Nw8lMZMree0w+SVFU07y7wNXG2GDzWkdESUQ1NEhFSce9w7u7xsrj1t1UalZXUNu5wNtcMjU/N27DtrDNxuE6WsDgPD9aQDpYycTJx9C8tLzJZmZPP0NBOzxIVkZKfePvxb/g6dnbe1i8v15a28jM4llJQknZaV3K6k9UcP08X83f3FTsvL7Uz2hc01JARV1tZczJ8FD61MS93E3MwOFOX9rp2vDwRzxaREdPSW7Qy//b197NW0NGPU1q2bWxsrTFZ1tKMisuLTJHPki/uLC+zr2/wNVBSV9NP0FYXkVP23zX1vbYTXW/v77aWEjdyFdYal4tJUBDzKatra2qrDtity8qNy80WkLXuselnrPFWkQ7LTpjZDwvOzjDuUA/TUtT37u5rbG7w8q6tcXhQTUzMSw1TFZNQF3Hs6a4SVNAPt3KzNpDUUU2Sk/tyWJydsu1vt7kw9E8P1R6xHNFQj3Nu7yuvVhg29/rUD9HT0teWkbczURJ2r69yVBCz6+7z8rxfGg5NTc2UlAwO0lM2r6xq6ewwl5r31BOOzJRbEkzOlZKRPfPzNvIvr/PXPX0W9Dkd0pH3z852sHF6lTLvcpUV7rB++RRPkxLPDg8Wlvvx8/N3Wtdasq3trnJWV3d2mhIOj5AO0pLTU7Fuca7t8i7s9NK3d4+O9zfPTJJe0k5TrTCbtV0z8xg87vEdWM7RF1hy8vLvN9aPkTRQ07X885DTPpDarC1066sTikyZF08TVBOxNhJ3Ni9uthcVlFFZtXKazo+0cnD/T+7xTRV5r7FQT4+VWPc6sK4yNfaRU/JTea76d00PUxGvEnMrdRPXD3pzkpG/FdKTE5EVtzfccy3tsrQwMw+O8tI42jdv0drQz1lu71X/DzqGxdNn4anGkQ53iAdx56atm4vJR4utC0nQSW0oqmfp5OZPsbHNR4eJiBDwDEpOMm1xa673c1et7q1sM3o8ktEX9wxNTUqN966rr69wb/wTVht5u/MwGk96LzZ2D1MvkpKQTZWyL6+1uNN57pONyAoNciRmjoz3LpWL9WvylpOdU9TTWc+KiwuSMm8s8C+w8i/39vOwtxNRNLKQCwzPlW+y1tK3WRWtcGnosY4Hi6+SEBKa9t34Eu5rcnT687XX8/XQEb8/Tk2z9ZWTFvkxstGOF22u83IqqzvUEkyKiw2xLvLtsM7O0xAPk25xEI7REXjzrSostxY6UxvXEI8Ly7yyKml1jxUMkXNLznD3E1G2Lm5ZTY6P2laRL2ptdlVzrrNQTE4MzPTr7Opn6PCLCQ3RjkvVtJLT0xA0szfwcC2uNK+uszI59BOMS4yODc86c1pTt7CwcRV16627OO7s8buPDlDQUpCWbi/Vzs4QUVp88nGzOxC6NPizHhbflhqatzSVt3P39Llz0hNxMfewsLfZk1AODk/TnVfbdC1t8vYQ0piTkFMz8d5P0paXdHab8rSVEbPws7JzW1wYe5NQmHW2j42P/pt28nTxMXOxMZk1UNOwPTr5VXny11gVdK7cj0//1w9PMbPSlrtwc3b20/RWT/fx7K490lEQlDK6Mi7yNV5OD7y1GRfTEjV9lE+Nk3S8F7I0Gq8vM3E4FJlSFjIzsbAWD9GPDY2T0tj+dWwu7yqvMnDR0A9MkI8Q2xfR0vvRWPEvLi7v8rtz2b05PVKMjxTOVraVlLev87JvcrFwcxxW/pNS1NRYjs9QDpHcsjJXGdx6MnJwsNaR0/Pw+k3a147xsdb41a8vUlFWlZbyre/2W86NTjrw05WVDw/2WbCrK+5uqurTTQ/NTs7PXXTvzwoM8uxxrO02V1tz8xYXmZWcj7Ys+VY1VJKMzK9v3jaTcbMR0tXas7eVUdNWT5Ptrm7sry7vso/SEQ9PTk73G1Z4j5pv8O6vkJGQD/R1Om+xl5JQFjXzNZ7aNC36nRxP0BKWFVMadvFwk/AtMDRScO8OT9IMU3D0E4/R9ZJWMzQ0cCxxEk918FDPldCTjNFsMrTza6nPTqur7lLaywgRkIuKjK/wvTHuam2xsHaUDvQ60fMOT9GP0AtTlA6yUK/r7KaqburNjxPLDtAPDI3TU5BLUm+1b+//tq+udpdzM/GysnzSNfOOy88TUlt3X5a2ra2zc/K2uNZTupeYdXb2lBS0MrIzExOUUNeTFC8wMtlTdFtVkszuKrHvj8/QzXk6Oa2xFQ/PGr5xcBoWWdJS1JL5868sMHaXUZdPEjYU15UQ0Ze+U9QVD7svMu/xfTVV0H1xrvGeGlNSVBFY0NDz+1Tbl3Qw8Tb5MDDxMtHVWg3RmBN/uNpdNdNUNnt5lZSzsTT8VrD3VBgRmXcQkpVU8vL6MLCy+FTZk/lztb/VEQ/NkdMWMbDy7+6v9xY3v47Rt5fen1zws5bT0JGZMnTUD5M3MHhx7S4yuZrWzk9WH7R587kSEn+28TGvtNXTE1QSXjR0O1169rKbURNT2bZTXHdTFp0SmfQU1TTwNxP+s3f6s3J5llhT+D7XuPV3uFTNkFVSUNSy7h3zrvszs9LXsjM5Vdc69LMTkRd0O5HP0/41N5149a95EBV6e5TR2VaSVd4987fX1BpaeTbxdVU3cbt2LrxbsXYRy02t9JHyVpXyszgPTvb70jx3fbDwN5OT8zoeMpPTsTL41re0UZO4WF2c9K/eFBdVOzW4cXKfERHSkf2xsq4zWRbMC5L3sHP2r7e1tk8R1371TdNulXV20+8z3fBWEo7OuztU+rR6EdDStvEcube1N1Tbr7qzLvLUEU4OU9dx9ZD06y/WTZrvUpHxc3IzLa8LTC61Do1SexKxqlKMrGzwVQ3XmY85EppvtVQWmBb7sW61+3a79DKTmT0WflSYbvFS3HvUXtOStVWdttJ1Mw4XcDjXETkq8Q7Q1f7Wk7LysTpSFFFRvZbR1Te001NztFPYubix8m80Vy/xUJKVMzGRD5f7lxP7f9oaT4/T2a8xfDQ2+tGP1xOS2TbyMvW+ExGeL9fSs2/vkMx7ctW0croT3JiREA/YMjaxcbmzPjf6DxCZr20ST5s3clUW8fp88taOVm91FJNz8M/Us5cTdq/zGrrybxWNkRE2tlPwLvPXkhL6mhdVkvMvnbFr8bGT0U/T0w/U0VOvEnrqNX0SjLe2j7owczM3srWV1BoTFFRTkc+wcDt22Dk20pRT+PB79ZobMu+uWY4QN/PWvDMaM31V2A7Q8rQR1vM2losfaVFNLPIwz8u7NvOtlRI+G7KulQwOdKzyT08SsKz9D1hvdE/QHfbRUm4yD7izWphP1XC295DPNfeXuL34s7MyNnp2MbM6UJPxmg7WMVnPmrAzTk628vcPVCvvtpEM7653E89x7lLPkrPxd/5zL7lODndZ0fAs7bPOzVO2dn74ce62zk3UMdPP17P4VRQVWHleeFwVdfkxsJVUHvTz3nj009HS1NnUkXwy2NKTX3N1E5Y18rkSnDK3vRl/sva2dtoXlRVbFo6Qs3Rbd7uy85e0/5H49jbxl5rzNFxQW/MTl/4Y9Fn5MhsatvX0edn1u9c1NBMVNXJ00hBUVX4UETO1tq+8HNmRcvEZFtN6NJfckhVzlxFW/j54dPr8W7wxnRh5EhTZkll8t3GxPhYzszqcEjOvF1NVkrwWk3J203y6GFETczh4NxN09BOZtHiVknQtdpK1PZu0mVeXu92RFXo3c6+yEJbxuFOQUZPcM5oXVzpzFpobVnTdUzjztvuzcHH72hiT2TvcuPe32b5XT1GdMnN2cDL2sNu734/UGNNV0xT4EQ6Zdf0/tvByN3Jz+DeVVLx5N/cWl1VWmBPSUpf5OrTdkZw39nfb+t0Yc/PXFvZ01JGUVR322da4G5XY+p+ZGlY+N5rXeHK2Wf28PtuXV994t7QzXldXFZvZlLv1d3W3mnX/VLZcWrVdOTf8NjUd1nwaV/eW+zXXunt0cva3tTab0VLWll11OtZ2dJp62NqdvzyddnX2MtrV9rs7HpdcE1J81pg2mBdz9JyW2BnTEnYydznbVJpZGNvWmBm+9HX4djV0dF1Xen6VVRFbNFQTPjez+Fb0WxP6d3t8nxmbFZL1c9d5npST0v3yuhd7tTY29F2TGncbVJbxsdUZHlXWUjr0E5T+drQ59rQ1MC84T9Pek5LZ+JsWnNrQzxszlbr1uvNzczjSFvxfPJTS2PyX1pPYd3w9vBi38vX5OXczdvaelxcSn7JWOzpUsz3QE1pwcY8Tr/KZVZo5dfY6/Pe5mxc7d7n3PN0XGX8YeTQ3tR3+8lbW15G1sxeb13QzEVN3uDbW03i5FVm59r2XHJ1Xlldat7W8/3pYW5cVPDs5+vu/VRW497n8Hzc6Vht7XPjcVzo6HZbW2zz9+Xc7NrV6urs595raP9y5G9YaHvsXWnpdOjx6+5uaW3zc27tXHzza3x75NPgdn1ue/d973Za8ul03vV75mleX1307XZlZ35w7HBd6eRncuP9av7o7/xiYOTc2dpvVnz3ZFhV39DlXG3U4u5nYvly5O1X4Nfm3vlr4GtZZl9n+3Xm2eJq9tXiZGFh+NtwX2532epfbmBl/2v42W566dzSWWLR83N6VFtjaehXXfht61tO8N3odOnLeVTNXE3V3/ZYYM5nSHRVRWfj4N3qb2l51uFp6enn5Fxm4OLU9FBneF/u4mxq5n3pW1vP2+ribexhWdRcZNxg1PtO19jfY133dGnf09v2bPR6Xdrdft34WnVZZXtr7G750Nx2aG1waXtwfNzR5l9o6P3d63R1cXheT19iX/BsY/d32udY/fl34nLt3PPq92d1ZFj72/VqbHrxYWBaW2547vTwd1z06Fll7/71X2fma2vs9Njeeu/5VFZu4ORtbuLvZ3d53NHtZmz13e1s7G9j33la8Nvbd1x16OTa3np+6nFu3Otw6eF0ZP5v7Nn9eWxm9fF2b2N26vn18vbk3uVZT+JuXMjMVWnr92NR/d5w3uNQSmjfeO7vcezP3HzgaF/4X3JlZtnfXmHp+mp3bW3o5fByXmzj5G9YXuT3Z1ha+t3g/Fl15+vga2D/7+ZoZNfY7Oj2a/P7aG99XF99W3n9bfRqdd/oZnTZ4PPxZHPgc/rd/ebqZPXnfWlfXGXv4/d45W5o+GT94nng5PprYWxkZfTtcmp0/nF5/PDcdF7/8+tuX+/cbVtpamz76/xq/HTmfFhaa93X6/rp+Flc+lxRZfbvXFT0cFvx72P71+dhcWRt29Tjde3feWP89WFneW3i2vJ65tnodO/43Nvu/2H++XB0b/zx4NHP4GJz4nJ13+BgaOToeWpg6+t9bmRt+//s79vu4dFddO5rzutNW/vh/GNe5M/nWF9iYnrmfGfy9vBVUWlM47zX9ORyZmHa6VnY11xLTHXoyM5f09lOTDs6/cDAx9XMv91DX049/t1SzbvT9+xta/b3XUFG+m18yMnJxf06QN5gU9rh07nC1mhDQkpRb/Rl+MLM8NdbTVxUaXRKWsjF6E/92VhSQkbz/OldSF7Z3lJFWerxaN5pXNfV3ela6+haRk7a5uvP6HlGPe38TefN5t7bUGDM9VtXZfDiv8tIQUnOzmPR4nXkXk1d4GBZ5u7QfWPQz9jq2MrNyOtBS1jbz13o32FZTE9c3d9b6dTc2tjX7tjSWGvJ3Fh+WVDp6t3be1pJedTX4NHAzU9LR0zo7FxSetDNfenUR0N+fW7Uy/dZ+Vxi09LfbmbqW1HoWWnCzHN+b1lfcE5M4sTA2W9nUV1NSuTHydrHvkw/4OZuz9RYWsrQVvLdX3zn33b2v2A0VuppvbjVeN1ZOU7KWV3XbN3H80tcYEpP5NHoWOLhRkz8SU/G1l3j3FjfzERFvcVKUGFaZ+DlTmPdSlTQ7Eg/VmRJ1sX5xbpcPU5tZObR/Om8zkdJWmFMTurSzMPNTExgPEvM2drIz37r4UNN3vX6XlNqa2Hr7nHIxtfZbEtQ791r8NvizvhYaU9Q8uno1dNm8d5jdW5h8NjQ8FtYUlJd1+dZ09hx4WN8bkVh2k9s2dbO5l9d2cnPbVhp+vDV51JY9Gls3vrm+PheUuLsctDnXlRf0MrR0+ZdXF5NSFrqzsnS8GfgW0VKUF3t0d/bz2pZ7nBuXG7l0N1YX1ti0fhUXlrY5FhZ/MzO1dtu6tPoZeNpWs7ncWVc5WZ7001wz2PeYFfoU+zYVt/W2NDsUU1ga3rf8fDY1GdjZFv2dV1sXOnnXNt9Zd5ib9po7upc3OlZ7epbX3FcXGRu4+hxe+zqbXVvXe7eY37rX+rf/fN2/PFv5OFm6dxXa+p47Gd4a1/neWb2eO//++hubvVo7NlcbuFncXZm3+xz7mZo3ethcfl89uh2au75bHL+/vv05Oz57HDye2N0/O7f6vd5bXPz/vx+7nn+fmZpevD2/e74/upiavlqZ87reNFm1O9A0O09xnxryEH/0kPtY1Lh395ddNd3dXJd9tl9/X5s3mpZ3GVV3HJx6HH5a3HYb2Lw7GlYcO5aYvBfXmLya2ffevvm8eh1b9186uZw5efv/W/56/p65vl66v/3/mjk6G3+3/j53vP57/pw/efibWHnanLedGrn7/t9cHZtffhq8On74ftrdXd5+Hx0++3zev5rdfl88Pz96e55bXBoanh09Ovs7evr/XB7+fT28+7z/vfsdW90b2hxaXx0b/15fXZqbvvt+vt3bnbt6nF78Hnu/m1t/Pd2+Hly7eh4aHt6++75e/DncW7++/T4e3J89/f0+nLufmx2+23q+2bn9vxsZ3fs9/Hy+vrxe3N+/Hl8d297cPj2eHZreX54bGp3/Xlyendve379d279+3n3/Hjz9ntz+/z48XV2dG59/v5+cH15/3dz/Hb9en56+/b7+/H98/b79fr5/Hp3e3X+8/t79v189fp9fPXw/Pn19Pn78vv69Hz48fj5fvT7enZ+fnF2ev5+fHhzff1+d/33/fd9d3z7e/36fH11e/5+/Xp8+3x+en1+e339fv3+fv95/3z9+Px+ffx9/fr6/Hx5ff1+/v3+/Hp+/Hl9+n78/n1+////fnz+e/79en5+e/z+ff9+/319fP3+fvx9fH7+fXx+fH38fHp9e319fn7/ff7/fX3//n79fX7+/n7//X58fnx9/f59/f//fnz+fv79fv/9fv/9/v//fn79fn7+/35+/n5+/X3+/n7+fn7+/37+/n7+fv9+//5+/v9+//9+/v9+////fv////9+////fv9+/////////37/fv//////fv////////////////8=", "//7///9+fv59fv98/v7+/f3//vfy9Pz//n17/f368ff2/Hp5dX18eXp4dHf+fXh6e3x7/v328fx7dnB9d29ycHd8fntwbXb6+3z4fW7/c/7r8O3u/nhtaHz+/v12//d2bnn67u7s+O/i7/ro/2f5e/l6a/t4fX1ocvv/+Px9cXf4dnv7eXf/9nN49vdwafdtaGt58fr68PDp43R38urn7+vp8OXf/eTeeHd47e5ua+f7Y3Ryd3NubvH6bXtsZ/T2/ubs8nhnfvn7dPji9Xrr8XPu/mVyfmro5fr4X2ZoXPz/W1lnYlRg83lw6nNleG764vRy2eXn3Gbe2/DV3uHofPPg22H+3ObyZ/ZtWmdTW3hp4uHpXEpPYWRYUVxbY+F0X+nQaWvS6tXP1sjj+uPg1elmYvVXU93xVF7/0OReSVzR6GBvcF1pX3nj3NlsX9rNy8zU5vDV0+Zk43dXe+371dXs6FNQPjUxJx4dGxgZGxseK3isoJuVkI2MjpGVmJmco67Axt5CWkInHRsaHSYoJSAcHikrJSo9zq6p0khER0Q+47ezv8LBy+NsPua947+tpavOS04vJDExND8uOEwyWTJD6S03LNi5O0BIOvXnzqe4w6OnrK68rq89JyQ5WMSloKWpwU078cJtuqmkn6i7yD4yOErh3rTPKC/dxrWussdpIBocFhccRp2TnZ+eud5BLDZUr5+xrrDS3sIwGB8qMiUfX/kwSF1BOjdNZrWZj4+WmqolDg4WHzaxpJ6Vk57FKhwaFTCvvJmSpdApHhwPG7eRiomNp0kXDxgupJChwTAbGhEl+Z+TmZ+s28otHi1AnJyvZigqGxERHcSjsam6vLJJPFqrkpHJMS8XHCgjHRsnISpMJCRSu7lhOtCvvi1JqJuZlqYqDQsiHie6QSUdJTAuL9ixMy205K6iqZ6os8HjKCm4oJubRRUMBgohNpuJjoeJlpQwExQSIDOgg4mcLgoCAAcWTJyNhIWOkZebpmdLKRYRFxsYJtfLrj8hIhgiOjurm5OLjZ+pncgnRre8ROD+NsqkqygXGxgaGiAoKd6pnJidlo2ToqqYm6OZoR8ODwwNEyWzpLeoUiZc5byurK6snpabnJurXSccFR00WU2/0EonICcZI1I4wp2os7u+paCpzy8vOvKwrq249T0nLykkNT02NkqruDRWymaprZydJxcaK7CfpqGdqr3VGxEaGRo9p5aVti4lGyVOo56qq7m5WyoeGSg5QL+yq6ZKLSccKC80XD4/prZ7UCE2ubqwvMWesjVEN1NNOWs0FRseIjk4u6WjmJSVnkceFholKbWhpaRQL00hKXCsmZudpjMtQi5aUs65NTM+PaWaqL46OCpeqqqbpa68MxshTr+6qZyarSEeHh4pTrSdn8I5KdCnsbeqp8A+LCMnOkZC2r7E3XgqKlTgqKSonJu4eEIsJz4zM0ssNTsxSs1ivLp+v7FDuJutasy7+CcpQ1g/1q1BIbyoxOe7zc7iPr9iNUw5K1pGfcrJqaq0z/jJPBwbGjPGVaSdqq66NzvTO7ancUZbLjgoGhsaJTbcsZ+jn6GkpcDMOzAeHixYQlJPQCQfLiMtr6ykpr9cvEAtRrSnqbnIRCIrIywvPnxVuLxRy/kvSlG1rreovk88PcKrXzUzM0Jbv6228F46LzDDq7KvP9K0MCg7KzXmup2Znq84Gx8p8760qqfC0b7LxERA91uzqKyvSzdIWGk9RGZJQ2hIOE3KucDSusrEuNnJysPG9EhuW8HNvbvtwN5KTS4oOD78vbGuxjpLUkK5q6ur3l4zJSotOcqws7bCLyQrKDLXwrOyrrGhna7IMyYsHxxWr8fAw00yLTjKtr3mvrlfWictQ8awq6eoukIvLCwrVEpDurjIye0+OENLP8W6r7PAtUA6PjXt9kfZRFLKUTQ8Ssa/ur7Rra64yEE1MC0zPlPGzF5P+eXQU0jbO9q1sa+0Xf05Jz4+PTopPLrWtq24wMjvvMnF1k0+NiwpJEjI18c/TUZfxLrJt65bNVK4ta24scguKzgzNz84ua+6x0/MsNvRtLa/PSwtPDT9p56lu0gqICAz49rEp6y75G3WSzBPyLrGtbY+NjQ9QTHPpai4xd/6uMfzr+EyQywgICc+VU7Ivs282Vq6vbqxzrnDdbG827e6Qi0tLDA9MTviecTPRkI+OTBPq6qhoa3hO0jEX0a9rlczMCQmMjZIt6esqLQ0KjD8ukjaSEPaW8i3trG9591BROBeSzQxOlLLsLZu1r7Duu1fvsazzD1MRTcyJi0kKD1+vaWfnKXIz0oyKCkv49zHs8ZRMictP9u5q5+mulo4VSYrNSdKTF/DcM7Gtr7PwcHK0tRwUTs/8MBNa1RqZy4za9HKsbbDsa3GPyszwEZQrbe8wVQ3KihMWTrLr6WktMhXLjUuKTlLuq+qsMqvuuM/NzBHQz3g08+1s7q7OiQ5Nisx4aqlqbzXOi47RTPLr8ZeMyguTL6nqK7HOkI2JyctVFVKt7vM0UbBvsu4zryw1URKQEhNUdC4vmYyLkfaVsHGyNtd+r+5z+xaPlPNPk3GyL3Owb84PELat7Gpt9DJTkRVPj9F762u3utaQvnH1cHj0kgoJycnRcuyrKujrt0xMDQvTeJs21BIOlm7x1MtICpA2sytnJujvD8tKjZMQjvWPSQpN8PKx7K/1dNkTUxE+/jUsbG6djMyOTfpvbKuvM3MxrfC31wxKyspSr2/savCVGPLts1J1cHVaztASy85Tk3JwLiya0xiWti5tdpJ5Ew4S7W3xOYrJy4xNjdV20nUsLq7rrfCRDy4stTNXTYpM09J40AuKCtiW3moqLGvtbqut79KLDE9NDxpS1m8qqrN3s1xbfTDz/JALy85SM+wq6+yusO6ubx3MUk5MXRO/GBUQi05yL27tLWvr9ZPWDx4x0RRv2lDOygtRVzI/Ek6G1ibraOj0CscLUNnTkvKXDtVasw7MGT7WdvFv7jQW9xPesVKNi46686+tbjdvLFIQEI5Ojg6XM+5sNn9yc21u9W31V/kLy47Ua6o0Uveycy6uL/FxfQ3NzAuUN3K9zpMacC8TsStvc3Ezk5PPjctL0lp1uw6MD1JS7Okq7W++1Xjr6fGPzktKC4xZ73YzLvI4dR3YU5ZXFbcQzzPzuHZTFBX62BLw6qht+pvUz1M7D80NFpjXrGrt73iUz0tQsGuq6m2Si8sNzEtSbbbNUy+sLO1rr02VMxRyMV3QCUoSXJaQrOpz11jTzdCQjA5SVO7vnixuD5jzUJ7RT3ePXyvq7pMLyc0PjVMTc+yzEQ2VsXbvLtBRdzNSTzL99K+adjVZD0y4rdMO829wsDCylBtwtNNXb5YPD1FXrauucZZPfG4yb1gTc7WTS02RsK1XDtG2ba3tLewrVg9KSIwQFNVzcu82S8hP8i2qqaue7mt2CsrXDouOzo9Pi9n4F7lTGvkzsnFtK675ee2vjg91a60WEg97sd12jQlcMfKw1q5vFFdQTJL1Vpofbuqpq++3r3OQDEoSL28t7W/y3dWSD1Kua3Cz7rfMS0xPvPjv9g2Lli+5UHNxexFPtiur9tNMiowPse6NzR2z/p0q639TzEv18V3SkhGLD6prG/tcmEuLzgpJy86TdmspairXC5Mva+4OzlbMTMrU7LDVy8uLu6orba92LzBsMzxtU03efJY28ppWl+4xETddi4xbM5BQ66puaumyfK/TU9JOsDMLiMlONvjrKCirk9htlQ8sbe01zpELCxCddpLOE5wY0BPwLXQ4WRBvrS+WUVPSWlBNj07U0M71s3JsrFPRlk4Qk1R2G467V3OrbXW4DknLUM8Prq/utBHvbd887XYdV1OUGE1KjjRt6+ztrDFKyA1wll5pZmtczguLzhMxONb6kU28K6hqchYNDQ+RHdEs6s0NTtDqqyptzM7STovOE31v8tKyKvLT99CPuk1e9cyRD5BQ0u4sES5tsm2Nzj39i4529fGZV64s7jZSLOpqyAfUitDLjY7Rjossq6yn8S9rjzWPFLfPGA4KDHDsbXKy8a7vc7KQEy0yEcwN25HKjuvpb5gOykusafD7NpDQ0E9NNfA1DgwWL7B88fOwLG6W9K48ULAuOjF1LezR1zeQ9ziSTwqNEFAOzvBssD4zbe+0NfBvzs//bufoLO+WDovK1yy4TVAODMwOsC/zkU26k43bmxiLC66rKuip8i8RB4oW9fNTDwdJNNB3Kupsf3OzNm3psgqOF4xPS85QiwoLHqlpK23z8LOOj+4vktRTDVNxc6/xUM347m0uMatqtpN0Lq02j02Ois10lXmPTpU2MTOYLq8zXU2OEyyrcY+P722PS9BLkQ5e6y8tcpGbuyztkysvi8jIjg/SS43QSpN7DvCyt+txrqxpaLJMSg2wT8mUbu3+kTMvsXJu6+2QUJ+P+nOOj/U/cJGV7pJQc0xPqqrxT050MVFSr7GvVcvNzbqrbqoqbGxR2e7fb+7XD5SzNDlTjQxPXr9Myw307hzXsLCVistuqqvv1NgMystLWPGLj+ns6aZmqXrICtaREA7JyMz2rc8JS9a7EHTWc2lp7XETEtWTNFSPjk+Ptu0sa+4tK6+5s5JODgtKyQmMjVLtrLEvL2up6m4RDUqK8TAOUuyoK02MkFc18xELDvOraKls1o8TiYaISg5tM1eqKilqkPYp1ImLDE+yupAOjnLrbDb5O9CYj0/usVELTZLNkPJr6+9tD9JyDM6sNxGqLcnTrMvQLS+v85TS+Y3Mi0xvF45rr42tae/Sc7DzMU9WsrBvvRENzBIusZQc8nBrchJxDwnOH29q75KTUparKy+ry0eQuFi7TZEq90uyK2+xDwwr7E0PF7Quz4wd92zui8vPypHqquvo6lez2wgJ0VH12I9xqa/RS8tz3Hsu7fsP0B9uay/RWw8LGfCN8eqPzDfv+DLOirgUUyw0sKvQj7JuLK5zigr70lIweJA32RuOyEoxte7rbiys+g+wrrPQTs2M8++RlPAOW66QM6oqMNCKCXbSi83SaSeqqS+Y10pJC+xtTwmISg9vK/TIi6lsKeZss+rr/I3MC7jPiy+VzVfJinAw+q8rrGxyisoNMq65lHp9LupQj2tPS3XRys5Zz2/nrZswysvsLbaxl836LW4Tf1XKx4nv6SuxLc70p5CG0A8KtfJOLmmMjChnW17Tmi+NjDZWFNtJkOs7k9sMU+xv3DZv7r4ZKOmS0FHPOFbJxwpQrazPNWhoqW0JjPGOEOsvzDOyTbErE1USy4uwKywzS856rW6SzI989O2sWs62E7bss1JNj1RTOCvr74yHjWz6jNdvczevHJftby5zG+4SjhXPzQuPtDIVEFf1N+0rs3MdS416j5Ju76vqlQ3Ozn/QD3BxOrPRzDXrspLvqy6N0li97FOOjYpWX7bsvg/PFBMNFWtoMIsN9m4RCoxPKuzaLM9Jteu1l1Jx8LHxEDMyj6/xTU/SztMNCrEvzamuSW4oLRKOTpfvDk8yWW5sDRH1yw8VyVRpjtInZ7FymzBozwpRSE5mq8w2j4lMz8316rAQ8dHQ7hZP2PNr7C5wsrNp6xFIx4yVEZYedXE1rimp7OuvyQlYkbitD87NTlMLy7CoqrW1N/OvFEoKr/XyrlJxMRAPsmquDYv5LXP8F5LwNYrJDf0WWDvTbWrRClctsvdTiQkzKWenqb/QjoiIy5DZV5PUzvcrbLFyLKx4D02Pk3ozVNOw8G+NCk5P7+qq8UzQfK8tM1rT0TyZMy01jk3PTm/ttKupb1fvLvLOB4hxcw90TtKu09IVzdjrq/qNTmtqj08OTG+u2A5Tko7XVjNud/V4DM8vr/A6TlJvcwvR77qysH+TUPJeDzYODn5OECpu8y0R1+sr1DlVyw+1DfSuz2+sjU0Xz7Lt1y7qH5LvD1DuLi62i4pQWlbvsDwzNPvzvdWdeBGZN05SMxH/bboz7dQR77rRLrJOXvJNz9EVMLbxNtqc1e8u83KXd48Ll5dX05HUFbwYc/gyba83l1PSOC4cU/OSjAv38L78OjlXlpGRcTFdtdaarnAOS1EvrLA2FozPlg9Uc5rd8TI1a2r0kk0PVRn9EhVzFpcydxIQ+/tua3oPXNOQV11vrnwTzhFxVZ4w+fFy0tZv8tywcvFWy46QVPPbM3Cy1o4TdS2o69nzs3fQC49VTUsQEVQuepOWNWkxDu2vTg/6EdDz9jb6UA+PUrH00dFTkveuLrVx9X8TUxEUL7mWdnt5U5ATlnM2+7+QVu920Bz2MS8XUxeTHvbb/TZdUA3SmxjyLq6wu1J185R4bzR9U1LST1azPjg1NnjWlteT9zC5Ulp6N3N33dJUNfcSlHGzk1j09R5Ql17YHrX6d/k28/YcENOUU/OxtG+ynPqS0xU39Pd0srpT0pBVdZ8TM/GZ1vPVmTKfttq8t3rxexK+k5N7WBd291RWlxaz8rS0srE4N1RPDlEv7XW4mJ9S05OXbzIzlw8X0dLS2K84svOTFtIWE/uwVhb61pVRlXS0PbO0+noSk5bRdnYSFRKRlB6wb+5ukxCXUxGT1fGvs/TUEvOV0VBXLvZT9NoT/Bc4L/Dy/xaXVPe6GjO7fLBzddMR31q7M/X3FhcWl/ExM/taEo/VnrXubrZSklIOT9T2MnV42F42ebVUFDR08lrRVVP78Xb4t918lc8RE7Nwllf4OzbX05QXOBnftn52druSkzFx1JPRejTX+jd2+JUWP5d289+Szj3sbvuasK6RCw8vsXdbGPXY8LPNES+t9dObVZdYWjf1MJqQkNP41jSylvNzmnJWj9GSVvRxdH8TWP5RUfv3sjRytBQflBBVVTfxGpZfNvNSzvou+xWUGHHTj5pYNHWV8nV5snTeUz6w2BPzs3iXV1tS0pSZOnPzPjv7uDaePxf8dRe7N7ozdpfXGjjaeHcad35a3tR3dlu4FH7z97G2NTJTUNY/3hfXfPVb1/6/l7ZwWlO3l5YXGXY1s7iSlTx3HflzmdNSkfjz9dWQlp+VVnv4urpblrc2sfBb2VESsZ6Q+HYW0dO7z5N0MXU6c1eQN/eV2BuwcdaV/xcVfX9RU3Nx3hSYf7dY2ff+fprb/hofO3ueFnZ5VvW4fxQX93a7VZK89DN2nXafWhoWnfe6O5j3lhlz11f5nV22NhrTWy7y05zVlpjTODozcdj6UlA59TwfvXjzvXm3GfJ015XRl16Tuhsad5Z5dfO0/PcZlFRWeHays3me0z4XE2+yd7oWtjcT13WVlfTT0xbWutebWHf52nT6evO6f7q/HhWwsRH6MfsVzbStT9d1fzQRNTKPFT03fNRVEta2sLoXMzQzUQ4ve4+8EXhXU63S0fR/MhaR832Yc7X3tlNWNxFddRsyExlzElZ3tHdS+7WTVZwY+5e0cJwXdhYVd1eXfZo0M9RZtN3amFZ6ldqzezX1NjbT1jcX/HS12Bf4HXbz25TYv5tX+3nfn7zdVvqz9fnT1nbWl7nXv7yV1tfU1l65e7X0VJk31lj5/BnYXZ0ZlL3y298YllsV2pVUtrkaGrtXkda1l1N4dHOzOHM3Gb6Sjk+R2HGw72+zc5MQ05MXWzLytPNdPrZTU1TXdpn78DHw9Vg1Plb7VtezMzu+Xx8dWbr8Onb3ddmXOFpYtDI5/3Xa1Vw5G5nd3vnePDMak/i6FxbUuTa62lZ+1pa03hp1NxuV01VWV5+7OFtY2Bm43z54OL5SUnP8FvcX/fdR2tsTNHbbtfe1fVZ9udkWm/dzdNZXOvwTkhmXGbd8tHIztNzbN9XVNfWzdtYeszO4t19XGBKS1NTec/UzcfScXdgTWLdePfcztPR5lZeVktcV1du7WhOU/Xj/1VjTEtWZN/pdPboyu9Z8/r6VUxNXOb6z+Vde01ORj3g3Gne6M/UZm1MU9Hcdt3WbujT3E5IyslaZ1pi1Xbod17e/eVkXd7hzMfa3v1o2d3o+uDUbU5HS1da2d5g2sfOXll5ZFVx6eDPw85sa2NbSvHTZ8/dXGleXUZRydXK0VvhWVlpPebCc8/dYfpcc3Fcfs/K3HVw3tXe7/x0Xlve3+nrZ99aRfF33L7tV1dOeF9JVtvOzuVUWmFaa2VUYd7X5Ftd+1Fj1VxL29PV1/7c711fUVRRV9rN9mDf0elkVdzeVfPXduLzZHlvYWv6amvZ2PTu0dJ8TmTY6Vx46u3h4ujl6d3hVU9VauDS3tzfeXJXV01VaF7x7vz66uxkVF1ae9rj7HPe1mZq6ONuX/7kd13zYnTUbvDkcPxdVW1fetLT1fTm4HD19WBt9drUaHHee19gbvdgZtl+U2zk9Orb2ufs1/1S9e9d5elo8Hbv22NRX/x2b/9lYfpwamVj8N575+5jcnP4elRj6un7aV518mZzbV/vYH58ZNbZ4O1p/u9bZPL/19t1935ZVVBg4l1n6+nf7WpbcNbjZnDd1Of1+l5T4s1kWWbweVhn6XBt09Z0YHHk3un6XFby6VlOWdTL9V1f+mTd10ZWytvLekng29DYUWFicM/lYFVczMhgR1Rx0VBJyWP5sLVTLkiu1jpMfcfd0d46RsG+7j9I28nLTkBbzsXPTE7xz9BHQlNM68pFT9zIuFZP10Dpx19RTcvCzvdH4c1uU0pP9OXsd1Nb2fpca1Xz1eLX4GfdzuNXX+Dq4tXdc+TX425s1Nx+/OTX72V+7dxncPZb5G1qbV3n/V15bPfX72FkVV178Nt9VHn7XVlUdeZz7nFTct57VVV9bG5gauZwa3N5dWTr3edlXNvgfeZ4a/j573Fn6N7d/Gzx7uz2+Ovo6frr797d++vq6Wtt6Od7cXre63T0+ub/bO93/n7v7nF56XF6e1/vfl7u/Gp8ZGt97PNgWm1vY15063Frfmdva2R17eLscfnzbW9sc2tv6nRxfG9qbF925m/16/Pw8P15fvvq9WR763R4ev3s5/J96vFnb+j5/Hlw5+7w5Or8dWhha/rh6f3h5XZpXmz3c/t893j99fH1bnVtbnvvcG13cfr1Z2b8bm7tfm/w+f11emxteGv19Hx49u96+3F07ejtdHL8+Hp4b3j07/j0b2f583x88+h5cPp78O3v+PLs+P5yb3Bzc3nw83zyfHXvemnw5/Dy93t5ffx5cn389vb48fJ5/v9v/vvx9H71fn7y/Xv6+ff8ffLy9fj39X1++fj6+fH19X50eXx8/vj293lvfvhyeX159fh3dXJ3fXt6/vf7enh4dXh+eHt7fvr6eXt6fXtyfvt9ef35fnl2eHz+e31++3t5fX19fvx+fnt+/nv8fnz9ff3+e378/n3+/f59fvz8/v7/ff79/359fHz+fv7+/P18/n59/35+//79/f3+/n1+/v7+/v7/fn7+", "fn19fXx9ffx+evp+//X5+Ph7/Pn27355+/17eP55efT6dvnz6vd2eGt++33wfnT47e7+/u15bW9ocHz36O519unj5m1u7Xhra3BqYGh3/ml27Htna2tga3FqaW5qX2Vfc3Py4HJqbuTU4P7k3N7taVtgdfDp9WBgVEtbaOrddGXq3e3c0tPe6l1JT/b97dTMyeds8t3m/NjGxtvUxdV00+RTTNy8y1vZxMjZXFNv/uPPzVlKW8bBTkdkSUo9QeBfSP98SHZkPTxZyFBL3dV3VnBROTdAQ/ZIRMrdTj0+STo4Rcq8bMqy/khCOWk4OkZptL3UTcc9Rtu5207IZDo2tbzfs6ux4VpDJxskKB0wUj+719a4sru4upqVpKykoK6+9z42NlXxxqSuQEpAMVBFMfk/S1VQrsRTv7/L1k7wyV1MRvFRLz7Nvr9NLGlTOEZjtK2vtsfMyNJZOburw6+t+DVBTUw3tavRY0MwNTZswlXCpqo61q3a57GspKq0SCZZVikr+7DA0NLYPyEqwsjnqZ+usj0lJ0q6rbfVWN28QTMjLb5J7bBXPM1ELPOutthH57A6HyAbIR8aH12nnKPKS71mMCggMkPH532/bFApKS0kJi32zcy5zLOuv05EyMlgTC9AxVxGUtbGOzFAdF3PvUU1XEM/p52iqrCuzD4uPzIfGhs9tr+ttsLL37dh5auvrrG/sKStttI7LRoZJzpEzrytobDUPDNWPDXgp5ydrs1NMyAjO1rivrK0tb1RQzQ2S0RluamZnai7LR0bISZFtLShnqG2MCgkT8Q035SLlbvXzugzJFSxp6e9UTcqGxkaJsKnm5+sqKW0xEk3yqq1vZ+mvUw2OiIk276+sMC4SSkjKC0raKucmbDDUigjPUA1TzDvsa1FHzLMOS0eGikwS2Rt1p+hQSgdKDTcrl88pJ42KUI9vuQ7Si9IvXUvHzO7p6dr3tw5SysiUN53JDKqmpm/NlMyHhcpq52gpam2WisbFhk8p8ltqanfsrdew8g2L0bOurnySjAaHDzfvq2enZqetlIzMy4uMj24YiUfLbKmwickNLK/rK/Ktb2rpccyN8i4QM6clpm3LjxLJTLnYrbBLi8rHyUtOrasr6OcqKy4P9xOvqG5vt7jn59CVDUeNSgbJyosx6ygpqukrjInPUK1tNS6sa5BGB1Atj0dr56roc2+ncs4uS4rMxtXrDq80B9L0CBE5GlHPcO+qp2ny8jdXzEiKk5Ayjktqp2tczQ+vDAbSqzAPeZX5ycgQCnKxCfIqb9CwKaos5ybm5HEYk9AJxshFQ0SFxMlvLCfmZmin/QkHiq7v7w+XKdYJxchRcmdo765QiIoK9u1pK1LSB0YNyguvKmYkI6VrtNMMB4cFhIWIbuqno6UqLvEVyg0Xu2ij46QuBoODgwRMtKdnkq4oLwtKUCjl5yfqKOhYCo6KDyyPC425Le0n7QmIh8fMiZTs9y5y7Cmurs2K2LImpes1yEQDx29lZWqwjEkICAxQa6XlqSrvR4OCw8rxKCYqrvFxNM9y7jV7T5DvL605yo7MyQgLTnfzlfRw7KrxMW5SFSvqb0s+sctWD84ta927FhBW1DEpq6zviYmJx0o252buDkpHhcbIDShnqWlvqm9Sd9gva5w07XSPi1Bw8rEKxsutaqprkIxLyco5qKWnaaqwTQeGRosTa+coKlKJx4ZHnqrpqKooqSnvSwjKyo95DZCRy06NCz3rKWhrsrCub9ePzr4yWg4JSxtbNv5aa6wzF68secyNDYtPTlGvLzKQDzmy9zC4VDwvOg2TTY4Rr6gp7W4tqirqa/IubK+ytPHNSkvMFm7ubi2zko93727raq2MyAhHSU4P7GcmqVmPks6Lki9t7DSJR8sUbawwLy6dTInLEFe18PCw8rkRjsyLDA3OEf5Szw8PjcsPd3tV2+4y2zDe0TQssNW1LSsrd4yLCw7S0bdsa20tb3A0nP2RmjV8Vc9PE/a2dC7u2c7Ky9NQ0fpTG7RzL+/z2VJRWPLwM/DuddUQkvK3l7UuLjKVTg1bNvb2k/v1mD3TExOS+zJytDpS0533tPNe1hYS17mzL7pPkvXw/Vhvre2u048UFM2LjXTqay1ZzdWzU9EU+S/4UZPYmNKLzLbwMr6dNC5rsVw28/JWUJISkxle1zqurK/29/J1Eg4Qs29eEndxcHFym3jzszPcFZjWExUWFpaUElOYGjVxsTL7NL88MjzUU5a2uxXTlLV+0Vp4Gp1T0RPctjNy8bH0NbV3PJXRTpBVVBMTlxLUGxybltaUz9FUFrWzs3WTljS08fTUk5TTW1mVmNd1M3RwsdeVmBuRjhAS0tqyLzCvr7Jw8hlbt1z2sx2RDgxP1z8x8vQ0+FVSe/IyNDNz2NTWUpGeczK6efG1GbeWEdcTVTe0N57ZWL2T0+8ub/JW2FdS01ETtLL2c3Ey/RUWU49VM/Rxsnb2/daSz1CSUZt6NjI183UblNFZFFNz9zXxF5KT+neW+vdZO3X0+149Gvo1uxFO0R6T1LNxMpPN1jDztbH80hOTlHT0tXN18jU5sHMSU5NQU1STtO6xdzH43h8TtrQ38rVWT86XuxOal5j4P7SyXV9bD5PyMLN3MzG0XNKQEo+OE7U5Hr2Wd3wPN+4xsnc2t1F27vUy9BaSjg5Tlbw2s/F8ENBbs3BvtdXSkE+Oj9xurnNXUw4Hyuqsbibm6ffMDQuJkfDLjO0wWB7QTY/X8Ctr7atuExn8FRLOC0uLzVhvLK6XUBb28/Owq+1z9LOvl03SUFR4364vDg5QDlV0NngaUVaVz9XytzFsrl9WMu6dDxDX34+NUb0ZNnh2sO5zUpKemNMQVHWw8bK02XzX09aWkhTe9jf0sC5zUtJUlRGUGRKT+NYW+ri6efrziIYrpvCrpmavyAjMSonYkcgQaOuzUoqNrWzsqvMuKw+OM7LtNwpJCI2t7zK001cbsW768ay60A9WbjCbuk8NUnlynvavFk7ac65tsLDQik8V0XgxfFbUV7VyNPG0zxmtNs/08A5KWW1fMaotD40zL08OsLOTs254DUvNzw+S8+5t7O8UFXDyM7VbOy900A5QN1iVL9zO+JiRWfB2DNLt8rCLhyrmj1knZ+uNjZoIBxKPBkipKZMu6mwqqW5UHHOXSslyLpB4eAsHyJNvvDy0U9PZjc8vqagslO1scHNSEY3Nbi/LUtjN1E5LVXLw00qUaviO0Zsvsy7qcxARTBP9sujoclhWSwnMTbavtLM3LGuSzUzMDhOxsfCbDe/rL2xqK2/Qy87PkDbRUVNQ1lZTFxrva+v19LLOnw/JUDmrqd2tay45Co4PCtRZ8ivuaitOVo+KnPxKTZBfrLfOGzFwcu9rbjOzEk/17y53DFKwEv8zTk1Lio6MkK9y0hCx8F4sKmsr821xTw6NSo2VztCYELNusy8XlbTTOe0p7LHxSQcKi0rL+ejpcxC3q+epUU4ZcG09z1eQDgpHyA9Q8iu4L+tvc0vK0O9nZeisLvPPCsoKUBvTzA3VSwfMVsuWZeeuJukuKuvn6cdJjkQDidIWlsoLc2nmLQ7sKm7vjk5uL5AJjaxnKtR1TszbDwwUzwx47nAyqmgulXA3kVfVkEzPHkyKzw4Kze6sK2ws7RYPlRQvM9Az722rK+80MO91tw3LSQZKE04NM25wc7pXkTRt9w/say7v9i8SkHPx/dXOCotNDpGQEW2vryvta2zVzswLy/OvUxEz6ywW0ZPymc1OHO6OSguNa6jp5ydo8sxOjk6Mi06OENVLy8zSt3w61myoqessLirrtFgQDlCOC4qKSslM8StrbpDO1+80sHJubNBNWC/rLtAXEk+QlO8vzcmKig+sqefr9+5x0gyIjDowLW6sMwrIzDYvbzC18C43cnDyy8oNigvvr52zcJcPsKyRT9NLzlIt6WooZ+wrsM4OjA2MjMxLsPDLy8qKztJybCnqrWsrKu7vrs5Nkk/6L7hPScyRkfAssZOzc47NknCvM/ASig+wrmura/DP0A9NEi0rNA9OjU4OT04Ky1FT+i+rpyWmqm6u7pEOj82JiQmIB8iJjm6u8i8rq7TQFW2oqW1zsnNvrxDLzY1MzsvzLbGr8I3PzcpKikfGBobI1akkYuLkJ2blJels18jHRkREBYaIyIlNlO9uU43c7qvpqy1ramyqaOvsMc4KyUpNGy6TS5Ux15ZVlpdvsdt3bjfST80TffPu807TFrCs7awsMlDfEw5Zmbq0GDbtdRMZ/5W6MrNxHhbSTpKwM5QNy8/S2DOrKq6s6zB2NZ4YUdDLC43KTNQT7SpsLe80j42OkQ+Q2rl3NNPP1LNVDvKvEpv5UN2uqqxvNlCvrpNNjxRNy43SdnZPUAzLEG8pKe8a0Q/ec7tzbfKNy0wT+XDxlZkSlj6wM/avb7RPDrbuGgvKDj45MjMfbKvxN5TNkB2z9LM9VHQ2Tw8xLHaPzc+xMhXTlnGz1pQcrKnWix1TFWesTZfNDvO9Lo5KrDTQ8C4zL2wrT8ta34qInDSTUtQyK+guD1P0kN5rr9HN1BPQSwrO726Qr6urrG7tsMz87t8uDwlKSouPOQ+W6vOQtPOT+7iwLfCusvqz19ZwFo4Lyo2ZrWoyla9PjZRb62oVFJCOa6yTcBxPb79OUIuHyu/3USwlJ2ywzwpQqiiIyLPLSMsMx6+nKz83JOSIRk3KmS4t+mvps45LyMfuKDR2Uw+vN1G0NGhxiHcSU/FTSwtwMvNVejN1VsnvaVUtZyazyq5OBu+uCZQYhIaOUavvZKOcdCrHCGp2TtBP9JJN70rL6RJMsPfvbjtKzitsUR5tborLj882a6xOjRjvrxuNj7Et9xLN+3BTDY2bL3AujYWs4aSECxmKUItVKjaO/Y0abcwqp+52ydCrlLJOR3LPji6nbkmKS6YiMUFE8KMmjEtJCE3X2xLJrWXp14jKp6guyQbNzAs073Dr562SvDeKiQvv62xuP46NizdoJfHGy0rJj4tMq+7rai+ss7Ot3hAQi/Qqt/IRvLF3uU5L0ZTzs7XuMXAVFe6u6trOT1QtLo8MFs5zbFTOFvPShUHESM+n4iCi4mJmdQrKB8dGxQXGhcMED+/sZ6Zm04pU7GhqF7IqE4vxbS26SQiJEe2SL2pvq2/Pz/Wtcc5M000KTEsTL/Iu1XV0OnlRVa7tra1zqyvZTc16z1ES+Hd08y4tc3L0EBBQjg6O+avqr747+fLQDnLv+p7TjlK5c7MWVHFw1tLW8jNPTxLOty8vr/WScu3ys5OMTrNwT9gytq8Vjk7QENO5MvM6Wm3ZURUP1nZQ1I87LjQYHvKXWfsarq220tgNz7H4U5YV1RLMmzV3K/kPikqPtu0w9e6use7w1Y9Szs9wLi3vLZcOStJxkJ7ydS70cWuwEcpKEmuRMG3NVc+QLXMTtvvvdz81+HFzls7Ss/FzVe1rcnYRz80NjpQWtS9bkBbWEi1udq6urveQUjB3187QE87UUdfU0TawdXXyMbBt/tIUXTGzdbO3Ms/KEXKRi5Axr29+kj46HbnRVKvtMBbRklLST5ZaNVaRjo7UcnFu8jOOTO/u83IPNrJS+18UN1INTxT4d3E0lZK4s132MxLT8bHxsRXTWc4PUq5tMq3tk8pLHM5SrnKw9JI1U3uvM3uylA967rSWMbAUErG3lFGOEHfzbPKuKi/S053aUc8RVXwy9BtazM5dcrsvK3LTGJNVUZ+us3Obk9cOjrHtd3RsM5WSykbLLqznpWjczIXGSq5nbUpKWTPTEJZsJ+72UcuQDs3W0PLt7rdQVnrdDg7r63WUUDH3TJExcXLU1BeTVPH7lfQ4PtBO+3D1EpCPkRK0bauvNhWTc73+PZUx8BZOjFE2cDkUtjnV9W8ueJfdT57303YvdtKa8zqU2ZFOjtBwL7K8Oi8zNXZacjOWlFEZsNn6M5MStfXdE1MUc/ZUtbQ1sdq4MXbek/p5ndQz8NSzvQ9bf5mez5HSjRP+9K9UvqvUjvDqq9LOc48M9BbMj7ZQTE55sDYbNrLvMrlwOjsWjJb6VNo287RYkJw50PP90LM173CRk1COd3O78u/xrjKfcte1NM+urpLWE+/ti8uz9tp7Frs2VPZvMy/w83XOznI3DI+7lDIyk/GyfjaU09kTk7LUTc+O05iYLq62b1VXE05ubFAX9tEOy5Lvs9NStblZsDIwNFWzO0/N0PPwXDf7UFFy7bDfeDaYMv+RfJMP95RW9TGyGXMvNNjRkXE5lD5wspKP0bb6Fle0cRIRNG+09NKNkzq2cB6S9rQQkHJzN3E4mbXYdveV01LUVbWTlV2Zv7s19ROT8riRFS6yEm/ucXPQ23OzM9bPjvg60xLXdhNPsTQVrnPWn3Ey9/qWePS/WJTTko/YfrLvVRLx+dQUV3G59rvzcXe5OA+Nl5e6/rdz9tYRENa2NjwVdJ1SmFxZV1w2dt8X+O77zxd2VleUFLY5FdM7EtMxMV2Xt7J0FFiVD5T5UlL4Ni4ssbM2EjrdkBJ29DKzlM9PU5MMjvVzbGxvLDPXstvS9m9VDc7PFFDOfJSQF1F4q+7zvh9yOtG39RDS+bx3OpiNTRRwMl9wb/cVlnMykx1P0K61EFoflL7eUna1dnAY1rTvtlcuexcx85eW038T95dTtDXauPPyubW2sVuUs9Vz8L4y9hBT9tRUMfQW8XOb+tVUFZfU/vFzFbgy+N8X0be9FDy5mXY0k97b0hR5c3eU/DdXtbtbEpg2Nnr/vLbdU9i7eZdWV7b0Mt2U+rYalVwes3b2HL5UFhLV8/QXeHoTtDLSk3N7ObT6ur1W1JI3tNM6FpMTEj411tPWmzwy9nPv29aWThM7l52PUrDXfvXS2xPMGS748vO9tRUPeBYSM7fXV7jyU7g1Ubk8kVVbdN3QHDZTWfHy97fTerOWNLg6NFbTU5RdVVN5OreyMrt6+NVXGTTxnHuXUjQ3lpaU2tVSUhsvcRs3WttRl3K29/u3c315NZKREpbXNrJxMbbzFc9aj05u8NP7L251U7680BjukgywL5e6fpI+cb6XNq/1E794Vft293x1NRd3NhVUW1+XWrcYNDH4lhdbNnNcVh4d3npyc1DcOVq6UpZxdBm++PT3vhiY1zi3fxdR2TYeW11a3hTfutvfmn+49xMXP7m+WdYXOje7Fzr19z31ONhUPTR3F963GZa6FdvzU1Sd1vf0t/h5OTP2vTu6FDbvmpO5lxg/FrtWvLO1Xdm5Wpb0/b34WdedHZfZPrn5lJf3VlQc1pfbdvoa9bO5WdvSV79Wmdo8HNnaWRYXeHT0VNMfmBIVt7n29zqZ1xe7c7icWlcYdzh/HNc3utl2ebf81piU3nO6PXLc1xaUuvsY2xY8NtQVsve4L6+5U0+RkpSu8tW2FBC7ln3zdrO80pbTnnI7VF8eEzozm9edUxJUGVVYtPlXf1y2cnzVenf6WPm2EtK495UV01Ob9/O6lTYyeNYTtXJ0NVeVufmbk1v5OtX395a3NXj5d7i2GhvbOPZ4trlXfttSFzV1s7cdNxkbODs3udpeNfTXd/L4NTRZWpgYdbR5njWVnhwXtBqfNzndmDf1Pp1Zdx4Re7SwMtPdllPTX7Da1vN9/VkV+Za4MN3UHDX5E5RX3zT5FxdV1vreOXb793pTWX728/taldEStvfcFTo0vFPUWHZ7WLeTWftdmpv7ORSaE9MfNhaRVj2eVVX31tQ3FJHav5wWFXx9XpeZ3VjW1725VlYUkx5alh+423rX0/i5Epc5NPRbOPxYGdmcHF3cO/5c9nN4NzecPb63epuz89f3dZc9dzWztHT12/n5mzTyszP0eLW7Xj81tDk6e/P79vZ9c7XcehdaMvl2fBN4uZYXWdwbEndz1ngzdtPSmpgTNLfWeT5aeFQU+td0XlG22tW3Vhj2Wv/Zl3fXFhqe2Jpc+7d4nV2X9Z9ZGNkXV5n7tDK2m3MfVtYW9XU2Gzt6Pdm/PRj3Nd9YH1t7Ojc32ny4G5Sa2t60Htf719YVV3k93Tc4lxaUGzgUGrYWmtlTW1LWONcaen92fVnbFxrYk5f1/paaNzlXVhpXWRubO15amB8+lVW3uxe4eNr9N7S1U5d3VZc3eTw8Hp4bOjh4FtS8nzs3n5q8d3hdmhvZeba1V9U/OtqaeHXzd1uZFvp2F1QWeDtddHJ1dxfZWhl4mLi1PN239/p6mVjbeniYWrMzGp83/VcaulrfXra+3J8ZWbu5/zq1tXg8mVk4/Tl/djQXF/O3lx6YtrZdW3t499qb9l9amzud/nu/WXv7l5vY+fqa3BkcOdfX+fn22lcbe1eXedeSG7R6VvnztdfT2xiZGVeYUxg29zQdXPPTVLaUUxK7HplTlfY5Vp1cObSUVfn2+zc/l5hVd3TXF9u3uVaZebd3XhYXvf64udg4uzk605b4XXqatraXNvOaFL319lxWenS419UeNxr/O393uneaUxe7O1l73xt2/NeZW/Y6VjsaWTZ6XJ06Pho7+/r/ujmem9yeOrnW2nm2upv9OB2YGxx0efxzvR8ZVzwdlhq2cp0St7I3FJo2G5XedhQWtjX1nhX2+xrZlrc5GzQ2FRY4ONbTHzMbmF7XXlxXexse/n752lcbHDl3Vno/nzQ/VXvSPXcTfBpW8xsUO9g5tlXZ/RZ49pV59Po8mRseWN+cFTn43rh4lr6aGPU9Fr/8+XdUF7nX3bt73r1Z13Y2U5izelfSd/TZn7Sdlj03+FhVvrP715q39vvX19zcH75amd3/t7u4Pd87+J1+Ork3Nzi4drrWvrv7/xpemxX8Ntt993edGF65WZe8GX+ZFr4Zmzr+WFj/fhnXf7aa/ndfN3uZt5vad/+ZttpXc11WdVdc+pf6FtT0dRzaVH00OhfaGLZ22r+bO3Q3l1cXfvqbvb5VujcZVxu8ujvXvd05c/wWHNt5GBT41/i32df+Wve9FlQduPO5Vfo8ejedWdy+tNjXPJca9HlWl3x0epUaurZ42tn6ena6GbwfeHOcmbfd/prfvllXnX6cHjbbnP6ZOp3cGZh+dzkXHHlXGX+UmlvY+Tq625abu1Vctpq7mdObvn82GLo6GLaXFLeZnNwXtbbXFJb6uBOTtfT8tRtWvhdYmbc8mXh3mZi3vFfyNhO7WjV2z/7zfryWlDf9f/rXGXSddzYSNbDV+rr0M1HYeNE8sxRb+Ns0OxT4mrxzlNb5GjN0nLre3rXWFri/HjodWH59d/2Ul71eeVhe9hwcNbbeGTp62RfZNriX2B25u5dbfB42e3x3/N36tDeYmPq2H5cXV3Y1Vxg6ez8Y1rh+F/e81v6ZmfW3mtf8c7ZYGdeY+tq+2hZ6fRh5fRe797tbl5g4dnwffff/f16bWppallcfPhpbWzw63NqYF/qbGn7X2vm4OT4anvs72Z2fWb25v5w3u7i4HT052p9d3Ta7nF9c+1ibdNjYeJvZVZgythqcuz461lOW2vu3t/07OxybWFs73b+8uVtXub4aXX5eW1v/mlt9P5qXHne2+hcWHRkd+Vr/e/y8+xeXelzZ29qaG/45/RrXt3PeWJs2uVZV2nh3Orm//DfevRoauru9/D94ep7b2vpevnxaW3173FleOL2enV2ae3l7/rw7fv5bHnw9/3wc/B5ZHNwfe/k7nV47+p9cPxv/fD8fXzu8/59bmx+b2vv83309Hd293zy/33uc/bm/P/z8vxuef5zde78b2tz+fx8dXT483J0+nVx9/L9b3Pr/HJ+/O/2cnX2+XZ1fnz++fx++X16fXh9/HNv8e59evrx/W9vefX9/f3w9Xv2e3H9fPv7eX74e3l2+P5z8PR4e3f6/Hd6fvf6fnt3fPh9+v92fvr9fXd+/H57d33+fX75/3z9e/z+e/98fvv9fv/9/3x9fnz8/Hx7fn7+fX39fH77fH39//z/fX59/P19/H58"]};
const pictures=new Map(),photoHeights={temple:388,hall:376,heritage:388,conference:376,culture:392,museum:376,corridor:376};
function exhibit(key,[l,t,r,b],x,y,z,w,h,a=0,curve=0){
 if(!window.Image)return;
 let g=new T.PlaneGeometry(w,h,curve?20:1,1),p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<u.count;i++){let k=u.getX(i);if(curve)p.setZ(i,curve*(1-(k*2-1)**2));u.setXY(i,(l+k*(r-l))/500,1-(b+(t-b)*u.getY(i))/photoHeights[key])}
 let m=plain(0xffffff),o=mesh(g,m);o.visible=false;o.position.set(x,y,z);o.rotation.y=a;
 if(!pictures.has(key))pictures.set(key,new Promise(done=>{
 const start=()=>new T.TextureLoader().load(mediaUrl(photos[key].split("/").pop()),map=>{map.colorSpace=T.SRGBColorSpace;map.anisotropy=mobile?4:8;done(map)},undefined,()=>done(null));
 if(window.requestIdleCallback)requestIdleCallback(start,{timeout:4200});else setTimeout(start,1300)
 }));
 pictures.get(key).then(map=>{if(map){m.map=map;m.needsUpdate=true;o.visible=true}})
}
let detailMaterials,flatQ=new T.Quaternion().setFromEuler(new T.Euler(-pi/2,0,0));
const inkLight=mat(0x221f1e),bronze=mat(0xad8153,{metalness:.44,roughness:.46});
function finishes(){
 if(detailMaterials)return detailMaterials;
 const make=kind=>tex(512,512,(c,w,h)=>{
 let a=c.createImageData(w,h);
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
 let x=i+2.4*sin(j*.022+i*.062)+5*sin(i*.023-j*.011),v=223+rr(-8,8);
 if(kind)v+=9*sin(.34*x)+7*sin(x*.15+sin(x*.082))+6*sin(x*1.91)+3*sin(x*2.819);
 else {let wave=sin(i*.015+j*.023+sin(x*.038)*.47+sin(j*.041)*.45);v+=sin(j/13+x*.04)*3+wave*7-23*Math.pow(abs(wave),37);if(rand()<.059)v-=rr(8,55)}
 let k=(j*w+i)*4;a.data[k]=v+3;a.data[k+1]=v;a.data[k+2]=v-4;a.data[k+3]=255
 }c.putImageData(a,0,0);if(!kind){c.strokeStyle='#a79f98';c.lineWidth=2;c.strokeRect(0,0,512,512)}
 });
 let grain=make(1),terrazzo=make(0);terrazzo.repeat.set(8,8);
 let poolMap=tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.48,'#ffffff84');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,128,128)});
 return detailMaterials={oak:mat(0xd3a277,{map:grain,roughness:.51}),teak:mat(0x72402c,{map:grain}),marble:mat(0xf3eee6,{map:terrazzo,roughness:.31}),ground:mat(0xbcb8ae,{map:terrazzo,roughness:.28}),pool:plain(0xffe8b6,{map:poolMap,transparent:true,opacity:.43,depthWrite:false,blending:T.AdditiveBlending}),ao:plain(0x180e09,{map:poolMap,transparent:true,opacity:.6,depthWrite:false}),fabric:mat(0x9f2549,{map:stone}),cushion:mat(0x3c3d43,{map:stone})}
}
function poolAt(x,y,z,w,h,light=false,wall=false){let m=finishes();add(panel,light?m.pool:m.ao,x,y,z,w,h,1,wall?0:flatQ,false)}
function footlights(n,R,H,L){
 for(let s of [-1,1]){
 if(n!=='conference')box(iron,s*(R-.2),.105,0,.06,.21,L*2);if(n!=='conference')box(trim,s*(R-.21),.21,0,.024,.017,L*2);
 box(walnut,s*(R-.22),H-.32,0,.13,.2,L*2);box(trim,s*(R-.32),H-.21,0,.08,.052,L*2);
 for(let j=-2;j<=2;j++){let z=j*L*.37,x=s*R*.67;
 cyl(inkLight,x,H-.48,z,.13,.18,0,false);cyl(trim,x,H-.58,z,.093,.026,0,false);
 poolAt(x,.011,z,R*.62,L*.52,true)
 }}
}
// Digital selection, distinct from the physical installation. Keep the real views in each album.
// An-Dong public archive, wp-content/uploads/: 2025/01/文化走廊-亞洲-scaled.jpg,
// 2024/06/ijmkpolh-n54m21r3-1561fhgn2_orig.jpg, 2025/10/厚德大帝慈勉輯要.jpg.
// Other prints from the park guide, stair and aerial studies and the 懷恩堂 project slides.
const editions={
 culture:[
  ['開道足跡','亞洲道務地圖','ex53-asia.webp','前賢留影','ex53-archive.webp'],
  ['興建紀錄','懸臂梯側景','ex53-flight.webp','階梯與平台','ex53-landing.webp'],
  ['山境鳥瞰','山林環抱','ex53-sky.webp','園區全景',mediaUrl('history.webp')],
  ['水岸風光','池畔曲徑','ex53-pond.webp','樹影倒映','ex53-trees.webp'],
  ['拾級而上','觀瀑階梯',mediaUrl('waterfall.webp'),'龍華廳前',mediaUrl('stairs.webp')],
  ['龍華廳','黃玉彌勒佛',mediaUrl('buddha.webp'),'廳內全景',mediaUrl('hall.webp')],
  ['環廊巡禮','國際會議廳',mediaUrl('conference.webp'),'聖脈源流館','ex53-hall.webp'],
  ['三樓殿堂','殿外迴廊',mediaUrl('corridor.webp'),'老母殿',mediaUrl('temple.webp')],
  ['日夜山景','白晝','ex53-day.webp','入夜','ex53-night.webp']
 ],
 museum:[['厚德書房','高老前人','ex53-portrait.jpg'],['厚德書房','厚德大帝慈勉輯要','ex53-book.jpg']]
};
const prints={culture:[],museum:[]},folio={};
for(const [key,boards] of Object.entries(editions)){
 folio[key]=boards.flatMap(([name,...items],idx)=>Array.from({length:items.length/2},(_,i)=>({
  title:items[i*2],src:items[i*2+1],section:name,idx
 })));
 folio[key].push({title:key==='culture'?'展牆實景':'書房實景',src:mediaUrl(key+'.webp'),section:'現場原貌',idx:-1})
}
// Use one unlit, mipmapped texture per frame. Only decode prints near the room.
function mountPrint(key,idx,x,y,z,w,h,a){
 const o=mesh(new T.PlaneGeometry(w,h),plain(0xf2e9d6,{toneMapped:false,fog:false}));
 o.position.set(x,y,z);o.rotation.y=a;o.receiveShadow=false;
 o.userData={idx,key,w,h,a};prints[key].push(o)
}
const printQueue=[];
let activeLoads=0;
function pumpPrints(){
 while(activeLoads<(mobile?2:4)&&printQueue.length){
  const {item,paint}=printQueue.shift(),img=new Image();
  activeLoads++;
  const done=ok=>{activeLoads--;paint(ok?img:null);pumpPrints()};
  img.onload=()=>done(true);img.onerror=()=>done(false);img.decoding='async';img.src=item.src
 }
}
function preparePrint(o){
 const {key,idx,w,h,a}=o.userData;
 const s=zones[key].scale,aspect=w*Math.hypot(cos(a)*s.x,sin(a)*s.z)/h;
 const pair=key==='culture',H=pair?(mobile?864:1280):(mobile?864:1024),W=Math.round(aspect*H);
 const t=tex(W,H,(c)=>{
  c.fillStyle='#f6efdd';c.fillRect(0,0,W,H);
  if(pair){
   c.fillStyle='#253f3a';c.fillRect(0,0,W,H*.118);
   c.fillStyle='#eac78a';c.font='500 '+Math.round(H*.046)+'px Georgia,serif';c.textAlign='left';
   c.fillText('0'+(idx+1),W*.055,H*.074);
   c.fillRect(W*.21,H*.032,2,H*.052);
   c.fillStyle='#fff4d8';c.font='600 '+Math.round(H*.052)+'px "Songti TC","Noto Serif TC",serif';
   c.fillText(editions[key][idx][0],W*.28,H*.079,W*.67);
   c.fillStyle='#b39460';c.fillRect(W*.044,H*.551,W*.912,2)
  }
 });
 t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=mobile?4:8;
 o.material.map=t;o.material.color.set(0xffffff);o.material.needsUpdate=true;
 const c=t.image.getContext('2d');c.imageSmoothingQuality='high';
 folio[key].filter(p=>p.idx===idx).forEach((item,i)=>{
  printQueue.push({item,paint(img){
   const cy=H*(pair?.335+i*.433:.5);
   if(img){
    const scale=min(.93*W/img.naturalWidth,(pair?.395:.95)*H/img.naturalHeight);
    const dw=Math.round(img.naturalWidth*scale),dh=Math.round(img.naturalHeight*scale);
    const left=Math.round((W-dw)/2),top=Math.round(cy-dh/2);
    c.fillStyle='#af986e';c.fillRect(left-2,top-2,dw+4,dh+4);
    c.drawImage(img,left,top,dw,dh)
   }else{
    c.fillStyle='#57462d';c.textAlign='center';c.font='500 '+Math.round(W*.06)+'px serif';
    c.fillText(item.title,W*.5,cy,W*.92);c.fillText('點選重試',W*.5,cy+.1*W)
   }
   t.needsUpdate=true
  }})
 })
}
function warmPrints(key){
 const list=prints[key];
 if(!window.Image||!list?.length||list[0].material.map)return;
 list.slice().sort((a,b)=>abs(a.position.x)-abs(b.position.x)).forEach(preparePrint);pumpPrints()
}
function openPrints(key,index=0){
 const pages=folio[key];stopAuto();
 show(roomTitles[key],'<div id="printView"><div id="printPane" tabindex="0"><img id="printImg" alt=""><span id="printError" hidden>照片載入失敗，請重試</span></div><div id="printTools"></div></div>','園區影像選輯');
 const pane=$('printPane'),img=$('printImg'),bar=$('printTools'),error=$('printError');
 const prev=button('上一張',()=>turn(-1),'',bar);
 const zoom=button('放大',()=>{if(error.hidden)magnify(!large);else turn(0)},'',bar);
 button('下一張',()=>turn(1),'',bar);
 let large=false;
 function magnify(flag){
  large=flag;pane.classList.toggle('zoomed',large);
  zoom.textContent=flag?'縮小':'放大';zoom.setAttribute('aria-pressed',String(flag));
  pane.scrollLeft=(pane.scrollWidth-pane.clientWidth)/2;pane.scrollTop=(pane.scrollHeight-pane.clientHeight)/2
 }
 function turn(delta){
  index=(index+delta+pages.length)%pages.length;
  const p=pages[index];magnify(false);
  body.querySelector('.small').textContent=roomTitles[key]+'  /  '+p.section+'　'+(index+1)+' / '+pages.length;
  body.querySelector('h2').textContent=p.title;
  img.alt=p.title;img.hidden=false;error.hidden=true;img.src=p.src
 }
 img.onerror=()=>{img.hidden=true;error.hidden=false;zoom.textContent='重試'};
 img.onclick=()=>magnify(!large);
 $('printView').onkeydown=e=>{
  if(large||!['ArrowLeft','ArrowRight'].includes(e.key))return;
  e.preventDefault();turn(e.key==='ArrowLeft'?-1:1)
 };
 turn(0);prev.focus({preventScroll:true})
}
function studyDisplay(f){
 // Four lit rows of actual objects. No enlarged photograph on the back wall.
 box(f.teak,0,.236,-6.09,10.21,.472,.53,0,false);
 box(sand,0,1.96,-6.32,10.21,2.99,.056,0,false);
 for(let k=-5;k<=5;k++)box(f.teak,k*1.016,1.96,-6.07,.049,3.01,.51,0,false);
 for(let j=0;j<=4;j++){
  const y=.49+j*.735;
  box(walnut,0,y,-6.07,10.24,.046,.56,0,false);
  box(gold,0,y-.005,-5.784,10.24,.012,.018,0,false);
  if(j)box(trim,0,y-.034,-5.864,10.09,.012,.042,0,false)
 }
 const cloth=[glass,walnut,bronze,slate,cream,f.fabric];
 for(let k=0;k<10;k++){
  const x=(k-4.5)*1.016;
  box(f.oak,x,.253,-5.812,.991,.39,.032,0,false);
  box(bronze,x,.365,-5.782,.21,.022,.044,0,false);
  for(let j=0;j<4;j++){
   const y=.514+j*.735,v=k+7*j;
   if(j===3&&k>1&&k<8)continue;
   if(j===0||v%5===1){
    // Display folios, with a recessed inner border.
    const h=j?.38:.32;
    box(f.teak,x,y+.022,-6.015,.61,.044,.27,0,false);
    box(cloth[v%6],x,y+.045+h/2,-6.06,.51,h,.055,0,false);
    box(cream,x,y+.045+h/2,-6.026,.466,h-.046,.016,0,false);
    for(let i=0;i<4;i++)box(bronze,x,y+.045+h*.68-.037*i,-6.014,i?.29:.19,i?.006:.012,.009,0,false);
    box(walnut,x,y+.067,-5.963,.54,.049,.042,0,false)
   }else if(v%4===0||v%4===3){
    const count=4+v%5;
    for(let b=0;b<count;b++){
     const bx=x+(b-(count-1)/2)*.079,h=.306+(b+v)%3*.032;
     box(cloth[(v+(b>>1))%6],bx,y+h/2,-6.067,.075,h,.254,0,false);
     for(const dy of [.047,h-.047])box(gold,bx,y+dy,-5.937,.074,.009,.007,0,false);
     box(sand,bx,y+h*.6,-5.936,.027,.092,.009,0,false)
    }
   }else{
    const m=[glass,bronze,snow][v%3];
    cyl(walnut,x,y+.025,-6.057,.203,.05,0,false);
    cyl(m,x,y+.084,-6.057,.091,.078,0,false);
    add(ball,m,x,y+.204,-6.057,.147,.16,.147,0,false);
    cyl(m,x,y+.367,-6.057,.063,.12,0,false);
    cyl(gold,x,y+.433,-6.057,.078,.019,0,false)
   }
  }
 }
 for(let idx=0;idx<2;idx++){
  const z=-1.9+idx*2;
  box(f.teak,-5.76,1.987,z,.08,1.71,1.76);
  box(gold,-5.712,1.987,z,.02,1.604,1.616,0,false);
  mountPrint('museum',idx,-5.695,1.987,z,1.575,1.57,pi/2)
 }
}

function gallery(n){
 let f=finishes();
 if(n==='culture'){
 for(let j=-4;j<=4;j++){
 let a=(j%2?1:-1)*.54,x=j*1.1,z=-3.35;
 mountPrint('culture',j+4,x+.073*sin(a),1.84,z+.073*cos(a),1.054,1.57,a);
 for(let s of [-1,1]){box(s<0?gold:walnut,x+s*.565*cos(a)+.062*sin(a),1.8,z-s*.565*sin(a)+.062*cos(a),.026,3.51,.024,a,false);box(snow,x+.061*sin(a),1.84+s*.82,z+.061*cos(a),1.12,.074,.038,a,false)}
 poolAt(x,.012,z,1.71,1.3)}
 box(inkLight,0,3.76,-2.4,11.76,.06,.08)}
 if(n==='heritage'){
 for(let i=0;i<4;i++){
 let x=(i-1.5)*2.48,z=-3.84+.066*x*x,a=-x*.105;
 let ranges=[[29,173,116,303],[157,169,236,295],[279,176,356,297],[391,180,478,303]];
 let g=new T.PlaneGeometry(1.84,2.41,18,16),o=mesh(g,bronze);o.position.set(x,1.72,z+.27);o.rotation.y=a;
 let attr=g.attributes.position;
 for(let k=0;k<attr.count;k++){let u=attr.getX(k),v=attr.getY(k);attr.setXYZ(k,u*(v>.61?.34:1),v,.23*(1-u*u)+.17*Math.exp(-((v+.38)**2)*12))}
 g.computeVertexNormals();
 exhibit('heritage',ranges[i],x,1.73,z+.646,1.83,2.45,a,.138);
 box(bronze,x+.98*sin(a),.601,z+.98*cos(a),.45,.156,.043,a);
 poolAt(x,.56,z+.53,2.45,1.97);poolAt(x,2.51,-5.12+x*x*.04,2.93,3.4,true,true);
 cyl(inkLight,x,3.54,-2,.093,.33);cyl(trim,x,3.36,-2,.072,.017)
 }}
 if(n==='museum'){
 studyDisplay(f);
 poolAt(0,.013,-2.48,6.2,2.9);poolAt(-1.34,.902,-2.48,1.01,.55);
 let globe=mat(0x74919a,{map:tex(384,192,c=>{c.fillStyle='#698590';c.fillRect(0,0,384,192);c.fillStyle='#f0c781';for(let i=0;i<12;i++){let x=rr(0,384),y=rr(36,166);for(let k=0;k<260;k++)c.fillRect(x+rr(-22,22)*rand(),y+rr(-27,27)*rand(),4,4)}})});
 add(ball,globe,-1.37,1.28,-2.46,.296,.296,.296);let hoop=mesh(new T.TorusGeometry(.333,.013,7,36),gold);hoop.position.set(-1.37,1.28,-2.46);hoop.rotation.y=.56;
 cyl(bronze,-1.37,.92,-2.46,.158,.043);
 for(let s of [-1,1]){box(f.teak,s*.387,.509,-3.67,.064,.98,.064);box(f.teak,s*.387,.235,-3.09,.061,.47,.061)}
 box(f.teak,0,.474,-3.34,.811,.07,.75);add(ball,f.teak,0,.95,-3.67,.436,.284,.079);
 for(let i=0;i<4;i++)box(i%2?walnut:f.oak,.96+i*.024,.93+.063*i,-2.45,.51,.059,.34,.09*i)
 }
}

function sanctuary(){
 thirdFloorRings();
 let f=finishes();

 // A pale circular stone core framed by the timber apron in the interior film.
 // Flat inlays share the same walking surface as the cushions.
 const apron=new T.RingGeometry(10.96,17.11,144),uv=apron.attributes.uv,xyz=apron.attributes.position;
 for(let i=0;i<uv.count;i++)uv.setXY(i,xyz.getX(i)*.23,xyz.getY(i)*.23);
 apron.rotateX(-pi/2);apron.translate(0,6.206,cz);mesh(apron,f.oak);
 for(const r of [10.91,10.98]){
  const seam=new T.RingGeometry(r-.013,r+.013,144);
  seam.rotateX(-pi/2);seam.translate(0,6.21,cz);mesh(seam,bronze)
 }
 for(let j=0;j<6;j++){
  const r=18.8-j*2.47,y=11.04+j*1.99;
  for(let k=0;k<7;k++)ring(r-.103,y-.047+k*.284,.023,bronze,.043,84);
  ring(r-.79,y+1.652,.039,trim,.073,100);
  // Paired recessed luminous coves with a shadow gap along their outside edge.
  ring(r-1.93,y+1.651,.049,trim,.072,100);
  ring(r-2.03,y+1.661,.04,bronze,.047,100)
 }
 for(let j=0;j<6;j++){
 let y=11.04+j*1.99,r=18.8-j*2.47;
 ring(r-.18,y+1.83,.044,trim,.096,96);
 for(let i=0;i<54;i++){let a=i*tau/54;cyl(trim,(r-1.1)*sin(a),y+1.658,cz+(r-1.1)*cos(a),.072,.047,0,false)}
 }
 for(let j=0;j<6;j++){let a=j*pi/3;
 for(let s of [-1,1])for(let k=1;k<=6;k++){
 let b=a+s*(.069+k*.13);for(let y of [6.81,9.91])box(walnut,20.27*sin(b),y,cz+20.27*cos(b),2.91,.075,.078,b,false)
 }}
}

// Rear roof garden. Coordinates here are relative to the third-floor building group.
function roofGarden(){
 const sod=tex(256,256,(c,w,h)=>{
  const pixels=c.createImageData(w,h);let noise=817;
  for(let k=0;k<w*h;k++){
   noise=(Math.imul(noise,1664525)+1013904223)>>>0;
   let x=(k%w)*tau/w,y=(k>>8)*tau/h;
   let v=159+(noise>>>24)*.34+16*sin(4*x+sin(y*5))*cos(3*y)+11*sin(17*y+cos(x*13));
   pixels.data.set([v,v+6,v-5,255],k*4)
  }
  c.putImageData(pixels,0,0)
 });
 const turf=mat(0xffffff,{map:sod,roughness:1,side:T.DoubleSide,vertexColors:true});
 const rim=mat(0xb5aea1),post=mat(0x353334);
 const pt=(a,r,h)=>V(r*sin(a),h,cz+r*cos(a));
 const arm=(x,z,y,X,Z,w,d,m=path)=>{
  box(m,(x+X)*.5,y,(z+Z)*.5,w,d,Math.hypot(X-x,Z-z)+.035,Math.atan2(X-x,Z-z),false)
 };
 // Two light wells let daylight down through the garden.
 const deck=new T.Shape();
 deck.absarc(0,0,36.55,0,pi,false);deck.lineTo(-29.56,0);
 deck.absarc(0,0,29.56,pi,0,true);deck.closePath();
 for(let s of [-1,1]){
  const cut=new T.Path();cut.absarc(s*13,29.9,2.89,0,tau,true);deck.holes.push(cut);
  for(let j=0;j<48;j++){
   const a=tau*j/48,point=(a,y)=>V(13*s+2.91*sin(a),y,cz-29.9+2.91*cos(a));
   const q=point(a,6.2);
   box(rim,q.x,5.65,q.z,.4,1.25,.14,a,false);
   cyl(post,q.x,6.74,q.z,.019,1.04,0,false);
   for(let y of [6.37,7.26])beam(post,point(a,y),point(a+tau/48,y),.029,false)
  }
 }
 const extension=new T.ShapeGeometry(deck,84);extension.rotateX(-pi/2);extension.translate(0,6.196,cz);
 const apron=mesh(extension,mat(0xada598,{map:stone,side:T.DoubleSide}));
 apron.name='無憂園 · 弧形採光井';
 for(let j=0;j<100;j++){
  const a=pi/2+(j+.5)*pi/100;
  box(rim,36.42*sin(a),5.46,cz+36.42*cos(a),1.17,1.47,.2,a,false);
  for(const y of [6.49,7.18])beam(post,pt(a-.016,36.36,y),pt(a+.016,36.36,y),.027,false);
  const b=pt(a,36.36,6.69);cyl(post,b.x,b.y,b.z,.022,1.02,0,false);
  if(j%5===0)box(warm,b.x,6.44,b.z,.21,.08,.17,a,false)
 }
 // Radial planting beds are separated by gravel bands. Leave continuous paved walks.
 const coords=[],tones=[],idx=[],gardenUV=[];
 const palette=[0x727d40,0x92a754,0x779252,0x526b3e,0x8c9544,0x617c41].map(c=>new T.Color(c));
 // Offset the outer petal tips half a bay, with a clear walk between each pair.
 for(let j=0;j<48;j++){
  const delta=tau/48,a=(j+.5)*delta;
  if(min(j,47-j)<2)continue;
  const rear=cos(a)<0;
  for(let row=0;row<2;row++){
   let inner=rear?(row?29.91:25.24):(row?26.92:24.84),outer=rear?(row?34.12:30.23):(row?28.67:27.14);
   const c=palette[(j*7+row*3)%6];
   for(let k=0;k<6;k++)for(let n=0;n<9;n++){
    let pts=[];
    for(let [u,v] of [[k,n],[k+1,n],[k+1,n+1],[k,n+1]]){
     const f=v/9,t=row?1-f:f,width=.474-.44*t**2.6;
     const b=a+delta*((u/3-1)*width+(row?.5:0));
     pts.push(pt(b,inner+(outer-inner)*f,6.218+.014*sin(u*7+v*9)))
    }
    if(pts.some(p=>abs(p.x)<2.15||p.z>cz&&abs(p.x)<4.3||Math.hypot(abs(p.x)-13,p.z-cz+29.9)<3.3||Math.hypot(abs(p.x)-25.8,p.z-cz)<wellR+.28))continue;
    let first=coords.length/3;
    for(let p of pts){coords.push(p.x,p.y,p.z);gardenUV.push(p.x*.43,p.z*.43);let f=.91+.13*sin(41*p.x+13*p.z);tones.push(c.r*f,c.g*f,c.b*f)}
    idx.push(first,first+2,first+1,first,first+3,first+2)
   }
  }
 }
 const beds=new T.BufferGeometry();beds.setAttribute('position',new T.Float32BufferAttribute(coords,3));beds.setAttribute('color',new T.Float32BufferAttribute(tones,3));beds.setAttribute('uv',new T.Float32BufferAttribute(gardenUV,2));beds.setIndex(idx);beds.computeVertexNormals();mesh(beds,turf);
 // Small mixed ground cover follows the clipped garden beds, never the paths.
 const leafTones=[0x73904b,0x9aaa4c,0x626e36,0x824333,0x99a965].map(c=>new T.Color(c));
 const sprig=new T.ConeGeometry(.042,.15,3),greenery=mat(0xffffff,{roughness:.98});
 let seed=4541;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 for(let i=0;i<coords.length;i+=12){
  if(rand()<(mobile?.76:.49))continue;
  const x=(coords[i]+coords[i+6])*.5,z=(coords[i+2]+coords[i+8])*.5;
  const wine=sin(x*1.31+cos(z*.97))+.35*sin(z*2.6)>1.09;
  for(let k=0;k<3;k++){
   const h=.57+rand()*.84,a=rand()*tau;
   const q=new T.Quaternion().setFromEuler(new T.Euler(.15+rand()*.5,a,0,'YXZ'));
   add(sprig,greenery,x+.07*sin(a),6.22+.052*h,z+.07*cos(a),1,h,1,q,false,leafTones[wine?3:Math.floor(rand()*3)])
  }
 }
 // The central garden is a raised lotus feature, not a walking route.
 const lotusZ=cz-30.63,petal=mat(0xe8a8b1),ivory=mat(0xffedd9);
 cyl(rim,0,6.356,lotusZ,1.94,.28);cyl(pine,0,6.512,lotusZ,1.86,.064);
 for(let layer=0;layer<3;layer++){
  const count=14-3*layer;
  for(let j=0;j<count;j++){
   const a=tau*j/count+layer*.29,r=1.06-layer*.31;
   const q=new T.Quaternion().setFromEuler(new T.Euler(-.25-layer*.29,a,0,'YXZ'));
   add(ball,[leaf,petal,ivory][layer],r*sin(a),6.642+.22*layer,lotusZ+r*cos(a),.398-.044*layer,.102,.84-.12*layer,q,false)
  }
 }
 add(ball,gilt,0,7.09,lotusZ,.32,.21,.32);
 // Approximate memorial, based on the frontal photograph. Route subject to site survey.
 const mx=5.1,mz=cz-33.78;
 for(let i=0;i<11;i++){
  const a=i*2.4,r=1.25+.42*sin(i*1.8);
  add(rough,i%3?slate:gray,mx+r*sin(a),6.42,mz+.64*cos(a),.69,.35+.17*sin(i),.47,a)
 }
 box(gray,mx,6.64,mz,2.26,.46,1.04);
 box(slate,mx,6.9,mz,2.44,.14,1.11);
 const frame=new T.Shape(),opening=new T.Path();
 frame.absarc(0,0,1.18,0,tau,false);opening.absarc(0,0,.884,0,tau,true);frame.holes.push(opening);
 const stoneHoop=mesh(new T.ExtrudeGeometry(frame,{depth:.49,bevelSize:.038,bevelThickness:.037,bevelSegments:2,curveSegments:32}),gray);
 stoneHoop.position.set(mx,8.02,mz-.245);stoneHoop.name='護山寶頂 · 示意';
 cyl(gray,mx,7.22,mz,.59,.26);cyl(ivory,mx,7.39,mz,.54,.103);
 add(ball,snow,mx,7.53,mz+.06,.48,.148,.31);add(ball,snow,mx,7.865,mz,.28,.42,.216);
 add(ball,snow,mx,8.354,mz,.188,.23,.178);add(ball,snow,mx,8.583,mz-.036,.112,.11,.106);
 for(let side of [-1,1]){
  beam(snow,V(mx+.225*side,8.081,mz),V(mx+.332*side,7.699,mz+.058),.113);
  beam(ivory,V(mx+.332*side,7.699,mz+.058),V(mx+.021*side,7.701,mz+.236),.079)
 }
 for(let s of [-1,1]){
  cyl(gray,s*10.1,6.57,cz-23.7,1.01,.74);
  add(ball,snow,s*10.1,6.94,cz-23.7,1.19,.67,1.19,0,false);
  cyl(silver,s*10.1,6.96,cz-23.7,1.19,.072);
  for(let j=0;j<8;j++){
   const a=j*pi/4;
   const node=t=>V(s*10.1+1.2*sin(a)*cos(t),6.94+.68*sin(t),cz-23.7+1.2*cos(a)*cos(t));
   for(let k=0;k<8;k++)beam(silver,node(k*pi/16),node((k+1)*pi/16),.014,false)
  }
  for(let i=0;i<16;i++){
   let a=pi+s*(i+.5)*.091;
   box(path,sin(a)*35.1,6.21,cz+cos(a)*35.1,3.23,.04,1.79,a,false)
  }
  box(gray,s*33.01,5.48,cz,7.1,1.51,.25);
  for(let j=0;j<12;j++)cyl(iron,s*(29.5+.6*j),6.72,cz,.02,1.01,0,false);
  box(iron,s*33,7.21,cz,7.1,.048,.04)
 }
 for(let [x,z,r] of [[-25.8,cz,2.66],[0,cz-25.8,2.36]]){
  cyl(iron,x,8.02,z,r-.12,3.64);
  for(let j=0;j<72;j++){
   const a=j*tau/72;
   if(x&&abs(cos(a))<.325&&x*sin(a)<0)continue;
   box(walnut,x+r*sin(a),8.04,z+r*cos(a),.084,3.73,.12,a,false)
  }
  if(x){
   const inner=x-Math.sign(x)*r;
   for(let s of [-1,1]){
    box(silver,inner,7.464,z+s*.406,.11,2.498,.799,0,false);
    box(iron,inner,7.464,z+s*.871,.22,2.534,.105,0,false)
   }
   box(iron,inner,8.756,z,.18,.119,1.88,0,false);
   box(warm,inner,8.99,z,.14,.083,.51,0,false);
   box(silver,inner,7.29,z+1.09,.142,.38,.132,0,false)
  }
  cyl(silver,x,6.28,z,r+.06,.16);cyl(trim,x,9.76,z,r+.04,.046)
 }
}
function pondWalks(){
 const turf=mat(0x627740,{map:stone}),deck=mat(0x73665a,{map:wood}),clay=mat(0x713f32,{map:stone});
 for(let s of [-1,1]){
  box(path,s*site.bank,-.124,78,2.33,.258,60,0,false);
  for(let i=0;i<60;i++)box(gray,s*site.bank,.008,48.5+i,2.29,.017,.973,0,false);
  // The bank narrows and falls away from the cypress trunks to the waterline.
  const slope=new T.PlaneGeometry(1,1,6,100),v=slope.attributes.position;
  for(let j=0;j<=100;j++){
   const z=site.head+j*.6,edge=8.85+sin(z*.41+s)*.96+cos(z*.27)*1.12;
   for(let k=0;k<=6;k++){
    const t=k/6;
    v.setXYZ(j*7+k,s*(edge+(13.6-edge)*t),-.76+.79*t+.026*sin(z*2+k),z)
   }
  }
  slope.computeVertexNormals();
  const grass=new T.MeshLambertMaterial({color:0x708540,side:T.DoubleSide});
  mesh(slope,grass);
  for(let j=0;j<80;j++){
   const z=site.head+(j+.5)*.75,left=11.2+sin(z*.41+s)*.96+cos(z*.27)*1.12;
   box(turf,s*(left+17.35)*.5,-.26,z,17.35-left,.44,.81,0,false);
   for(let k=0;k<4;k++)add(rough,turf,s*(left+k*.52),-.46,z+.17*sin(23*j+k),1.27,.51,.91,j+k,false)
  }
  for(let j=0;j<12;j++){
   const z=49+j*5.18,x=s*15.73;
   for(let n of [-1,1])beam(bark,V(x+n*.77,0,z-.21),V(x,1.81,z),.035,false);
   cyl(bark,x,.99,z,.067,2.12,0,false);add(rough,pine,x,2.29,z,.48,1.04,.52,j,false)
  }
  for(let j=0;j<10;j++){
   let x=17.17*s,z=50+j*6.2;
   cyl(iron,x,.33,z,.068,.66,0,false);cyl(warm,x,.66,z,.067,.108,0,false);cyl(iron,x,.73,z,.087,.047,0,false)
  }
  // Gabled front and the stepped white bands on the adjacent red-brown wings.
  for(let j=0;j<5;j++){
   const h=.34+j*.39,w=9.4-j*1.8;
   box(white,s*site.wing,12.91+h*.5,33.28,w,h,.2);
   box(glass,s*site.wing,12.78+j*.4,33.402,w-.6,.31,.04,0,false);
   for(let n=-2;n<=2;n++)box(walnut,s*site.wing+n*(w-.6)*.18,12.78+j*.4,33.44,.06,.38,.044,0,false)
  }
  for(let j=0;j<8;j++){
   const z=8-j*4.22;
   for(let k=0;k<3;k++){
    const x=s*(39.86+(j%2)*.33);
    box(clay,x,4.11+3.43*k,z,3.49,3.37,4.19,0,false);
    box(cream,x,5.79+3.43*k,z,3.77,.19,4.31,0,false);
    for(let h=0;h<8;h++)box(walnut,x-s*1.758,2.7+3.43*k+.39*h,z,.02,.023,4.18,0,false)
   }
  }
  for(let j=0;j<24;j++){
   if(s>0)continue;
   let a=j*.13,x=s*(26.6+2.46*cos(a)),z=10.2+1.13*sin(a);
   add(rough,leaf,x,2.52,z,.49,.285,.39,-s*a,false)
  }
  for(let j=0;j<12;j++){
   const z=-51+j*2.91;box(deck,34*s,2.416,z,1.93,.046,2.927,0,false)
  }
 }
}

// Exhibition details shared across the installed rooms. No private photos are loaded.
function heritageSaints(){
 const whiteStone=mat(0xf0eae1,{roughness:.61}),whiteTrim=mat(0xd4d0c9,{roughness:.69}),darkBase=mat(0x292c2b),cushion=mat(0x51465e,{roughness:.95});
 box(whiteStone,-5.7,1.9,-.25,.18,3.76,6.53,0,false);
 box(darkBase,-4.93,.16,-.25,1.7,.32,6.52,0,false);
 for(let i=0;i<3;i++){
  const x=-4.93,z=-2.43+i*2.15;
  let base=mesh(new T.LatheGeometry([[.82,.03],[.85,.11],[.64,.24],[.56,.36],[.74,.56],[.86,.62],[.87,.7]].map(p=>new T.Vector2(...p)),32),whiteStone);base.position.set(x,.32,z);
  for(let k=0;k<12;k++){const a=k*tau/12;add(ball,whiteTrim,x+.68*cos(a),.86,z+.68*sin(a),.19,.23,.19,a,false)}
  add(ball,whiteStone,x,1.27,z,.51,.26,.73,0,false);
  add(ball,whiteStone,x-.04,1.76,z,.37,.54,.50,0,false);
  add(ball,whiteStone,x-.04,2.28,z,.245,.31,.25,0,false);
  add(ball,whiteStone,x+.26,1.46,z,.23,.15,.40,0,false);
  // Photo front with the actual carving and lotus, clipped to its silhouette.
  if(window.Image){
   const g=new T.PlaneGeometry(1.76,2.30,14,16),p=g.attributes.position;
   for(let j=0;j<p.count;j++){let u=p.getX(j)/.88,v=p.getY(j)/1.15;p.setZ(j,.18*(1-u*u)+.09*(1-v*v))}
   g.computeVertexNormals();const o=mesh(g,new T.MeshStandardMaterial({color:0xffffff,roughness:.74,alphaTest:.48,side:T.FrontSide}));
   o.position.set(x+.55,1.52,z);o.rotation.y=pi/2;o.visible=false;
   new T.TextureLoader().load('real-20261228/saint-'+(i+1)+'.webp',map=>{map.colorSpace=T.SRGBColorSpace;o.material.map=map;o.material.needsUpdate=true;o.visible=true});
  }
  box(cushion,-3.34,.16,z,.66,.32,.68,0,false);
  box(cushion,-2.41,.16,z,.66,.32,.68,0,false);
 }
}
function roomFinish(n){
 const f=finishes();
 if(n==='heritage'){
  heritageSaints();
  // Four warm brown benches in front of the bronze display, keeping the central aisle open.
  const bench=mat(0x483027,{roughness:.86});
  for(let i=0;i<4;i++){
   const x=(i-1.5)*2.2,z=-2.53+.066*x*x;
   box(bench,x,.17,z,.71,.34,.66,0,false)
  }
  for(let j=-23;j<=23;j++){
   const x=.232*j;box(walnut,x,1.968,-5.14+.037*x*x,.038,3.9,.088,0,false)
  }
  for(let j=-1;j<=1;j++)box(iron,0,3.576,1.24+2.22*j,11.59,.06,.075,0,false)
 }else if(n==='museum'){
  for(let i=0;i<3;i++){
   const x=-3.13;
   box(f.teak,x,.43,-3.46+i*.89,1.08,.86,.87,0,false);
   box(cream,x,.887,-3.46+i*.89,.94,.044,.75,0,false);
   box(f.teak,x,.923,-3.46+i*.89,.54,.04,.44,-.12,false)
  }
  const clear=mat(0xb2dce8,{transparent:true,opacity:.16,roughness:.23,depthWrite:false});
  box(clear,-3.13,1.108,-2.57,1.08,.51,2.67,0,false);
  box(walnut,0,.48,-3.44,.7,.09,.6,0,false);box(walnut,0,.854,-3.72,.68,.694,.061,0,false);
  for(let s of [-1,1])for(let t of [-1,1])box(walnut,.284*s,.235,-3.44+.232*t,.048,.47,.048,0,false)
 }else if(n==='lounge'||n==='culture'){
  for(let j=-2;j<=2;j++){
   const x=j*2.17;
   box(iron,x,3.69,0,.066,.06,12.96,0,false);
   for(let i=-2;i<=2;i++){
    cyl(inkLight,x,3.55,i*2.54,.077,.25,0,false);
    cyl(trim,x,3.42,i*2.54,.069,.015,0,false)
   }
  }
 }
}
// Movable seating in the hall is an optional stationary preview. The current hall is open.
let chairPreview,chairLayouts={};
function showChairs(layout='fan'){
 if(chairPreview)chairPreview.visible=false;
 const name=layout==='rows'?'分區排椅':'扇形排椅';
 chairPreview=chairLayouts[name];
 if(!chairPreview){
  chairPreview=new T.Group();chairLayouts[name]=chairPreview;chairPreview.name='龍華廳 · '+name+'示意';
  zones.hall.add(chairPreview);
  const chairs=[],d=new T.Object3D();
  if(layout==='rows'){
   // Two small blocks at the apron, then a cross-aisle and longer rows on both sides.
   for(let j=0;j<20;j++)for(let side of [-1,1]){
    const z=-4.35+j*.92+(j>3?1.78:0);
    for(let k=0;k<(j>3?21:9);k++){
     let x=side*(1.56+k*.546);
     if(Math.hypot(x,z)<hallR-1.28)chairs.push([x,z,0])
    }
   }
  }else for(let row=0;row<21;row++){
   const r=11.1+row*.995;
   if(row===10)continue;
   for(let j=1;j<26;j++)for(let s of [-1,1]){
    const x=s*(.54+j*.542),a=Math.asin(min(.99,x/r)),z=-17.1+r*cos(a);
    if(abs(a)>.83||Math.hypot(x,z)>hallR-1.18||abs(abs(a)-.372)<.034||z< -4.35)continue;
    chairs.push([x,z,a])
   }
  }
  const m=new T.InstancedMesh(cube,mat(0x3d3936),chairs.length*4);let j=0;
  for(let [x,z,a] of chairs){
   for(let [h,w,height,depth,t] of [[.469,.596,.105,.544,0],[.77,.591,.58,.078,.259],[.215,.049,.43,.486,-.235],[.215,.049,.43,.486,.235]]){
    d.rotation.y=a;d.scale.set(w*.805,height*.88,depth*.84);
    d.position.set(x+.805*(h===.215?t*cos(a):sin(a)*t),h*.88,z+.805*(h===.215?-t*sin(a):cos(a)*t));
    d.updateMatrix();m.setMatrixAt(j++,d.matrix)
   }
  }
  chairPreview.add(m)
 }
 chairPreview.visible=true;closeGuide();toast(name+'示意 · 移動即返回空場')
}

// Concentric auditorium, viewing gallery and ceiling opening.
// Shared solid relief based on the Andong mark. Local units follow the 240-unit artwork.
let sealGeometry,sealFinish;
function stageSeal(side,back){
 if(!sealGeometry){
  const shapes=[];
  const part=()=>{
   const p=new T.Shape();shapes.push(p);
   return {
    M:(x,y)=>p.moveTo(x-126,122-y),L:(x,y)=>p.lineTo(x-126,122-y),
    C:(a,b,c,d,e,f)=>p.bezierCurveTo(a-126,122-b,c-126,122-d,e-126,122-f),
    close:()=>p.closePath()
   }
  };
  // Thin halo, with a tapered break on the left of the original mark.
  {
   const {M,L,C,close}=part();
   M(40.6,90);C(44,48,78,17,121,17.5);C(164,17.6,201.2,53,201,98.7);
   C(201,127,186,151,164,165);L(163,162);
   C(185,146,197,125,197,98.4);C(197,57,163.5,22.8,121,23.1);
   C(80,23.4,48.5,52,40.6,90);close()
  }
  {
   const {M,C,L,close}=part();
   M(40.4,111);C(44,131,53,148,74,162);L(74,167);C(52,152,43.4,133,40.4,111);close()
  }
  {
   const {M,L,C,close}=part();
   M(73,165);C(75,155,84,152,92,148);L(93,145);L(97,142);L(99,137);L(109,126);
   L(103,122);L(104,116);L(101,114);L(102,110);L(97,109);L(99,103);
   C(91,90,105,79,124,79.7);C(137,80,145,89,142,105);
   L(145,106);L(144,112);C(120,114,111,120,115,138);L(112,131);
   C(106,135,103,142,96,145);L(93,149);C(79,155,75,159,75,166);
   C(75,181,92,186,100,174);C(109,160,114,144,122,142);
   C(135,138,144,130,151.5,119.5);L(156.5,138);
   C(149,134,144,137,138,144);L(110,181.3);
   C(100,178,93,178,87,185);L(71.5,200.5);L(76,185);
   C(76,180,70,173,73,165);close()
  }
  {
   const {M,L,C,close}=part();
   M(72.6,217);C(70,211,73,207,77,203);L(95,187);
   C(100,182,105,186,112,188.5);L(144.5,146);
   C(148.4,141.3,153.7,141.6,157,146.8);L(179,185);
   C(186,178,193,178,199,187);C(206,197,212,208,216,217);
   C(219,224,213,227,208,221);L(191.7,201);C(187,196,184,201,181,201);
   C(176,202,174,199,171,193);L(153.8,158);
   C(151,153,148,154,146,159);L(122.7,209);
   C(120,215,115,216,111,212);L(105,205);C(102,201,100,203,98,206);
   L(83,224);C(77,231,74,225,72.6,217);close()
  }
  sealGeometry=new T.ExtrudeGeometry(shapes,{depth:3.6,curveSegments:16,bevelEnabled:true,bevelSegments:2,bevelThickness:.48,bevelSize:.27});
  sealGeometry.scale(.0109,.0109,.0109);
  sealFinish=mat(0xe6b95e,{metalness:.31,roughness:.34,emissive:0x56330c});
 }
 const seal=mesh(sealGeometry,sealFinish);
 seal.name='龍華廳・安東道場金色浮雕';
 seal.position.set(side*6.25,3.49,back+.208);seal.scale.x=side;seal.castShadow=true;
}

function roundHall(){
 const f=finishes(),R=hallR,Y=heights[1]-heights[0],N=120,A=tau/N;
 const t=heights[2]-heights[0]-1.04;
 const glazing=mat(0x9ab6be,{transparent:true,opacity:.24,depthWrite:false,roughness:.13}),steel=mat(0x212529),brass=mat(0xaf8f61,{metalness:.35}),plaster=mat(0xeadcc8);
 const disc=(m,r,y,h)=>add(new T.CylinderGeometry(r,r,h,N),m,0,y,0,1,1,1,0,false);
 const plainWindow=plain(0xb5ced6);
 disc(f.ground,R,-.126,.28);
 const apron=(m,a,r,y,h,d)=>box(m,r*sin(a),y,r*cos(a),2*(r+d*.5)*Math.tan(A/2)+.004,h,d,a,false);
 for(let j=0;j<N;j++){
  const a=(j+.5)*A,door=min(j,N-1-j)<3;
  const post=(m,r,y,w,h,d)=>box(m,r*sin(a),y,r*cos(a),w,h,d,a,false);
  if(!door){
   apron(plaster,a,R,Y+.51,1.02,.2);
   apron(plaster,a,R,Y+(t-Y+1.02)/2,t-Y-1.02,.20);
   post(f.teak,R-.068,(Y+t)/2,.074,t-Y,.164);
   apron(f.teak,a,R,Y+1.04,.083,.28)
  }else apron(f.teak,a,R,t-.42,.84,.23);
  const bottom=door?3.4:0;
  apron(j%6===0?walnut:f.teak,a,R,(Y+bottom-.12)/2,Y-bottom-.12,.23);
  if(!door){
   apron(iron,a,R-.145,.095,.19,.09);
   apron(brass,a,R-.195,.21,.027,.052);
   apron(plaster,a,R+.14,2.37,4.74,.082);
   post(brass,R-.14,2.265,.032,4.12,.05);
   if(j%3===1){
    post(f.oak,R-.196,2.1,.14,4.02,.16);
    const point=i=>V((R-1.56+1.35*cos(i*pi/14))*sin(a),4.09+1.34*sin(i*pi/14),(R-1.56+1.35*cos(i*pi/14))*cos(a));
    for(let k=0;k<7;k++)beam(f.oak,point(k),point(k+1),.074,false)
   }
  }
  for(let y of [4.62,5.71,Y-.51])apron(brass,a,R-.161,y,.084,.083);
  const b0=pi-a+A/2,b1=b0-A,B=balconyEdge(pi-a);
  const bpt=(u,h)=>{const [x,z]=rearPoint(u,balconyEdge(u));return V(x,Y+h,z-cz)};
  if(B>balconyR){
   for(const h of [.1,.57,1.08])beam(silver,bpt(b0,h),bpt(b1,h),.035,false);
   beam(iron,bpt(b0,0),bpt(b0,1.08),.031,false)
  }else{
  apron(plaster,a,B,Y-.355,.644,.17);
  apron(glazing,a,B+.04,Y+.56,.956,.023);
  apron(steel,a,B-.076,Y-.114,.077,.024);
  }
  if((j+4)%8===0&&B===balconyR){
   const r=13.67;
   post(brass,r,(Y+t)/2,.58,t-Y,.61);
   post(steel,r,t-.05,.71,.19,.76);
   post(trim,r,t-.25,.61,.062,.64)
  }
  if(!door&&cos(a)>-.31&&abs(sin(a))>.29&&j%12<7){
   post(plainWindow,R-.34,2.51,.79,2.95,.042);
   for(let k of [-.285,-.095,.095,.285])box(walnut,(R-.387)*sin(a)+k*cos(a),2.51,(R-.387)*cos(a)-k*sin(a),.037,2.99,.05,a,false);
   for(let h of [1.06,2.49,3.95])post(f.teak,R-.394,h,.83,.074,.063)
  }
  if(j%8===0){
   post(steel,13.12,t+.27,.066,.54,.066);
   post(steel,11.95,t+.27,.066,.54,.066)
  }
  if(B!==balconyR)continue;
  apron(warm,a,B-.1,Y-.61,.047,.08);
  for(let h of [.10,1.08])apron(h>1?silver:iron,a,B+.04,Y+h,.052,.068);
  post(iron,B+.04,Y+.54,.04,1.08,.045);
  if(j%3===0){
   const x=12.8*sin(a),z=12.8*cos(a);
   cyl(trim,x,Y-.55,z,.145,.1,0,false);cyl(warm,x,Y-.608,z,.109,.02,0,false);
   poolAt(x,.027,z,2.89,3.62,true)
  }
 }
 for(let s of [-1,1]){
  box(f.teak,s*2.348,1.75,15.04,.18,3.5,.44);
  box(brass,s*2.243,1.7,15.19,.043,3.4,.085);
 }
 box(f.teak,0,3.52,15.18,4.85,.29,.38);
 // Fixed wood seating follows the side galleries. Keep radial access gaps open.
 for(let s of [-1,1])for(let block=0;block<4;block++)for(let row=0;row<2;row++){
  const R=13.55+row*.71;
  for(let i=0;i<10;i++){
   const a=s*(1.05+block*.49+.071+i*.0387),u=pi-a;
   const seat=(m,r,h,w,b,d)=>box(m,r*sin(u),Y+h,r*cos(u),w,b,d,u,false);
   seat(f.oak,R,.44,.49,.093,.43);
   seat(f.teak,R+.22,.72,.49,.67,.072);
   seat(steel,R,.22,.077,.41,.22)
  }
 }
 const S=-hs.back,stageY=6.35;
 box(f.oak,0,hs.rise/2,-(hs.front+hs.back)/2,hs.half*2,hs.rise,hs.back-hs.front);
 for(let k=-16;k<=16;k++){
  box(f.teak,k*.49,.993,-(hs.front+hs.back)/2,.008,.006,hs.back-hs.front-.04,0,false);
  box(f.fabric,k*.49,stageY-1.07+.128*cos(k*1.334),S+.744,.535,.443,.267,0,false);
  add(ball,f.fabric,k*.49,stageY-1.17+.128*cos(k*1.334),S+.768,.283,.193,.165,0,false)
 }
 for(let x of [-5.53,-3.97,3.97,5.53]){
  box(steel,x,1.167,-8.09,.85,.34,.46,0,false);
  box(black,x,1.306,-8.13,.812,.121,.391,new T.Quaternion().setFromAxisAngle(V(1,0,0),-.34),false)
 }
 box(walnut,0,(stageY-.54)/2,S,17.09,stageY-.54,.31);
 box(steel,0,3.55,S+.21,8.75,3.66,.18);
 for(let s of [-1,1]){
  box(brass,s*4.51,3.55,S+.29,.084,3.84,.068);
  stageSeal(s,S);
  box(f.oak,s*6.22,1.56,S+1.94,.93,1.13,.63);
  beam(steel,V(s*6.22,2.11,S+2.1),V(s*6.03,2.48,S+1.97),.023);
  for(let j=0;j<6;j++)box(steel,s*7.95,stageY-1.19-j*.287,S+.65,.445,.255,.42);
  for(let j=0;j<10;j++)box(f.oak,s*(3.54+j*.465),.484,-hs.front+.01,.433,.94,.039,0,false)
 }
 for(const side of [-1,1])for(let j=0;j<hs.steps;j++){
  const h=(j+1)*hs.rise/hs.steps,len=hs.run/hs.steps,x=side*(hs.half+hs.run-j*len);
  box(f.oak,x-side*len/2,h/2,-hs.side,len+.002,h,hs.stairs*2);
  box(brass,x-side*.026,h+.004,-hs.side,.046,.009,hs.stairs*2,0,false)
 }
 for(let i=-6;i<=6;i++)box(f.oak,i*.49,.484,-hs.front+.01,.454,.94,.039,0,false);
 box(brass,0,hs.rise-.026,-hs.front+.037,2*hs.half,.047,.039,0,false);
 box(f.fabric,0,stageY-.93,S+.437,16.53,.645,.53);
 for(let k=-7;k<=7;k++){
  const x=k*1.04;
  cyl(steel,x,stageY-1.52,S+.883,.109,.312,0,false);
  cyl(warm,x,stageY-1.684,S+.883,.074,.027,0,false)
 }

 disc(steel,13.8,t+.24,.36);
 for(let j=-5;j<=5;j++){
  const z=j*2.36,span=sqrt(13.72**2-z*z),n=Math.ceil(span);
  for(let h of [t-1.5,t-.06])box(steel,0,h,z,span*2,.145,.133,0,false);
  for(let k=0;k<n;k++){
   let x=-span+2*span*k/n,b=span/n;
   beam(steel,V(x,t-1.5,z),V(x+b,t-.06,z),.057,false);
   beam(steel,V(x+b,t-.06,z),V(x+2*b,t-1.5,z),.057,false);
   if(k%2===0)cyl(warm,x+b,t-1.61,z,.093,.046,0,false)
  }
  if(j<5)for(let k=-35;k<=35;k++)if(Math.hypot(k*.39,abs(z+1.18)+1.06)<13.6)
   box(gray,k*.39,t-.7,z+1.18,.065,1.04,2.02,0,false)
 }
 for(const x of [-5.35,5.35])for(const z of [-4.12,4.12]){
  cyl(iron,x,t-2.08,z,.11,1.35,0,false);cyl(steel,x,t-2.73,z,.31,.24,0,false);
  for(let i=0;i<8;i++){const a=tau*i/8+.16;box(silver,x+1.71*sin(a),t-2.72,z+1.71*cos(a),.21,.067,2.98,a,false)}
 }
 const light=new T.PointLight(0xfff1d8,285,35);light.position.set(0,6.42,-5);scene.add(light)
}

// 3F plan: inner screens, a continuous annular walk and entrance furnishings.
// No inscriptions or statues are inferred from the design drawing.
function thirdFloorRings(){
 const f=finishes(),plaster=mat(0xeee5cf,{roughness:.8}), ash=mat(0xaa7950,{map:wood});
 const arcBox=(m,a,r,y,w,h,d)=>box(m,r*sin(a),y,cz+r*cos(a),w,h,d,a,false);
 for(let j=0;j<6;j++){
  const a=j*pi/3;
  for(let k=0;k<7;k++){
   const b=a+.171+k*(pi/3-.342)/6,r=17.23;
   arcBox(plaster,b,r,7.59,2.044,2.74,.131);
   arcBox(f.teak,b,r,6.42,2.07,.397,.194);
   arcBox(f.teak,b,r,9.006,2.074,.113,.19);
   arcBox(trim,b,r,8.865,2.05,.041,.157);
   for(let s of [-1,1])arcBox(ash,b+s*.057,r,7.764,.067,2.32,.184);
   for(let q=0;q<3;q++){
    const u=b+(q-1)*.026;
    arcBox(f.marble,u,r-.076,7.731,.366,1.82,.044)
   }
  }
  for(const s of [-1,1]){
   arcBox(f.teak,a+s*.112,17.23,7.652,.156,2.9,.232);
   arcBox(bronze,a+s*.112,17.23,6.36,.275,.285,.316)
  }
 }

 for(let j=0;j<4;j++){
  const a=2.538+j*.052;
  arcBox(f.teak,a,18.42,6.65,.96,.854,.68);
  arcBox(f.marble,a,18.42,7.107,.979,.074,.754);
  for(let u of [-1,1]){
   arcBox(ash,a+.012*u,18.075,6.686,.414,.706,.035);
   arcBox(trim,a+.012*u,18.047,6.875,.093,.023,.037)
  }
  for(let k=0;k<=j;k++)cyl(plaster,18.42*sin(a),7.168+k*.044,cz+18.42*cos(a),.18,.036,0,false)
 }
 // Three light stone bands distinguish the entrance and altar paths.
 for(const r of [5.88,16.69,18.22]){
  const rim=new T.RingGeometry(r-.032,r+.032,128);
  rim.rotateX(-pi/2);rim.translate(0,6.209,cz);mesh(rim,trim)
 }
}

// Plaza campfire at the centre of 白陽廣場. Metres. The deer circuits stay
// more than 3.8 m away and Santa stays on the right side, so only the walker
// and the camera need a collision radius.
const campfire={x:0,y:2.425,radius:1.38};
const campSolid=(x,z,pad=0)=>Math.hypot(x-campfire.x,z-site.plaza)<campfire.radius+pad;
function createCampfire(){
 const group=new T.Group();group.name='白陽廣場 · 營火';scene.add(group);
 group.position.set(campfire.x,campfire.y,site.plaza);
 let key=30517;
 const rnd=()=>((key=Math.imul(1664525,key)+1013904223>>>0)/4294967296);
 const up=V(0,1,0),dummy=new T.Object3D();
 function disc(r,y,material){
  const o=mesh(new T.CircleGeometry(r,48),material,group);o.rotation.x=-pi/2;o.position.y=y;return o
 }
 // Melted, sooty paving and a bed of embers.
 disc(1.42,.006,mat(0x3b332f,{roughness:1}));
 disc(.93,.012,plain(0x2a1712));
 const coals=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),plain(0xffffff),70);
 for(let i=0;i<70;i++){
  const a=i*2.4,r=.82*sqrt(i/70),s=.045+rnd()*.055;
  dummy.position.set(r*sin(a),.025+rnd()*.05,r*cos(a));
  dummy.rotation.set(rnd()*3,rnd()*3,rnd()*3);dummy.scale.set(s,s*.6,s);dummy.updateMatrix();
  coals.setMatrixAt(i,dummy.matrix);coals.setColorAt(i,new T.Color([0xff6a12,0xffa326,0xc92d09,0x3a1d14][i%4]))
 }
 group.add(coals);
 const stones=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshStandardMaterial({roughness:.95,flatShading:true}),22);
 for(let i=0;i<22;i++){
  const a=i*tau/22;
  dummy.position.set(1.17*sin(a),.12,1.17*cos(a));
  dummy.rotation.set(rnd()*.5,a,rnd()*.5);dummy.scale.set(.17+rnd()*.03,.13+rnd()*.06,.15+rnd()*.04);dummy.updateMatrix();
  stones.setMatrixAt(i,dummy.matrix);stones.setColorAt(i,new T.Color([0x8d8a84,0x706c68,0xa29c91,0x5f5b58][i%4]))
 }
 stones.receiveShadow=true;group.add(stones);
 // Crossed log stack (井字) with a few leaning kindling poles inside.
 const bark=mat(0x5a321d,{roughness:1}),cut=mat(0xc68f55,{roughness:.9}),char=mat(0x2b1a13,{roughness:1,emissive:0x3a0f02});
 function log(a,b,r,side){
  const d=b.clone().sub(a),o=mesh(new T.CylinderGeometry(r*.9,r,d.length(),11),[side,cut,cut],group);
  o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(up,d.normalize());o.castShadow=true
 }
 for(let k=0;k<5;k++){
  const y=.13+k*.155,h=.64-k*.052,o=h*.74,across=k%2;
  for(const s of [-1,1])log(across?V(s*o,y,-h):V(-h,y,s*o),across?V(s*o,y,h):V(h,y,s*o),.085-k*.003,k<2?char:bark)
 }
 for(let i=0;i<7;i++){
  const a=i*tau/7+.3;
  log(V(.4*sin(a),.04,.4*cos(a)),V(-.05*sin(a),1.12+rnd()*.14,-.05*cos(a)),.045,i%2?bark:char)
 }
 // Flames: upright sheets that turn to the viewer about their own axis.
 // Normal blending keeps them orange against the bright snow.
 const time={value:0};
 const flameMat=(seed,strength)=>new T.ShaderMaterial({
  uniforms:{elapsed:time,seed:{value:seed},strength:{value:strength}},
  transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 p;varying float clearView;
   void main(){
    p=uv;
    vec3 origin=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
    vec2 toEye=normalize(cameraPosition.xz-origin.xz+vec2(1e-4));
    // Thin the flame when the camera is right behind it, so the visitor stays visible.
    clearView=mix(.22,1.,smoothstep(1.6,4.2,distance(cameraPosition.xz,origin.xz)));
    vec3 side=vec3(toEye.y,0.,-toEye.x);
    vec3 world=origin+side*position.x+vec3(0.,position.y,0.);
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`uniform float elapsed,seed,strength;
   varying vec2 p;varying float clearView;
   float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
   float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
   void main(){
    float t=elapsed+seed*7.3,y=p.y;
    float n=noise(vec2(p.x*4.+seed,y*3.2-t*2.6))*.65+noise(vec2(p.x*9.,y*7.-t*4.7))*.35;
    float x=(p.x-.5)*2.+(noise(vec2(seed,y*2.4-t*1.9))-.5)*.9*y;
    float width=(1.-y*y)*(.45+.55*smoothstep(0.,.3,y));
    float heat=(width-abs(x))*1.5+(n-.5)*1.25-y*.42;
    float a=smoothstep(.04,.3,heat)*smoothstep(0.,.07,y)*smoothstep(1.,.72,abs(p.x-.5)*2.)*strength*clearView;
    if(a<.01)discard;
    vec3 c=mix(vec3(.82,.11,.01),vec3(1.,.45,.02),smoothstep(.1,.45,heat));
    c=mix(c,vec3(1.,.83,.2),smoothstep(.45,.8,heat));
    c=mix(c,vec3(1.,.97,.72),smoothstep(.8,1.12,heat));
    gl_FragColor=vec4(c,a);
   }`
 });
 const flames=[];
 function flame(x,z,w,h,y,seed,strength){
  const g=new T.PlaneGeometry(w,h,1,1);g.translate(0,h/2,0);
  const o=new T.Mesh(g,flameMat(seed,strength));o.position.set(x,y,z);o.renderOrder=14;o.frustumCulled=false;
  group.add(o);flames.push(o)
 }
 flame(0,0,1.55,2.45,.22,1,.94);
 flame(-.27,.14,.95,1.65,.2,2,.9);flame(.29,.06,.9,1.8,.2,3,.9);
 flame(.04,-.28,1,1.5,.18,4,.88);flame(0,.3,.85,1.15,.16,5,.92);
 // Warm light spilling on the paving and a soft halo around the fire.
 const glowMap=tex(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'rgba(255,190,80,1)');g.addColorStop(.45,'rgba(255,135,35,.4)');g.addColorStop(1,'rgba(255,100,20,0)');
  c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 const spill=plain(0xffffff,{map:glowMap,transparent:true,depthWrite:false,opacity:.5});
 disc(3.4,.018,spill).renderOrder=12;
 const halo=new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.3}));
 halo.position.y=1.05;halo.scale.set(3.3,3.3,1);halo.renderOrder=15;group.add(halo);
 // Rising sparks.
 const count=mobile?60:120,seeds=new Float32Array(count*3),pixels={value:1};
 for(let i=0;i<seeds.length;i++)seeds[i]=rnd();
 const sparkGeo=new T.BufferGeometry();sparkGeo.setAttribute('position',new T.BufferAttribute(seeds,3));
 const sparks=new T.Points(sparkGeo,new T.ShaderMaterial({
  uniforms:{elapsed:time,heightScale:pixels},transparent:true,depthWrite:false,
  vertexShader:`uniform float elapsed,heightScale;varying float life;
   void main(){
    life=fract(elapsed*(.22+.3*position.y)+position.x);
    float a=position.z*6.283+elapsed*(position.x-.5)*1.7;
    float r=.12+.3*position.y+life*life*.75;
    vec3 p=vec3(sin(a)*r+life*.25,.5+life*(2.4+2.2*position.z),cos(a)*r);
    vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((.028+.03*position.z)*heightScale/max(.3,-v.z),1.6,11.);
   }`,
  fragmentShader:`varying float life;
   void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;
    gl_FragColor=vec4(mix(vec3(1.,.82,.25),vec3(.92,.2,.02),life),(1.-d*d)*(1.-life));}`
 }));
 sparks.renderOrder=17;sparks.frustumCulled=false;group.add(sparks);
 // Wood crackle: a synthesised loop on the ambience bus, fading with distance.
 let live=null;
 function hush(){if(live){try{live.source.stop()}catch{}live=null}}
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)hush()});
 function crackle(r){
  const ctx=audioCtx;
  if(!sound||r>15||level!==0||zone!=='out'||document.hidden||!ctx?.createBuffer||!ctx.createBiquadFilter||ctx.state!=='running'){hush();return}
  if(!live){
   const rate=ctx.sampleRate,buffer=ctx.createBuffer(1,rate*6,rate),data=buffer.getChannelData(0);
   let low=0;
   for(let i=0;i<data.length;i++){low=low*.96+(Math.random()-.5)*.04;data[i]=low*.55}
   for(let k=0;k<70;k++){
    const at=Math.floor(Math.random()*(data.length-600)),n=40+Math.floor(Math.random()*440),loud=.12+.6*Math.random()**3;
    for(let i=0;i<n;i++)data[at+i]+=(Math.random()*2-1)*loud*Math.exp(-6*i/n)
   }
   const source=ctx.createBufferSource(),gain=ctx.createGain();
   source.buffer=buffer;source.loop=true;gain.gain.value=0;
   source.connect(gain);gain.connect(parkOutput(ctx,'ambience'));source.start();live={source,gain}
  }
  const near=clamp((15-r)/13,0,1);
  live.gain.gain.setTargetAtTime((speech?.05:.34)*near*near,ctx.currentTime,.12)
 }
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 return function(t,outside){
  const r=Math.hypot(pos.x-campfire.x,pos.z-site.plaza);
  group.visible=outside&&!ride&&pos.z> -14&&r<85;
  if(!group.visible){hush();return}
  time.value=still?1.7:t;
  pixels.value=($('view').height||innerHeight)*.5*cam.projectionMatrix.elements[5];
  const flick=still?0:sin(t*8.3)*.5+sin(t*13.7)*.3+sin(t*3.1)*.2;
  spill.opacity=.5+.07*flick;halo.material.opacity=.3+.05*flick;
  flames.forEach((f,i)=>f.scale.y=still?1:1+.07*sin(t*(5.1+i)+i*2));
  sparks.visible=!still;
  crackle(r)
 }
}
// Sunlit snow through gaps in the trees. Each ribbon runs parallel to the sun,
// tapers towards the canopy and faces the camera. Depth testing keeps the
// light behind the trees and visitors. One transparent draw, no screen buffer.
function winterSunbeams(){
 const geom=new T.BufferGeometry(),vertices=[],anchors=[],shape=[];
 function streak(x,z,width,strength,height){
  for(const [u,v] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
   vertices.push(u,v,0);anchors.push(x,z>44?.06:2.46,z);shape.push(width,strength,height)
  }
 }
 for(const [x,z,k] of [[-4.6,94,1],[3.6,79,.8],[-1.7,64,.82],[6.6,53,.72],[-12,32,.7],[6,22,.75]]){
  streak(x,z,2.05,.085*k,15);
  streak(x-.97,z+.25,.37,.078*k,13);
  streak(x+.82,z-.55,.74,.043*k,16);
  streak(x+1.83,z-.45,.23,.037*k,12)
 }
 for(const [attr,array] of [['position',vertices],['foot',anchors],['profile',shape]])geom.setAttribute(attr,new T.Float32BufferAttribute(array,3));
 const sunlight={value:0},cloudPhase={value:0};
 const shafts=new T.Mesh(geom,new T.ShaderMaterial({
  side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{solarDir,sunlight,parkDusk,drift:cloudPhase},
  vertexShader:`uniform vec3 solarDir;
   attribute vec3 foot,profile;
   varying vec3 falloff;
   void main(){
    vec3 axis=normalize(solarDir);
    vec3 side=cross(axis,cameraPosition-foot);
    float transverse=length(side);
    vec3 world=foot+axis*position.y*min(33.,profile.z/max(.12,axis.y))
       +side/max(.001,transverse)*position.x*profile.x*(1.-.54*position.y);
    falloff=vec3(position.xy,profile.y*smoothstep(1.2,5.5,transverse));
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:`uniform float sunlight,parkDusk,drift;
   varying vec3 falloff;
   void main(){
    float d=1./gl_FragCoord.w;
    float glow=(1.-smoothstep(0.,1.,abs(falloff.x)))*smoothstep(0.,.16,falloff.y)*(1.-smoothstep(.43,1.,falloff.y));
    glow*=smoothstep(2.,9.,d)*(1.-smoothstep(28.,67.,d));
    vec3 warm=mix(vec3(1.,.875,.59),vec3(1.,.58,.22),parkDusk);
    gl_FragColor=vec4(warm,glow*falloff.z*sunlight*(.9+.1*sin(drift*1.4+falloff.x)));
   }`
 }));
 shafts.name='雪中日光・林間光束';shafts.frustumCulled=false;shafts.renderOrder=13;scene.add(shafts);
 return outside=>{
  cloudPhase.value=drift.value;
  sunlight.value=clamp((solarDir.value.y-.024)*7,0,1)*parkDay.value;
  shafts.visible=outside&&weatherMode===4&&sunlight.value>.01&&pos.z>11&&!ride
 }
}
// Seasonal installation. Coordinates and collision clearance are in metres.
// Keep the sightline between the bridge, the central stairs and the hall clear.
const winterCourt={
 x:9.5,z:site.plaza,y:2.426,scale:.69,title:'白陽廣場・聖誕樹',
 get radius(){return 5.07*this.scale},
 get view(){return [6.35,41.25,0,Math.atan2(this.x-6.35,41.25-this.z),.25]}
};
const treeDistance=(x,z)=>Math.hypot(Math.abs(x)-winterCourt.x,z-winterCourt.z);
const winterFirs=[];
function winterSolid(x,z,pad=0){return campSolid(x,z,pad)||treeSolid(x,z,pad)}
function treeSolid(x,z,pad=0){
 return Math.abs(z-winterCourt.z)<winterCourt.radius+pad&&treeDistance(x,z)<winterCourt.radius+pad
}
function createWinter(){
 const {x:X,y:Y,z:Z,scale:S}=winterCourt;
 const firstTreePart=scene.children.length;
 let key=78341;
 const rnd=()=>((key=Math.imul(1664525,key)+1013904223>>>0)/4294967296);
 const pickFrom=a=>a[Math.floor(rnd()*a.length)];
 const frost=mat(0xe5f3ff,{roughness:.94}),honey=mat(0xffc252,{metalness:.42,roughness:.26,emissive:0x75450d}),
 ribbon=mat(0xf8c86d,{metalness:.32,emissive:0x633906}),gloss=mat(0xffffff,{metalness:.27,roughness:.18}),
 ivory=plain(0xffedac),goldLine=plain(0xffc455),pineBark=mat(0x542619);
 const ice=0xd9ecfd,amber=0xffc957,red=0xd5182e;
 const point=(a,r,h)=>V(X+r*sin(a),Y+h,Z+r*cos(a));
 const bulbs=[],glowColors=[],sizes=[],rhythm=[];
 function glow(p,tint,size,phase=-1){
  rhythm.push(phase);
  bulbs.push(...p.toArray());glowColors.push(...new T.Color(tint).toArray());sizes.push(size*S)
 }
 const facet=new T.IcosahedronGeometry(1,1),bauble=new T.SphereGeometry(1,10,7);
 const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
 const spread=h=>4.46*Math.pow(max(.001,1-(h-1.35)/12.15),.87);
 // Irregular rows of overlapping boughs. Each spray has a central ridge,
 // paired lateral shoots, an upswept tip and a separate cap on its upper face.
 const P=[],C=[];
 const hue=[0x084334,0x09523d,0x106448,0x1c694b,0x235942,0x164f3e].map(k=>new T.Color(k));
 function tri(a,b,c,t,f=1){
  P.push(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z);
  for(let k of [f,f*.94,f*1.09])C.push(t.r*k,t.g*k,t.b*k)
 }
 const snowTint=new T.Color(0xe5f1ff);
 const levels=19;
 for(let layer=0;layer<levels;layer++){
  const h=1.29+layer*.65,R=spread(h),count=Math.floor(10+R*5.7),step=tau/count;
  for(let i=0;i<count;i++){
   const a=step*(i+rnd()*.37)+layer*2.4,r=R*(.94+.1*rnd()),w=step*r*.89,dy=.06+rnd()*.21;
   const at=(u,v,y)=>V(X+sin(a)*u+cos(a)*v,Y+h+y+dy,Z+cos(a)*u-sin(a)*v);
   const b=at(.12*r,0,.87+.22*r),l=at(r*.76,-w,.14),m=at(.77*r,0,.43),p=at(r,0,-.09),q=at(r*.76,w,.08);
   const shade=pickFrom(hue);
   tri(b,l,m,shade,.68);tri(b,m,q,shade,.79);tri(l,p,m,shade);tri(m,p,q,shade,.93);
   tri(b,p,l,shade,.47);tri(b,q,p,shade,.49);
   for(let s of [-1,1])for(let j=0;j<4;j++){
    const u=.46+j*.135,k=w*(1.1-j*.17);
    const start=at(r*(u-.23),s*.038,.58-.092*j);
    const tip=at(r*(u+.137+rnd()*.076),s*k,.01-.073*j+rnd()*.17);
    const outer=at(r*(u-.084),s*k*.93,.18-.049*j);
    const high=at(r*(u+.04),s*k*.42,.41-.079*j);
    const end=at(r*(u+.16),0,.15-.058*j);
    const v=pickFrom(hue);
    tri(start,outer,high,v);tri(outer,tip,high,v,.84);tri(high,tip,end,v);tri(high,end,start,v,.91);
    if(rnd()<.49){
     const cap=(p,t)=>high.clone().lerp(p,t).add(V(0,.026,0));
     const mid=high.clone().add(V(0,.049,0));
     const u0=cap(start,.74),u1=cap(outer,.69),u2=cap(tip,.84),u3=cap(end,.64);
     tri(u0,u1,mid,snowTint);tri(u1,u2,mid,snowTint);tri(u2,u3,mid,snowTint);tri(u3,u0,mid,snowTint);
    }
   }
  }
 }
 const needles=new T.BufferGeometry();
 needles.setAttribute('position',new T.Float32BufferAttribute(P,3));
 needles.setAttribute('color',new T.Float32BufferAttribute(C,3));needles.computeVertexNormals();
 const fir=mesh(needles,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true}));
 fir.castShadow=true;fir.name='白陽廣場 · 雪松';
 add(new T.CylinderGeometry(.047,.45,13.22,14),pineBark,X,Y+6.61,Z,1,1,1);
 cyl(pineBark,X,Y+.18,Z,3.77,.36);
 cyl(honey,X,Y+.29,Z,3.81,.082);
 cyl(frost,X,Y+.39,Z,3.83,.135);
 for(let j=0;j<54;j++){
  const a=j*tau/54,p=point(a,3.78,.49);
  add(facet,frost,p.x,p.y,p.z,.49,.098+rnd()*.1,.27,a,false)
 }
 // Scalloped cord, incandescent drops and lacquered glass ornaments.
 const baubleTints=[red,red,0x9b0524,amber,amber,ice,0xf5ece1];
 for(let j=0;j<8;j++){
  const h=1.85+1.48*j,swags=12-j,phase=1.71*j;
  let prev;
  for(let i=0;i<=swags*12;i++){
   const a=i*tau/(swags*12)+phase,y=h+.235*cos(i*pi/6);
   const p=point(a,spread(y)+.19,y);
   if(prev)beam(goldLine,prev,p,.022,false);prev=p;
   if(i===swags*12)continue;
   if(i%2===0){
    const color=[0xffc253,0xff372d,0xffefb3,0x55ecd2,0xffd666,0xff9f33][(i/2+j)%6];
    add(facet,honey,p.x,p.y,p.z,.049,.058,.049,0,false);
    glow(p,color,.83+rnd()*.36,(i/2+j*2)%4)
   }
   if(i%6===0){
    const k=.128+rnd()*.113,yb=y-.24-k;
    const v=point(a,spread(yb)+.153,yb);
    beam(honey,p,V(v.x,v.y+k,v.z),.014,false);
    cyl(honey,v.x,v.y+k,v.z,k*.3,k*.38,0,false);
    add(bauble,gloss,v.x,v.y,v.z,k,k,k,0,false,new T.Color(pickFrom(baubleTints)));
    add(facet,ivory,v.x+k*.21,v.y+k*.7,v.z+k*.65,k*.12,k*.12,k*.12,0,false)
   }
  }
 }
 // A dimensional five-pointed star with gilded folds on both sides.
 const starY=Y+14.39;
 cyl(honey,X,starY-.79,Z,.063,1.55,0,false);
 const verts=[],tints=[],corners=Array.from({length:10},(_,i)=>{
  const a=i*pi/5,r=i%2?.49:1.17;return [X+r*sin(a),starY+r*cos(a),Z]
 });
 for(let face of [-1,1])for(let i=0;i<10;i++){
  verts.push(X,starY,Z+face*.365,...corners[i],...corners[(i+1)%10]);
  const c=new T.Color(i%2?0xf19609:0xffd455);
  tints.push(1,1,.87,c.r,c.g,c.b,c.r,c.g,c.b)
 }
 const star=new T.BufferGeometry();star.setAttribute('position',new T.Float32BufferAttribute(verts,3));star.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 mesh(star,plain(0xffffff,{vertexColors:true,side:T.DoubleSide})).name='樹頂金星';
 for(let side of [-1,1])glow(V(X,starY,Z+side*.38),0xffbe39,4.1);
 // Small parcels and looped bows, all inside the collision radius.
 for(let i=0;i<24;i++){
  const a=i*tau/24+.01,r=3.94+rnd()*.33,w=.55+.37*rnd(),d=.48+.2*rnd(),h=.43+.53*rnd(),p=point(a,r,.02);
  const color=new T.Color(pickFrom([0xb11c34,0x8b1222,0x0b5546,0x154765,0xffefd5]));
  for(let [y,W,H,D] of [[h/2,w,h,d],[h+.024,w+.042,.107,d+.042]])add(cube,gloss,p.x,p.y+y,p.z,W,H,D,a,true,color);
  box(ribbon,p.x,p.y+h*.5+.04,p.z,.094,h+.104,d+.055,a,false);
  box(ribbon,p.x,p.y+h*.5+.04,p.z,w+.055,h+.108,.096,a,false);
  for(const s of [-1,1])add(facet,ribbon,p.x+s*.096*cos(a),p.y+h+.164,p.z-s*.096*sin(a),.128,.064,.055,rot(0,a,s*.42),false)
 }
 const time={value:0},pixels={value:1};
 const sparkGeo=new T.BufferGeometry();
 for(let [key,list,n] of [['position',bulbs,3],['tint',glowColors,3],['diameter',sizes,1],['offsetGroup',rhythm,1]])sparkGeo.setAttribute(key,new T.Float32BufferAttribute(list,n));
 const lights=new T.Points(sparkGeo,new T.ShaderMaterial({
  uniforms:{elapsed:time,heightScale:pixels},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
  vertexShader:`uniform float elapsed,heightScale;
  attribute float diameter,offsetGroup;attribute vec3 tint;varying vec3 lightTint;
  void main(){
   vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;
   float wave=sin(elapsed*3.45-offsetGroup*1.5707963);
   float k=offsetGroup<0.?(.79+.18*sin(elapsed*2.33)):(.035+1.14*smoothstep(-.5,.69,wave));
   if(elapsed==0.)k=.8;
   lightTint=tint*k*smoothstep(.2,1.1,-v.z);
   gl_PointSize=clamp(diameter*(.72+.36*k)*heightScale/max(.2,-v.z),2.,210.);
  }`,
  fragmentShader:`varying vec3 lightTint;
  void main(){float r=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(lightTint,(exp(-r*r*7.)*.63+exp(-r*r*72.)*1.8)*(1.-smoothstep(.77,1.,r)));}`
 }));lights.name='暖金燈串';lights.renderOrder=16;scene.add(lights);
 bake();
 const winterLights=[lights];
 // Only transform the tree, lights and gifts. Leave the courtyard and snow in world space.
 for(const part of scene.children.slice(firstTreePart)){
  part.userData.wishTree=true;part.position.set(X*(1-S),Y*(1-S),Z*(1-S));part.scale.setScalar(S);
  part.updateMatrixWorld(true);
  // Reflect the whole installation about x=0. Reuse geometry, materials and lamp uniforms.
  const twin=part.clone(false);
  twin.position.x*=-1;twin.scale.x*=-1;scene.add(twin);twin.updateMatrixWorld(true);
  if(part===fir)winterFirs.push(part,twin);
  if(part===lights)winterLights.push(twin)
 }
 // One indexed mesh for wind-sculpted banks. The centre of each path stays clear.
 const driftP=[],driftC=[],idx=[];
 function mound(x,y,z,w,d,h,a=0){
  const n=15,start=driftP.length/3,phase=rnd()*tau;
  driftP.push(x,y+h,z);driftC.push(.91,.965,1);
  for(let j=0;j<3;j++)for(let k=0;k<n;k++){
   const t=k*tau/n,rad=[.45,.85,1][j]*(.93+.09*sin(3*t+phase)+.047*cos(5*t-phase)+.064*rnd());
   const u=w*sin(t)*rad,v=d*cos(t)*rad,b=start+1+j*n+k,c=start+1+j*n+(k+1)%n;
   driftP.push(x+u*cos(a)+v*sin(a),y+[.82*h,.24*h,-.024][j]+rnd()*.014,z+v*cos(a)-u*sin(a));
   const f=[.97,.89,.78][j]+rnd()*.03;driftC.push(.92*f,.98*f,1.07*f);
   if(!j)idx.push(start,b,c);else idx.push(b-n,b,c,c,c-n,b-n)
  }
 }
 for(let i=0;i<42;i++){
  const a=tau*i/42,r=4.48+rnd()*.17;
  const w=S*(.77+rnd()*.67),d=S*(.42+rnd()*.81),h=S*(.084+.14*rnd());
  for(const side of [-1,1])mound(side*(X+S*r*sin(a)),Y-.006,Z+S*r*cos(a),w,d,h,side*a)
 }
 for(let s of [-1,1]){
  for(let j=0;j<25;j++){
   mound(s*(19.36-rnd()*.53),2.421,14+j*.87,.74+rnd()*1.24,1.27+rnd()*1.67,.095+rnd()*.23);
   if(j%2===0)mound(s*(15.51+rnd()*2),2.42,16+j*.74,.45+rnd(),.36+rnd()*1.36,.04+rnd()*.08,.28*s)
  }
  for(let j=0;j<38;j++){
   const z=49+j*1.52;
   mound(s*16.01,.007,z,1.7+rnd()*.56,1.14+rnd()*1.87,.13+rnd()*.24);
   mound(s*19.78,.018,z,.62+rnd()*.74,1.33+rnd()*1.6,.08+rnd()*.2);
   mound(s*29.89,-.015,z,1.08+rnd()*1.36,1.73+rnd()*1.2,.16+rnd()*.29);
   const u=bridgeX(z)+s*(bridgeW(z)-.245);
   if(Math.hypot(u,z-site.tai)>4.8){
    const a=Math.atan((bridgeX(z+.2)-bridgeX(z-.2)+s*(bridgeW(z+.2)-bridgeW(z-.2)))/.4);
    mound(u,.006,z,.21+rnd()*.27,.67+rnd()*.82,.038+rnd()*.065,a);
   }
  }
  for(let j=0;j<21;j++){
   const z=50.5+j*2.69,f=t=>V(bridgeX(t)+s*bridgeW(t),1.016,t);
   if(Math.hypot(f(z).x,z-site.tai)<5.95)continue;
   for(let k=0;k<9;k++)beam(frost,f(z-.9+k*.2),f(z-.7+k*.2),.051,false)
  }
  for(let j=0;j<16;j++){
   const z=site.foot-(j+.5)*.5;
   mound(s*(9.65+rnd()*.18),.15*(j+1)+.007,z,.26+rnd()*.42,.244,.061+rnd()*.058)
  }
  for(let j=0;j<21;j++)mound(s*(5.5+j*.65),2.42,35.5-rnd()*.72,.65+rnd()*.91,.38+rnd()*.81,.088+rnd()*.16);
  for(let j=0;j<15;j++)mound(s*37.21,2.41,-52+j*5.5,.95+rnd()*.89,3+rnd()*.9,.21+rnd()*.13);
  for(let j=0;j<25;j++){
   const a=pi+s*(j+.5)*.059;
   mound(35.88*sin(a),heights[2]+.039,cz+35.88*cos(a),1.38,.44+rnd()*.42,.131+rnd()*.21,a)
  }
 }
 for(let i=0;i<41;i++){
  const x=i*1.47-29.4;
  mound(x,2.405,woodlandZ(x)-1.58,1.71,.61+rnd()*.82,.14+rnd()*.26)
 }
 const snowSurface=new T.BufferGeometry();
 snowSurface.setAttribute('position',new T.Float32BufferAttribute(driftP,3));
 snowSurface.setAttribute('color',new T.Float32BufferAttribute(driftC,3));
 snowSurface.setIndex(idx);snowSurface.computeVertexNormals();
 mesh(snowSurface,mat(0xffffff,{vertexColors:true,roughness:1})).name='白陽廣場與步道積雪';
 // World-space particles move continuously through a camera-centred volume.
 // Discard indoor volumes, and soften flakes very close to the camera.
 const count=mobile?2900:6700,coords=new Float32Array(count*3);
 for(let i=0;i<coords.length;i++)coords[i]=rnd();
 const snowGeo=new T.BufferGeometry();
 snowGeo.setAttribute('position',new T.BufferAttribute(coords,3));
 const fall=new T.Points(snowGeo,new T.ShaderMaterial({
  uniforms:{elapsed:time,heightScale:pixels},depthWrite:false,transparent:true,
  vertexShader:`uniform float elapsed,heightScale;
   varying float alpha;
   void main(){
    float seed=position.x*76.3+position.z*53.8;
    float t=elapsed;
    float size=fract(seed*3.137);
    vec3 boxSize=vec3(46.,27.,46.);
    vec3 wind=vec3(.47*t+sin(t*.78+seed)*.53+.74*sin(.42*t+seed*.2),
      -(1.01+size*.94)*t,.21*t+.55*cos(.61*t+seed));
    vec3 p=mod(position*boxSize+wind-cameraPosition+boxSize*.5,boxSize)-boxSize*.5;
    vec3 world=cameraPosition+p;
    float radius=length(world.xz-vec2(0.,-19.));
    float floorY=world.z>44.?0.:world.z>36.?(44.-world.z)*.3:2.42;
    if(radius<29.8&&world.y<12.82)floorY=12.82;
    if(radius<20.7)floorY=31.;
    if(abs(world.x)>20.2&&abs(world.x)<30.3&&world.z>13.&&world.z<34.)floorY=14.;
    if(world.z< -19.&&radius<36.6)floorY=max(floorY,12.82);
    vec4 v=viewMatrix*vec4(world,1.);
    alpha=(1.-smoothstep(16.,22.75,length(p.xz)))*(1.-smoothstep(10.,13.5,abs(p.y)))*
      smoothstep(.54,2.6,-v.z)*smoothstep(0.,.34,world.y-floorY)*(.7+.3*size);
    gl_Position=projectionMatrix*v;
    gl_PointSize=clamp((.042+size*.057)*heightScale/max(.38,-v.z),1.45,14.);
   }`,
  fragmentShader:`varying float alpha;
   void main(){vec2 p=gl_PointCoord-.5;float d=dot(p,p);if(d>.25||alpha<.01)discard;
    gl_FragColor=vec4(.96,.986,1.,alpha*(1.-smoothstep(.027,.25,d)));}`
 }));
 fall.name='山間飄雪';fall.renderOrder=18;fall.frustumCulled=false;scene.add(fall);
 const sunlightStep=winterSunbeams();
 const campfireStep=createCampfire();
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 return function(t){
  time.value=still?0:t;
  pixels.value=($('view').height||innerHeight)*.5*cam.projectionMatrix.elements[5];
  const outside=zone==='out'||zone==='upper'||zone==='gallery';
  sunlightStep(outside);
  campfireStep(t,outside);
  fall.visible=weatherMode===4&&outside&&!ride;
  snowGeo.setDrawRange(0,lite?Math.floor(count*.46):count);
  for(const light of winterLights)light.visible=outside&&pos.z> -7;
  if(weatherMode===4&&outside){
   scene.fog.density=.00615
  }else scene.fog.density=.0057
 }
}
// Winter plaza. Measurements in metres, local +Z forward. Bake static
// surfaces once per joint. All four reindeer share their meshes.
function festiveGuests(){
 const group=new T.Group(),root=new T.Group();
 group.name='白陽廣場 · 聖誕老公公與麋鹿';scene.add(group);
 const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
 const joint=(p,x=0,y=0,z=0)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o};
 const velvet=new T.MeshStandardMaterial({vertexColors:true,roughness:.83});
 const brass=new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.31});
 const batches=[],forms=new Map();
 const sphere=new T.SphereGeometry(1,mobile?10:14,mobile?7:10),small=new T.SphereGeometry(1,mobile?6:8,mobile?4:6);
 const gold=0xf6bc55,fur=0xfbf3dc,shade=0xdacdb7,red=0xb61629,wine=0x801227,boot=0x301e20,
  skin=0xf2b18a,blush=0xe68a71,black=0x211821,green=0x104937;
 let key=9551;
 const rnd=()=>((key=Math.imul(key,1664525)+1013904223>>>0)/4294967296);
 // Collect each moving segment in its own coordinate system.
 function add(p,geo,color,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0,mat=velvet){
  let pair=forms.get(p);if(!pair)forms.set(p,pair=new Map());
  let data=pair.get(mat);if(!data)pair.set(mat,data={v:[],c:[],i:[]});
  const {v,c,i}=data,base=v.length/3,a=geo.attributes.position,idx=geo.index;
  const m=new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(w,h,d));
  const pt=V(),tint=typeof color==='function'?null:new T.Color(color);
  for(let k=0;k<a.count;k++){
   pt.fromBufferAttribute(a,k).applyMatrix4(m);v.push(pt.x,pt.y,pt.z);
   const col=tint||color(pt,k);c.push(col.r,col.g,col.b)
  }
  for(let k=0;k<(idx?idx.count:a.count);k++)i.push(base+(idx?idx.getX(k):k))
 }
 function egg(p,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat=velvet){
  add(p,max(w,h,d)<.065?small:sphere,c,x,y,z,w,h,d,rx,ry,rz,mat)
 }
 function bake(){
  for(const [p,pair] of forms)for(const [mat,{v,c,i}] of pair){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));
   g.setIndex(i);g.computeVertexNormals();
   (p.userData.surfaces??=[]).push([g,mat])
  }
  forms.clear()
 }
 function batch(objects){
  objects[0].traverse(o=>{if(o.userData.surfaces&&!o.name)o.name='segment-'+o.id});
  const nodes=objects.map(o=>{const m=new Map();o.traverse(n=>m.set(n.name,n));return m});
  objects[0].traverse(n=>{
   for(const [geo,mat] of n.userData.surfaces||[]){
    const o=new T.InstancedMesh(geo,mat,objects.length);o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    // The instance coordinates move, but the entire court is stationary.
    o.boundingSphere=new T.Sphere(V(objects[0]===santa?winterCourt.x:0,3.5,site.plaza),objects[0]===santa?9.5:19);
    o.receiveShadow=true;group.add(o);
    batches.push([o,nodes.map(m=>m.get(n.name))])
   }
  })
 }
 // Elliptical contours. Rings run along Y (garments) or Z (muzzle, ribcage).
 function loft(p,col,rows,n=mobile?16:24,alongZ=false,fold=0){
  const v=[],idx=[];
  rows.forEach(([y,w,d,z=0,x=0],j)=>{
   for(let k=0;k<n;k++){
    const a=tau*k/n,f=1+fold*(sin(7*a+y*4)+.52*cos(11*a-y*8));
    const u=x+w*f*sin(a),b=z+d*f*cos(a);
    if(alongZ)v.push(u,-b,y);else v.push(u,y,b);
    const l=j*n+k,r=j*n+(k+1)%n;
    if(j)idx.push(l-n,r-n,l,l,r-n,r)
   }
  });
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);add(p,g,col)
 }
 // Sweep tapered, curved locks, antlers and piping, transporting the frame
 // along the centreline so the inside of a bend never flips.
 function curl(p,col,points,radii,n=6,mat=velvet,steps=(points.length-1)*2){
  const curve=new T.CatmullRomCurve3(points.map(a=>V(...a))),v=[],idx=[];
  const frames=curve.computeFrenetFrames(steps,false);
  for(let j=0;j<=steps;j++){
   const t=j/steps,m=curve.getPointAt(t),f=t*(radii.length-1),k=Math.floor(f);
   const r=radii[k]+((radii[k+1]??radii[k])-radii[k])*(f-k);
   for(let i=0;i<n;i++){
    const a=i*tau/n,q=m.clone().addScaledVector(frames.normals[j],r*cos(a)).addScaledVector(frames.binormals[j],r*sin(a));
    v.push(q.x,q.y,q.z);
    const l=j*n+i,b=j*n+(i+1)%n;
    if(j)idx.push(l-n,b-n,l,l,b-n,b)
   }
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);add(p,g,col,0,0,0,1,1,1,0,0,0,mat)
 }
 const wire=(p,c,points,r=.004,mat=brass)=>curl(p,c,points,[r],5,mat);
 const santa=joint(root),body=joint(santa,0,.84),head=joint(body,0,.73,.04),jaw=joint(head,0,-.074,.142);
 const legs=[],arms=[];
 // Fitted coat, napped hems, belt and brass buckle.
 loft(body,p=>new T.Color(red).multiplyScalar(.84+.09*sin(p.x*52+3*p.y)+.09*cos(p.z*49)),
  [[-.25,.01,.01],[-.25,.353,.307],[-.19,.367,.31],[-.07,.346,.31],[.09,.327,.298,.024],[.18,.332,.311,.034],[.26,.337,.3,.032],[.42,.314,.267,.024],[.54,.284,.209],[.59,.206,.168],[.63,.128,.119],[.64,.01,.01]],32,false,.016);
 function trim(p,c,y,w,d,h,z=0){
  loft(p,c,[[y-h,.91*w,.91*d,z],[y-h*.89,w,d,z],[y,w*1.035,d*1.035,z],[y+h*.89,w,d,z],[y+h,w*.91,d*.91,z]],32,false,.009)
 }
 trim(body,fur,-.205,.371,.319,.063);trim(body,fur,.568,.245,.211,.067);
 curl(body,fur,[[0,-.241,.315],[0,-.05,.309],[0,.194,.341],[0,.44,.28],[0,.57,.181]],[.039,.042,.044,.04,.032],10);
 trim(body,boot,.092,.349,.334,.062,.022);
 for(const s of [-1,1]){
  add(body,cube,gold,0,.092+s*.052,.38,.163,.015,.021,0,0,0,brass);
  add(body,cube,gold,s*.074,.092,.38,.015,.108,.021,0,0,0,brass);
  for(const h of [.225,.333,.426])egg(body,gold,s*.09,h,.333-(h-.225)*.32,.016,.017,.012,0,0,0,brass)
 }
 add(body,cube,boot,0,.092,.366,.16,.113,.019);
 wire(body,gold,[[0,.092,.389],[.04,.094,.395],[.08,.092,.389]],.006);
 // Linen gift sack and gathered drawstring.
 loft(body,0x88432b,[[.008,.01,.01,-.31,-.08],[.067,.232,.18,-.312,-.07],[.25,.292,.208,-.323,-.081],[.49,.243,.18,-.325,-.125],[.678,.075,.077,-.27,-.18],[.76,.123,.13,-.3,-.217],[.791,.014,.015,-.321,-.22]],24,false,.056);
 egg(body,gold,-.181,.681,-.278,.097,.018,.092);
 curl(body,0x774128,[[-.2,.63,-.235],[-.208,.577,-.01],[-.215,.462,.201],[-.232,.269,.256],[-.27,.145,.211]],[.035,.044,.042,.034,.026],9);
 // Cheeks, bridge of nose, eyelids and a layered silver beard.
 egg(head,shade,0,.016,-.048,.17,.173,.143);
 loft(head,p=>new T.Color(skin).lerp(new T.Color(blush),.72*Math.exp(-((abs(p.x)-.091)**2+(p.y+.027)**2)/.0014)),
 [[-.158,.018,.031,.052],[-.124,.097,.096,.039],[-.067,.138,.122,.027],[-.018,.156,.132,.017],[.028,.151,.13,.006],[.071,.158,.14,.007],[.125,.127,.118,.002],[.164,.014,.014]],32);
 egg(head,skin,0,.004,.139,.026,.063,.033,-.21);
 egg(head,blush,0,-.027,.166,.039,.031,.041);
 egg(head,0x62181f,0,-.081,.17,.045,.023,.021);
 egg(jaw,0xdf7866,0,-.022,.038,.035,.009,.013);
 egg(jaw,fur,0,-.107,-.049,.149,.116,.098);
 const lens=new T.TorusGeometry(.046,.0034,6,28);
 for(const s of [-1,1]){
  egg(head,skin,.15*s,-.012,.008,.029,.052,.029);
  egg(head,blush,.164*s,-.011,.026,.012,.031,.012);
  egg(head,0xffedd4,s*.066,.017,.127,.025,.013,.013,0,s*.28);
  egg(head,0x55372a,s*.065,.018,.137,.011,.011,.007);
  egg(head,black,s*.064,.018,.142,.007,.008,.004);
  egg(head,0xffffff,s*.064-.003,.022,.146,.0029,.0029,.0018);
  curl(head,0x643b2a,[[s*.04,.018,.142],[s*.064,.031,.138],[s*.094,.02,.12]],[.001,.0035,.001]);
  curl(head,fur,[[s*.022,.056,.151],[s*.065,.069,.144],[s*.11,.047,.109]],[.007,.015,.002]);
  add(head,lens,gold,s*.061,.007,.164,1,.88,1,.09,s*.2,0,brass);
  wire(head,gold,[[s*.106,.008,.155],[s*.137,.016,.104],[s*.16,.022,.011]],.003);
  for(let k=0;k<6;k++){
   const z=.021*k;curl(head,k%2?shade:fur,[[s*(.159-.006*k),.082,z-.067],[s*(.168-.005*k),-.016,z-.057],[s*(.146-.003*k),-.12-rnd()*.04,z-.023]],[.021,.029,.004],7)
  }
  for(let j=0;j<5;j++)curl(head,j%2?0xe8dfca:fur,[[s*.004,-.047-j*.003,.173],[s*.047,-.048-j*.004,.19],[s*.089,-.074-j*.006,.161],[s*.122,-.066-j*.005,.128]],[.009,.014,.012,.0015],7);
  const arm=joint(body,s*.269,.502),wrist=joint(arm,0,-.303,0);
  loft(arm,red,[[-.351,.041,.042],[-.319,.098,.097],[-.278,.098,.1],[-.231,.088,.092],[-.094,.112,.124],[.012,.101,.103],[.079,.061,.067],[.088,.001,.001]],16,false,.036);
  loft(wrist,red,[[-.269,.068,.068],[-.184,.104,.097],[-.081,.097,.09],[.008,.096,.092],[.055,.045,.051]],16,false,.034);
  trim(wrist,fur,-.221,.107,.103,.051);
  egg(wrist,green,0,-.323,.016,.066,.102,.075,-.22);
  egg(wrist,green,-s*.043,-.303,.078,.031,.059,.032,-.53);
  arms.push([s,arm,wrist]);
  const hip=joint(santa,s*.149,.776),knee=joint(hip,0,-.352,0);
  egg(hip,wine,0,-.189,0,.129,.242,.131);
  loft(knee,boot,[[-.377,.103,.124,.028],[-.274,.091,.099],[-.191,.094,.105],[-.076,.109,.117],[.025,.115,.116],[.031,.001,.001]]);
  trim(knee,0x43282a,-.021,.122,.126,.042);
  egg(knee,boot,0,-.341,.062,.112,.076,.179);
  egg(knee,0x1d1719,0,-.402,.063,.115,.026,.184);
  legs.push([s,hip,knee])
 }
 wire(head,gold,[[-.017,.015,.177],[0,.022,.182],[.017,.015,.177]],.003);
 for(let j=-19;j<=19;j++){
  const x=j/19,u=abs(x),z=.168-.105*u*u,base=.018*max(0,1-3*u),twist=.014*sin(j*2.31);
  curl(jaw,[0xe2d8c8,0xf8f2e4,0xeee6d6,0xfff9ea][(j+19)%4],
    [[.134*x,-.048+.106*u,z-.149],[.143*x,-.067+.089*u,z-.117],[.137*x+twist,-.114+.071*u,z-.093],[.12*x-.44*twist,-.169+.079*u,z-.072],[.084*x+.71*twist,-.232+.11*u,z-.081],[.066*x+twist,-.292+.129*u+rnd()*.045+base,z-.111]],
    [.013,.017,.022,.017,.011,.0006],6,velvet,10)
 }
 for(const s of [-1,1]){
  egg(head,0xf09d7b,.096*s,-.031,.112,.036,.024,.018,0,.62*s);
  for(let j=0;j<9;j++){
   const x=j/9;curl(jaw,j%2?fur:0xf1ebdc,
    [[s*(.032+.096*x),-.051+.047*x,.047-.061*x],[s*(.043+.08*x),-.091+.037*x,.082-.068*x],[s*(.022+.089*x),-.132+.023*x,.093-.061*x],[s*(.034+.071*x),-.186+.059*x,.088-.054*x],[s*(.013+.072*x),-.203+.064*x,.096-.041*x]],[.006,.011,.011,.008,.001],5)
  }
 }
 // Slouching velvet cap, folded crown and fluffy pompom.
 loft(head,red,[[.094,.162,.158],[.167,.185,.17],[.224,.157,.146,-.015,.027],[.267,.128,.112,-.032,.065],[.303,.087,.088,-.049,.131],[.317,.019,.011,-.067,.168]],28,false,.025);
 curl(head,red,[[.086,.233,-.045],[.174,.243,-.067],[.231,.188,-.063],[.25,.064,-.052]],[.086,.081,.053,.016],14);
 trim(head,fur,.117,.186,.175,.052);
 for(let j=0;j<78;j++){
  const a=tau*j/78;
  egg(head,j%3?fur:0xf4ebd9,.17*sin(a),.104+rnd()*.028,.159*cos(a),.021+rnd()*.007,.042+rnd()*.011,.024+rnd()*.005,0,0,.4*sin(a*14))
 }
 egg(head,fur,.251,.046,-.051,.061,.064,.06);
 for(let i=0;i<25;i++)egg(head,fur,.251+.048*sin(i*2.4),.046+.044*cos(i*2.4),-.051+.031*sin(i),.017,.021,.019);
 bake();batch([santa]);
 const deer=joint(root),back=joint(deer,0,.976),neck=joint(back,0,.084,.375);
 const muzzle=joint(neck,0,.635,.195),lip=joint(muzzle,0,-.095,.181),tail=joint(back,0,.114,-.632);
 const umber=0x5c3526,caramel=0x9b5934,cream=0xf3dfbc;
 const coat=(a,b,c)=>{const dark=new T.Color(a),warm=new T.Color(b),light=new T.Color(c);
  return p=>dark.clone().lerp(warm,smooth((.19-p.y)*3.2)).lerp(light,smooth((-p.y-.136)*7.2)).multiplyScalar(.95+.1*rnd())};
 loft(back,coat(0x4f352c,caramel,cream),
  [[-.69,.01,.017,-.019],[-.646,.144,.16,-.025],[-.536,.228,.244,-.017],[-.39,.24,.248,-.025],[-.21,.215,.223,-.019],[0,.237,.278,.022],[.183,.248,.307,.027],[.37,.219,.301,.015],[.483,.172,.25,-.023],[.546,.081,.173,-.049],[.568,.003,.006,-.045]],20,true);
 egg(back,cream,0,.014,-.633,.161,.165,.057);
 egg(tail,cream,0,-.043,-.062,.071,.064,.117,-.52);
 egg(tail,umber,0,-.012,-.067,.065,.047,.114,-.52);
 // The pale winter ruff wraps beneath the neck and tapers toward the jaw.
 loft(neck,p=>new T.Color(0x75513d).lerp(new T.Color(cream),smooth((p.z-p.y*.28+.084)*3.2)),
 [[-.125,.115,.147,.014],[.014,.19,.194,.026],[.114,.182,.197,.054],[.256,.151,.173,.086],[.401,.116,.125,.129],[.56,.104,.099,.16],[.649,.084,.08,.174]],18);
 for(let i=-4;i<=4;i++){
  const x=i*.031;
  curl(neck,i%2?0xe0c39a:cream,[[x*.72,.302,.218-abs(x)*.35],[x,.16,.264-abs(x)*.31],[x*.73,-.032+rnd()*.051,.219-abs(x)*.36]],[.021,.03,.001],5)
 }
 // Red leather collar with small brass sleigh bells.
 loft(neck,wine,[[.317,.142,.153,.103],[.33,.145,.154,.107],[.397,.126,.141,.124],[.404,.123,.133,.126]],18);
 for(const s of [-1,0,1]){
  egg(neck,gold,.109*s,.327,.276-.057*abs(s),.034,.037,.034,0,0,0,brass);
  egg(neck,boot,.109*s,.315,.307-.057*abs(s),.005,.006,.004)
 }
 loft(muzzle,coat(0x553325,0x955a3b,cream),
 [[-.14,.008,.014,0],[-.093,.107,.113,-.009],[-.02,.135,.152,.004],[.062,.14,.158,.005],[.138,.105,.118,.023],[.211,.075,.082,.049],[.302,.081,.077,.084],[.35,.066,.045,.081],[.368,.011,.01,.067]],18,true);
 egg(lip,cream,0,-.046,.056,.071,.041,.103,.16);
 egg(muzzle,black,0,-.073,.343,.075,.049,.045,.13);
 const ears=[],hooves=[];
 for(const s of [-1,1]){
  egg(muzzle,0x0d0a0c,s*.042,-.071,.379,.016,.01,.006,.28,0,s*.28);
  egg(muzzle,0xd6ae86,s*.108,.026,.103,.028,.038,.057,.23,s*.4);
  egg(muzzle,0x331f16,s*.119,.023,.106,.024,.027,.037,.22,s*.49);
  egg(muzzle,0x180f10,s*.128,.025,.109,.019,.02,.029,.22,s*.49);
  egg(muzzle,0xfff6d7,s*.141,.034,.119,.005,.005,.006);
  curl(muzzle,umber,[[s*.137,.046,.074],[s*.132,.06,.107],[s*.099,.041,.148]],[.003,.008,.001]);
  const ear=joint(muzzle,s*.096,.064,-.044);ears.push(ear);
  loft(ear,caramel,[[0,.02,.022],[.069,.05,.034],[.123,.058,.028],[.179,.04,.019],[.222,.002,.003]],12);
  egg(ear,0xe2b998,0,.113,.019,.042,.087,.013);
  egg(ear,0x8a5842,0,.094,.029,.031,.057,.007);
  const tine=(a,r)=>curl(muzzle,p=>new T.Color(0x734429).lerp(new T.Color(0xe6c798),smooth((p.y-.116)*1.76)),a.map(([x,y,z])=>[x*s,y,z]),r,7);
  tine([[.062,.106,-.038],[.087,.215,-.097],[.166,.322,-.232],[.232,.465,-.298],[.246,.581,-.267],[.226,.645,-.171],[.207,.695,-.099]],[.029,.026,.023,.021,.018,.012,.001]);
  tine([[.087,.209,-.09],[.093,.237,.015],[.065,.2,.15],[.069,.237,.213]],[.019,.017,.012,.001]);
  tine([[.084,.215,.077],[.112,.258,.136],[.108,.312,.173]],[.011,.009,.001]);
  tine([[.163,.317,-.224],[.214,.347,-.095],[.225,.437,-.032]],[.017,.014,.001]);
  tine([[.236,.48,-.289],[.322,.561,-.315],[.34,.641,-.293]],[.016,.012,.001]);
  tine([[.241,.565,-.269],[.26,.667,-.234],[.269,.731,-.19]],[.014,.011,.001]);
  for(const f of [-1,1]){
   const hip=joint(deer,s*.145,.955,f*.432),knee=joint(hip,0,-.457,0),foot=joint(knee,0,-.441,0);
   const fore=f>0;
   loft(hip,caramel,[[-.474,.033,.039],[-.411,.048,.052],[-.293,.053,.068,fore?-.029:.069],[-.177,.079,.1,fore?-.047:.084],[-.042,.103,.144,fore?-.024:.023],[.083,.095,.12],[.151,.054,.061],[.153,.001,.001]],12);
   loft(knee,p=>new T.Color(umber).lerp(new T.Color(cream),smooth((-p.y-.341)*15)),
    [[-.449,.042,.04],[-.407,.044,.049],[-.353,.031,.036],[-.18,.032,.038],[-.061,.042,.049],[.002,.053,.057],[.039,.028,.029],[.04,.001,.001]],10);
   for(const side of [-1,1])egg(foot,boot,side*.024,-.019,.026,.028,.038,.075,.155,side*.08);
   hooves.push({s,f,hip,knee,foot})
  }
 }
 bake();
 // Use stable joint names to bind the same sculpt to differently sized animals.
 const parts=[];deer.traverse(n=>{n.name='deer-'+parts.length;parts.push(n)});
 // Avoid duplicating geometries in Three's userData cloning.
 const geoMap=new Map(parts.map(n=>[n,n.userData.surfaces]));
 for(const n of parts)delete n.userData.surfaces;
 const animals=[deer,deer.clone(),deer.clone(),deer.clone()];
 for(const n of parts)if(geoMap.get(n))n.userData.surfaces=geoMap.get(n);
 const rig=animals.map((d,i)=>{
  if(i)root.add(d);
  const get=o=>d.getObjectByName(o.name),scale=[1,.87,.93,1.055][i];d.scale.setScalar(scale);
  return {d,scale,back:get(back),neck:get(neck),muzzle:get(muzzle),lip:get(lip),tail:get(tail),
   ears:ears.map(get),legs:hooves.map(({s,f,hip,knee,foot})=>({s,f,hip:get(hip),knee:get(knee),foot:get(foot)}))}
 });
 const firstDeerBatch=batches.length;
 batch(animals);
 for(const [o] of batches.slice(firstDeerBatch))for(let j=0;j<4;j++)
  o.setColorAt(j,new T.Color([0xffffff,0xffeaca,0xdecac1,0xece8e7][j]));
 // Leave the paving bare. Each animal can pause its own path for a visitor.
 for(const [i,a] of rig.entries()){
  a.cx=(i%2?-1:1)*2.68;a.cz=site.plaza+(i<2?4.85:-4.85);a.dir=(i===0||i===3)?1:-1;
  a.rx=a.rz=1.62;a.duration=6.8+i*.47;a.pause=5.6+i*.38;
  a.time=[2.5,9,19,29][i];a.stride=i*1.32;
 }
 const shadowMat=plain(0x172128,{opacity:.226,transparent:true,depthWrite:false});
 function shadeOf(w,d){
  const o=mesh(new T.CircleGeometry(1,24),shadowMat,group);o.rotation.x=-pi/2;o.scale.set(w,d,1);return o
 }
 const santaShadow=shadeOf(.51,.44);
 for(const a of rig)a.shadow=shadeOf(a.scale*.38,a.scale*.74);
 function place(o,shadow,x,z,heading){
  o.position.set(x,2.422,z);o.rotation.y=heading;
  shadow.position.copy(o.position);shadow.position.y+=.003;shadow.rotation.z=heading
 }
 // Load the short voice only near the plaza. The existing ambience & master
 // buses govern playback. Losing focus or leaving earshot ends the laugh.
 // Bollenator, SantaClaus_HoHoHo.wav, CC0. Each 1.8 s slot is a separate take.
 // https://freesound.org/people/Bollenator/sounds/325180/
 const pulses=[[.18,.57,.96,.52],[.105,.51,.925,.35],[.145,.544,.92,.25]];
 let voice,loading=false,retry=0,live=null,nextLaugh=0,take=0;
 function hush(){
  if(live){live.source.onended=null;try{live.source.stop()}catch{}live=null}
 }
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)hush()});
 function chuckle(t){
  const ctx=audioCtx,dx=santa.position.x-pos.x,dz=santa.position.z-pos.z,r=Math.hypot(dx,dz);
  if(!sound||level!==0||zone!=='out'||!mixLevels.ambience||r>21||!ctx?.decodeAudioData||ctx.state!=='running'||!window.fetch){
   hush();return 0
  }
  if(!voice&&!loading&&t>=retry){
   loading=true;
   window.fetch('santa-laughs.mp3').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()})
    .then(b=>ctx.decodeAudioData(b)).then(b=>{voice=b}).catch(()=>{retry=t+40}).finally(()=>{loading=false})
  }
  let talking=!!speech||me.speaker?.userData.active;
  if(!talking)for(const p of peers.values())if(p.talking&&distanceTo(p)<12){talking=true;break}
  if(!live&&r<15&&voice&&!talking){
   if(!nextLaugh)nextLaugh=t+2.8;
   if(t>=nextLaugh){
    const source=ctx.createBufferSource(),gain=ctx.createGain(),pan=ctx.createStereoPanner?.();
    gain.gain.value=0;source.buffer=voice;
    source.connect(gain);if(pan)gain.connect(pan);(pan||gain).connect(parkOutput(ctx,'ambience'));
    live={source,gain,pan,at:ctx.currentTime,timing:pulses[take]};
    source.onended=()=>{if(live?.source===source)live=null};source.start(0,take*1.8,1.8);
    take=(take+1)%pulses.length;
    nextLaugh=t+23+Math.random()*18
   }
  }
  if(!live)return 0;
  const {gain,timing,at,pan}=live,now=ctx.currentTime;
  gain.gain.setTargetAtTime((talking?.014:.41)*(1-smooth((r-2)/19)),now,.048);
  pan?.pan.setTargetAtTime(.77*(dx*cos(yaw)+dz*sin(yaw))/max(r,1.4),now,.087);
  const u=now-at,[first,second,third,tail]=timing;
  const beat=(start,width)=>sin(pi*clamp((u-start)/width,0,1));
  return beat(first,.283)+.86*beat(second,.284)+beat(third,tail)
 }
 // A small pile of golden feed appears only for the duration of a meal.
 const feed=$('feedDeer'),meal=new T.Group();
 meal.name='麋鹿飼料';scene.add(meal);meal.visible=false;
 const morsels=new T.InstancedMesh(small,new T.MeshStandardMaterial({roughness:.8}),28);
 const grain=new T.Object3D(),morselShape=[];
 for(let i=0;i<28;i++){
  const a=i*2.4,r=.22*sqrt(i/28),b=.033+rnd()*.015;
  grain.position.set(r*sin(a),b*.8+.055*(1-r/.22),r*cos(a));
  grain.rotation.set(.3*rnd(),a,.28*rnd());grain.scale.set(b*.8,b*.77,b*1.33);
  grain.updateMatrix();morsels.setMatrixAt(i,grain.matrix);morselShape.push(grain.matrix.clone());
  morsels.setColorAt(i,new T.Color([0xf4c36f,0xbf6929,0x9f4820,0xf8942e][i%4]))
 }
 meal.add(morsels);
 // Each feed has its own look and its own reply once the bowl is empty.
 const foods=[
  {name:'飼料',icon:'🌾',tints:[0xf4c36f,0xbf6929,0x9f4820,0xf8942e],size:[1,1,1],mark:'♥',ink:'#cf3650',mood:'thanks',end:'麋鹿吃飽了'},
  {name:'胡蘿蔔',icon:'🥕',tints:[0xf47a1c,0xff9230,0xe0620f,0x4f9a3c],size:[.8,.9,2.1],mark:'♪',ink:'#e8680f',mood:'hop',end:'麋鹿開心地跳起來'},
  {name:'蘋果',icon:'🍎',tints:[0xc9202c,0xe23a34,0xa81522,0xf6e3b0],size:[1.45,1.55,1.05],mark:'★',ink:'#e7a50e',mood:'spin',end:'麋鹿高興得轉圈圈'},
  {name:'苔蘚',icon:'🌿',tints:[0x6f9a4a,0x8db565,0x527a3a,0xa9c987],size:[1.6,.6,1.3],mark:'♥',ink:'#3f9a56',mood:'bow',end:'麋鹿向你點頭道謝'},
  {name:'檸檬',icon:'🍋',tints:[0xffe04a,0xf6cd1f,0xfff09a,0xf2c40c],size:[1.3,1.25,1.2],mark:'！',ink:'#d9a400',mood:'sour',end:'好酸！麋鹿直甩頭'}
 ];
 const markMap=(s,ink)=>tex(128,128,c=>{
  c.textAlign='center';c.font='bold 96px sans-serif';c.strokeStyle='#fff3d6';c.lineWidth=9;
  c.strokeText(s,64,99);c.fillStyle=ink;c.fillText(s,64,99)
 });
 for(const f of foods)f.map=markMap(f.mark,f.ink);
 let food=foods[0];
 const heart=new T.Sprite(new T.SpriteMaterial({map:food.map,transparent:true,depthWrite:false}));
 heart.name='麋鹿的謝意';heart.visible=false;scene.add(heart);
 const foodBar=$('deerFoods'),chips=foods.map(f=>{
  const b=document.createElement('button');b.type='button';b.innerHTML='<span aria-hidden="true">'+f.icon+'</span>'+f.name;
  b.onclick=()=>{pickFood(f);offer(closest())};foodBar.append(b);return b
 });
 function pickFood(f){
  food=f;chips.forEach((b,i)=>b.setAttribute('aria-pressed',String(foods[i]===f)));
  const m=new T.Matrix4().makeScale(...f.size),q=new T.Matrix4(),c=new T.Color();
  for(let i=0;i<28;i++){morsels.setMatrixAt(i,q.multiplyMatrices(morselShape[i],m));morsels.setColorAt(i,c.set(f.tints[i%4]))}
  morsels.instanceMatrix.needsUpdate=true;if(morsels.instanceColor)morsels.instanceColor.needsUpdate=true;
  heart.material.map=f.map
 }
 pickFood(food);
 let t=0,angle=.545,lastFrame=-1,eating=null,greeting=null;
 const santaBar=$('santaMenu');
 const santaGap=()=>Math.hypot(santa.position.x-pos.x,santa.position.z-pos.z);
 // Santa pauses, turns to the visitor and replies. Runs on this device only.
 const wishes=['聖誕快樂！願你天天歡喜','平安喜樂，福氣滿滿','笑口常開，好運自然來','願你心想事成，闔家平安','祝你新的一年健康順心'];
 const replies={wave:['呵呵呵！聖誕快樂！','歡迎來到白陽廣場！','旅人你好，雪地慢慢走！'],five:['擊掌！好默契！','耶！聖誕快樂！'],gift:wishes};
 const turns={wave:0,five:0,gift:0};
 const bubble=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));
 bubble.name='聖誕老公公的話';bubble.visible=false;bubble.renderOrder=20;scene.add(bubble);
 function say(s){
  bubble.material.map?.dispose?.();
  bubble.material.map=tex(1024,256,c=>{
   c.fillStyle='#fffaf0';c.strokeStyle='#b61629';c.lineWidth=10;
   c.beginPath();c.moveTo(74,20);c.lineTo(950,20);c.quadraticCurveTo(1004,20,1004,74);c.lineTo(1004,146);c.quadraticCurveTo(1004,200,950,200);
   c.lineTo(550,200);c.lineTo(512,244);c.lineTo(474,200);c.lineTo(74,200);c.quadraticCurveTo(20,200,20,146);c.lineTo(20,74);c.quadraticCurveTo(20,20,74,20);c.closePath();
   c.fill();c.stroke();c.fillStyle='#5b1622';c.textAlign='center';c.textBaseline='middle';
   c.font='600 76px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif';c.fillText(s,512,113,900)
  });
  bubble.material.needsUpdate=true
 }
 const present=new T.Group();present.name='聖誕老公公的禮物';present.visible=false;scene.add(present);
 for(const [c,w,h,d] of [[red,.3,.24,.3],[gold,.06,.25,.31],[gold,.31,.25,.06]]){
  const o=mesh(cube,new T.MeshStandardMaterial({color:c,roughness:.5}),present);o.scale.set(w,h,d)
 }
 for(const s of [-1,1]){
  const o=mesh(small,new T.MeshStandardMaterial({color:gold,roughness:.4}),present);o.position.set(s*.065,.16,0);o.scale.set(.075,.045,.035);o.rotation.z=s*.5
 }
 const clap=new T.Sprite(new T.SpriteMaterial({map:markMap('✦','#f2a70f'),transparent:true,depthWrite:false}));
 clap.name='擊掌';clap.visible=false;scene.add(clap);
 const lasts={wave:4.6,five:3.8,gift:5.6};
 function greet(kind){
  if(greeting||eating||!ready()||santaGap()>4.2)return;
  if(auto)stopAuto();
  const toward=Math.atan2(pos.x-santa.position.x,pos.z-santa.position.z),turn=toward-santa.rotation.y;
  greeting={kind,start:t,aim:santa.rotation.y+Math.atan2(sin(turn),cos(turn)),yaw,focus:true};
  face=Math.atan2(santa.position.x-pos.x,pos.z-santa.position.z);
  say(replies[kind][turns[kind]++%replies[kind].length]);
  if(!live)nextLaugh=max(.001,t+.25);
  santaBar.hidden=true
 }
 for(const [kind,label,icon] of [['wave','打招呼','👋'],['five','擊掌','✋'],['gift','領禮物','🎁']]){
  const b=document.createElement('button');b.type='button';
  b.innerHTML='<span aria-hidden="true">'+icon+'</span>'+label+(kind==='wave'?'<kbd>X</kbd>':'');
  b.onclick=()=>greet(kind);santaBar.append(b)
 }
 // Put hands, parcel and speech in place after the pose is known.
 function showGreeting(delta){
  if(greeting&&t-greeting.start>=lasts[greeting.kind])greeting=null;
  if(!greeting||!ready()||santaGap()>7){
   greeting=null;bubble.visible=present.visible=clap.visible=false;return
  }
  const {kind,start}=greeting,age=t-start,left=lasts[kind]-age,{x,z}=santa.position;
  if(greeting.focus){
   if(auto||walkSpeed>.12||abs(yaw-greeting.yaw)>.001)greeting.focus=false;
   else if(age<.9){
    const view=Math.atan2(x-pos.x,pos.z-z)+(fp||lookout?0:.22);
    yaw+=Math.atan2(sin(view-yaw),cos(view-yaw))*(1-Math.exp(-delta*6));greeting.yaw=yaw
   }
  }
  bubble.visible=age>.35;bubble.material.opacity=smooth((age-.35)/.3)*smooth(left/.5);
  bubble.position.set(x,4.86,z);bubble.scale.set(2.3,.575,1);
  const r=max(.01,santaGap()),ux=(pos.x-x)/r,uz=(pos.z-z)/r;
  clap.visible=kind==='five'&&age>1.25&&age<2;
  if(clap.visible){
   const u=(age-1.25)/.75;clap.position.set(x+ux*.72,4.02,z+uz*.72);clap.scale.setScalar(.3+.5*u);clap.material.opacity=1-u*u
  }
  present.visible=kind==='gift'&&age>.7&&age<4.7;
  if(present.visible){
   // From his hands to the visitor's, then it lifts and fades in size.
   const u=smooth((age-1.7)/1.1),reach=.62+(max(.62,r-.45)-.62)*u;
   present.position.set(x+ux*reach,3.5+.2*sin(pi*u)+.35*smooth((age-3.9)/.8),z+uz*reach);
   present.rotation.y=santa.rotation.y+1.2*u;
   present.scale.setScalar(max(.001,smooth((age-.7)/.4)*(1-smooth((age-3.9)/.8))))
  }
 }
 function ready(){
  return entered&&group.visible&&!document.hidden&&!ride&&!level&&zone==='out'&&!modal.open&&!audioPanel.open&&chatBox.hidden
 }
 const gap=a=>Math.hypot(a.d.position.x-pos.x,a.d.position.z-pos.z);
 function closest(){
  if(!ready())return null;
  let target=null,best=4.2;
  for(const a of rig){const r=gap(a);if(r<best){best=r;target=a}}
  return target
 }
 function offer(a){
  if(!a||eating||greeting||!ready()||gap(a)>4.2)return;
  if(auto)stopAuto();
  const {x,z}=a.d.position;
  const toward=Math.atan2(pos.x-x,pos.z-z),turn=toward-a.d.rotation.y;
  // Preserve the route phase and ease back to exactly the same pose.
  eating={a,food,start:t,turn:Math.atan2(sin(turn),cos(turn)),x,z,yaw,pitch,focus:true};
  meal.position.set(x+.69*a.scale*sin(toward),2.433,z+.69*a.scale*cos(toward));
  face=Math.atan2(x-pos.x,pos.z-z);
  feed.disabled=true;$('feedLabel').textContent='麋鹿用餐中'
 }
 feed.onclick=()=>offer(closest());
 function tap(ray){
  if(!ready()||eating||greeting)return false;
  if(santaGap()<4.2&&ray.intersectObjects(batches.slice(0,firstDeerBatch).map(b=>b[0]),false)[0]){greet('wave');return true}
  if(!closest())return false;
  const hit=ray.intersectObjects(batches.slice(firstDeerBatch).map(b=>b[0]),false)[0];
  if(!hit||gap(rig[hit.instanceId])>4.2)return false;
  offer(rig[hit.instanceId]);return true
 }
 function updateMeal(deltaTime){
  if(eating&&t-eating.start>=5.6)eating=null;
  const age=eating?t-eating.start:0;
  // Offer whichever of the two is nearer.
  const near=eating||greeting?null:closest(),sg=ready()&&!eating&&!greeting?santaGap():99;
  const santaNear=sg<3.8&&(!near||sg<gap(near));
  const show=eating?ready()&&gap(eating.a)<5:!!near&&!santaNear;
  if(santaBar.hidden!==!santaNear)santaBar.hidden=!santaNear;
  if(foodBar.hidden!==!(show&&!eating))foodBar.hidden=!(show&&!eating);
  if(feed.hidden!==!show)feed.hidden=!show;
  const done=age>=3.65,label=!eating?(food===foods[0]?'餵麋鹿飼料':'餵麋鹿'+food.name):done?eating.food.end:'麋鹿用餐中';
  if(feed.disabled!==!!eating)feed.disabled=!!eating;
  if($('feedLabel').textContent!==label)$('feedLabel').textContent=label;
  meal.visible=!!eating&&age<3.65;
  heart.visible=!!eating&&age>=3.65;
  if(!eating)return;
  const {a,x,z}=eating;
  if(eating.focus){
   if(auto||walkSpeed>.12||!ready()||abs(yaw-eating.yaw)>.001||abs(pitch-eating.pitch)>.001)eating.focus=false;
   else if(age<.88){
    const view=Math.atan2(x-pos.x,pos.z-z)+(fp||lookout?0:.22);
    const aim=fp||lookout?-Math.atan2(.65,max(2.95,gap(a))):-.245;
    const ease=1-Math.exp(-deltaTime*6);
    yaw+=Math.atan2(sin(view-yaw),cos(view-yaw))*ease;pitch+=(aim-pitch)*ease;
    eating.yaw=yaw;eating.pitch=pitch
   }
  }
  const scale=smooth(age/.32)*(1-smooth((age-1.74)/1.91));
  meal.scale.setScalar(max(.0001,scale)*a.scale);
  if(heart.visible){
   const u=(age-3.65)/1.95;
   heart.position.set(x,2.422+2.23*a.scale+.61*u,z);
   heart.scale.setScalar(.49*(1+.11*sin(u*4*pi)));
   heart.material.opacity=smooth(u*6)*smooth((1-u)*4)
  }
 }
 function step(dt){
  group.visible=entered&&pos.z> -14&&Math.hypot(pos.x,pos.z-site.plaza)<80;
  if(!group.visible||document.hidden){
   if(!feed.hidden)feed.hidden=true;
   foodBar.hidden=santaBar.hidden=true;greeting=null;bubble.visible=present.visible=clap.visible=false;
   meal.visible=heart.visible=false;if(!group.visible)eating=null;
   hush();return
  }
  t+=dt;
  // Keep the same animation time at distance, but upload fewer poses.
  const range=Math.hypot(pos.x,pos.z-site.plaza);
  if(lastFrame>=0&&t-lastFrame<(range>38?.1:range>22?.05:0))return;
  const delta=lastFrame<0?dt:t-lastFrame;lastFrame=t;
  updateMeal(delta);
  const phase=t%13,stop=smooth((phase-.15)/.83)*smooth((4.13-phase)/.89),gAge=greeting?t-greeting.start:0,
   met=greeting?smooth(gAge/.6)*smooth((lasts[greeting.kind]-gAge)/.8):0,walk=(1-stop)*(1-met);
  angle+=walk*.175*delta;
  const x=winterCourt.x+5.85*sin(angle),z=winterCourt.z+5.85*cos(angle);
  const avoid=!level ? 0.49*(1-smooth((Math.hypot(x-pos.x,z-pos.z)-.5)/1.5)):0;
  let turnTo=angle+pi/2-stop*1.44;
  if(greeting)turnTo+=(greeting.aim-turnTo)*met;
  place(santa,santaShadow,x+avoid*sin(angle),z+avoid*cos(angle),turnTo);
  const laugh=max(chuckle(t),met*.55*abs(sin(gAge*5.2))*smooth((2.6-gAge)/.8)),step=angle*27.8;
  body.position.y=.84+.024*walk*abs(sin(step))+.006*sin(2.7*t)+laugh*.021;
  body.rotation.z=.026*walk*sin(step);body.rotation.x=-.074*laugh;
  head.rotation.y=(-.29-.28*sin(t*1.57))*(1-met);head.rotation.z=.053*sin(t*1.95);
  head.rotation.x=.037*cos(step*2)-.133*laugh;jaw.rotation.x=.39*laugh;
  for(const [s,hip,knee] of legs){
   hip.rotation.x=.377*walk*s*sin(step)-.126*walk;
   knee.rotation.x=.56*walk*max(0,-s*cos(step))
  }
  for(const [s,arm,wrist] of arms){
   arm.rotation.x=-s*.33*sin(step)*walk-.055-.12*laugh;
   arm.rotation.z=s*(.236+.044*laugh);wrist.rotation.x=-.28;
   const kind=greeting?.kind,wave=max(stop*(1-met),kind==='wave'?met:0);
   if(s===1){arm.rotation.z+=wave*1.87;wrist.rotation.z=wave*(1+.41*sin(8.23*t))}
   if(kind==='five'&&s===1){
    const hit=smooth((gAge-.95)/.3)*(1-smooth((gAge-1.4)/.5));
    arm.rotation.x-=met*(1.95+.3*(1-hit));wrist.rotation.x-=met*(.62-.55*hit)
   }
   if(kind==='gift'){
    const hold=met*(1-smooth((gAge-2.9)/.8));
    arm.rotation.x-=hold*1.02;arm.rotation.z-=s*hold*.3;wrist.rotation.x-=hold*.25
   }
  }
  showGreeting(delta);
  for(const [i,a] of rig.entries()){
   const {d,scale,back,neck,muzzle,tail,lip,ears,legs,dir,rx,rz,duration,pause}=a;
   const active=eating?.a===a,age=active?t-eating.start:0;
   const easeIn=smooth(age/.89),easeOut=smooth((5.6-age)/1.21),turn=easeIn*easeOut;
   const bite=smooth((age-.67)/.88)*smooth((3.97-age)/.82);
   const cycle=duration+pause,u=(a.time+=active?0:delta)%(2*cycle),q=u%cycle;
   // Each semicircle eases over the first and last 0.8 s. At either end
   // the deer pauses to graze without sliding.
   const e=.8,v=clamp(q-pause,0,duration);
   const dist=v<e?.5*v*v/e:v>duration-e?duration-e-.5*(duration-v)**2/e:v-e*.5;
   const b=dir*pi*((u>=cycle?1:0)+dist/(duration-e));
   const speed=active?0:min(1,v/e,(duration-v)/e);
   const graze=max(bite,(1-turn)*smooth((q-.24)/1.19)*smooth((pause-.14-q)/1.23));
   const px=a.cx+rx*sin(b),pz=a.cz+rz*cos(b),heading=b+dir*pi/2;
   const shift=!level ? 0.42*speed*(1-smooth((Math.hypot(px-pos.x,pz-pos.z)-.44)/1.47)):0;
   const hold=active?easeOut:0;
   const dx=px+shift*sin(b),dz=pz+shift*cos(b);
   place(d,a.shadow,active?dx+(eating.x-dx)*hold:dx,active?dz+(eating.z-dz)*hold:dz,heading+(active?eating.turn*turn:0));
   const stride=a.stride+=delta*speed*pi*rx/(duration-e)*tau/(1.16*scale),p=t+i*17.93;
   const chew=sin(p*10.6),breath=cos(p*2.7);
   back.position.y=.976+.012*speed*sin(stride*2)+.004*breath;
   neck.rotation.y=(.245*sin(p*.99)+.132*cos(p*1.61))*(1-graze)+.083*graze*sin(p*3.4);
   neck.rotation.x=(.109+.054*cos(stride*2)+.069*sin(p*1.74))*(1-graze)+(2.32+.035*sin(p*3.63)+.011*chew)*graze;
   muzzle.rotation.x=.102-.987*graze+.049*cos(p*2.1)+.017*graze*chew;
   muzzle.rotation.z=.041*sin(p*2);lip.rotation.x=graze*(.084+.078*chew);
   ears.forEach((ear,k)=>{ear.rotation.z=(k?1:-1)*(-1.039+.24*sin(p*1.37+k));ear.rotation.y=.27*sin(p*2.1+k)+.56*max(0,cos(p*2.82+k))**22});
   tail.rotation.y=.67*sin(p*16)*max(turn,max(0,cos(p*1.8))**6);
   if(active&&age>3.65){
    const u=(age-3.65)/1.95,env=sin(pi*u),mood=eating.food.mood;
    if(mood==='hop')d.position.y+=.36*scale*abs(sin(3*pi*u));
    if(mood==='spin'){d.rotation.y+=tau*smooth(u);d.position.y+=.1*abs(sin(5*pi*u))}
    if(mood==='bow')neck.rotation.x+=.95*sin(2*pi*u)**2;
    if(mood==='sour'){neck.rotation.y+=.62*env*sin(u*26);muzzle.rotation.z+=.35*env*sin(u*26+.8);d.rotation.z=.05*env*sin(u*26)}
    else d.rotation.z=0;
    if(mood!=='sour')tail.rotation.y+=.6*env*sin(p*18)
   }else d.rotation.z=0;
   // Two-link legs track a planted hoof for 58% of the walking cycle.
   for(const {s,f,hip,knee,foot} of legs){
    const h=(stride/tau+(s<0?.5:0)+(f<0?.19:0))%1,stance=h<.58;
    const k=stance?h/.58:(h-.58)/.42;
    const reach=(stance?.5-k:smooth(k)-.5)*.665*speed+.076*graze*f*s;
    const lift=stance?0:.111*speed*sin(pi*k);
    hip.position.y=.926+.006*speed*sin(stride*2);
    const down=hip.position.y-.057-lift;
    const bend=f*Math.acos(clamp((down*down+reach*reach-.457**2-.441**2)/(2*.457*.441),-1,1));
    hip.rotation.x=-Math.atan2(reach,down)-Math.atan2(.441*sin(bend),.457+.441*cos(bend));
    knee.rotation.x=bend;foot.rotation.x=-bend-hip.rotation.x+lift*2.1
   }
  }
  root.updateMatrixWorld(true);
  for(const [o,nodes] of batches){
   for(let i=0;i<nodes.length;i++)o.setMatrixAt(i,nodes[i].matrixWorld);
   o.instanceMatrix.needsUpdate=true
  }
 }
 // Ease back for a close first-person meal. Keep the visitor and their view mode in place.
 function mealOffset(ux,uz,height){
  if(!eating?.focus||!ready())return 0;
  const age=t-eating.start,extra=max(0,2.95-gap(eating.a))*smooth(age/.7)*smooth((5.6-age)/1.2);
  let d=0;
  while(d<extra){
   const next=min(d+.15,extra);
   if(cameraBlocked(pos.x+ux*next,pos.z+uz*next,height))break;
   d=next
  }
  return d
 }
 return Object.assign(step,{cast:{santa,deer:rig.map(a=>a.d)},tap,mealOffset,hello:()=>greet('wave'),greet,pickFood:i=>pickFood(foods[i])})
}
const stepGuests=festiveGuests();

let winterStep;
collect('winter',()=>{winterStep=createWinter()});

let weatherMode=4,windTime={value:0},breeze={value:.55},cloudCover={value:.36},drift={value:0},lightLevel={value:1};
let modeNames=['自然變化','晴天','多雲','風起','飄雪'];
try{const selected=localStorage.getItem('andong-winter-weather');if(selected!==null&&modeNames[+selected])weatherMode=+selected}catch{}
function weatherMenu(){
 show('山間天氣','<p class="muted">園區與台灣時間同步，晨昏依新竹當天的日出、日落時間變化。切換天氣不影響時間。</p>');
 modeNames.forEach((label,i)=>button(label+'<em>'+['晴陰交替','晴空・微風','柔光・雲層','強風・水波','冬陽・飄雪'][i]+'</em>',()=>{weatherMode=i;try{localStorage.setItem('andong-winter-weather',i)}catch{}hide();toast('天氣 · '+label)},'item'+(i===weatherMode?' active':'')))
}
let hemi=scene.children.find(o=>o.isHemisphereLight),elapsedWeather=0;
// Each clearing has its own small swarm. Keep the park's scenery RNG unchanged.
const fireflies=(()=>{
 let seed=728459;
 const u=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const coords=[],habits=[];
 function cluster(x,y,z,r){
  for(let i=0;i<4;i++){
   const angle=u()*tau,d=r*sqrt(u());
   coords.push(x+cos(angle)*d,y+.58+u()**1.55*1.27,z+sin(angle)*d);
   habits.push(tau*u(),tau*u(),.59+.64*u(),u())
  }
 }
 // Interleave locations so the lower draw count still covers the entire trail.
 for(let pass=0;pass<2;pass++)for(const s of [-1,1]){
  for(let j=0;j<14;j++){
   const z=site.head+1.6+(j*2+pass)*2.07+u()*.89;
   let x=bridgeX(z)+s*(bridgeW(z)+1.45+u()*2.4);
   if(Math.hypot(x,z-site.tai)<6.2)x=s*6.3;
   cluster(x,0,z,1.32);
   if(j%2===0)cluster(s*(11+u()*4),0,z+1,1.85)
  }
  for(const offset of [-7.5,-1.46,1.46,7.5])
   cluster(s*(11.1+u()*1.62),2.422,site.plaza+offset,1.55)
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 g.setAttribute('habit',new T.Float32BufferAttribute(habits,4));
 const fade={value:0},size={value:1};
 const swarm=new T.Points(g,new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{glowLevel:fade,pixels:size,flightTime:windTime},
  vertexShader:`
   uniform float flightTime,glowLevel,pixels;
   attribute vec4 habit;
   varying float lightPulse,hue;
   void main(){
    float t=flightTime*habit.z,a=habit.x,b=habit.y;
    vec3 p=position;
    p.x+=.56*sin(.77*t+a)+.17*cos(1.49*t+b);
    p.z+=.61*cos(.62*t+b)+.14*sin(1.32*t+a);
    p.y+=.24*sin(1.1*t+b)+.105*cos(1.81*t+a);
    vec4 eye=modelViewMatrix*vec4(p,1.);
    float d=length(eye.xyz);
    float flash=.5+.5*sin(t*2.18+b+.55*sin(.73*t+a));
    float pulse=flash*flash*(.76+.24*sin(.92*t+a));
    lightPulse=glowLevel*(.026+1.04*pulse)*smoothstep(.8,2.8,d)*(1.-smoothstep(18.,36.,d));
    hue=habit.w;
    gl_PointSize=clamp(pixels*(.32+.14*pulse)/max(d,1.),9.,66.);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying float lightPulse,hue;
   void main(){
    vec2 q=gl_PointCoord-.5;
    float d=dot(q,q);
    vec3 tint=mix(vec3(.48,1.,.07),vec3(1.,.92,.14),hue);
    vec3 halo=tint*(.24*exp(-22.*d)+.50*exp(-115.*d));
    vec3 core=vec3(1.,1.,.65)*exp(-560.*d);
    gl_FragColor=vec4(halo+core,lightPulse);
   }`
 }));
 swarm.name='螢火蟲・蓮花池與白陽廣場';swarm.visible=false;
 scene.add(swarm);
 return function(elev){
  const f=clamp((.075-elev)/.26,0,1);
  fade.value=f*f*(3-2*f);
  swarm.visible=zone==='out'&&f>0&&pos.z> -24&&pos.z<149;
  if(!swarm.visible)return;
  size.value=$('view').height||innerHeight;
  g.setDrawRange(0,g.attributes.position.count/(mobile||lite?2:1))
 }
})();
// Taiwan civil date, independent of the viewing device's time zone.
// NOAA solar equations (gml.noaa.gov/grad/solcalc/solareqns.PDF).
// Evaluate at local noon once per date for Hsinchu, using a standard horizon.
const daylightOnly=false;
let sunWindow;
function hsinchuSun(dateIndex){
 if(sunWindow?.dateIndex===dateIndex)return sunWindow;
 const dateMs=dateIndex*86400000,year=new Date(dateMs).getUTCFullYear();
 const jan=Date.UTC(year,0,1),g=tau*(dateMs-jan)/(Date.UTC(year+1,0,1)-jan);
 const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
 const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g);
 const rad=pi/180,lat=24.8*rad;
 const arc=Math.acos(clamp((cos(90.833*rad)-sin(lat)*sin(dec))/(cos(lat)*cos(dec)),-1,1))/rad*4;
 const noon=720-4*(120.97-120)-eq;
 return sunWindow={dateIndex,rise:noon-arc,set:noon+arc}
}
function parkTime(ms){
 const local=ms+28800000,dateIndex=Math.floor(local/86400000);
 const minutes=(local-dateIndex*86400000)/60000,minute=Math.floor(minutes);
 const {rise,set}=hsinchuSun(dateIndex);
 // Stretch the existing lighting arc over today's daylight and night intervals.
 const hour=minutes>=rise&&minutes<set?6+12*(minutes-rise)/(set-rise):(18+12*((minutes-set+1440)%1440)/(1440-set+rise))%24;
 const theta=(hour-6)*pi/12,elev=sin(theta),east=cos(theta);
 const ramp=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q)};
 const day=ramp(-.135,.26,elev);
 const twilight=1-ramp(.015,.26,abs(elev+.012));
 const period=minute<Math.round(rise)-35||minute>=Math.round(set)+35?'夜晚':minute<Math.round(rise)+90?'清晨':minute<660?'上午':minute<780?'正午':minute<Math.round(set)-45?'午後':'黃昏';
 const pad=x=>String(x).padStart(2,'0');
 return {hour,minute,day,twilight,elev,east,period,time:pad(Math.floor(minute/60))+':'+pad(minute%60)}
}
const parkCycle=(()=>{
 const dial=$('parkClock'),ambient=scene.children.find(o=>o.isAmbientLight);
 const ridge=zones.out.children.slice(0,4).map(o=>[o.material,o.material.color.clone()]);
 const glow=new T.Color(0xffb466),nightSky=new T.Color(0x799acb),nightGround=new T.Color(0x997e80);
 const daySky=new T.Color(0xe6f4ff),dayGround=new T.Color(0xf1d8be),nightKey=new T.Color(0x91baff);
 const midnight=new T.Color(0x1b3151),dawn=new T.Color(0xffb186),sunset=new T.Color(0xf69877);
 const softGlow=new T.Color(),haze=new T.Color(),fixedLight=ambient?.color.clone(),nightAmbient=new T.Color(0xabbfef);
 let minute=-1,shadowAt=-1,stamp=-1,cycle;
 // Low-profile lights along the existing rail posts, stairs and perimeter.
 // One geometry for the light points, one for their soft pools on the walkway.
 const points=[],pools=[],uv=[],groundColor=[];
 function lantern(x,y,z,r,ground,brightness){
  points.push(x,y,z);
  if(!r)return;
  for(const [u,v] of [[-1,-1],[-1,1],[1,1],[-1,-1],[1,1],[1,-1]]){
   pools.push(x+u*r,ground,z+v*r);uv.push(u,v);groundColor.push(brightness)
  }
 }
 for(const s of [-1,1]){
  for(let i=0;i<50;i+=4){
   const z=site.head+i*1.2,x=bridgeX(z)+s*bridgeW(z);
   if(Math.hypot(x,z-site.tai)>4.8)lantern(x,1.04,z,1.78,.028,.18)
  }
  for(let i=0;i<11;i++)lantern(19.74*s,2.468,11.6+i*2.31,1.7,2.429,.17);
  for(let i=0;i<16;i+=2){
   const h=.15*(i+1),z=site.foot-(i+.5)*.5;
   for(const x of [4.55,9.45])lantern(x*s,h+.061,z,.245,h+.023,.31)
  }
 }
 for(const side of [-1,1])for(let j=0;j<16;j++){
  const a=tau*j/16;lantern(side*winterCourt.x+4.57*winterCourt.scale*sin(a),2.83,winterCourt.z+4.57*winterCourt.scale*cos(a),1.66,2.431,.195)
 }
 function geom(p){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));return g
 }
 const g=geom(pools);
 g.setAttribute('poolUV',new T.Float32BufferAttribute(uv,2));
 g.setAttribute('strength',new T.Float32BufferAttribute(groundColor,1));
 const lamp={value:0},scale={value:1};
 const blend={depthWrite:false,transparent:true,blending:T.AdditiveBlending};
 const spill=new T.Mesh(g,new T.ShaderMaterial({...blend,uniforms:{lamp},
  vertexShader:'attribute vec2 poolUV;attribute float strength;varying vec2 q;varying float power;void main(){q=poolUV;power=strength;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float lamp;varying vec2 q;varying float power;void main(){float f=max(0.,1.-length(q));gl_FragColor=vec4(1.,.61,.23,power*lamp*f*f);}'
 }));
 const lamps=new T.Points(geom(points),new T.ShaderMaterial({...blend,uniforms:{lamp,scale},
  vertexShader:'uniform float scale;void main(){vec4 v=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*v;gl_PointSize=clamp(scale/max(1.,-v.z),3.,80.);}',
  fragmentShader:'uniform float lamp;void main(){vec2 q=gl_PointCoord-.5;float d=dot(q,q);float f=exp(-130.*d)+.42*exp(-19.*d);gl_FragColor=vec4(1.,.766,.39,lamp*f);}'
 }));
 lamps.name='夜燈・迎啟橋與白陽廣場';spill.name='夜燈・暖光';scene.add(spill,lamps);
 return function(ms){
  const sec=Math.floor(ms/1000);
  if(stamp!==sec){cycle=parkTime(ms);stamp=sec}
  const {day,twilight,elev,east,period,time}=cycle;
  if(minute!==cycle.minute){
   minute=cycle.minute;dial.textContent='台灣時間 '+period+' '+time;
   dial.setAttribute('datetime',time);dial.setAttribute('aria-label','台灣時間 '+period+' '+time);
   dial.dataset&&(dial.dataset.phase=day<.18?'night':twilight>.42?'dusk':'day')
  }
  const indoor=zone!=='out'&&zone!=='gallery'&&zone!=='upper';
  if(!daylightOnly)fireflies(elev);
  const transition=daylightOnly?clamp(elev/.065,0,1):1;
  const warmth=softGlow.copy(sunset).lerp(dawn,.5+.5*Math.sign(east)*transition);
  parkDay.value=day;parkDusk.value=twilight;
  // Low seasonal arc above the hills. Use one direction for sky, reflections and shadows.
  const snowSun=weatherMode===4;
  winterSky.value=snowSun?1:0;
  if(snowSun){
   const heading=Math.atan2(east,.934*elev)-.34*elev;
   const height=.358*elev,span=Math.sqrt(1-height*height);
   solarDir.value.set(span*sin(heading),height,-span*cos(heading))
  }else solarDir.value.set(east,elev*.83,-elev*.558).normalize();
  // Use the brighter body as the directional source. It fades before crossing the horizon.
  const strength=clamp(abs(elev)*6,0,1);
  sunDir.copy(solarDir.value).multiplyScalar(elev>=0?1:-1);sunDir.y=max(.12,sunDir.y);sunDir.normalize();
  sun.position.copy(sun.target.position).addScaledVector(sunDir,130);
  if(!mobile&&!lite&&(shadowAt<0||abs(ms-shadowAt)>=10000||ms<shadowAt)){
   renderer.shadowMap.needsUpdate=true;shadowAt=ms
  }
  const weather=1.15-cloudCover.value*(.68+.091*sin(elapsedWeather*.34));
  lightLevel.value=weather*(.13+.87*day);
  sun.intensity=(snowSun?1.12:1)*weather*(.19+2.02*day)*(.05+.95*strength)*transition;
  sun.color.setRGB(1,.849+cloudCover.value*.144,.637+cloudCover.value*.37).lerp(glow,twilight).lerp(nightKey,(1-day)*(1-twilight));
  if(snowSun)sun.color.lerp(warmth,.09+.19*twilight);
  hemi.intensity=indoor?1.55:.72+day*(.9+cloudCover.value*.085)+.17*twilight;
  hemi.color.copy(daySky).lerp(nightSky,indoor?0:1-day).lerp(warmth,indoor?0:twilight*.33);
  hemi.groundColor.copy(dayGround).lerp(nightGround,indoor?0:1-day).lerp(glow,indoor?0:twilight*.41);
  if(ambient){ambient.intensity=indoor?.38:.17+.21*day;ambient.color.copy(fixedLight).lerp(nightAmbient,indoor?0:1-day)}
  haze.setRGB(.59,.72,.79);
  if(snowSun)haze.setRGB(.79,.824,.855);
  haze.lerp(midnight,1-day).lerp(warmth,.51*twilight);
  scene.fog?.color.copy(haze);scene.background.copy(haze);
  for(const [m,c] of ridge)m.color.copy(c).multiplyScalar(.093+.907*day).lerp(haze,twilight*.17);
  lamp.value=clamp(1.16-day*1.36,0,1);
  scale.value=($('view').height||innerHeight)*.39;
  lamps.visible=spill.visible=!indoor&&lamp.value>.005&&pos.z> -14
 }
})();

function forecast(dt){
 elapsedWeather+=dt;let t=elapsedWeather,q=weatherMode,cloud=[.44-.33*cos(t*.052),.07,.89,.53,.295+.065*sin(t*.047)][q],wind=[.59+.48*sin(.112*t),.21,.52,1.83,.51][q]*(1+.13*sin(t*1.48));
 let ease=1-Math.exp(-dt*1.35);cloudCover.value+=(cloud-cloudCover.value)*ease;breeze.value+=(wind-breeze.value)*ease;
 drift.value+=dt*(.028+.118*breeze.value);windTime.value=t;
 parkCycle(Date.now());
}
function windMaterial(m,amount){
 m.onBeforeCompile=s=>{s.uniforms.wt=windTime;s.uniforms.wv=breeze;
 s.vertexShader='uniform float wt,wv;\n'+s.vertexShader.replace('#include <project_vertex>',`
 vec4 bPos=instanceMatrix*vec4(transformed,1.);
 float wphase=wt*1.52+bPos.z*.87+bPos.x*.31;
 bPos.x+=${amount.toFixed(4)}*wv*(sin(wphase)+.33*sin(wphase*2.38))*(.38+.062*max(0.,bPos.y));
 vec4 mvPosition=modelViewMatrix*bPos;gl_Position=projectionMatrix*mvPosition;`)};
 m.customProgramCacheKey=()=>('wind'+amount)
}
windMaterial(foliage,.118);windMaterial(dense,.073);
Object.assign(sky.material.uniforms,{showNight,cloudCover,drift,winterSky,parkDay,parkDusk,solarDir,parkLightDir,skyNoise:{value:cloudTile()}});

// Bake the near cypresses and curving deck once. R = water, G = boardwalk.
// Rays are parallel, so both surfaces share a single small two-channel texture.
function projectedShade(){
 const w=256,h=384,data=new Uint8Array(w*h*2);
 const sx=-sunDir.x/sunDir.y,sz=-sunDir.z/sunDir.y;
 function stamp(x,z,r,alpha,tree){
  const u=(x+32)*4-.5,v=(z-30)*4-.5,s=r*4,scale=1/(s*s);
  for(let y=max(0,Math.ceil(v-s));y<=min(h-1,v+s);y++)
   for(let j=max(0,Math.ceil(u-s));j<=min(w-1,u+s);j++){
    const f=1-((j-u)**2+(y-v)**2)*scale;
    if(f<=0)continue;
    const ix=2*(j+y*w),a=alpha*min(1,f*(tree?1.55:4));
    if(a>data[ix])data[ix]=a;
    if(tree&&a>data[ix+1])data[ix+1]=a
   }
 }
 for(const [x,z,height,baseY] of nearGrove){
  for(let i=0;i<45;i++){
   const t=i/45,y=t*height+baseY+.66;
   const r=t<.19?.24:height*.18*(1.12-t)**.71*(1+.18*sin(28*i+z));
   stamp(x+y*sx,z+y*sz,r,158+46*cos(8*i+x),true)
  }
 }
 for(let i=0;i<=300;i++){
  const z=site.head+.2*i;
  stamp(bridgeX(z)+.58*sx,z+.58*sz,bridgeW(z)+.1,246,false)
 }
 stamp(.66*sx,site.tai+.66*sz,5.04,250,false);
 const tex=new T.DataTexture(data,w,h,T.RGFormat);
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
 return {value:tex}
}
const pondShade=projectedShade();
for(const material of [woodA,woodB]){
 material.customProgramCacheKey=()=> 'andong-path-1';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{pondShade,lightLevel});
  shader.fragmentShader='uniform sampler2D pondShade;\nuniform float lightLevel;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 deckPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
   vec2 deckUV=(deckPos.xz+vec2(32.56,-28.16))/vec2(64.,96.);
   float shade=texture2D(pondShade,deckUV).g;
   outgoingLight*=1.-vec3(.51,.46,.37)*shade*lightLevel;
   #include <opaque_fragment>`)
 }
}
let waterU=lake.material.uniforms;Object.assign(waterU,{pondShade,breeze,drift,lightLevel,parkLightDir,parkDay,useMirror:{value:0}});
lake.material.fragmentShader=`uniform vec3 parkLightDir;uniform float parkDay;uniform sampler2D reflection,pondShade;uniform float clock,breeze,drift,lightLevel,useMirror;varying vec4 uvp;varying vec3 wp;
void main(){
 vec2 p=wp.xz;float t=clock*.83+drift*4.;
 vec3 eye=normalize(cameraPosition-wp);
 float a=sin(p.x*3.13+p.y*1.6-t+1.2*sin(p.y*2.8+t*.42));
 float b=sin(p.y*8.6-p.x*2.07+t*1.39+a);
 float c=sin(dot(p,vec2(8.72,14.3))+b*1.24-t*2.1);
 float d=sin(p.x*15.1-p.y*21.3-t*2.67+c);
 float k=.014+.033*breeze;
 vec3 normal=normalize(vec3(k*(a+.52*c+.31*d),1.,k*(b*.79+c*.39+d*.29)));
 vec3 r=reflect(-eye,normal);float facing=clamp(dot(normal,eye),0.,1.);
 float fresnel=.13+.76*pow(1.-facing,3.3);
 vec3 ref=mix(vec3(.073,.136,.102),vec3(.63,.77,.9),smoothstep(-.04,.84,r.y+.11*a));
 if(useMirror>.5){vec2 uv=uvp.xy/max(.01,uvp.w)*.5+.5;uv+=normal.xz*vec2(.38,.79);float border=smoothstep(0.,.08,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));ref=mix(ref,texture2D(reflection,clamp(uv,.002,.998)).rgb,border*.92);}
 vec3 deep=mix(vec3(.009,.078,.071),vec3(.063,.248,.183),.51+.19*sin(p.y*.38+a*.29)+.15*b+.09*c);
 float alignment=clamp(dot(r,${sunGLSL}),0.,1.); float glint=.22*smoothstep(.955,1.,alignment)+2.08*smoothstep(.996,1.,alignment);

 vec2 shadeUV=(p+vec2(32.,-30.))/vec2(64.,96.);
 float cover=texture2D(pondShade,shadeUV).r*smoothstep(30.,36.,p.y);
 vec3 baseWater=mix(deep,ref,fresnel)*(.58+.49*lightLevel)*mix(vec3(.12,.22,.38),vec3(1.),parkDay);
 baseWater*=1.-vec3(.54,.46,.37)*cover*lightLevel;
 gl_FragColor=vec4(baseWater+vec3(1.,.755,.41)*glint*(lightLevel*lightLevel+.045*(1.-parkDay))*(1.-cover),1.);
 #include <colorspace_fragment>
}`;
function flowers(){
 let pad=new T.CircleGeometry(1,22,.12,tau-.24);pad.rotateX(-pi/2);let p=pad.attributes.position;
 for(let i=1;i<p.count;i++)p.setY(i,.122+.061*sin(i*2.53));pad.computeVertexNormals();
 let leavesMat=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide,map:tex(128,128,c=>{c.fillStyle='#e0e8cd';c.fillRect(0,0,128,128);c.strokeStyle='#fffde2';c.lineWidth=1.4;for(let j=0;j<16;j++){let a=j*tau/16;c.beginPath();c.moveTo(64,64);c.lineTo(64+cos(a)*64,64+sin(a)*64);c.stroke()}})});
 let petal=new T.PlaneGeometry(1,1,3,4),attr=petal.attributes.position;
 for(let i=0;i<attr.count;i++){let v=attr.getY(i)+.5,u=attr.getX(i);attr.setXYZ(i,u*.66*(.12+sin(v*pi)**.68),v*.68+.4*u*u,v*.85+.11*sin(v*pi))}petal.computeVertexNormals();
 let silk=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide}),center=plain(0xffcc45),stem=mat(0x517035);
 windMaterial(silk,.051);windMaterial(leavesMat,.036);
 let shade=plain(0x0e332a,{transparent:true,opacity:.56,depthWrite:false}),disc=new T.CircleGeometry(1,13);disc.rotateX(-pi/2);
 let count=0;
 for(let s of [-1,1])for(let n=0;n<35;n++){
 let z=50+1.62*n+rr(-.61,.61),x=bridgeX(z)+s*(bridgeW(z)+rr(.72,3.9));
 if(Math.hypot(x,z-site.tai)<5)x=s*5.9;
 for(let j=0;j<(mobile?10:15);j++){
 let a=rr(0,tau),d=rr(.08,1.65),xx=x+cos(a)*d,zz=z+sin(a)*d,r=rr(.169,.449);
 if(inBridge(xx,zz)||Math.hypot(xx,zz-site.tai)<4.77)continue;
 let y=rr(-.634,-.543);add(pad,leavesMat,xx,y,zz,r,r,r,a,false,new T.Color(pick([0x599436,0x6f9e41,0x337144,0x498b46,0x92ae41])));add(disc,shade,xx+.025,-.65,zz,r*1.08,1,r*1.08,a,false);
 if(j>2)continue;
 let top=y+rr(.204,.57),sz=rr(.14,.245),bud=rand()<.24;
 cyl(stem,xx,(top-.66)/2,zz,.011,top+.66,0,false);count++;
 if(bud){add(ball,silk,xx,top,zz,.059,.124,.058,a,false,new T.Color(0xed6597));continue}
 for(let k=0;k<14;k++){let b=tau*(k%8)/8+(k>7?.41:0),q=new T.Quaternion().setFromEuler(new T.Euler(k>7?-.52:.12,b,0,'YXZ'));
 add(petal,silk,xx,top,zz,sz,sz,sz,q,false,new T.Color(k<8?0xf293ad:0xffdfec))}
 add(ball,center,xx,top+.061,zz,sz*.27,.043,sz*.27,0,false)
 }}
 return count
}
let lotusCount=0;collect('lotusPatch',()=>lotusCount=flowers());zones.out.add(zones.lotusPatch);delete zones.lotusPatch;


const icons={bow:'M6.3 9.6a2.65 2.65 0 1 1-5.3 0 2.65 2.65 0 1 1 5.3 0ZM7.7 7.2l3-2.3a2.7 2.7 0 0 1 3.4.1l5.3 5.1v10.5M15.3 20.6v-8.4L12 9.4l-1.4 5.1-4.2.3',people:'M15 20v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2M12 7a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0M16 4a3.5 3.5 0 010 7M18 14q4 1 4 6',mute:'M3 9h4l5-5v16l-5-5H3ZM16 10l5 5m0-5-5 5',sound:'M3 9h4l5-5v16l-5-5H3ZM16 9q3 3 0 6M19 6q6 6 0 12',expand:'M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5',help:'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 116 1c0 2-3 2-3 4M12 17v.4',diamond:'M12 1l10 11-10 11L2 12ZM12 7l4 5-4 5-4-5Z',map:'M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3ZM8 3v15m8-12v15',mouse:'M5 9a7 7 0 0114 0v6a7 7 0 01-14 0ZM12 6v4',person:'M16 7a4 4 0 11-8 0 4 4 0 018 0M4 21v-2a6 6 0 016-6h4a6 6 0 016 6v2Z',compass:'M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',eye:'M3 7h4l2-3h6l2 3h4v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',walk:'M16 4a2 2 0 11-4 0 2 2 0 014 0M5 12l2-4 5-1 4 5h4M12 7l-2 7 5 3 1 5M10 14l-2 5-4 2',home:'M2 11l10-9 10 9M5 9v12h5v-7h4v7h5V9',close:'M5 5l14 14M19 5L5 19',book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5Q17 3 12 6v14'};
function icon(i){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg>'}
document.querySelectorAll('[data-i]').forEach(o=>o.innerHTML=icon(o.dataset.i));
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');clearTimeout(lastTip);lastTip=setTimeout(()=>$('toast').classList.remove('show'),2800)}
function updateTask(){routeState=station();$('drawWords').hidden=routeState!==10;let next=[...journey,15].find(i=>!visited.has(i))??-1;$('progress').textContent='參訪手札　'+visited.size+' / '+stops.length;$('mission').textContent=next<0?'參訪圓滿':(next==routeState?'認識':'前往')+stops[next][0];updateGuideLabel(guideNearby())}
let modal=$('panel'),body=$('body'),speech;
function silence(){if(speech){let a=speech;speech=null;a.cancel()}}
function hide(){travelerRows.clear();modal.close();closeGuide()}
function show(title,html,sub='安東彌勒山'){leaveLens();releaseLook();displayTools(false);releaseTalk();held.clear();axis=[0,0];look=[0,0];closeGuide();body.innerHTML='<span class="small">'+sub+'</span><h2>'+title+'</h2>'+html;if(!modal.open)modal.showModal();modal.scrollTop=0}
$('close').onclick=hide;modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide()}};
function button(s,f,cls='item',parent=body){let el=document.createElement('button');el.className=cls;el.innerHTML=s;el.onclick=f;parent.append(el);return el}
const photoBase='https://greenmail1011.github.io/andong/';
const photos={"hero":"assets/hero.webp","bridge":"game/bridge-20261222.webp","trees":"assets/trees-bridge.jpg","waterfall":"assets/waterfall.webp","buddha":"assets/buddha.webp","hall":"assets/hall.webp","stairs":"assets/stairs.webp","zen":"assets/zen.webp","welcome":"assets/welcome.webp","temple":"assets/temple.webp","corridor":"assets/corridor.webp","heritage":"assets/heritage.webp","culture":"assets/culture.webp","museum":"assets/museum.webp","conference":"assets/conference.webp","history":"assets/history.webp"};
const fieldPhotos={"hero": ["aerial", "aerial2", "aerial3"], "waterfall": ["waterfall"], "corridor": ["corridor"], "family": ["family1", "family2"], "lounge": ["lounge"], "hall": ["stage", "fans", "balcony"], "conference": ["conference"], "heritage": ["heritage"], "huaien": ["huaien"], "elevator2": ["elevator2"], "elevator3": ["elevator3"], "roof": ["roof"]},fieldPhotoNames={"aerial": "彌勒山全景", "aerial2": "白陽廣場與母殿", "aerial3": "母殿後方空拍", "waterfall": "觀瀑階梯", "corridor": "三樓外圍廊道", "family1": "親子故事館全景", "family2": "親子故事館閱讀區", "lounge": "講師休息室", "stage": "龍華廳舞台", "fans": "龍華廳肯式大吊扇", "balcony": "龍華廳二樓環形看台", "conference": "國際會議廳前排桌席", "heritage": "聖脈源流館", "huaien": "懷恩堂外觀", "elevator2": "二樓東側電梯口・道務分佈圖", "elevator3": "三樓東西側電梯口", "roof": "護山寶頂"};
function fieldPhoto(k){const src='real-20261219/'+k+'.webp';return '<a class="real" href="'+src+'" target="_blank" rel="noopener"><img src="'+src+'" alt="'+fieldPhotoNames[k]+'" loading="lazy" decoding="async"><span>'+fieldPhotoNames[k]+' · 2026/12/19 實景</span></a>'}
const dec28Views={buddha:[[47,'正面'],[48,'右前方'],[49,'右側'],[50,'右後方'],[51,'背面'],[52,'左後方'],[53,'左側'],[54,'左前方']],stairs:[[45,'正門全景'],[46,'正門懸挑鋼構']]};
function dec28Photo(n,name){const src='real-20261228/IMG_98'+n+'.webp';return '<a class="real" href="'+src+'" target="_blank" rel="noopener"><img src="'+src+'" alt="'+name+'" loading="lazy" decoding="async"><span>'+name+' · 實景</span></a>'}
function photo(key){if(dec28Views[key])return dec28Views[key].map(([n,name])=>dec28Photo(n,name)).join('');if(fieldPhotos[key])return fieldPhotos[key].map(fieldPhoto).join('');if(!photos[key])return '';return '<a class="real" href="'+(key==='bridge'?'bridge-20261222.jpg':photoBase+photos[key])+'" target="_blank" rel="noopener"><img src="'+mediaUrl(photos[key].split('/').pop())+'" alt="'+(key==='bridge'?'迎啟橋實景空拍（2026/12/22）':'導覽實景照片')+'" loading="eager"><span>查看原圖　·　安東彌勒山導覽</span></a>'}
$('task').onclick=$('mapBtn').onclick=map;$('guide').onclick=guide;$('home').onclick=()=>{walkTo(0);fp=false;$('camera').firstElementChild.classList.remove('on')};$('camera').onclick=changeView;$('auto').onclick=()=>{displayTools(false);toggleAuto()};
$('help').onclick=()=>{
show('操作說明','<div id="settings"></div>'+'<p>靠近東側電梯，點下方「電梯・螺旋梯」或按 E，可選樓層或沿螺旋梯步行。用左搖桿或點地面移動，拖曳畫面轉動視角。需要雙搖桿時可在上方開啟右側視角搖桿。電腦按滑鼠右鍵或 L 可鎖定視角控制，按 Esc 放開游標。WASD 移動，V 切換第一、第三人稱。按 P 或點「許願」可截圖留言。按 B 鞠躬，數字 1～5 依序揮手、合十、鼓掌、比讚、歡呼，移動時收回動作。按 6 放煙火，每次間隔 12 秒。手機請從右上角選單點「動作」。走進三樓母殿後，可點「抽老師的話」或按 T 靜心讀一句慈訓。手機首次在場景或搖桿操作時會嘗試全螢幕，橫放自動收起遊戲選單。手機往上滑抬頭、往下滑低頭，往左右滑就向該方向轉。預設快跑，輕推搖桿可慢行。也可用方向鍵環視。</p><p>按 G 自動漫遊，M 搜尋地點或旅人暱稱。開啟「自動導覽」後，經過導覽員會播放原聲和短字幕，走遠後聲音漸弱。可在上方工具列開關自動導覽，或在此選「僅首次」。點導覽員或站名可從頭聽、選重點或查看照片。E 切換本站介紹，按 C 或點線上人數，選一位同行旅人「走到身旁」。抵達就會停下，途中可用 WASD 或搖桿接手，Enter 開啟下方聊天，按住空白鍵說話、放開關麥，點下方麥克風可持續開麥，R 步行回起點。</p><p>沿 S 形橋走向觀瀑階梯，從水景左右兩側登階。穿過大廣場，沿清水模牆內側的左右階梯向上，在中央平台會合後轉向母殿。地圖可帶你步行到各站。每站答對一題即可收錄手札。</p><p class="muted">本版依導覽網站、安東道場參訪紀錄、《安東彌勒山整體意涵與母殿概述》、主殿區配置圖與屋頂剖面照片重建。動線、室內陳設與聲音為模擬，部分照片為建設期間紀錄。語音來自安東彌勒山原站的 Yui 配音。</p>');
body.append(document.querySelector('#entry .credits').cloneNode(true));
let settings=$('settings');
 const modeButton=button('',()=>{
  setGuideMode((narrationMode+1)%guideModes.length);syncMode()
 },'item',settings);
 const resetGuides=button('重設首次語音導覽　'+heard.size+' / 16',()=>{
  heard.clear();encounter.clear();try{localStorage.removeItem(heardKey)}catch{}
  hide();toast('已重設首次語音導覽')
 },'item',settings);
 function syncMode(){
  modeButton.innerHTML='語音導覽　'+guideModes[narrationMode]+'<em>切換</em>';
  resetGuides.style.display=narrationMode===1?'':'none'
 }
 syncMode();
 button('山間天氣　'+modeNames[weatherMode]+'<em>切換</em>',weatherMenu,'item',settings);
 carolSetting(settings);aimSetting(settings);fieldSetting(settings);
button('畫質　'+(lite?'省電流暢':'自動調整')+'<em>切換</em>',()=>{tune(lite?'auto':'eco');hide();toast(lite?'已切換省電流暢':'已恢復自動畫質')},'item',settings);
button((displayFPS?'隱藏':'顯示')+'即時幀率'+(fpsSample?'　'+fpsSample+' FPS':''),()=>{displayFPS=!displayFPS;$('meter').hidden=!displayFPS;hide()},'item',settings)
};
let attemptedFull=false;
async function wideScreen(automatic){
 let doc=document,root=doc.documentElement;
 try{
 if(doc.fullscreenElement||doc.webkitFullscreenElement){if(!automatic)await (doc.exitFullscreen||doc.webkitExitFullscreen).call(doc);return}
 let request=root.requestFullscreen||root.webkitRequestFullscreen;
 if(!request||doc.fullscreenEnabled===false&&!root.webkitRequestFullscreen)throw Error();
 await request.call(root,{navigationUI:'hide'})
 }catch{if(!automatic)toast('目前瀏覽器無法切換全螢幕，橫放仍可收起遊戲選單')}
}
$('full').onclick=()=>wideScreen(false);
function enterTouch(e){
 if(!entered||attemptedFull||modal.open||e.pointerType==='mouse'||(e.target!==view&&!$('stick').contains(e.target)&&!$('aim').contains(e.target)))return;
 attemptedFull=true;if(!matchMedia('(display-mode: standalone)').matches&&!navigator.standalone)wideScreen(true)
}
window.addEventListener('pointerup',enterTouch,true);window.addEventListener('touchend',enterTouch,true);

let audioCtx,volume,fallPan,sound=true;
// The login score and the in-world carols have independent controls.
const carolLabels=['輕柔','清晰','關閉'];
let carolStatus,carolMode=0,carolBuffer,carolLoading=false,carolSource,carolGain,carolLevel=-1,carolNext=0,carolOffset=0,carolStart=0;
try{const i=Number(localStorage.getItem('andong-carols'));if(carolLabels[i])carolMode=i}catch{}
function carolSetting(parent){
 const b=button('',openMixer,'item',parent);
 function label(){
  const state=!sound?'已靜音':carolMode===2?'已關閉':carolSource&&audioCtx?.state==='running'?'播放中':carolLoading?'載入中…':'調整';
  b.innerHTML='跨年樂曲與音量<em>'+carols[songIndex][0]+'・'+state+'</em>'
 }
 carolStatus=label;
 label()
}
function stopCarols(){
 if(!carolSource)return;
 const t=audioCtx.currentTime;
 carolOffset=(carolOffset+t-carolStart)%carolBuffer.duration;
 carolGain.gain.cancelScheduledValues(t);
 carolGain.gain.setTargetAtTime(0,t,.045);carolSource.onended=null;carolSource.stop(t+.26);
 carolSource=null;carolLevel=-1;carolNext=0;playlistUI()
}
// Keep the same opening phrase and soft attack if the audio download fails.
function localCarol(a,index=0){
 const rate=24000,beat=60/[70,62,80,90][index],count=16;
 const buf=a.createBuffer(1,Math.round(count*beat*rate),rate);
 const out=buf.getChannelData(0);
 function ring(at,n,volume){
  const f=tau*440*2**((n-69)/12),start=Math.round(at*beat*rate);
  for(let j=0;j<rate*4;j++){
   const t=j/rate,u=f*t;
   const envelope=(1-Math.exp(-t/.018))**2*min(1,4*(4-t));
   out[(start+j)%out.length]+=volume*envelope*((.79*sin(u)+.21*sin(u*1.0013))*Math.exp(-1.29*t)+.145*sin(u*2.003)*Math.exp(-2.6*t)+.074*sin(u*2.71)*Math.exp(-4.7*t))
  }
 }
 const line=[
  [[0,76],[2,79],[3,81],[4,79],[7,76],[8,74],[10,76],[11,74],[12,72]],
  [[0,72],[1.5,74],[2,76],[4,79],[6,76],[8,74],[9,72],[10,69],[12,67]],
  [[0,67],[1,69],[2,72],[3,74],[4,76],[7,74],[8,72],[9,74],[10,76],[11,79],[12,81]],
  [[0,79],[1,76],[1.5,79],[2,81],[4,84],[5.5,81],[6,79],[8,76],[9,79],[10,81],[11,79],[12,76],[13,74],[14,72]]
 ][index];
 for(const [at,n] of line)ring(at,n,.28);
 const stride=4;
 const harmony=[[48,60,64],[45,57,60],[41,57,60],[48,60,64]];
 harmony.forEach(([root,third,fifth],i)=>{ring(i*stride,root,.14);ring(i*stride+.5,third,.095);ring(i*stride+1.5,fifth,.095)});
 return buf
}
// Only the active song and the next song are kept in memory.
const carols=[
 ['天燈祈願','lantern'],['燈火平安','peace'],['心願升空','rise'],['新年曙光','dawn']
];
let songIndex=0,repeatOne=false,carolRequest=null,upcoming=null,shortVersion=false;
const trackSelect=$('songPick'),singleSong=$('singleSong'),allSongs=$('allSongs');
function loadPlaylist(){
 try{
  const stored=JSON.parse(localStorage.getItem('andong-christmas-list'));
  songIndex=max(0,carols.findIndex(song=>song[1]===stored?.track));
  repeatOne=stored?.single===true
 }catch{}
}
function savePlaylist(){
 try{localStorage.setItem('andong-christmas-list',JSON.stringify({track:carols[songIndex][1],single:repeatOne}))}catch{}
}
function playlistUI(){
 trackSelect.value=String(songIndex);
 singleSong.setAttribute('aria-pressed',String(repeatOne));
 allSongs.setAttribute('aria-pressed',String(!repeatOne));
 const state=!sound?'總音量已靜音':carolMode===2?'音樂已關閉':carolLoading?'載入中…':carolSource&&audioCtx?.state==='running'?(shortVersion?'播放中・簡奏版':'播放中'):'待播放';
 $('songState').textContent=state;
 carolStatus?.()
}
function repeatSong(one){
 repeatOne=one;
 if(carolSource)carolSource.loop=one;
 if(one&&upcoming){upcoming.abort.abort();upcoming=null}
 savePlaylist();playlistUI()
}
function selectCarol(index,manual=true){
 if(!Number.isInteger(index)||index<0||index>=carols.length)return;
 if(manual&&sound)audioCtx?.resume?.()?.catch(()=>{});
 stopCarols();
 if(carolRequest)carolRequest.abort.abort();
 carolRequest=null;carolLoading=false;
 if(index!==songIndex){carolBuffer=null;shortVersion=false}
 songIndex=index;carolOffset=0;carolNext=0;
 if(upcoming&&upcoming.index!==index){upcoming.abort.abort();upcoming=null}
 if(manual)savePlaylist();
 playlistUI();updateCarols()
}
function moveSong(step,manual=true){selectCarol((songIndex+step+carols.length)%carols.length,manual)}
loadPlaylist();
trackSelect.innerHTML=carols.map(([name],i)=>'<option value="'+i+'">'+(i+1)+'　'+name+'</option>').join('');
trackSelect.onchange=()=>selectCarol(Number(trackSelect.value));
$('songBack').onclick=()=>moveSong(-1);
$('songNext').onclick=()=>moveSong(1);
singleSong.onclick=()=>repeatSong(true);
allSongs.onclick=()=>repeatSong(false);
function requestSong(a,index){
 const abort=new AbortController();
 const job={index,abort};
 job.promise=(async()=>{
  const timer=setTimeout(()=>abort.abort(),11000);
  try{
   const response=await fetch('./crystal-'+carols[index][1]+'.mp3',{signal:abort.signal});
   if(!response.ok)return null;
   return await a.decodeAudioData(await response.arrayBuffer())
  }catch{return null}
  finally{clearTimeout(timer)}
 })();
 return job
}
async function fetchCarols(a){
 if(carolBuffer||carolLoading||!a?.decodeAudioData||!window.fetch)return;
 const job=upcoming?.index===songIndex?upcoming:requestSong(a,songIndex);
 upcoming=null;carolRequest=job;carolLoading=true;playlistUI();
 const decoded=await job.promise;
 if(job!==carolRequest)return;
 shortVersion=!decoded;
 carolBuffer=decoded||localCarol(a,songIndex);
 carolRequest=null;carolLoading=false;carolNext=0;playlistUI()
}
function onCarolEnd(source){
 if(source!==carolSource)return;
 carolSource=null;carolLevel=-1;carolOffset=0;carolNext=0;
 if(!repeatOne)moveSong(1,false);
 else updateCarols()
}

function updateCarols(){
 const a=audioCtx;
 if(!entered||!a?.decodeAudioData||!window.fetch)return;
 if(!sound||carolMode===2){stopCarols();return}
 if(a.state!=='running')return;
 const t=a.currentTime;
 if(t<carolNext)return;
 carolNext=t+.12;
 if(!carolBuffer){if(!carolLoading)fetchCarols(a);return}
 const near=clamp(1-treeDistance(pos.x,pos.z)/43,0,1);
 let duck=!!speech||me.speaker?.userData.active;
 if(!duck)for(const p of peers.values())if(p.talking&&distanceTo(p)<12){duck=true;break}
 const level=(.29*mixLevels.music/100)*(zone==='out'?.7+.3*near:.37)*(duck?.135:1);
 let fade=duck?.09:audioPanel.open?.045:.48;
 if(!carolSource){
  carolSource=a.createBufferSource();carolGain=a.createGain();
  carolSource.loop=repeatOne;carolSource.buffer=carolBuffer;
  const source=carolSource;source.onended=()=>onCarolEnd(source);
  carolGain.gain.setValueAtTime(0,t);carolSource.connect(carolGain).connect(parkOutput(a,'music'));
  carolStart=t;carolSource.start(t,carolOffset);fade=.34;playlistUI()
 }
 if(!repeatOne&&!upcoming&&carolBuffer.duration-carolOffset-(t-carolStart)<8){
  upcoming=requestSong(a,(songIndex+1)%carols.length)
 }
 if(Math.abs(level-carolLevel)>(audioPanel.open?.00001:.002)){
  carolLevel=level;carolGain.gain.setTargetAtTime(level,t,fade)
 }
}
// Carols keep playing in a background tab. Animation frames stop there, so a
// slow timer carries on with preloading and the next song.
setInterval(()=>{if(document.hidden)updateCarols()},500);
window.addEventListener('pagehide',stopCarols);

// Short, cached mono phrases. Silence between calls costs no oscillators or timers.
const fieldNames=['輕柔','清晰','關閉'],fieldCache=new Map();
let fieldMode=0,fieldBus,fieldCheck=0,birdAt=0,cricketAt=0,fieldTarget=0;
try{let saved=Number(localStorage.getItem('andong-field'));if(fieldNames[saved])fieldMode=saved}catch{}
function fieldSetting(parent){
 const b=button('',()=>{
  fieldMode=(fieldMode+1)%3;
  try{localStorage.setItem('andong-field',String(fieldMode))}catch{}
  fieldCheck=0;updateField();label()
 },'item',parent);
 function label(){b.innerHTML='蟲鳴鳥叫　'+fieldNames[fieldMode]+'<em>切換</em>'}
 label()
}
function fieldClip(id){
 if(fieldCache.has(id))return fieldCache.get(id);
 const hz=22050,bird=id<3;
 const buf=audioCtx.createBuffer(1,Math.ceil((bird?1.42:3.6)*hz),hz),out=buf.getChannelData(0);
 function note(start,len,f0,f1,arc,amp){
  let phi=0,offset=Math.round(hz*start),count=Math.floor(len*hz);
  for(let j=0;j<count&&j+offset<out.length;j++){
   const u=j/count,t=j/hz;
   const freq=f0+(f1-f0)*u+arc*4*u*(1-u)+(bird?32:48)*sin(95*t);
   phi+=tau*freq/hz;
   const envelope=sin(pi*u)*(1-.44*u);
   out[j+offset]+=amp*envelope*(sin(phi)+(bird?.13:.07)*sin(2*phi+.36)+.052*sin(1.016*phi))
  }
 }
 if(bird){
  const phrases=[
   [[0,.126,1800,2860,390,.82],[.148,.18,2740,1520,330,1],[.49,.107,1780,2610,240,.62],[.618,.168,2570,1590,308,.74]],
   [[0,.211,1350,2030,398,.75],[.31,.223,1420,2190,426,1],[.63,.292,2190,1320,205,.84],[1.13,.123,1380,1750,223,.45]],
   [[0,.088,2310,3040,230,.58],[.121,.105,2400,3100,216,.78],[.25,.238,2860,1730,524,1],[.79,.092,2230,3010,280,.51],[.91,.178,2790,1610,293,.66]]
  ];
  for(const args of phrases[id])note(...args)
 }else{
  const f=id===3?3990:4430;
  for(let j=0;j<6;j++){
   const delay=j*(id===3?.55:.614)+.037*sin(j*3.7);
   for(let k=0;k<(id===3?5:4);k++)
    note(delay+.045*k,.035,f-115,f+17,64,(.55+.22*sin(j*1.64)+.11*cos(k*2))*sin(pi*(j+.6)/6.2))
  }
 }
 fieldCache.set(id,buf);return buf
}
function fieldCall(id,x,z,strength){
 const a=audioCtx,src=a.createBufferSource(),amp=a.createGain();
 const dx=x-pos.x,dz=z-pos.z,dist=max(1,Math.hypot(dx,dz));
 src.buffer=fieldClip(id);src.playbackRate.value=.92+.15*Math.random();
 amp.gain.value=strength*(.72+.28*Math.random())/(1+dist*.022);
 src.connect(amp);
 const pan=a.createStereoPanner?.();
 if(pan){
  pan.pan.value=.72*(dx*cos(yaw)+dz*sin(yaw))/dist;
  amp.connect(pan).connect(fieldBus)
 }else amp.connect(fieldBus);
 src.onended=()=>{src.disconnect();amp.disconnect();pan?.disconnect()};
 src.start()
}
function fieldExposure(){
 const r=Math.hypot(pos.x,pos.z-cz);
 if(zone==='upper')return .59*clamp((r-21)/3,0,1);
 if(zone==='gallery')return .65*clamp((r-25)/5,0,1);
 if(zone!=='out')return 0;
 return (.35+.65*clamp((pos.z-15)/35,0,1))*clamp((r-21)/8,0,1)
}
function hushField(){
 fieldCheck=birdAt=cricketAt=fieldTarget=0;
 if(fieldBus){fieldBus.gain.cancelScheduledValues(audioCtx.currentTime);fieldBus.gain.value=0}
}
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)hushField()});
function updateField(){
 if(!entered||!sound||document.hidden||audioCtx?.state!=='running')return;
 const t=audioCtx.currentTime;
 if(t<fieldCheck)return;
 fieldCheck=t+.14;
 let amount=fieldMode===2?0:fieldExposure()*(fieldMode===1?1.85:1);
 if(carolSource&&mixLevels.music>0)amount*=.59;
 if(amount){
  let duck=!!speech||me.speaker?.userData.active;
  if(!duck)for(let p of peers.values())if(p.talking&&distanceTo(p)<RANGE){duck=true;break}
  if(duck)amount*=.21;
  if(!fieldBus){
   fieldBus=audioCtx.createGain();fieldBus.gain.value=0;fieldBus.connect(parkOutput(audioCtx,'ambience'))
  }
 }
 if(amount!==fieldTarget){
  fieldBus.gain.setTargetAtTime(amount,t,amount<fieldTarget?.16:.65);fieldTarget=amount
 }
 if(!amount){birdAt=cricketAt=0;return}
 if(!birdAt){birdAt=t+.75;cricketAt=t+1.7}
 // Calls originate from alternating sides of the trail, at different distances.
 const side=()=>Math.random()<.5?-1:1;
 if(parkDay.value>.32&&t>=birdAt){
  fieldCall(Math.floor(Math.random()*3),side()*(11+Math.random()*12),pos.z+Math.random()*35-19,.036*parkDay.value);
  birdAt=t+4+Math.random()*6.7
 }
 if(t>=cricketAt){
  fieldCall(Math.random()<.5?3:4,side()*9,pos.z+Math.random()*15-8,.014+.007*(1-parkDay.value));
  cricketAt=t+4.2+Math.random()*3.5
 }
}

// Each source spans the impact line at the base of one cascade.
function cascadeGain(x,z,l,area){
 if(l!==0||area!=='out')return 0;
 const dx=max(0,abs(x)-3.66);
 let power=0;
 for(const at of impactLines){
  const dz=z-at,range=dz<0?5.25:6.5;
  const proximity=clamp(1-Math.hypot(dx,dz)/range,0,1);
  power+=proximity**2*(3-2*proximity)
 }
 return .067*min(1,power*.69)
}
function updateFallSound(){
 const t=audioCtx.currentTime;
 let loudness=cascadeGain(pos.x,pos.z,level,zone);
 if(speech)loudness*=.52;
 volume.gain.setTargetAtTime(loudness*(.96+.04*sin(t*1.77)*cos(t*.89)),t,.105);
 if(fallPan&&loudness){
  const x=clamp(pos.x,-3.6,3.6)-pos.x,z=clamp(pos.z,impactLines[0],impactLines[2])-pos.z;
  fallPan.pan.setTargetAtTime(.68*(x*cos(yaw)+z*sin(yaw))/max(1.6,Math.hypot(x,z)),t,.1)
 }
}
function prepareSound(){
 if(volume)return;
 let Constructor=window.AudioContext||window.webkitAudioContext;
 if(!Constructor)return;
 let a=audioCtx??=new Constructor();
 let buf=a.createBuffer(1,a.sampleRate*5,a.sampleRate),ch=buf.getChannelData(0);
 for(let i=0;i<ch.length;i++)ch[i]=2*Math.random()-1;
 let noise=a.createBufferSource(),filter=a.createBiquadFilter();
 noise.buffer=buf;noise.loop=true;filter.type='lowpass';filter.frequency.value=1270;
 if(a.createStereoPanner)fallPan=a.createStereoPanner();
 volume=a.createGain();volume.gain.value=0;noise.connect(filter).connect(volume);
 if(fallPan)volume.connect(fallPan).connect(parkOutput(a,'ambience'));else volume.connect(parkOutput(a,'ambience'));
 noise.start();




}
// Local playback only. Each AudioContext keeps a separate set of output gains.
// The microphone and its outbound stream never pass through these nodes.
const mixerKey='andong-mixer-v1';
const mixLevels={master:100,music:[57,100,0][carolMode]??57,ambience:100,guide:100,visitors:100};
let restoreMaster=100;
function loadMix(){
 try{
  const saved=JSON.parse(localStorage.getItem(mixerKey));
  for(const key of Object.keys(mixLevels)){
   const n=saved?.[key];
   if(Number.isInteger(n)&&n>=0&&n<=100)mixLevels[key]=n
  }
  if(Number.isInteger(saved?.restore)&&saved.restore>0&&saved.restore<=100)restoreMaster=saved.restore
 }catch{}
 sound=mixLevels.master>0;
 carolMode=mixLevels.music===0?2:mixLevels.music===100?1:0
}
loadMix();
const mixNodes=new Map();
function outputLevel(channel){
 return mixLevels.master*.01*(channel==='music'||channel==='entry'?1:mixLevels[channel]*.01)
}
function parkOutput(ctx,channel){
 let channels=mixNodes.get(ctx);
 if(!channels){channels=new Map();mixNodes.set(ctx,channels)}
 if(!channels.has(channel)){
  const gain=ctx.createGain();gain.gain.value=outputLevel(channel);gain.connect(ctx.destination);channels.set(channel,gain)
 }
 return channels.get(channel)
}
function applyMix(){
 for(const [ctx,channels] of mixNodes)for(const [key,node] of channels){
  const level=outputLevel(key);
  node.gain.cancelScheduledValues(ctx.currentTime);
  node.gain.setTargetAtTime(level,ctx.currentTime,.018)
 }
 speech?.refreshVolume?.()
}
const audioPanel=$('audioPanel'),mixButton=$('mixButton');
function paintMix(){
 for(const key of Object.keys(mixLevels)){
  const range=$('mix-'+key),value=mixLevels[key];
  if(range.value!==String(value))range.value=String(value);
  range.setAttribute('aria-valuetext',value+'%');
  $('read-'+key).textContent=value+'%'
 }
 $('entryLevel').value=String(mixLevels.master);
 $('entryLevel').setAttribute('aria-valuetext',mixLevels.master+'%');
 $('entryPercent').textContent=mixLevels.master+'%';
 $('muteAll').textContent=sound?'全部靜音':'解除靜音';
 $('mixStatus').textContent=sound?'只調整你聽到的聲音，麥克風收音不變。':'目前已靜音，拉高總音量即可恢復。';
 mixButton.title='跨年樂曲與音量 ('+mixLevels.master+'%)';
 $('mixPercent').textContent=mixLevels.master+'%';
 playlistUI()
}
function setMix(key,value){
 if(!Object.hasOwn(mixLevels,key)||!Number.isFinite(value))return;
 const previous=sound;
 mixLevels[key]=clamp(Math.round(value),0,100);
 if(mixLevels.master>0)restoreMaster=mixLevels.master;
 sound=mixLevels.master>0;
 if(key==='music')carolMode=mixLevels.music===0?2:mixLevels.music===100?1:0;
 try{localStorage.setItem(mixerKey,JSON.stringify({...mixLevels,restore:restoreMaster}))}catch{}
 if(sound){
  try{prepareSound();if(audioCtx?.state!=='running')audioCtx?.resume().catch(()=>{})}catch{}
 }else if(previous){hushField();stopCarols()}
 applyMix();
 carolNext=0;fieldCheck=0;
 if(entered){updateCarols();updateField()}
 soundUI()
}
function toggleMix(){setMix('master',sound?0:restoreMaster)}
for(const key of Object.keys(mixLevels))$('mix-'+key).oninput=e=>setMix(key,Number(e.target.value));
$('entryLevel').oninput=e=>setMix('master',Number(e.target.value));
$('muteAll').onclick=toggleMix;
function openMixer(){
 if(audioPanel.open)return;
 releaseLook();releaseTalk();held.clear();axis=[0,0];look=[0,0];
 paintMix();audioPanel.showModal();audioPanel.scrollTop=0
}
mixButton.onclick=openMixer;
$('mixDone').onclick=()=>audioPanel.close();
audioPanel.onclick=e=>{
 if(e.target!==audioPanel)return;
 const r=audioPanel.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)audioPanel.close()
};

const audioButton=$('audio');
function soundUI(){
 audioButton.innerHTML=icon(sound?'sound':'mute');
 audioButton.classList.toggle('on',sound);
 audioButton.setAttribute('aria-pressed',String(sound));
 audioButton.title=sound?'全部靜音':'解除靜音';paintMix()
}
function unlockSound(e){
 if(!sound||document.hidden||audioCtx?.state==='running'||audioButton.contains(e.target)||(!entered&&$('forestMusic').contains(e.target)))return;
 try{prepareSound();if(audioCtx)audioCtx.resume().catch(()=>{})}catch{}
}
for(const ev of ['pointerdown','pointerup','touchend','keydown','click'])window.addEventListener(ev,unlockSound,{capture:true,passive:true});
audioButton.onclick=()=>{toggleMix();toast(sound?'已恢復音量 '+mixLevels.master+'%':'已全部靜音')};
window.addEventListener('pagehide',()=>{if(audioCtx)audioCtx.suspend().catch(()=>{})});
window.addEventListener('pageshow',()=>{if(sound&&audioCtx)audioCtx.resume().catch(()=>{})});
try{prepareSound()}catch{}
soundUI();
let mc=$('mini').getContext('2d');
const footSamples=new Map(),previousStep={};
function footBuffer(type,side){
 let clips=recordings[type],offset=type==='stone'?3*side:0,total=type==='stone'?3:clips.length,tag=type+offset;
 let i=Math.floor(Math.random()*(total-(previousStep[tag]===undefined?0:1)));
 if(i>=previousStep[tag])i++;previousStep[tag]=i;
 let key=type+(offset+i);if(footSamples.has(key))return footSamples.get(key);
 const bytes=atob(clips[offset+i]),buf=audioCtx.createBuffer(1,bytes.length,22050),a=buf.getChannelData(0);
 for(let j=0;j<bytes.length;j++){let v=255-bytes.charCodeAt(j),x=(((v&15)*8+132)<<((v>>4)&7))-132;a[j]=(v&128?-x:x)/32768}
 footSamples.set(key,buf);return buf
}
function footstep(z,speed,side){
 if(!sound||!volume||audioCtx?.state!=='running'||document.hidden||modal.open||speed<.15)return;
 let type=(zone==='out'&&z>=site.head&&z<site.gate&&abs(pos.x)<9)||['culture','museum','family'].includes(zone)||stageName(pos.x,z,level)?'wood':'stone';
 let a=audioCtx,source=a.createBufferSource(),gain=a.createGain();
 source.buffer=footBuffer(type,side);source.playbackRate.value=.972+Math.random()*.05+(speed>4?.035:0);
 gain.gain.value=(zone==='upper'?.118:zone==='out'?.205:.178)*clamp(.61+speed*.12,.55,1.22)*(.88+Math.random()*.19);
 source.connect(gain);
 if(a.createStereoPanner){let pan=a.createStereoPanner();pan.pan.value=side?.134:-.134;gain.connect(pan).connect(parkOutput(a,'ambience'))}else gain.connect(parkOutput(a,'ambience'));
 if(zone!=='out'&&a.createDelay){
 let echo=a.createDelay(.2),returnGain=a.createGain(),filter=a.createBiquadFilter();filter.frequency.value=2100;
 echo.delayTime.value=zone==='hall'?.085:zone==='upper'?.072:.037;returnGain.gain.value=zone==='hall'?.16:.094;gain.connect(echo).connect(filter).connect(returnGain).connect(parkOutput(a,'ambience'))
 }
 source.start()
}
const landscape=matchMedia('(orientation: landscape) and (max-height: 540px), (orientation: landscape) and (pointer: coarse)');
let expanded=false;
// Capture only the current WebGL scene. Keep HUD, speech and identities out of the report.
function wishCanvas(source,width,height){
 const k=min(1,1536/max(width,height)),c=document.createElement('canvas');
 c.width=max(1,Math.round(width*k));c.height=max(1,Math.round(height*k));
 c.getContext('2d').drawImage(source,0,0,c.width,c.height);return c
}
function wishJPEG(c){
 for(const q of [.84,.68,.5,.34]){
  const v=c.toDataURL('image/jpeg',q);
  if(v.startsWith('data:image/jpeg;base64,/9j/')&&v.length<=1300000)return v
 }
 throw Error('請改用較小的圖片')
}
function wishSnapshot(){
 const hidden=[];
 for(const p of [me,...Array.from(peers.values(),v=>v.player)]){
  for(const o of [p.tag,p.speaker,p.balloon])if(o?.visible){hidden.push(o);o.visible=false}
 }
 try{
  updatePond(performance.now(),true);
  renderer.render(scene,cam);return wishCanvas(view,view.width,view.height)
 }finally{for(const o of hidden)o.visible=true}
}
function wishID(){
 return Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join('')
}
async function wishImage(file){
 if(!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type)||file.size>12582912)throw Error('請選擇 12 MB 以內的照片');
 const img=new Image(),url=URL.createObjectURL(file);
 try{
  img.src=url;await img.decode();
  if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>52000000)throw Error();
  return wishJPEG(wishCanvas(img,img.naturalWidth,img.naturalHeight))
 }catch{throw Error('無法讀取這張照片，請改用 JPG 或 PNG')}finally{URL.revokeObjectURL(url)}
}
function openWish(){
 if(!entered||modal.open)return;
 let source;
 try{source=wishSnapshot()}catch{toast('截圖失敗，請稍後再試');return}
 const version=document.querySelector('meta[name="version"]').content;
 const place=travelerPlace({tx:pos.x,tz:pos.z,level});
 const location=place+' · '+(level+1)+'F　('+pos.x.toFixed(2)+', '+pos.z.toFixed(2)+')　視角 '+Math.round(yaw*180/pi)+'° / '+Math.round(pitch*180/pi)+'°';
 show('園區許願箱',`<section id="wishBox">
  <div><canvas id="wishShot" aria-label="遊戲截圖，點一下可圈選位置"></canvas>
  <div class="wishRow"><small>點圖可標示位置</small><button id="wishClear" hidden>取消標記</button></div></div>
  <div><label>希望這裡怎麼改進？<textarea id="wishText" rows="3" maxlength="800" placeholder="例如：這裡的樓梯應該從左右兩側上去。" required></textarea></label>
  <div class="wishRow"><button id="wishAdd" class="wishFile">＋ 附參考照片</button><small>最多 2 張，每張 12 MB</small></div>
  <input id="wishFiles" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple hidden>
  <div id="wishRefs"></div></div>
  <div class="wishSend"><small>僅管理員可查閱截圖、留言、附圖與遊戲位置。請避開個人資料。</small>
  <div id="wishStatus" role="status"></div><button class="primary" id="wishSend">送出許願</button></div>
 </section>`,'');
 body.querySelector('.small').textContent=place+'　·　v'+version;
 const box=$('wishBox'),shot=$('wishShot'),note=$('wishText'),send=$('wishSend'),status=$('wishStatus'),pick=$('wishFiles'),add=$('wishAdd'),clear=$('wishClear'),refs=$('wishRefs');
 const images=[];let busy=false,processing=false,id=wishID(),at=Date.now();
 shot.width=source.width;shot.height=source.height;
 const ctx=shot.getContext('2d'),reset=()=>{ctx.drawImage(source,0,0);clear.hidden=true};
 reset();
 function changed(){id=wishID();at=Date.now();status.textContent=''}
 note.oninput=changed;
 clear.onclick=()=>{if(!busy){reset();changed()}};
 shot.onclick=e=>{
  if(busy)return;
  const rect=shot.getBoundingClientRect(),x=(e.clientX-rect.left)*shot.width/rect.width,y=(e.clientY-rect.top)*shot.height/rect.height;
  reset();changed();clear.hidden=false;
  const r=min(shot.width,shot.height)*.06;
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.lineWidth=max(4,r*.18);ctx.strokeStyle='#153530';ctx.stroke();
  ctx.lineWidth=max(2,r*.1);ctx.strokeStyle='#ffda67';ctx.stroke()
 };
 function state(){
  note.readOnly=busy;send.disabled=busy||processing;clear.disabled=busy;add.disabled=busy||processing||images.length>=2;
  send.textContent=busy?'傳送中…':'送出許願';
  refs.replaceChildren();
  images.forEach((url,i)=>{
   const b=document.createElement('button'),img=new Image();img.src=url;img.className='wishThumb';img.alt='參考照片 '+(i+1);
   b.append(img,'移除');b.disabled=busy||processing;b.onclick=()=>{images.splice(i,1);changed();state()};refs.append(b)
  })
 }
 add.onclick=()=>pick.click();
 pick.onchange=async()=>{
  const files=Array.from(pick.files);pick.value='';
  if(!files.length||busy||processing)return;
  if(files.length+images.length>2){status.textContent='最多可附 2 張照片，請重新選擇';return}
  processing=true;state();status.textContent='正在處理照片…';
  try{for(const file of files){images.push(await wishImage(file));changed()}}
  catch(e){status.textContent=e.message}
  finally{processing=false;state()}
 };
 send.onclick=async()=>{
  if(busy||processing)return;
  if(!note.value.trim()){status.textContent='請先寫下你的建議';note.focus();return}
  busy=true;state();status.textContent='正在送到管理員的許願箱…';
  const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),45000);
  try{
   const data={id,at,note:note.value.trim(),version,location,images:[wishJPEG(shot),...images]};
   const res=await fetch('https://andong-wishes.harrypottter.chatgpt.site/submit',{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(data),credentials:'omit',referrerPolicy:'no-referrer',signal:ctrl.signal});
   if(res.status!==201||(await res.json()).code!=='saved')throw Error();
   if(!box.isConnected||!modal.open){toast('許願已送達');return}
   show('許願已送達','<p>謝謝你幫忙讓園區更貼近實景。</p><p class="muted">回報編號　#'+id.slice(-8)+'</p>','安東彌勒山');
   button('繼續遊園',hide,'primary')
  }catch{
   busy=false;state();status.textContent='尚未確認送達，請檢查網路後重試。';
   if(!box.isConnected||!modal.open)toast('許願未確認送達')
  }finally{clearTimeout(timer)}
 }
}
$('wish').onclick=openWish;

function displayTools(open){
 if(open&&cardStop>=0&&!guidePage.hidden)$('foldGuide').onclick();expanded=open;$('hud').classList.toggle('expanded',open);
 $('tools').setAttribute('aria-expanded',String(open));$('tools').setAttribute('aria-label',open?'收起工具列':'顯示工具列');
 $('tools').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(open?'M6 6l12 12M18 6L6 18':'M4 6h16M4 12h16M4 18h16')+'"/></svg>'
}
$('tools').onclick=()=>displayTools(!expanded);
if(landscape.addEventListener)landscape.addEventListener('change',()=>displayTools(false));else landscape.addListener?.(()=>displayTools(false));
function portrait(f,c){
return '<svg viewBox="0 0 68 88" aria-hidden="true"><ellipse fill="#061d2733" cx="34" cy="85" rx="23" ry="3"/><path fill="#14212e" d="M24 77h7v8H20q0-4 4-4ZM44 77h-7v8h11q0-4-4-4Z"/><path fill="#29374b" d="'+(f?'M23 43h22l6 35H17Z':'M20 42h28l-3 38h-9l-2-28-2 28h-9Z')+'"/><path fill="#e7b08a" d="M13 48h6v10h-6zM49 48h6v10h-6Z"/><path fill="#'+colors[c].toString(16)+'" d="'+(f?'M23 26l11-3 11 3 9 6 2 20-7 1-4-17-1 4 3 12H21l3-12-1-4-4 17-7-1 2-20Z':'M14 29l20-6 20 6 3 23h-8l-2-17 1 19H20l1-19-2 17h-8Z')+'"/><path fill="#fff" d="M25 25h18l-9 15Z"/><path fill="#1b304a" d="'+(f?'M23 40h22v3H23Z':'M32 28h4l1 13-3 4-3-4ZM25 25l7 17-10-11 2-1-3-2ZM43 25l-7 17 10-11-2-1 3-2Z')+'"/><ellipse fill="#342622" cx="34" cy="15" rx="11" ry="12"/>'+(f?'<circle fill="#362622" cx="34" cy="6" r="6"/><path stroke="#c38d49" stroke-width="2" d="M25 9l19-5"/><circle cx="45" cy="4" r="2" fill="#efc67e"/><circle cx="34" cy="32" r="2" fill="#dea944"/>':'')+'<path fill="#edbd96" d="M25 15q5 0 11-6 2 5 7 6c0 15-18 15-18 0"/><path stroke="#432a21" stroke-width="1.5" d="M30 16v1m8-1v1m-6 4q2 1 4 0"/></svg>'
}
$('avatar').onclick=()=>{
 show('我的角色','<label>同行暱稱<input id="nick" maxlength="12" autocomplete="off"></label><div class="row" id="gender"></div><p>外套顏色</p><div class="row" id="palette"></div>');
 $('nick').value=name;let kind=styleId,chosen=[2,0];chosen[kind]=suit;
 let options=['男 (乾道)','女 (坤道)'].map((title,i)=>button('',()=>{kind=i;paint()},'item',$('gender')));
 let palette=outfits.map((s,i)=>{let b=button('<span style="border:1px solid #fff4;background:#'+colors[i].toString(16)+';border-radius:50%;width:17px;height:17px"></span>'+s,()=>{chosen[kind]=i;paint()},'item',$('palette'));b.style.cssText='width:46%;margin:0;flex:auto';return b});
 function paint(){options.forEach((b,i)=>{b.innerHTML=portrait(i,chosen[i])+(i?'女 (坤道)':'男 (乾道)')+'<small>'+(i?'盤髮・收腰長裙':'短髮・西裝長褲')+'</small>';b.classList.toggle('active',i===kind);b.setAttribute('aria-pressed',String(i===kind))});palette.forEach((b,i)=>b.classList.toggle('active',chosen[kind]===i))}
 paint();button('套用角色',()=>{name=$('nick').value.trim().slice(0,12)||name;styleId=kind;me.appearance(kind);nameplate(me,name);suit=chosen[kind];me.coat.color.set(colors[suit]);save();session?.send?.();refresh();hide();toast((kind?'坤道':'乾道')+' · '+outfits[suit]+' 外套')},'primary')
};



// Each excerpt is kept separate from the reflection written for the walk.
const teacherBooks=[
 ['師尊慈語 · 修道修心篇 (一)','https://honlostemple.org/index.php/chanting/291-master-words'],
 ...[67,68,69,71,72,80,73].map((n,i)=>['濟公活佛慈訓 ('+'一二三四五六七'[i]+')','https://taolibrary.com/category/category52/c520'+n+'.htm']),
 ['道義常識選輯 · 仙佛聖訓','https://www.guangji.org.tw/download/道義常識選輯.pdf#page=6']
];
const teacherWords=[
 [0,'道在日常生活當中','今天吃飯、掃地或待人接物時，哪一件小事值得我多用一點心？'],
 [0,'從小圓滿，成就大圓滿','心裡那件大事，今天可以先完成哪一小步？'],
 [1,'學道的第一個要件是：誠心、敬意。','下一次與人交談時，我能否放下手邊的事，專心聽他說完？'],
 [1,'真心用事，那就是道心。','回想最近一次伸手相助，當時心中最初的念頭是什麼？'],
 [2,'外弗欺人，內不欺己。','有哪件事，我願意先對自己坦白？'],
 [3,'有一顆美的心，看萬物、萬人都是美、都是善。','身邊那位和我意見不同的人，有什麼長處值得我學習？'],
 [4,'感恩的心最美。','今天有誰默默替我做了件事，還沒聽見我的感謝？'],
 [4,'把心靜下來，許多妙智慧就自然產生。','讓呼吸慢下來。再想想剛才的煩惱，有沒有看見另一種做法？'],
 [6,'好好善用自己的人生吧！','若今天多出半小時，我最想留給誰，或留給什麼事？'],
 [6,'只要守住自己的心念，那就是修道了。','下次心急時，我能先停一停，再選一句溫和的話嗎？'],
 [7,'真正的感恩，要產生報恩的行為。','想起一位曾經扶持我的人，這星期我能為他做些什麼？'],
 [8,'以慈悲心養道氣　以柔軟心養和氣','有哪一句急著說出口的話，換個語氣會讓對方更容易聽進去？']
];
let waitingWords=[],lastWord;
function nextWord(){
 if(!waitingWords.length){
  waitingWords=teacherWords.slice();
  for(let i=waitingWords.length-1;i>0;--i){
   const j=Math.floor(Math.random()*(i+1));
   [waitingWords[i],waitingWords[j]]=[waitingWords[j],waitingWords[i]]
  }
  if(waitingWords[waitingWords.length-1]===lastWord)waitingWords.unshift(waitingWords.pop())
 }
 return lastWord=waitingWords.pop()
}
function drawWords(){
 if(!entered||modal.open||!chatBox.hidden||level!==2||station()!==10)return;
 if(auto)stopAuto();
 const [book,quote,thought]=nextWord(),[source,url]=teacherBooks[book];
 const link=url.includes('#')?url:url+'#:~:text='+encodeURIComponent(quote);
 show('老師的話','<article id="heartNote" aria-live="polite">'+
  '<blockquote>'+quote+'</blockquote><div class="byline">濟公老師慈訓節錄</div>'+
  '<a target="_blank" rel="noopener noreferrer" href="'+link+'">'+source+' ↗</a>'+
  '<div class="reflect"><b>留給自己的提問</b><p>'+thought+'</p></div>'+
  '<button id="returnHall">回到母殿</button></article>','安東彌勒山　·　三樓母殿');
 $('returnHall').onclick=hide
}
$('drawWords').onclick=drawWords;
$('bow').onclick=motionMenu;

const domeSpot='迎啟橋賞穹頂',domePoint=[0,site.tai,0,0,.206];
const circuitTitle='迎啟橋出發・環山一圈',backTrailTitle='環山步道・後山穿越';
function backTrailRoute(){
 const westFirst=pos.x<=0,points=[[-34,3],[-34,-55],[-21,woodlandZ(-21)],[0,woodlandZ(0)],[21,woodlandZ(21)],[34,-55],[34,3]];
 if(!westFirst)points.reverse();
 const path=[];let last=null;
 for(const p of points){const dest=[...p,0],leg=plan(dest,false,null,last);if(!leg.length)return [];path.push(...leg);last=dest}
 return path;
}
function circuitRoute(){
 const path=[];let last=null;
 for(const waypoint of [[0,112],[-34,112],[-34,3],[-34,-55],[-21,woodlandZ(-21)],[0,woodlandZ(0)],[21,woodlandZ(21)],[34,-55],[34,3],[34,112],[0,112]]){
  const dest=[...waypoint,0],leg=plan(dest,false,null,last);
  if(!leg.length)return [];
  path.push(...leg);last=dest
 }
 return path
}
const walkExtras=[
 [circuitTitle,[0,112,0,0]],
 ...floorText.map((title,l)=>[title+'東側電梯・螺旋梯',[22.4,cz,l,pi/2,-.085]]),
 ['蓮花池西岸步道',[-site.bank,site.tai,0,pi/2]],['蓮花池東岸步道',[site.bank,site.tai,0,-pi/2]],
 ['護山寶頂 (示意)',[5.1,cz-29.7,2,0,.02]],['無憂園後側觀景步道',[0,cz-35.1,2,-2.53]],
 ['無憂園西側採光井',[-13,cz-33.39,2,pi-.24]],['無憂園東側採光井',[13,cz-33.39,2,pi+.24]],
 ['龍華廳舞台',[0,hallZ-8.85,0,pi,-.18]],['國際會議廳舞台',[0,cz-21.12,0,0,-.12]],
 ['龍華廳二樓環形看台',[0,cz+12.36,1,0,-.32]],
 ['國際會議廳一樓前排',[0,cz-23,0,pi]],['國際會議廳二樓左側入口',[...rearPoint(-.312,33.55),1,pi/2]],['國際會議廳二樓右側入口',[...rearPoint(.312,33.55),1,-pi/2]],
 ['二樓懸臂梯交會平台',[0,grand.foot+.43,1,0,.028]],['正面大樓梯上方',[0,grand.top-.68,2,pi,-.46]],['回望迎啟橋',[0,16.37,1,pi,-.17]],
 ['觀瀑階梯上方大廣場',[0,site.plaza+4.2,0,0]],['清水模牆左側樓梯口',[-18.5,10.8+stairOffset,0,.3]],['清水模牆右側樓梯口',[18.5,10.8+stairOffset,0,.81]],
 ['迎啟橋入口道路',[0,112,0,0]],['西側環山路',[-34,3,0,0]],['主殿後方步道',[0,woodlandZ(0)+.9,0,pi]],['環山步道西段',[-21,woodlandZ(-21),0,pi/2]],['環山步道林間段',[0,woodlandZ(0),0,0]],['環山步道東段',[21,woodlandZ(21),0,-pi/2]],['東側環山路',[34,3,0,pi]]
];
function map(){
 show('步行前往','<input id="walkSearch" type="search" autocomplete="off" aria-label="搜尋步行目的地" placeholder="搜尋地點或旅人暱稱"><p class="muted">選地點沿路前往，或直接點場景地面。按 WASD 或推動搖桿可接手。</p>','參訪手札　'+visited.size+' / '+stops.length);
 button(icon('walk')+'步行賞佛<em>沿石座繞行一周</em>',tourJade,'item');
 if(meeting){
  const cancel=button('',()=>{stopAuto();hide();toast('已停止步行')},'item active');
  cancel.textContent='停止走向 '+meeting.peer.name+' 身旁'
 }
 const peopleButton=button(icon('people')+'同行旅人<em>選人步行</em>',neighbors);
 peopleButton.hidden=!peers.size;
 const search=$('walkSearch'),groups=[];
 const group=title=>{
  let h=document.createElement('p');h.className='small';h.textContent=title;body.append(h);
  let items=[];groups.push([h,items]);return items
 };
 const results=group('同行旅人'),peopleTitle=groups[0][0],peopleMatches=new Map();
 peopleTitle.hidden=true;
 function updateMatches(){
  for(const [k,item] of peopleMatches)if(peers.get(k)!==item.peer){
   item.el.remove();peopleMatches.delete(k)
  }
  results.length=0;
  for(const [key,peer] of peers){
   let item=peopleMatches.get(key);
   if(!item){
    const el=document.createElement('button'),label=document.createElement('span'),action=document.createElement('em');
    el.type='button';el.className='item meetRow';el.hidden=true;
    action.textContent='走到身旁';el.append(label,action);
    el.onclick=()=>meetTraveler(key,peer);
    peopleTitle.after(el);item={el,label,peer};peopleMatches.set(key,item)
   }
   const title=peer.name+' · '+travelerPlace(peer);
   if(item.label.textContent!==title)item.label.textContent=title;
   item.el.disabled=!Number.isFinite(distanceTo(peer));
   results.push([item.el,peer.name])
  }
 }
 const winterItems=group('白陽廣場');
 const wallButton=button(icon('walk')+'聖誕許願牆<em>看祝福</em>',()=>treePost.menu(),'item',body);
 winterItems.push([wallButton,'聖誕許願牆 查詢 許願卡 祝福 掛卡']);
 const gatherButton=button(icon('walk')+'樹下集合<em>步行到樹旁空位</em>',walkToGathering,'item',body);
 winterItems.push([gatherButton,'樹下集合 聖誕樹 耶誕 百人 同行旅人']);
 const treeButton=button(icon('walk')+winterCourt.title+' (右)'+'<em>賞樹・看祝福</em>',()=>walkTo(-2,false,winterCourt.view,winterCourt.title),'item',body);
 winterItems.push([treeButton,winterCourt.title+' 聖誕節 飄雪 觀瀑階梯 許願卡 匿名祝福']);
 const leftView=winterCourt.view;leftView[0]*=-1;leftView[3]*=-1;
 const leftTree=button(icon('walk')+winterCourt.title+' (左)<em>賞樹・看祝福</em>',()=>walkTo(-2,false,leftView,winterCourt.title),'item',body);
 winterItems.push([leftTree,'左側 聖誕樹 白陽廣場 許願卡 匿名祝福']);
 const fireWalk=button(icon('walk')+'白陽廣場・營火<em>圍爐取暖</em>',()=>walkTo(-2,false,[0,site.plaza+5.6,0,0,.02],'白陽廣場・營火'),'item',body);
 winterItems.push([fireWalk,'白陽廣場 營火 晚會 火堆']);
 const deerWalk=button(icon('walk')+'白陽廣場・麋鹿<em>靠近餵飼料</em>',()=>walkTo(-2,false,[0,34,0,0,-.18],'白陽廣場・麋鹿'),'item',body);
 winterItems.push([deerWalk,'白陽廣場 麋鹿 餵食 飼料']);
 for(let [title,ids] of [['迎啟橋與池畔',[0,1,2]],['主殿一樓',[3,4,11,12,13]],['二樓展館',[6,5,7,8]],['三樓聖殿',[9,10]],['園區外圍',[14,15]]]){
  const items=group(title);
  if(ids[0]===0){
   const close=button(icon('walk')+jadeStop+'<em>步行至石座前</em>',jadeClose,'item',body);
   items.push([close,jadeStop+' 黃玉彌勒佛 笑顏'])
   const row=button(icon('walk')+domeSpot+'<em>步行至橋心看寶珠</em>',()=>walkTo(-2,false,domePoint,domeSpot),'item',body);
   items.push([row,domeSpot+' 老母殿 寶珠'])
  }
  for(let i of ids){
   let [x,z,l]=destinations[i],here=level===l&&Math.hypot(x-pos.x,z-pos.z)<1.25;
   const row=button(icon(visited.has(i)?'book':'diamond')+stops[i][0]+'<em>'+(here?'聽導覽':visited.has(i)?'已收錄 · 步行':'步行前往')+'</em>',()=>here?guide(i,true,false):walkTo(i),'item'+(here?' active':''));
   items.push([row,stops[i][0]])
  }
 }
 const trailGroup=group('環山步道');
 const trailButton=button(icon('walk')+backTrailTitle+'<em>兩側山路・後方林間</em>',()=>walkTo(-2,false,[pos.x<=0?34:-34,3,0,0],backTrailTitle),'item',body);
 trailGroup.push([trailButton,backTrailTitle+' 迎賢樓 禪苑 環山步道']);
 const realGallery=group('實景照片');
 for(const [key,name] of [['elevator2','二樓東側電梯口'],['elevator3','三樓東／西側電梯口'],['roof','護山寶頂']]){
  const b=button(name+'<em>查看實景</em>',()=>{show(name,photo(key),'2026/12/19 實景');button('返回地圖',map)},'item',body);
  realGallery.push([b,name+'實景照片']);
 }
 const stages=group('舞台'),extra=group('樓梯、會議廳與園區步道');
 for(const side of [-1,1]){
  const title=(side<0?'左側':'右側')+'懸臂梯上母殿';
  const row=button(icon('walk')+title+'<em>二樓交會・三樓大門</em>',()=>upFlight(side),'item',body);
  extra.push([row,title])
 }
 for(const [title,d] of walkExtras){
  const stage=title.endsWith('舞台'),note=stage?'由兩側上台':'步行前往';
  const row=button(icon('walk')+title+'<em>'+note+'</em>',()=>walkTo(-2,false,d,title),'item',body);
  if(stage)body.insertBefore(row,groups.at(-1)[0]);
  (stage?stages:extra).push([row,title])
 }
 const none=document.createElement('p');none.hidden=true;none.textContent='找不到地點或旅人，請試試較短的名稱。';body.append(none);
 let matches=[];
 search.oninput=()=>{
  const query=search.value.replace(/\s/g,'').toLowerCase();
  if(query)updateMatches();
  const key=query.replace(/([123])樓/g,(_,n)=>'一二三'[n-1]+'樓');matches=[];
  for(const [h,items] of groups){
   let count=0;
   for(const [row,name] of items){
    row.hidden=items===results?(!query||!name.replace(/\s/g,'').toLowerCase().includes(query)):!name.includes(key)&&!(items!==extra&&/^[一二三]樓$/.test(key)&&h.textContent.includes(key));
    if(!row.hidden){matches.push(row);count++}
   }
   h.hidden=!count
  }
  peopleButton.hidden=!peers.size||!!query;none.hidden=matches.length>0
 };
 search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&matches.length===1){e.preventDefault();matches[0].click()}};
 button('園區空拍對照',()=>{show('園區空拍',fieldPhoto('aerial')+photo('bridge')+fieldPhoto('aerial2')+fieldPhoto('aerial3'),'2026/12 實景紀錄');button('返回地圖',map)})
}
const guideCard=$('guideCard'),guidePage=$('guidePage');
let autoDismiss,noteTimer;
let cardStop=-1,shownGuide=-2,entryDelay=.65;
function closeGuide(){
 clearTimeout(autoDismiss);
 silence();cardStop=-1;guideCard.hidden=true;$('hud').classList.remove('reading');
 guidePage.innerHTML=''
}
$('dismissGuide').onclick=closeGuide;
$('foldGuide').onclick=()=>{
 guidePage.hidden=!guidePage.hidden;
 $('foldGuide').textContent=guidePage.hidden?'重點':'收合';
 $('foldGuide').setAttribute('aria-expanded',String(!guidePage.hidden));
 $('foldGuide').setAttribute('aria-label',guidePage.hidden?'選擇導覽重點':'收合介紹')
};
const heardKey='andong-guides-started-v1',heard=new Set();
try{for(let key of JSON.parse(localStorage.getItem(heardKey)||'[]'))heard.add(key)}catch{}
// Remember each encounter separately so a stop or a small step back does not retrigger it.
const encounter=new Set(),modeKey='andong-narration-mode',guideModes=['每次經過','僅首次','手動播放'];
let narrationMode=0;
try{const v=localStorage.getItem(modeKey);if(v==='1'||v==='2')narrationMode=Number(v)}catch{}
let priorMode=0,autoSpeaking=false;
try{if(localStorage.getItem(modeKey+'-on')==='1')priorMode=1}catch{}
function setGuideMode(mode,save=true){
 narrationMode=mode;
 if(mode!==2)priorMode=mode;
 $('gateGuide').checked=mode!==2;
 $('guideToggle').setAttribute('aria-checked',String(mode!==2));
 if(!save)return;
 try{localStorage.setItem(modeKey,String(mode));localStorage.setItem(modeKey+'-on',String(priorMode))}catch{}
 if(mode===2&&autoSpeaking&&cardStop>=0)closeGuide();
 encounter.clear()
}
setGuideMode(narrationMode,false);
$('guideToggle').onclick=()=>{
 setGuideMode(narrationMode===2?priorMode:2);
 displayTools(false);toast(narrationMode===2?'自動導覽已關閉，可點導覽員聆聽':'自動導覽已開啟 · '+guideModes[narrationMode])
};
$('gateGuide').onchange=e=>setGuideMode(e.target.checked?priorMode:2);
function guideNearby(){
 if(rising(pos.x,pos.z,level))return -1;
 let best=5.6,result=-1;
 for(let i=0;i<guidePosts.length;i++){
  if(stops[i][6]!==zone)continue;
  const d=docentDistance(i);
  if(d<best){best=d;result=i}
 }
 return result
}
// Start downloading the nearest recording during the approach. Share pending
// requests with playback and keep only two compressed recordings in memory.
const recordingCache=new Map();
function recordingBytes(url){
 if(!recordingCache.has(url)){
  if(recordingCache.size>=2)recordingCache.delete(recordingCache.keys().next().value);
  const pending=fetch(url).then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()});
  recordingCache.set(url,pending);
  pending.catch(()=>{if(recordingCache.get(url)===pending)recordingCache.delete(url)})
 }
 return recordingCache.get(url)
}
let warmDelay=0,lastWarm='';
function warmGuide(dt){
 if(narrationMode===2||!window.fetch||(warmDelay-=dt)>0)return;
 warmDelay=.45;
 let best=13,key='';
 for(let i=0;i<guidePosts.length;i++){
  if(encounter.has(i)||narrationMode===1&&heard.has(stops[i][7]))continue;
  const d=docentDistance(i);
  if(d<best){key=stops[i][7];best=d}
 }
 if(key&&key!==lastWarm)recordingBytes(mediaUrl('yui/'+key+'.mp3'));
 lastWarm=key
}
function watchGuide(dt){
 if(audioPanel.open)return;
 if(!entered||document.hidden||modal.open)return;
 if(entryDelay>0)entryDelay-=dt;
 for(const i of encounter)if(docentDistance(i)>=8)encounter.delete(i);
 if(cardStop>=0){
  let d=docentDistance(cardStop);
  if(d>=11)closeGuide();else speech?.volume?.(docentVolume(d))
 }
 warmGuide(dt);
 if(eastPrompt())return;
 const i=guideNearby();
 if(i!==shownGuide)updateGuideLabel(i);
 if(i<0||!chatBox.hidden||entryDelay>0)return;
 visitGuide(i)
}
function updateGuideLabel(i){
 $('guide').title='景點導覽 (E)';
 shownGuide=i;$('guide').innerHTML=icon('book')+(i<0?'景點地圖':'<b class="serif">'+stops[i][0]+'</b>景點導覽')
}
function visitGuide(i){
 if(i<0||encounter.has(i)||!entered||document.hidden||modal.open||!chatBox.hidden||entryDelay>0)return;
 encounter.add(i);
 if(narrationMode===2||narrationMode===1&&heard.has(stops[i][7]))return;
 if(cardStop===i&&speech)return;
 guide(i,true)
}

function playNarration(key,b,from=0,until=Infinity){
 clearTimeout(autoDismiss);if(speech){silence();return}
 let stopped=false,src,clip,clock,watchdog,gain;
 const cues=chapters[key],initial=docentVolume(docentDistance(cardStop));
 resetWords();
 $('caption').textContent=(cues.findLast(q=>q[0]<=from)||cues[0])[2];
 let active=()=>speech===job&&!stopped;
 const job=speech={volume(v){
  if(gain)gain.gain.setTargetAtTime(v,a.currentTime,.09);
  if(clip){clip.muted=outputLevel('guide')===0;clip.volume=v*outputLevel('guide')}
 },refreshVolume(){
  if(clip)this.volume(docentVolume(docentDistance(cardStop)))
 },cancel(){
  stopped=true;resetWords();clearInterval(clock);clearTimeout(watchdog);
  gain?.disconnect();if(src){src.onended=null;try{src.stop()}catch{}src.disconnect()}
  if(clip){clip.onended=clip.onerror=null;clip.pause();clip.removeAttribute('src');clip.load()}
  b.textContent='從頭聽'
 }};
 function end(failed=false){
  if(!active())return;
  job.cancel();speech=null;b.textContent=failed?'點此重試':'再聽';
  if(touring&&rest>0)rest=2.2;
  if(!failed)autoDismiss=setTimeout(()=>{if(!speech&&guidePage.hidden)closeGuide()},4500)
 }
 let url=mediaUrl('yui/'+key+'.mp3');
 b.textContent='載入中…';
 watchdog=setTimeout(()=>{if(active()){silence();b.textContent='點此重試'}},16000);
 function playing(elapsed){
  if(!active())return;
  clearTimeout(watchdog);heard.add(key);
  try{localStorage.setItem(heardKey,JSON.stringify([...heard]))}catch{}
  const showTime=()=>{let t=elapsed();if(t>=until){end();return}readWords(key,t,from);if(b.textContent!=='停止')b.textContent='停止'};
  showTime();if(active())clock=setInterval(showTime,40)
 }
 function stream(){
  if(!active())return;
  clip=new Audio(url);job.volume(initial);if(from)clip.currentTime=from;clip.onended=()=>end();clip.onerror=()=>end(true);
  clip.onplaying=()=>{if(!clock)playing(()=>clip.currentTime)};clip.play().catch(()=>end(true))
 }
 // An audio context resumed on entering the park also works after a long walk.
 let a=voiceContext?.state==='running'?voiceContext:audioCtx;
 if(a?.state==='running'&&a.decodeAudioData&&window.fetch){
  recordingBytes(url)
  .then(bytes=>active()?a.decodeAudioData(bytes.slice(0)):null).then(buf=>{
   if(!active())return;
   if(a.state!=='running')return stream();
   src=a.createBufferSource();src.buffer=buf;gain=a.createGain();gain.gain.value=initial;src.connect(gain).connect(parkOutput(a,'guide'));
   src.onended=()=>end();let start=a.currentTime;src.start(0,from,min(buf.duration,until)-from);playing(()=>from+a.currentTime-start)
  }).catch(stream)
 }else stream()
}
function guide(index,automatic=false,byProximity=automatic){
 if(!automatic)leaveLens();
 if(ride)return;
 if(!automatic&&typeof index!=='number'&&atEastDoor())return eastMenu();
 if(!automatic)releaseLook();
 let i=typeof index==='number'?index:guideNearby();
 clearTimeout(autoDismiss);if(i<0){map();return}
 if(!automatic&&cardStop===i&&!modal.open){
  if(guidePage.hidden)$('foldGuide').onclick();else closeGuide();return
 }
 if(modal.open)modal.close();
 if(!automatic)stopAuto();displayTools(false);
 clearTimeout(noteTimer);
 guideCard.classList.remove('noted');
 noteTimer=setTimeout(()=>guideCard.classList.add('noted'),6500);
 silence();encounter.add(i);cardStop=i;guideCard.hidden=false;guidePage.hidden=false;
 $('hud').classList.add('reading');$('foldGuide').textContent='收合';
 $('foldGuide').setAttribute('aria-expanded','true');$('foldGuide').setAttribute('aria-label','收合介紹');
 let [title,,desc,q,answers,correct,,key]=stops[i],data=guideData.find(a=>a.id===key);
 let facts=data.facts.map(f=>'<li>'+f+'</li>').join('');
 const cues=chapters[key];
 $('guideTitle').textContent=title;
 let pictures=photo(key)+(key==='zen'?photo('welcome'):'');
 let gallery=pictures?'<details><summary>查看實景照片</summary>'+pictures+'</details>':'';
 guidePage.innerHTML='<div id="topics"></div><div id="listen"></div><p>'+data.story+'</p>'+gallery+'<ul class="facts">'+facts+'</ul>'+(desc?'<p>'+desc+'</p>':'')+'<p>'+q+'</p><div id="quiz"></div><div id="toNext"></div>';
 guidePage.scrollTop=0;
 if(folio[key])button('瀏覽影像選輯',()=>openPrints(key),'item',$('topics'));
 autoSpeaking=byProximity;let b=$('guideVoice');b.textContent='從頭聽';b.onclick=()=>{autoSpeaking=false;playNarration(key,b)};
 let select=(from,until)=>{
  autoSpeaking=false;silence();playNarration(key,b,from,until);
  if(!guidePage.hidden)$('foldGuide').onclick()
 };
 button('↺ 從頭介紹',()=>select(0,Infinity),'item',$('topics'));
 cues.forEach(([t,name],j)=>button('▷ '+name,()=>select(t,cues[j+1]?.[0]??Infinity),'item',$('topics')));
 $('caption').textContent=cues[0][2];
 if(automatic){$('foldGuide').onclick();playNarration(key,b)}
 if(i===4){
  button('預覽龍華廳分區排椅',()=>showChairs('rows'),'item',$('listen'));
  button('預覽龍華廳扇形排椅',()=>showChairs('fan'),'item',$('listen'))
 }
 if(i===3)button(icon('walk')+'步行賞佛 · 繞行一周',tourJade,'item',$('listen'));
 if(i===3)button(jadeStop,jadeClose,'item',$('listen'));
 function onward(parent){
  let next=journey[journey.indexOf(i)+1];
  if(i===10)button('仰望天心金蓮',()=>{hide();pitch=1.01;yaw=Math.atan2(-pos.x,pos.z-cz);fp=true;$('camera').firstElementChild.classList.add('on')},'primary',parent);
  else if(next!==undefined)button('步行前往'+stops[next][0],()=>walkTo(next),'primary',parent);
  button('選擇其他景點',map,'item',parent)
 }
 answers.forEach((s,j)=>button(s,e=>{
  if(j!==correct){e.currentTarget.textContent=s+'　再想想看';return}
  visited.add(i);save();updateTask();$('quiz').textContent=(visited.size===stops.length?'參訪圓滿':'已收錄到手札')+' · '+answers[j]+'　'+visited.size+' / '+stops.length
 },'item',$('quiz')));
 onward($('toNext'))
}
// Cache each static floor plan. Only the route and visitors move.
const floorMaps=[];
function paintDeck(deck,scale){
 const sheet=document.createElement('canvas');sheet.width=sheet.height=320;
 let c=sheet.getContext('2d');c.fillStyle='#234c43';c.fillRect(0,0,320,320);c.save();c.translate(160,160);
 c.scale(scale,scale);c.translate(0,deck?19:-27);
 function circle(x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
 function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
 if(!deck){
  c.strokeStyle='#929691';c.lineWidth=6;c.strokeRect(-34,-56,68,168);
  rect(-14,48,28,60,'#40787a');rect(-20.5,6,41,30,'#c0b8a1');
  for(const x of [-winterCourt.x,winterCourt.x]){circle(x,winterCourt.z,5.45*winterCourt.scale,'#fff4ca');circle(x,winterCourt.z,4.42*winterCourt.scale,'#075442');circle(x,winterCourt.z,1.92*winterCourt.scale,'#ffbf45')}
  circle(0,winterCourt.z,1.6,'#4a3a33');circle(0,winterCourt.z,1,'#ff8a1f');
  rect(-10,36,20,12,'#ded6c1');rect(-4,36,8,8,'#487373');
  for(let s of [-1,1])rect(s*site.bank-1.16,48,2.32,60,'#dccfb7');
  for(let z=site.head;z<site.gate;z+=.4)rect(bridgeX(z)-bridgeW(z),z,bridgeW(z)*2,.65,'#dab780');circle(0,site.tai,4.7,'#d8ad77');
  for(let x of [-site.wing,site.wing])rect(x-4.75,13.25,9.5,20,'#edd5a2');rect(22.98,.98,7.04,5.72,'#ccb38a');rect(-30,59,10,22,'#bf8a7b')
 }
 circle(0,-19,30,'#c9bca1');circle(0,-19,26,'#777a68');
 if(deck===2){circle(0,-19,20,'#344b41');circle(0,-19,6,'#e8c990')}
 else {
  function sector(a,h,lo,hi,color){
   c.beginPath();c.arc(0,cz,hi,a-h-pi/2,a+h-pi/2);c.arc(0,cz,lo,a+h-pi/2,a-h-pi/2,true);
   c.closePath();c.fillStyle=color;c.fill()
  }
  circle(0,cz,hallR,'#354e44');
  for(const w of Object.values(wings))if(w.l===deck)sector(w.a,w.half,w.inner,w.outer,w.key==='culture'?'#9a7952':'#354e44');
  sector(0,theatre.edge,theatre.inner,theatre.outer,'#68433e');
  for(let side of [-1,1])sector(side*.314,.042,20,35,'#f2cb80')
  if(!deck){
   rect(-hs.half,hallZ-hs.back,2*hs.half,hs.back-hs.front,'#c59761');
   for(const x of [-hs.half-hs.run,hs.half])rect(x,hallZ-hs.side-hs.stairs,hs.run,2*hs.stairs,'#f2cb80');
   sector(0,theatre.edge,theatre.inner,cs.front,'#c59761');
   for(let s of [-1,1])sector(s*cs.angle,cs.half,cs.front,cs.front+cs.run,'#f2cb80')
  }
 }
 if(deck===1){
  circle(0,hallZ,hallR,'#998d75');c.beginPath();
  for(let i=0;i<=96;i++){const a=-pi+i*tau/96,[x,z]=rearPoint(a,balconyEdge(a));if(i)c.lineTo(x,z);else c.moveTo(x,z)}
  c.closePath();c.fillStyle='#354e44';c.fill()
 }
 if(deck>0){
  rect(-grand.half,grand.top,grand.half*2,grand.foot-grand.top,'#f2cb80');
  for(let j=0;j<9;j++)rect(-grand.half,grand.top+j,grand.half*2,.16,'#846d50')
 }
 if(deck<2)for(let s of [-1,1]){
  c.beginPath();c.moveTo(0,flightZ+31);
  for(let j=1;j<=32;j++){let a=j*.75/32;c.lineTo(31*sin(a)*s,flightZ+31*cos(a))}
  c.strokeStyle='#f2cb80';c.lineWidth=1.8;c.stroke()
 }
 for(let [x,z,l] of destinations)if(l===deck)circle(x,z,3.66/scale,'#fff3bf');
 c.restore();return sheet
}
function mini(){
 const deck=level===3?0:level,scale=deck?4.18:1.64,c=mc;
 c.drawImage(floorMaps[deck]??=paintDeck(deck,scale),0,0);
 c.save();c.translate(160,160);c.scale(scale,scale);c.translate(0,deck?19:-27);
 function circle(x,y,r,col){c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=col;c.fill()}
 circle(eastX,cz,10/scale,'#123b38');c.fillStyle='#ffe4a2';c.font='bold '+(17/scale)+'px sans-serif';c.fillText('↕',eastX-5/scale,cz+6/scale);
 if(route.length){c.beginPath();c.moveTo(pos.x,pos.z);for(let [x,z,l] of route){if(l!==level)break;c.lineTo(x,z)}c.lineWidth=4/scale;c.strokeStyle='#ffd063';c.stroke()}
 for(const p of peers.values())if(p.level===level&&p!==meeting?.peer)circle(p.tx,p.tz,6/scale,'#fd8559');
 if(meeting){
  const p=meeting.peer;
  if(p.level===level){
   circle(p.tx,p.tz,14/scale,'#154046');
   circle(p.tx,p.tz,11/scale,'#fff9df');
   circle(p.tx,p.tz,8/scale,'#ce572c')
  }
  const caption=$('walkLabel');
  const text=Number.isFinite(distanceTo(p))?'約 '+Math.ceil(meetingDistance())+' m':'連線中';
  if(caption.textContent!==text)caption.textContent=text
 }
 c.translate(pos.x,pos.z);c.scale(2/scale,2/scale);c.rotate(yaw);c.fillStyle='#fff';c.shadowColor='#071d23';c.shadowBlur=6;c.beginPath();c.moveTo(0,-9);c.lineTo(6,6);c.lineTo(0,3.5);c.lineTo(-6,6);c.fill();c.restore();
 c.fillStyle='#fff8dd';c.font='bold 23px serif';c.fillText(deck?deck+1+'F':'N',147,32)
}

function safeSignals(data){
 const out=Object.create(null);
 if(!data||typeof data!=='object')return out;
 for(let [key,legs] of Object.entries(data).slice(0,12)){
  if(!/^[a-zA-Z0-9_-]{1,60}$/.test(key)||!legs)continue;
  for(let type of ['offer','answer']){
   let leg=legs[type];
   if(!leg||typeof leg.sdp!=='string'||leg.sdp.length>5200||!leg.sdp.startsWith('v=0')||typeof leg.token!=='string'||!/^\d+-\d+$/.test(leg.token))continue;
   (out[key]??={})[type]={sdp:leg.sdp,token:leg.token}
  }
 }
 return out
}


// Relative time keeps the gesture independent of other visitors' clock settings.
function safeBow(v){
 return Array.isArray(v)&&v.length===2&&Number.isSafeInteger(v[0])&&v[0]>0&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<2350?v:null
}
function safeMotion(v){
 return Array.isArray(v)&&v.length===3&&Number.isSafeInteger(v[0])&&v[0]>0&&Number.isInteger(v[2])&&v[2]>=1&&v[2]<motionTimes.length&&Number.isInteger(v[1])&&v[1]>=0&&v[1]<motionTimes[v[2]]*1000?v:null
}

let id=crypto.getRandomValues(new Uint32Array(4)).join('-'),peers=new Map(),message='',sent=0,room=new URLSearchParams(location.search).get('room')||'mountain',network='連線中',single=location.hostname.endsWith('github.io')||location.protocol==='file:'&&location.hash!=='#local',local=single||location.protocol==='file:',channel;
room=room.replace(/[^a-zA-Z0-9_-]/g,'').slice(0,36)||'mountain';
// The name is a sprite on the avatar, so walls and first-person mode hide it.
// Cache its texture until the name changes. Keep nearby labels readable
// without letting them fill the screen when the camera is close.
function nameplate(player,text){
 let self=player===me;
 if(!player.tag){
  player.tag=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));
  player.root.add(player.tag);player.tag.renderOrder=2
 }
 let tag=player.tag;
 if(tag.name===text&&tag.material.map)return tag;
 tag.name=text;
 let font='600 49px system-ui,"PingFang TC","Noto Sans TC",sans-serif';
 let ctx=document.createElement('canvas').getContext('2d');ctx.font=font;
 let w=clamp(Math.ceil(ctx.measureText(text)?.width||Array.from(text).length*48)+72,180,696);
 tag.material.map?.dispose();
 tag.material.map=tex(w,96,c=>{
  c.beginPath();c.roundRect(3,3,w-6,90,45);
  c.fillStyle=self?'#13332dea':'#102b39e8';c.fill();
  c.lineWidth=3;c.strokeStyle=self?'#f2d293d9':'#d1f1ecb5';c.stroke();
  c.font=font;c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=self?'#ffe8ba':'#ffffff';c.fillText(text,w/2,50,w-45)
 });
 tag.material.needsUpdate=true;tag.userData.aspect=w/96;
 sizePlate(player);return tag
}
function sizePlate(player){
 if(!player.tag||!player.root.visible)return;
 let tag=player.tag,dist=cam.position.distanceTo(player.root.position);
 let factor=2*Math.tan(cam.fov*pi/360)*max(.6,Math.hypot(cam.position.x-player.root.position.x,cam.position.z-player.root.position.z))/innerHeight;
 let height=min(.47,factor*(player===me?32:29))/player.root.scale.y;
 tag.scale.set(height*tag.userData.aspect,height,1);
 const headY=2.14-.3*player.bend;
 tag.position.set(0,headY+height/2,-.55*player.bend);
 tag.visible=dist<32;
 let y=headY+.04+height;
 if(player.speaker){
  const icon=player.speaker,d=min(.38,factor*25)/player.root.scale.y;
  icon.visible=tag.visible&&icon.userData.active;
  if(icon.visible){icon.scale.set(d,d,1);icon.position.set(0,y+d/2,tag.position.z);y+=d+.04}
 }
 if(player.balloon)player.balloon.position.set(0,y+player.balloon.scale.y/2,tag.position.z)
}

// Alternate azimuths and radii so consecutive arrivals can stand together without stacking.
function gatheringSpot(seat){
 // 34 + 40 + 46 spots. The outer ring stays clear of the stairs and the central aisle.
 const j=(seat-1)%120,row=j<102?j%3:j<114?1+(j%2):2;
 const index=j<102?Math.floor(j/3):j<114?34+Math.floor((j-102)/2):40+j-114;
 const r=5.25+row*1.21,a=tau*(index+.32*row)/(34+6*row);
 return [winterCourt.x+r*sin(a),winterCourt.z+r*cos(a),0,-a,.24]
}
function walkToGathering(){
 const slot=lobby?.seat||1;
 for(let i=0;i<120;i++){
  const place=gatheringSpot(1+(slot-1+i)%120);
  if(!canGo(place[0],place[1],0)||spaceTaken(place[0],place[1],0,me))continue;
  if(walkTo(-2,false,place,'聖誕樹下集合'))return
 }
 walkTo(-2,false,winterCourt.view,winterCourt.title)
}
const visitors=[];
// Keep the exact animated models close to the camera. The rest share three low-poly meshes.
const crowd=(()=>{
 const batches=[],pool=[],obj=new T.Object3D(),bone=new T.Object3D(),matrix=new T.Matrix4(),tint=new T.Color();
 function batch(geo,n){
  const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),120*n);
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.frustumCulled=false;
  m.name='同行旅人・遠景';m.count=0;m.visible=false;scene.add(m);batches.push(m);return m
 }
 const oval=batch(new T.SphereGeometry(1,9,6),18);
 const jacket=batch(new T.CylinderGeometry(.92,1,1,10),5);
 const pleats=batch(new T.CylinderGeometry(.59,1,1,12),1);
 const skin=0xe3aa82,hair=0x271e1c,pants=0x293745,white=0xfff9ec;
 function part(m,c,x,y,z,w,h,d,rx=0,rz=0){
  bone.position.set(x,y,z);bone.scale.set(w,h,d);bone.rotation.set(rx,0,rz);bone.updateMatrix();
  matrix.multiplyMatrices(obj.matrix,bone.matrix);m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,tint.set(c))
 }
 function draw(p,dt,speed){
  const root=p.player.root,style=p.kind,coat=colors[p.suit];
  p.step+=min(8,speed*3)*dt;
  const stride=sin(p.step)*min(speed*.55,1);
  const m=p.pose,t=m?m[1]/1000:0,k=m?(m[2]||0):-1;
  const w=m?clamp(min(t,motionTimes[k]-t)*3,0,1):0,bend=k===0?.68*w:0;
  const sway=sin(p.step*2)*.019*min(speed,1);
  obj.position.copy(root.position);obj.quaternion.copy(root.quaternion);obj.scale.copy(root.scale);obj.updateMatrix();
  if(style)part(pleats,pants,0,.568,0,.29,.68,.24);
  for(const s of [-1,1]){
   const swing=stride*s*(style?.16:.42);
   if(!style)part(jacket,pants,.097*s,.49,-.38*sin(swing),.099,.79,.107,swing);
   part(oval,hair,.1*s,.087,-.05-.77*sin(swing),.093,.08,.15);
   part(oval,white,.1*s,.04,-.05-.77*sin(swing),.095,.035,.15)
  }
  obj.position.y+=(.91+sway)*root.scale.y;obj.rotateX(-bend);obj.updateMatrix();
  part(jacket,coat,0,.17,0,.218,.54,.157);
  part(oval,coat,0,.415,0,.26,.104,.155);
  part(oval,white,0,.405,-.137,.093,.117,.036);
  part(oval,skin,0,.792,-.04,.235,.27,.217);
  part(oval,hair,0,.901,.032,.261,.248,.238);
  part(oval,hair,-.078,1.012,-.126,.174,.095,.114,0,-.3);
  if(style)part(oval,hair,0,1.006,.25,.146,.159,.136);
  for(const s of [-1,1]){
   part(oval,hair,s*.088,.779,-.247,.024,.034,.019);
   part(oval,skin,s*.225,.77,0,.034,.055,.04);
   const wave=k===1&&s<0,cheer=k===5;
   const raise=(wave?2.43+.37*sin(10*t):cheer?2.48+.18*sin(10*t):0)*w;
   const forward=(k===2||k===3||k===4&&s<0)?w*1.38:.07-stride*s*.41;
   const inward=(k===2?.23:k===3?.18+.059*sin(12*t):k===0?.16:0)*w;
   const dx=s*(sin(raise)*.56-inward),dy=-.56*cos(raise)*cos(forward),dz=-.56*sin(forward);
   const ang=Math.atan2(dx,-dy),tilt=-Math.atan2(dz,Math.hypot(dx,dy));
   part(jacket,coat,.237*s+dx*.45,.39+dy*.45,dz*.45,.084,.52,.088,tilt,ang);
   part(oval,skin,.237*s+dx,.39+dy,dz,.067,.091,.07)
  }
 }
 function proxy(){
  const root=new T.Group();root.visible=false;scene.add(root);
  return {root,bend:0,compact:true,appearance(k){root.scale.set(k?.76:.8,k?.635:.665,.77)},update(x,z,angle,speed,dt,l){
   root.position.set(x,ground(z,x,l)+.016,z);
   root.rotation.y+=Math.atan2(sin(angle-root.rotation.y),cos(angle-root.rotation.y))*min(1,dt*14)
  }}
 }
 function release(p){
  if(!p.rig)return;
  p.rig.root.visible=false;p.rig.syncBow(null);pool.push(p.rig);p.rig=null
 }
 function begin(){
  for(const m of batches)m.count=0;
  const sorted=[];
  for(const p of [...peers.values(),...visitors.filter(v=>v.shown)])if(p.player?.compact){
   p.d=Math.hypot(p.tx-pos.x,p.tz-pos.z,personY({x:p.tx,z:p.tz,level:p.level,car:p.car})-ground(pos.z));
   sorted.push(p)
  }
  sorted.sort((a,b)=>(a.d-(a.rig?.65:0))-(b.d-(b.rig?.65:0)));
  const cap=mobile||lite?4:8;
  sorted.forEach((p,i)=>{
   p.label=i<(mobile||lite?6:12)||p.talking||p===meeting?.peer||p.bubbleUntil>Date.now();
   if(i>=cap||p.d>14)release(p)
  });
  for(const p of sorted.slice(0,cap)){
   if(p.d>14||p.rig)continue;
   p.rig=pool.pop()||traveler(p.suit);p.rig.resetGuest();p.rig.root.visible=true;
   p.rig.root.rotation.y=-p.face
  }
 }
 function advance(p,dt,speed){
  if(p.pose)p.pose[1]+=dt*1000;
  if(p.rig){
   const r=p.rig;r.appearance(p.kind);r.coat.color.set(colors[p.suit]);r.syncBow(p.pose);
   r.update(p.x,p.z,-p.face,speed,dt,p.level);r.root.position.copy(p.player.root.position);p.player.bend=r.bend
  }else{p.player.bend=0;draw(p,dt,speed)}
 }
 function end(){
  for(const m of batches){
   m.visible=m.count>0;if(m.visible){m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true}
  }
 }
 return {proxy,release,begin,advance,end,batches}
})();
// Reserve the player's name first, then favor the selected traveler and nearby speakers.
function crowdLabels(){
 sizePlate(me);
 if(!peers.size&&!visitors.some(v=>v.shown))return;
 const taken=[],list=[],v=new T.Vector3();
 cam.updateMatrixWorld();
 function reserve(player){
  const tag=player.tag;
  if(!tag?.visible||!player.root.visible)return;
  tag.getWorldPosition(v);v.applyMatrix4(cam.matrixWorldInverse);
  if(v.z>=-.01){tag.visible=false;return}
  const scale=-.25*innerHeight*cam.projectionMatrix.elements[5]/v.z;
  const w=scale*tag.scale.x*player.root.scale.x+4,h=scale*tag.scale.y*player.root.scale.y+3;
  v.applyMatrix4(cam.projectionMatrix);
  const x=v.x*innerWidth*.5,y=v.y*innerHeight*.5;
  if(taken.some(b=>abs(x-b.x)<w+b.w&&abs(y-b.y)<h+b.h)){tag.visible=false;return}
  taken.push({x,y,w,h})
 }
 reserve(me);
 for(const p of [...peers.values(),...visitors.filter(v=>v.shown)]){
  if(!p.tag)continue;
  if(!p.label||!p.player.root.visible){p.tag.visible=false;continue}
  sizePlate(p.player);
  p.priority=p.d-(meeting?.peer===p?100:p.talking||p.bubbleUntil>Date.now()?50:0);
  list.push(p)
 }
 list.sort((a,b)=>a.priority-b.priority);
 for(const p of list)reserve(p.player)
}

function receive(o){if(!o||o.id===id||!Number.isFinite(o.x)||!Number.isFinite(o.z)||!Number.isFinite(o.face)||!colors[o.suit])return;let p=peers.get(o.id);if(!p){let player=crowd.proxy();p={player,x:o.x,z:o.z,step:0};peers.set(o.id,p);}
if(o.name!==p.name)p.tag=nameplate(p.player,o.name);
p.pose=(safeMotion(o.motion)||safeBow(o.bow))?.slice()||null;p.suit=o.suit;p.kind=o.styleId===1?1:0;p.player.appearance(o.styleId===1?1:0);p.zone=o.zone||"out";p.level=[0,1,2,3].includes(o.level)?o.level:0;p.mic=!!o.mic;p.car=carY(o);
p.signals=o.signals?.[localKey()];if(o.sent&&o.sent!==p.last&&o.message&&distanceBetween(o,{...pos,level,car:ride?.y})<RANGE){line(o.name,o.message);p.text=o.message;p.bubbleUntil=Date.now()+8500;p.last=o.sent}
Object.assign(p,{name:o.name,tx:o.x,tz:o.z,face:o.face,seen:Date.now()});watchShow(p,o.skyShow)}
function packet(){return {id,room,car:ride?.y,bow:me.bowPacket(),motion:me.motionPacket(),skyShow:showPacket(),x:pos.x,z:pos.z,face,name,suit,styleId,zone,level,mic:!!micStream,signals:packedSignals(),message:Date.now()-sent<13000?message:'',sent}}
function refresh(){for(let [k,p] of peers)if(Date.now()-p.seen>6000){releasePeer(k,p)}
$('count').textContent=single&&!session?.ready?(onlineWanted?'連線中':1+visitors.length+' 人'):max(lobby?.total||1,peers.size+1)+visitors.length+' 人';$('net').className='dot'+(network==='已連線'||peers.size?' online':'');let count=[...peers.values()].filter(p=>distanceTo(p)<RANGE).length;
let near=$('nearby');if(near)near.textContent=single&&!session?.ready?network:'12 公尺內有 '+count+' 位其他旅人';
if(modal.open){
 if($('travelerList'))updateTravelers();
 else if($('walkSearch'))$('walkSearch').oninput?.()
}
}
function broadcast(){try{channel?.postMessage(packet())}catch{}}
let inFlight=false;
async function sync(){if(!entered||document.hidden){setTimeout(sync,600);return}if(single){refresh();setTimeout(sync,500);return}if(document.hidden||inFlight)return;inFlight=true;let ms=350;
try{if(!local){let r=await fetch('/api/walk'+location.search,{method:'POST',body:JSON.stringify(packet()),headers:{'content-type':'application/json'},signal:AbortSignal.timeout(4400)});if(!r.ok)throw Error();let data=await r.json();data.forEach(receive);network='已連線';ms=walkSpeed||peers.size?330:1400}
else{network='本機分頁模式';if(!single)broadcast()}}
catch{network='伺服器未連線，使用本機分頁';broadcast();ms=3000}
finally{inFlight=false;refresh();setTimeout(sync,ms)}}
try{if(!single)channel=new BroadcastChannel('andong-'+room);if(channel)channel.onmessage=e=>{if(entered)receive(e.data)}}catch{}
function movePeers(dt){
 crowd.begin();
 for(let p of peers.values()){
  const root=p.player.root;
  root.visible=Math.hypot(p.tx-pos.x,p.tz-pos.z)<70;if(!root.visible)continue;
  let dx=p.tx-p.x,dz=p.tz-p.z,k=1-Math.exp(-dt*7);p.x+=dx*k;p.z+=dz*k;
  p.player.update(p.x,p.z,-p.face,Math.hypot(dx,dz)*6,dt,p.level);
  // A just-received floor number belongs to the target coordinates, not to the trailing avatar.
  if(abs(p.tx-eastX)<3.5&&abs(p.tz-cz)<3.5){
   const y=p.car??ground(p.tz,p.tx,p.level)-.025;
   p.stairHeight=Number.isFinite(p.stairHeight)?p.stairHeight+(y-p.stairHeight)*k:y;
   root.position.y=p.stairHeight+.042
  }else p.stairHeight=null
  crowd.advance(p,dt,Math.hypot(dx,dz)*6)
 }
 moveVisitors(dt);
 crowd.end()
}
// A hundred local visitors spread over the guide points; those on the plaza now and
// then set off fireworks. Not synced between devices; included in the head count.
const visitorSights=[
 // x, z of the thing looked at, stand-off distance, gestures
 [-9.5,25,4.7,[2,5,4]],[9.5,25,4.7,[2,5,4]], // 兩棵聖誕樹
 [-2.7,29.8,2.6,[1,3]],[2.7,29.8,2.6,[1,3]],[-2.7,20.4,2.4,[1,4]],[2.7,20.4,2.4,[1,4]], // 麋鹿
 [0,25,3.1,[3,2]], // 營火
 [0,19.2,1.2,[2,0]],[-14,33,2,[1,4]],[14,33,2,[1,4]],[-15,21,1.5,[4,5]],[15,21,1.5,[4,5]],[0,34.5,1,[1,5]]
];
const visitorNames=['怡君','Kevin','Emma','宗翰','雅婷','Jason','佩珊','Amy','冠宇','David','志明','Olivia','淑芬','Ryan','俊豪','Sophie','欣妤','Daniel','家豪','Grace',
 '欣怡','Michael','俊傑','Linda','雅雯','Eric','建宏','Cindy','詩涵','Andy','承翰','Joyce','郁婷','Peter','柏宇','Helen','心怡','Tony','冠廷','Iris','佳穎','Brian','宜庭','Vivian','彥廷','Alice','怡萱','Sam','宗儒','Nancy','靜宜','Leo','書豪','Mia','惠雯','Jack','明哲','Ruby','婉婷','Tom','哲維','Ivy','筱涵','Henry','信宏','Claire','佩君','Ben','育誠','Wendy','思妤','Mark','俊宏','Tina','慧玲','Oscar','文傑','Bella','依庭','Allen','子軒','Zoe','玉婷','Frank','柏翰','Angela','雅琪','Victor','昱廷','Fiona','秀玲','Ethan','智偉','Sandy','曉薇','Ray','品妤','Nina','嘉豪','Julia'];
const visitorCount=visitorNames.length;
let visitorClock=0,launchAt=9,launches=0,visitorSerial=0,visitorSeen=false;
const clearWay=(x,z,tx,tz,l=0)=>{
 const n=Math.ceil(Math.hypot(tx-x,tz-z)/.04);
 for(let i=1;i<=n;i++)if(!canGo(x+(tx-x)*i/n,z+(tz-z)*i/n,l,true))return false;
 return true
};
const freeSpot=()=>{
 for(let i=0;i<60;i++){
  const x=Math.random()*34-17,z=19.5+Math.random()*15.5;
  if(canGo(x,z,0,true))return [x,z]
 }
 return [0,34]
};
// Three to five stay on the plaza. The rest visit the guide points alone or in
// small groups, and move on over time along the park's own routes.
const inPlaza=(x,z,l)=>!l&&abs(x)<19.75&&z>16.5&&z<36;
const sightPosts=destinations.map((d,i)=>i).filter(i=>!inPlaza(...destinations[i]));
const gatePost=0; // 迎啟橋：進園的路口
const postCap=k=>k===gatePost?3:8;
function postSpot(k){
 const [x,z,l]=destinations[k];
 // Stand well back from the arrival point so it stays open, then fall back closer.
 for(let i=0;i<90;i++){
  const a=Math.random()*tau,r=i<60?2.4+Math.random()*4.6:.8+Math.random()*2,tx=x+r*sin(a),tz=z+r*cos(a);
  if(i<30&&abs(tx-x)<2.2)continue;
  if(canGo(tx,tz,l)&&clearWay(x,z,tx,tz,l))return [tx,tz,l]
 }
 return [x,z,l]
}
const atPost=k=>visitors.filter(v=>v.post===k).length;
const freePost=()=>{
 const least=Math.min(...sightPosts.map(atPost)),open=sightPosts.filter(k=>atPost(k)<postCap(k)&&atPost(k)<=least+2);
 return open[Math.floor(Math.random()*open.length)]
};
// Companions (same group number) travel together.
let groups=0,groupPost=null,groupLeft=0;
for(let i=0;i<visitorCount;i++){
 let post=null,group=0;
 if(i>=4){
  if(!groupLeft){groupPost=freePost();groupLeft=Math.min([2,2,3,4][Math.floor(Math.random()*4)],visitorCount-i,groupPost===undefined?4:postCap(groupPost)-atPost(groupPost));groups++}
  groupLeft--;post=groupPost;group=groups
 }
 const player=crowd.proxy();
 const [x,z,l]=post===null?[...freeSpot(),0]:postSpot(post);
 const p={name:visitorNames[i],player,x,z,tx:x,tz:z,level:l,post,group,travel:false,hold:0,busy:0,zone:roomAt(x,z,l),face:Math.random()*tau,step:i,suit:i%4,kind:i%2,pose:null,visitor:true,shown:false,
  path:[],wait:Math.random()*2,look:null,speed:2.3+(i%4)*.35,label:false};
 player.appearance(p.kind);p.tag=nameplate(player,visitorNames[i]);visitors.push(p)
}
const visitorPlace=v=>{
 const name=v.post===null?'白陽廣場':stops[v.post][0];
 return v.travel?'走往'+name+'途中':name+'參訪中'
};
// Scripted answers. The sender is always marked as a virtual companion, and a
// visitor asked whether it is a real person says that it is not.
const visitorReplies=[
 [/真人|機器人|電腦|假的|\bAI\b|\bbot\b|real person/i,['我是園區的虛擬旅伴，不是真人喔。']],
 [/哈囉|你好|您好|嗨|大家好|\bhi\b|\bhello\b/i,['哈囉，聖誕快樂！','你好呀～今天雪景很美。','嗨！歡迎來彌勒山。']],
 [/聖誕|耶誕|merry|xmas|christmas/i,['聖誕快樂！🎄','Merry Christmas！','聖誕快樂，祝你平安喜樂。']],
 [/煙火|煙花/,['白陽廣場看煙火最清楚喔！','左邊有「放煙火」按鈕，你也試試。','剛剛那朵好漂亮！']],
 [/許願|心願/,['許願樹可以掛心願卡，要不要去看看？','願大家的心願都實現。']],
 [/母殿|老師的話|抽/,['母殿裡可以抽一張老師的話。','走進母殿看看吧，很寧靜。']],
 [/謝謝|感恩|thank/i,['不客氣～','感恩！']],
 [/再見|掰|拜拜|\bbye\b/i,['掰掰，下次見！','慢走喔～']],
 [/[?？]|哪|怎麼|什麼/,['我也在逛，可以打開景點地圖看看。','這個我不太清楚，導覽站點有介紹喔。']],
 [/./,['嗯嗯！','真的耶～','一起逛逛吧。','今天上山的人好多。']]
];
function visitorReply(text){
 const list=visitorReplies.find(([pattern])=>pattern.test(text))[1];
 return list[Math.floor(Math.random()*list.length)]
}
// Whoever is named answers, otherwise the nearest one within earshot.
function visitorHear(text){
 const shown=visitors.filter(v=>v.shown);
 const p=shown.find(v=>text.toLowerCase().includes(v.name.toLowerCase()))
  ||shown.filter(v=>distanceTo(v)<RANGE).sort((a,b)=>distanceTo(a)-distanceTo(b))[0];
 if(!p)return;
 setTimeout(()=>{
  const reply=visitorReply(text);
  p.text=reply;p.bubbleUntil=Date.now()+8500;line(p.name+'（虛擬旅伴）',reply);
  if(p!==launcher){if(p.travel)p.hold=6;else{p.path=[];p.wait=6}p.face=Math.atan2(pos.x-p.x,p.z-pos.z);gesture(p,1)}
 },900+Math.random()*1400)
}
function gesture(p,k){p.pose=[++visitorSerial,0,k]}
// Route to a spot: straight if clear, otherwise through one free point.
function sendTo(p,tx,tz){
 if(clearWay(p.x,p.z,tx,tz)){p.path=[[tx,tz,0]];return true}
 for(let i=0;i<14;i++){
  const [mx,mz]=freeSpot();
  if(clearWay(p.x,p.z,mx,mz)&&clearWay(mx,mz,tx,tz)){p.path=[[mx,mz,0],[tx,tz,0]];return true}
 }
 return false
}
// A longer walk between the plaza and a guide point, stairs included.
function travelTo(p,dest){
 const route=plan(dest,false,null,[p.x,p.z,p.level]);
 if(!route.length)return false;
 setOff(p,smoothMeeting(route),0);
 return true
}
function setOff(p,path,delay){p.path=path;p.travel=true;p.pose=null;p.look=null;p.wait=0;p.hold=delay;p.busy=0}
// The first one plans the way; companions follow a few steps behind.
function travelGroup(members,dest,post){
 const [lead,...rest]=members,from=[lead.x,lead.z,lead.level];
 if(!travelTo(lead,dest))return false;
 const group=++groups,way=lead.path.slice();
 lead.post=post;lead.group=group;lead.speed=2.7;
 rest.forEach((p,i)=>{
  if(p.level===from[2]&&clearWay(p.x,p.z,from[0],from[1],from[2])){
   const path=[from,...way];
   const spot=post===null?[...freeSpot(),0]:postSpot(post);
   if(clearWay(dest[0],dest[1],spot[0],spot[1],dest[2]))path.push(spot);
   setOff(p,path,.55*(i+1))
  }else if(!travelTo(p,dest))return;
  p.post=post;p.group=group;p.speed=2.7
 });
 return true
}
let rotateAt=6,roamAt=14;
// Some of one away group, nobody more than the limit.
function awayGroup(limit){
 const away=visitors.filter(v=>v.post!==null&&!v.travel);
 const first=away[Math.floor(Math.random()*away.length)];
 return first?away.filter(v=>v.group===first.group&&v.post===first.post).slice(0,limit):[]
}
function rotateVisitors(){
 const walking=visitors.filter(v=>v.travel);
 // Trading places with the plaza keeps three to five there.
 if(visitorClock>=rotateAt&&!walking.some(v=>v.exchange)){
  rotateAt=visitorClock+2;
  const home=visitors.filter(v=>v.post===null);
  const comeIn=home.length<=3||home.length<5&&Math.random()<.5;
  let members=[],ok=false;
  if(comeIn){
   members=awayGroup(Math.min(5-home.length,1+Math.floor(Math.random()*2)));
   const [x,z]=freeSpot();
   if(members.length)ok=travelGroup(members,[x,z,0],null)
  }else{
   const free=home.filter(v=>v!==launcher&&!v.travel);
   members=free.slice(Math.floor(Math.random()*free.length)).slice(0,Math.min(home.length-3,1+Math.floor(Math.random()*2)));
   const k=freePost();
   if(k!==undefined)members=members.slice(0,postCap(k)-atPost(k));
   if(members.length&&k!==undefined)ok=travelGroup(members,postSpot(k),k)
  }
  if(ok)for(const p of members)p.exchange=p.travel;
  return
 }
 // Meanwhile another group may move from one guide point to the next.
 if(visitorClock>=roamAt){
  roamAt=visitorClock+2;
  if(walking.some(v=>!v.exchange))return;
  const k=freePost(),members=awayGroup(k===undefined?0:Math.min(3,postCap(k)-atPost(k)));
  if(members.length&&k!==undefined&&travelGroup(members,postSpot(k),k))roamAt=visitorClock+6+Math.random()*10
 }
}
// Visitors standing close together chat in turns. Only speech bubbles, so the
// chat log stays for real travelers.
const visitorTalk=[
 ['今天的雪景好漂亮','對啊，像在國外過聖誕','幫我拍一張好嗎？','好啊，站過去一點'],
 ['你剛剛有看到煙火嗎？','有！那朵好大','等一下再放一次','好，我們去廣場看'],
 ['Merry Christmas!','Merry Christmas！','你許願了嗎？','許了，先保密'],
 ['這裡好安靜','走一走心情很好','下次帶家人一起來'],
 ['Have you seen the bridge?','Yes, the pond is lovely.','Let’s walk back that way.'],
 ['麋鹿好可愛','可以餵飼料喔','真的？等一下去試試'],
 ['你從哪裡過來的？','剛從迎啟橋走上來','風景怎麼樣？','很值得，慢慢逛'],
 ['母殿裡可以抽老師的話','你抽到什麼？','要我惜福感恩','很好啊'],
 ['腳會不會痠？','還好，這裡很好走','那再逛一圈'],
 ['This tree is huge!','聖誕樹上有好多祝福喔','Cool, let’s take a look.'],
 ['晚上的燈好美','白天來也很舒服','下次白天再來一次'],
 ['你吃晚餐了嗎？','還沒，逛完再去','那等等一起'],
 ['剛剛那朵大玉好圓！','聲音震到心裡','還會再放嗎？','等一下應該還有'],
 ['有點冷耶','走一走就暖了','廣場有營火喔','那過去烤一下'],
 ['你第一次來嗎？','對啊，朋友推薦的','覺得怎麼樣？','比想像中大'],
 ['It’s so peaceful here.','Yeah, I love it.','Let’s take a photo.'],
 ['那邊的彌勒佛笑得好開心','看了心情就好','對，煩惱都忘了'],
 ['你走到哪一站了？','快走完一半了','我才剛開始','那你慢慢看'],
 ['聖誕節有什麼願望？','全家平安健康','這個好','你也是喔']
];
const chats=[];
let chatAt=3;
const near=(a,b)=>a.level===b.level&&Math.hypot(a.x-b.x,a.z-b.z)<3.6;
const idle=v=>!v.busy&&v!==launcher&&(!v.path.length||v.travel);
function say(p,text){p.text=text;p.bubbleUntil=Date.now()+2800}
function visitorChatter(dt){
 for(const p of visitors)if(p.busy>0)p.busy=Math.max(0,p.busy-dt);
 if(visitorClock>=chatAt){
  chatAt=visitorClock+1;
  for(const a of visitors){
   if(!idle(a)||Math.random()>.8)continue;
   // Walking companions talk on the move; the others gather where they stand.
   const others=visitors.filter(b=>b!==a&&idle(b)&&b.travel===a.travel&&near(a,b)).slice(0,2);
   if(!others.length)continue;
   const members=[a,...others],lines=visitorTalk[Math.floor(Math.random()*visitorTalk.length)];
   for(const p of members)p.busy=lines.length*3+1+Math.random()*4;
   if(!a.travel)for(const p of members){
    const other=p===a?others[0]:a;
    p.path=[];p.wait=lines.length*3+1;p.face=Math.atan2(other.x-p.x,p.z-other.z)
   }
   chats.push({members,lines,i:0,at:visitorClock})
  }
 }
 for(let c=chats.length-1;c>=0;c--){
  const t=chats[c];
  if(visitorClock<t.at)continue;
  const p=t.members[t.i%t.members.length];
  if(t.i>=t.lines.length||!t.members.every(v=>near(v,p))){chats.splice(c,1);continue}
  say(p,t.lines[t.i++]);if(!p.travel)gesture(p,t.i===1?1:[1,2,3][t.i%3]);
  t.at=visitorClock+3
 }
}
// Keep a gap from where the others stand or are heading.
const crowded=(p,x,z,gap,l=0)=>visitors.some(o=>{
 if(o===p)return false;
 const end=o.path.length?o.path.at(-1):[o.x,o.z,o.level];
 return end[2]===l&&Math.hypot(end[0]-x,end[1]-z)<gap
});
function nextSight(p){
 if(p.post!==null){
  // Stroll around the guide point and look at it.
  const [x,z,l]=destinations[p.post];
  const [tx,tz]=postSpot(p.post);
  if(clearWay(p.x,p.z,tx,tz,l)){p.path=[[tx,tz,l]];p.look=[x,z,[1,2,3,4,5]]}
  else p.wait=1;
  return
 }
 // Now and then walk over to someone else on the plaza for a chat.
 const friends=visitors.filter(v=>v!==p&&v!==launcher&&v.post===null&&!v.path.length&&!v.travel);
 if(friends.length&&Math.random()<.45){
  const f=friends[Math.floor(Math.random()*friends.length)],a=Math.random()*tau;
  const tx=f.x+1.3*sin(a),tz=f.z+1.3*cos(a);
  if(canGo(tx,tz,0,true)&&!crowded(p,tx,tz,.9)&&sendTo(p,tx,tz)){p.look=[f.x,f.z,[1,2]];return}
 }
 for(let i=0;i<8;i++){
  const [x,z,r,moves]=visitorSights[Math.floor(Math.random()*visitorSights.length)],a=Math.random()*tau;
  const tx=x+r*sin(a),tz=z+r*cos(a);
  if(!canGo(tx,tz,0,true)||crowded(p,tx,tz,2.4))continue;
  if(sendTo(p,tx,tz)){p.look=[x,z,moves];return}
 }
 p.wait=1
}
// One of the plaza visitors wanders toward the middle and sets off a small
// volley while the others carry on.
// Pause only scheduled shows and simulated visitors. Real visitors keep
// their fire button, six-second cooldown and multiplayer playback.
const automaticFireworks=false;
let launcher=null;
function chooseLauncher(){
 if(beforeMidnight()){launchAt=visitorClock+5;return}
 const home=visitors.filter(v=>v.post===null&&!v.travel);
 for(let i=0;i<20;i++){
  const p=home[Math.floor(Math.random()*home.length)],a=Math.random()*tau,r=3+Math.random()*5;
  const x=r*sin(a),z=site.plaza+r*cos(a);
  if(!p||p===launcher||!canGo(x,z,0,true)||Math.hypot(x-pos.x,z-pos.z)<1.5||crowded(p,x,z,2)||!sendTo(p,x,z))continue;
  launcher=p;p.wait=0;p.pose=null;p.look=[0,site.plaza,[5]];return
 }
 launchAt=visitorClock+3
}
// At night the plaza show comes in streaks of one to six rounds with uneven
// rests between them, and every round is shuffled so it does not feel scripted.
let autoAt=0,streak=0;
const autoNight=()=>parkDay.value<.15;
function roundScore(){
 const score=fireScore.filter(e=>Math.random()<(e[6]===7?.6:.75)).map(([t,x,y,z,r,,shape])=>
  [max(0,t+Math.random()*.6-.3),x+Math.random()*3-1.5,y,z,r,Math.floor(Math.random()*fireThemes.length),shape]);
 score.fountain=Math.random()<.35;
 return score.length?score:fireScore
}
function autoShow(){
 if(beforeMidnight()){plazaGala();return}
 if(!autoNight()||Math.hypot(pos.x,pos.z-site.plaza)>100||!visitorUnderSky()){autoAt=0;streak=0;return}
 const now=performance.now();
 if(!autoAt){autoAt=now+2000+Math.random()*3000;return}
 if(now<autoAt||shows.length>2)return;
 if(!streak)streak=1+Math.floor(Math.random()*6);
 streak--;
 // Inside a streak the next round starts as the last one fades.
 autoAt=now+(streak?5000+Math.random()*2000:8000+(Math.random()<.7?3000+Math.random()*2000:8000+Math.random()*7000));
 skyBloom(0,site.plaza,0,Math.atan2(-pos.x,pos.z-site.plaza),now,false,roundScore())
}
function lightOne(){
 const p=launcher;launcher=null;launches++;
 p.wait=3+Math.random()*3;gesture(p,5);
 launchAt=visitorClock+3+Math.random()*7;
 const d=Math.hypot(pos.x,pos.z-site.plaza);
 if(autoNight()||shows.length||d>45||!openSky(pos.x,pos.z,level))return;
 const volley=[0,.7,1.5].slice(0,2+Math.floor(Math.random()*2)).map(t=>{
  const [,x,y,z,size,,shape]=fireScore[Math.floor(Math.random()*fireScore.length)];
  return [t,x,y,z,shape===7?size:min(size,5),Math.floor(Math.random()*fireThemes.length),shape]
 });
 skyBloom(0,site.plaza,0,Math.atan2(-pos.x,pos.z-site.plaza),performance.now(),false,volley)
}
function walkVisitor(p,dt){
 let go=p.speed*dt;
 while(p.path.length&&go>0){
  const [tx,tz,l]=p.path[0],dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz);
  if(d>.001)p.face=Math.atan2(dx,-dz);
  if(d<=go){p.x=tx;p.z=tz;p.level=l;p.path.shift();go-=d}
  else{p.x+=dx/d*go;p.z+=dz/d*go;go=0}
 }
 if(!p.path.length){
  if(p.exchange)rotateAt=visitorClock+6+Math.random()*10;
  p.travel=p.exchange=false;p.speed=2.3+(visitors.indexOf(p)%4)*.35;
  if(p.look){p.face=Math.atan2(p.look[0]-p.x,p.z-p.look[1]);const m=p.look[2];gesture(p,m[Math.floor(Math.random()*m.length)])}
  p.wait=2.8+Math.random()*4
 }
}
function moveVisitors(dt){
 if(!entered){
  if(visitorSeen){for(const p of visitors){p.shown=p.player.root.visible=false;crowd.release(p)}visitorSeen=false}
  return
 }
 visitorSeen=true;visitorClock+=dt;
 rotateVisitors();
 if(automaticFireworks)autoShow();
 visitorChatter(dt);
 // Everyone talks, but only the five nearest speakers get a bubble on screen.
 const now=Date.now();
 visitors.filter(v=>v.shown&&v.bubbleUntil>now).map(v=>[Math.hypot(v.x-pos.x,v.z-pos.z),v])
  .sort((a,b)=>a[0]-b[0]).forEach(([,v],i)=>v.aloud=i<5);
 if(automaticFireworks&&!launcher&&visitorClock>=launchAt)chooseLauncher();
 const limit=mobile?40:visitorCount;
 const cut=limit<visitorCount?visitors.map(v=>Math.hypot(v.x-pos.x,v.z-pos.z)).sort((a,b)=>a-b)[limit-1]:70;
 for(const p of visitors){
  let moving=0;
  if(p.hold>0)p.hold-=dt;
  else if(p.path.length){
   walkVisitor(p,dt);moving=p.speed
  }else if(automaticFireworks&&p===launcher)lightOne();
  else if((p.wait-=dt)<=0){p.pose=null;nextSight(p)}
  p.tx=p.x;p.tz=p.z;p.zone=roomAt(p.x,p.z,p.level);
  const far=Math.hypot(p.x-pos.x,p.z-pos.z),shown=far<70&&far<=cut&&abs(ground(p.z,p.x,p.level)-(ride?.y??ground(pos.z)))<8;
  if(!shown){if(p.shown){p.shown=p.player.root.visible=false;crowd.release(p)}p.pose=null;continue}
  p.shown=p.player.root.visible=true;p.seen=Date.now();
  if(p.pose&&p.pose[1]>motionTimes[p.pose[2]]*1000)p.pose=null;
  p.player.update(p.x,p.z,-p.face,moving,dt,p.level);
  crowd.advance(p,dt,moving)
 }
}
let last=0,frame=0;

function run(now){if(frame&&now-last<(!entered?250:modal.open?95:lite?31:0)){requestAnimationFrame(run);return}if(frame&&entered)track(now-last);let dt=min(.066,(now-last)/1000);last=now;forecast(dt);if(frame%18===0)detailJade();tick(dt);movePeers(dt);tickShows();crowdLabels();if(frame%2===0||modal.open)chatter();if(frame%(lite?8:4)===0)mini();
if(entered&&sound&&volume&&audioCtx?.state==="running")updateFallSound();
updateField();
if(zone==="out"&&(!lite||frame%2===0))animateWater(lite?dt*2:dt,now/1000);stepGuests(dt);winterStep(now*.001);treePost.frameStep(now*.001);updateCarols();fireStep();festiveStep();updatePond(now);renderer.render(scene,cam);if(!frame){$('loader').hidden=true;setTimeout(sync,0);setTimeout(warmUp,300)}frame++;requestAnimationFrame(run)}
$('loading').textContent='正在繪製迎啟橋…';updateTask();

let session=null;
// Signed-in multiplayer presence is independent of anonymous public cards.
function plazaCards(){
 const receivers=['給每一位旅人','給家人','給好朋友','給遠方的你','給正在努力的你','給所有前賢','給孩子們','給新一年的自己','給每位默默付出的人','給此刻需要勇氣的你'];
 const wishes=['願你平安喜樂，日日有好心情。','願你心中有光，腳下有路。','願一家人常相聚，笑聲常在。','願你每一次出發，都能平安回家。','願所有的善意，都能溫暖彼此。','願你所到之處，都有微笑迎接。','願你身體健康，心願圓滿。','願你常懷感恩，處處結善緣。','願新的一年，福慧增長。','願你在忙碌中，也能好好休息。','願日日是好日，時時有歡喜。','聖誕快樂！願這場雪為你捎來好消息。'];
 const inks=['#9d213c','#105647','#224c82','#85401e'];
 const shades=['莓果紅','松針綠','星夜藍','琥珀金'];
 const slots=24,limit=slots*inks.length*receivers.length*wishes.length;
 const valid=n=>Number.isSafeInteger(n)&&n>0&&n<=limit;
 function code(who,what,hue,slot){
  if(![who,what,hue,slot].every((n,i)=>Number.isInteger(n)&&n>=0&&n<[receivers.length,wishes.length,inks.length,slots][i]))return 0;
  return 1+slot+slots*(hue+inks.length*(what+wishes.length*who))
 }
 function decode(n){
  if(!valid(n))return null;
  let v=n-1,slot=v%slots;v=Math.floor(v/slots);
  const hue=v%inks.length;v=Math.floor(v/inks.length);
  return {slot,hue,who:receivers[Math.floor(v/wishes.length)],text:wishes[v%wishes.length]}
 }
 let items=[],dirty=true,inCourt=false,invited=false,lastCall='',busy=false,epoch=0,refreshAt=0,loaded=false,error='',loading=false;
 const keyName='andong-tree-editor-v1';
 const randomHex=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>b.toString(16).padStart(2,'0')).join('');
 function editor(write){
  try{
   let k=localStorage.getItem(keyName);
   if(!k&&write){localStorage.setItem(keyName,randomHex(16));k=localStorage.getItem(keyName)}
   if(/^[a-f0-9]{32}$/.test(k))return k
  }catch{}
  if(write)throw Error('storage');
  return '0'.repeat(32)
 }
 async function request(action,key){
  const res=await fetch(lobbyURL.replace(/park$/,'cards'),{method:'POST',body:key+':'+action,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error('network');
  const d=await res.json();
  if(d?.version!==4)throw Error('version');
  return d
 }
 let hidden=new Set();
 async function moderation(){
  try{
   const r=await fetch('https://andong-wishes.harrypottter.chatgpt.site/tree-hidden',{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(4500)});
   const v=await r.json();
   if(r.ok&&Array.isArray(v.hidden)&&v.hidden.every(Number.isSafeInteger))return new Set(v.hidden)
  }catch{}
  return hidden
 }
 const spot=n=>(n>=12?'左樹':'右樹')+' · '+(1+n%12)+' 號';
 let render=null;
 async function sync(){
  if(loading||busy)return;
  const ver=++epoch,key=editor(false),pending=moderation(),next=[];
  loading=true;refreshAt=Date.now()+30000;render?.();
  try{
   let cursor=0;
   do{
    const d=await request('?'+(cursor||''),key);
    if(!Array.isArray(d.cards)||typeof d.more!=='boolean'||(d.more&&!d.cards.length))throw Error();
    for(const [id,n,mine] of d.cards){
     if(!valid(n)||!Number.isSafeInteger(id)||id<1||(cursor&&id>=cursor))throw Error();
     next.push({...decode(n),id,mine:mine===1});cursor=id
    }
    if(!d.more)break
   }while(ver===epoch);
   const blocked=await pending;
   if(epoch!==ver)return;
   hidden=blocked;items=next.filter(c=>!hidden.has(c.id)||c.mine);dirty=true;loaded=true;error=''
  }catch{if(epoch===ver)error=loaded?'同步失敗，保留上次讀取的卡片。':'暫時無法讀取，請稍後重試。'}
  finally{if(epoch===ver){loading=false;render?.()}}
 }
 function changing(){
  ++epoch;loading=false;busy=true
 }
 const near=()=>entered&&!ride&&level===0&&pos.z>6&&treeDistance(pos.x,pos.z)<(inCourt?23:21);
 const trigger=$('treeCards');
 const group=new T.Group();scene.add(group);group.name='白陽廣場 · 許願牆';
 const paper=new T.PlaneGeometry(.64,.84),cord=new T.CylinderGeometry(.013,.013,.40,5);
 const twine=new T.MeshBasicMaterial({color:0xffda87});
 const styles=new Map(),moving=!matchMedia('(prefers-reduced-motion: reduce)').matches;
 function style(hue){
  const key=hue;
  if(styles.has(key))return styles.get(key);
  const map=tex(256,336,(c,w,h)=>{
   c.fillStyle=inks[hue];c.fillRect(0,0,w,h);
   c.strokeStyle='#ffe2a0';c.lineWidth=5;c.strokeRect(10,10,236,316);
   c.fillStyle='#fff0c5';c.beginPath();c.arc(128,28,10,0,tau);c.fill();
   c.fillStyle='#ffe28a';c.shadowColor='#ffbb30';c.shadowBlur=25;
   c.font='bold 137px serif';c.textAlign='center';c.fillText('福',128,225);
   c.shadowBlur=8;c.fillStyle='#fff6d2';c.fillText('福',128,225);
   c.font='52px serif';c.fillText('✦',128,298)
  });
  const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide});
  styles.set(key,mat);return mat
 }
 // One transparent pass per occupied spot. Reuse geometry, shader and texture.
 const auraPlane=new T.PlaneGeometry(1.28,1.68);
 const wishTime={value:0};
 const aura=new T.ShaderMaterial({
  uniforms:{clock:wishTime},transparent:true,depthWrite:false,side:T.FrontSide,blending:T.AdditiveBlending,
  vertexShader:`
   varying vec2 coord;
   varying float phase;
   void main(){
    coord=(uv-.5)*2.;
    phase=dot(modelMatrix[3].xyz,vec3(1.2,.8,.3));
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 coord;
   varying float phase;
   uniform float clock;
   float gleam(vec2 d,float glow){
    d*=vec2(1.,1.31);
    float r=length(d);
    float ray=exp(-abs(d.x*d.y)*460.-r*7.5);
    return glow*(1.8*ray+.95*exp(-r*12.));
   }
   void main(){
    vec2 p=coord;
    vec2 d=abs(p)-.5;
    float edge=length(max(d,vec2(0.)))+min(0.,max(d.x,d.y));
    float t=clock+phase;
    float pulse=.5+.5*sin(t*2.05);
    float halo=(.19+.19*pulse)*exp(-abs(edge)*9.)+.24*exp(-abs(edge)*55.);
    float flecks=gleam(p-vec2(-.46,.45),pow(.5+.5*sin(t*2.5),6.))
                +gleam(p-vec2(.46,-.29),pow(.5+.5*sin(t*2.5+2.1),6.))
                +gleam(p-vec2(.14,.23),pow(.5+.5*sin(t*2.5+4.2),8.));
    float stripe=abs(p.x-.4*p.y-(fract(t*.29)*3.4-1.7));
    float sheen=(1.-smoothstep(.0,.14,stripe))*(1.-smoothstep(-.045,0.,edge))*.27;
    vec3 light=vec3(1.,.69,.23)*halo+vec3(1.,.91,.6)*(flecks+sheen);
    gl_FragColor=vec4(light,1.);
   }`
 });
 const targets=[];
 function rebuild(){
  group.clear();targets.length=0;dirty=false;
  const used=new Set();
  for(const c of items){
   const k=c.slot;
   if(hidden.has(c.id)||used.has(k))continue;
   used.add(k);
   const side=k>=12?-1:1,a=(k%3-1)*.74,h=[8,6.25,4.4,2.51][Math.floor(k%12/3)];
   const r=(4.46*Math.pow(1-(h-1.35)/12.15,.87)+.76)*winterCourt.scale;
   const pivot=new T.Group();group.add(pivot);
   pivot.position.set(side*winterCourt.x+r*sin(a),winterCourt.y+(h+.62)*winterCourt.scale,winterCourt.z+r*cos(a));
   pivot.scale.setScalar(winterCourt.scale);pivot.rotation.y=a;
   const rope=new T.Mesh(cord,twine);rope.position.set(0,-.18,-.48);rope.rotation.x=-1.195;rope.scale.y=2.62;pivot.add(rope);
   const tag=new T.Mesh(paper,style(c.hue));tag.position.y=-.86;tag.scale.setScalar(1.22);
   const shine=new T.Mesh(auraPlane,aura);shine.position.z=.004;tag.add(shine);
   pivot.add(tag);targets.push({tag,c});pivot.updateMatrixWorld(true)
  }
 }
 function frameStep(t){
  inCourt=near();
  if(!inCourt)invited=false;
  const showButton=inCourt&&!modal.open&&chatBox.hidden;
  if(showButton){
   const text='許願牆 · 看祝福';
   if(lastCall!==text){
    lastCall=text;$('treeCall').textContent=text;
    trigger.classList.toggle('inviting',!invited)
   }
  }
  if(trigger.hidden!==!showButton)trigger.hidden=!showButton;
  group.visible=entered&&pos.z>0&&treeDistance(pos.x,pos.z)<52;
  if(dirty)rebuild();
  if(group.visible&&moving)wishTime.value=t;
  if(group.visible&&moving)for(let j=0;j<targets.length;j++){
   const p=targets[j].tag.parent;p.rotation.z=.079*sin(t*1.74+j*3.1);p.rotation.x=.075*cos(t*2.2+j)
  }

  if(!document.hidden&&(inCourt||(modal.open&&render&&$('treeBook')?.isConnected))&&Date.now()>refreshAt)sync()
 }
 function tap(ray){
  if(!near())return false;
  if(dirty)rebuild();
  const hit=ray.intersectObjects(targets.map(o=>o.tag),false)[0];
  if(hit&&hit.point.clone().sub(V(Math.sign(hit.point.x)*winterCourt.x,hit.point.y,winterCourt.z)).dot(ray.ray.direction)<0){
   const {tag,c}=targets.find(o=>o.tag===hit.object);
   read(c,()=>menu(c.slot),false,tagRect(tag));return true
  }
  if(ray.intersectObjects(winterFirs,false).length){menu();return true}
  return false
 }

 // Older multiplayer clients can still exchange positions, never the edit key.
 function toHost(){return {cardVersion:1,blessing:0}}
 function toGuests(){}
 function fromGuest(){}
 function offline(){}
 function updateOthers(){}
 function fitBook(){
  const vp=window.visualViewport;
  if(!vp||!modal.open||!$('treeBook')?.isConnected)return;
  modal.style.setProperty('--book-height',vp.height+'px');
  modal.style.setProperty('--book-top',vp.offsetTop+'px');
 }
 window.visualViewport?.addEventListener('resize',fitBook);
 window.visualViewport?.addEventListener('scroll',fitBook);
 function stage(title,content){
  invited=true;stopAuto();displayTools(false);
  show(title,'<section id="treeBook">'+content+'</section>','白陽廣場　／　聖誕許願樹');fitBook()
 }
 function preview(c){
  const el=$('cardPreview');el.style.backgroundColor=inks[c.hue];
  $('cardTo').textContent=c.who;$('cardMessage').textContent=c.text
 }
 const cardHTML='<div id="cardPreview"><small id="cardTo"></small><div id="cardMessage"></div><span aria-hidden="true">✦</span></div>';
 // Project the actual tag before the dialog changes the camera or stops the walk.
 function tagRect(tag){
  const pt=(x,y)=>V(x,y,0).applyMatrix4(tag.matrixWorld).project(cam);
  const mid=pt(0,0),top=pt(0,.42),bottom=pt(0,-.42),left=pt(-.32,0),right=pt(.32,0);
  return {x:(1+mid.x)*innerWidth/2,y:(1-mid.y)*innerHeight/2,
   width:Math.abs(right.x-left.x)*innerWidth/2,height:Math.abs(top.y-bottom.y)*innerHeight/2,
   tilt:Math.atan2((top.x-bottom.x)*innerWidth,(top.y-bottom.y)*innerHeight)}
 }
 function lift(origin){
  const letter=$('wishLetter');
  if(!moving||!origin||!letter?.animate)return;
  const r=letter.getBoundingClientRect();
  if(!r.width||!r.height)return;
  const dx=origin.x-r.left-r.width/2,dy=origin.y-r.top-r.height/2;
  const sx=Math.max(.035,origin.width/r.width),sy=Math.max(.045,origin.height/r.height);
  letter.animate([
   {transform:'translate('+dx+'px,'+dy+'px) rotate('+(origin.tilt||0)+'rad) scale('+sx+','+sy+')'},
   {transform:'translate('+dx*.18+'px,'+(dy*.18-18)+'px) rotate(-4deg) scale(.79,.94)',offset:.66},
   {transform:'translate(0,0) rotate(0deg) scale(1)'}
  ],{duration:540,easing:'cubic-bezier(.22,.68,.3,1)',fill:'backwards'})
 }
 const spray='<svg viewBox="0 0 100 84" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5 8 Q31 45 95 53 M9 8 Q18 30 19 77 M22 28 L16 11 M32 36 L27 16 M42 41 L38 23 M52 46 L47 27 M62 49 L59 35 M72 51 L69 39 M82 52 L80 44 M29 34 L31 49 M39 40 L43 57 M51 45 L56 63 M61 49 L69 64 M74 51 L81 61 M14 24 L4 32 M16 34 L6 43 M18 45 L8 54 M19 56 L12 65 M18 53 L26 60 M19 64 L24 69"/></g><g fill="#b17532"><circle cx="53" cy="16" r="4"/><circle cx="63" cy="23" r="3"/><circle cx="51" cy="7" r="2"/></g></svg>';
 const cover='<span class="foil"><i></i>福<small>✦</small></span>';
 function read(c,back=()=>menu(),posted=false,origin=null,turn=0){
  render=null;
  const stack=hidden.has(c.id)?[c]:items.filter(v=>v.slot===c.slot&&!hidden.has(v.id));
  const index=stack.findIndex(v=>v.id===c.id),many=stack.length>1&&index>=0;
  stage(posted?'已掛上許願卡':'聖誕許願卡',`
   <div id="wishScene" class="${turn?turn>0?'leafNext':'leafPrev':'arriving'}">
    <article id="wishLetter" style="--ink:${inks[c.hue]}" aria-live="polite">
     <div class="letterPaper">
      <div class="sprig">${spray}</div><div class="sprig">${spray}</div>
      <div class="letterStar" aria-hidden="true">✦</div>
      <div id="cardTo"></div><div id="cardMessage"></div>
      <div class="letterSign">安東彌勒山　·　白陽廣場</div>
      <div id="receipt"></div>
     </div>
     <div aria-hidden="true" class="wing wingL">${cover}</div><div aria-hidden="true" class="wing wingR">${cover}</div>
    </article>
    <div class="letterFoot">
     ${many?'<div class="stackNav"><button id="stackPrev">‹ 上一張</button><span id="stackCount" aria-live="polite">同一掛點<br>第 '+(index+1)+' 張 / 共 '+stack.length+' 張</span><button id="stackNext">下一張 ›</button></div>':''}
     ${hidden.has(c.id)?'<p>管理員已暫時隱藏這張卡。</p>':posted?'<p>請記下卡號或截圖。換裝置可搜尋，取下請用原瀏覽器。</p>':''}
     <div class="letterLinks"><button id="cardBack">回到許願牆</button>${c.mine?'<button type="button" id="takeCard">取下這張卡</button>':''}</div>
    </div>
   </div>`);
  $('cardTo').textContent=c.who;$('cardMessage').textContent=c.text.replace(/([，！])/,'$1\n');
  $('receipt').textContent='#'+c.id+'　'+spot(c.slot)+'　'+shades[c.hue];
  $('cardBack').onclick=back;
  if(many){
   const flip=step=>{
    const next=stack[(index+step+stack.length)%stack.length];
    const current=items.find(x=>x.id===next.id&&!hidden.has(x.id));
    if(!current)return back();
    read(current,back,false,null,step)
   };
   $('stackPrev').onclick=()=>flip(-1);$('stackNext').onclick=()=>flip(1)
  }
  if(turn)$(turn>0?'stackNext':'stackPrev')?.focus?.({preventScroll:true});
  else{lift(origin);$('close').focus?.({preventScroll:true})}

  if(c.mine)$('takeCard').onclick=async()=>{
   if(busy||!window.confirm('確定取下 #'+c.id+'？取下後所有人都看不到這張卡。'))return;
   const b=$('takeCard');b.disabled=true;changing();
   try{
    const result=await request('-'+c.id,editor(true));
    if(result.removed!==c.id)throw Error();
    items=items.filter(v=>v.id!==c.id);dirty=true;
    if(b.isConnected)back();toast('已取下 #'+c.id)
   }catch{b.disabled=false;b.textContent='未確認取下，請重新整理許願牆'}
   finally{busy=false;sync()}
  }
 }
 function menu(focusSlot=null,query='',mine=false,page=0){
  const size=12;
  stage('聖誕許願牆',`<div class="wallHead"><button id="wallReload">更新</button></div>
   <p class="cardFine">兩棵樹的祝福都在這裡，聖誕許願已截止，歡迎經過看看。換了瀏覽器？在「全部祝福」搜尋祝福、對象或卡號。</p>
   <input id="wallSearch" aria-label="搜尋許願卡" placeholder="搜尋祝福、對象或 #卡號" type="search" maxlength="80" autocomplete="off">
   <div class="cardPair cardMode"><button id="allCards">全部祝福</button><button id="ownCards">我的 (此瀏覽器)</button></div>
   <p id="wallCount" role="status" class="cardFine"></p><div id="cardRows"></div>
   <div class="cardPair" id="wallPages"><button id="wallPrev">上一頁</button><button id="wallNext">下一頁</button></div>`);
  const rows=$('cardRows'),input=$('wallSearch'),book=$('treeBook');
  input.value=query;
  const refresh=()=>{
   if(!modal.open||!rows.isConnected)return;
   const q=input.value.trim().normalize('NFKC').replace(/^#/,'');
   let list=items.filter(c=>(mine?c.mine:!hidden.has(c.id))&&(!q||String(c.id)===q||(c.who+c.text).includes(q)));
   if(focusSlot!==null)list.sort((a,b)=>Number(b.slot===focusSlot)-Number(a.slot===focusSlot));
   const pages=Math.max(1,Math.ceil(list.length/size));page=Math.max(0,Math.min(pages-1,page));
   $('allCards').setAttribute('aria-pressed',String(!mine));$('ownCards').setAttribute('aria-pressed',String(mine));
   $('wallReload').disabled=loading||busy;
   $('wallCount').textContent=(loading?'更新中… ':error)+(loaded||list.length?((focusSlot!==null?spot(focusSlot)+' 優先顯示　':'')+'共 '+list.length+' 張'+(pages>1?'　'+(page+1)+' / '+pages+' 頁':'')):'');
   rows.replaceChildren();
   if(!list.length&&loaded)rows.textContent=mine?'此瀏覽器沒有符合的卡片。可到全部祝福搜尋。':q?'查無符合的祝福，請換個關鍵字。':'目前沒有卡片。';
   for(const c of list.slice(page*size,(page+1)*size)){
    const b=document.createElement('button');b.type='button';b.className='wallCard';b.style.backgroundColor=inks[c.hue];
    const t=document.createElement('small'),w=document.createElement('strong'),s=document.createElement('span');
    t.textContent=c.who;w.textContent=c.text;s.textContent='#'+c.id+'　'+spot(c.slot)+(hidden.has(c.id)?'　已隱藏':c.mine?'　我的':'');
    b.append(t,w,s);rows.append(b);
    b.onclick=()=>{const y=book.scrollTop,r=b.getBoundingClientRect?.();
     const from=r?{x:r.left+r.width/2,y:r.top+r.height/2,width:r.width,height:r.height}:null;
     read(c,()=>{menu(focusSlot,input.value,mine,page);$('treeBook').scrollTop=y},false,from)}
   }
   $('wallPages').hidden=pages<=1;$('wallPrev').disabled=page===0;$('wallNext').disabled=page===pages-1
  };
  $('wallReload').onclick=sync;
  $('allCards').onclick=()=>{focusSlot=null;mine=false;page=0;input.value='';refresh()};
  $('ownCards').onclick=()=>{focusSlot=null;mine=true;page=0;input.value='';refresh()};
  input.oninput=()=>{page=0;focusSlot=null;refresh()};
  $('wallPrev').onclick=()=>{page--;refresh();book.scrollTop=0};
  $('wallNext').onclick=()=>{page++;refresh();book.scrollTop=0};
  render=refresh;refresh();return sync()
 }
 function compose(){
  return menu();
  render=null;
  const options=arr=>arr.map((v,i)=>'<option value="'+i+'">'+v+'</option>').join('');
  stage('掛一張許願卡',`<form id="cardForm" data-public="yes" autocomplete="off">
   <div class="cardLayout"><div class="cardFields">
    <label for="cardRecipient">想送給誰？</label><select id="cardRecipient">${options(receivers)}</select>
    <label for="cardGreeting">挑選一句祝福</label><select id="cardGreeting">${options(wishes)}</select>
    <div class="cardPair cardOptions"><label>卡片顏色<select id="cardInk">${options(shades)}</select></label><label>選擇聖誕樹<select id="cardTree">${options(['右樹','左樹'])}</select></label></div>
    <p class="cardFine" id="spotLabel"></p>
    <div id="hanger" role="group" aria-label="面向老母殿，點選樹上的掛點">${Array.from({length:12},(_,i)=>'<button type="button" id="spot'+i+'">'+(i+1)+'</button>').join('')}</div>
   </div><div id="cardShare">${cardHTML}
    <p class="cardFine">每個掛點都能再掛卡，原有祝福會保留。點樹上的「福」字卡，就能逐張翻閱。</p>
   </div></div>
   <p class="cardFine"><b>匿名公開</b>　所有人都能閱讀。離線後仍會保留，請用原瀏覽器取下。管理員可暫時隱藏卡片。</p>
   <p class="cardFine" role="status" id="cardNotice"></p>
   <div class="cardActions"><button type="button" class="cardMinor" id="cardCancel">回許願牆</button>
    <button class="cardMain" id="cardHang" type="submit">匿名公開掛卡</button></div></form>`);
  const form=$('cardForm'),hang=$('cardHang'),notice=$('cardNotice');
  let point=7,last=0,nonce='',manual=false;
  const counts=Array(24).fill(0);
  const order=[7,4,10,1,6,8,3,5,9,11,0,2];
  function suggest(){
   counts.fill(0);
   for(const c of items)if(!hidden.has(c.id))counts[c.slot]++;
   const base=12*(+$('cardTree').value);
   if(!manual){
    point=order.reduce((a,b)=>counts[base+b]<counts[base+a]?b:a);
    if(loaded)manual=true
   }
   for(let i=0;i<12;i++){
    const b=$('spot'+i),n=counts[base+i];
    b.innerHTML=(i+1)+'<small>'+(loaded?(n?n+'張':'空位'):'…')+'</small>';
    b.setAttribute('aria-label',(i+1)+' 號，'+(loaded?'已掛 '+n+' 張':'讀取中'))
   }
  }
  $('cardTree').value=pos.x<0?'1':'0';
  const selection=()=>code(+$('cardRecipient').value,+$('cardGreeting').value,+$('cardInk').value,point+12*(+$('cardTree').value));
  function paint(){
   const current=decode(selection());
   if(!current)return;
   preview(current);
   for(let i=0;i<12;i++)$('spot'+i).setAttribute('aria-pressed',String(point===i));
   $('spotLabel').textContent='點選掛點　'+spot(current.slot)+' · '+['左側','正前方','右側'][point%3]+(loaded?' · 已掛 '+counts[current.slot]+' 張':'');
   notice.textContent=''
  }
  for(let i=0;i<12;i++)$('spot'+i).onclick=()=>{manual=true;point=i;paint()};
  form.onchange=e=>{
   if(e.target===$('cardTree')){manual=false;suggest()}
   paint()
  };
  render=()=>{if(form.isConnected&&!busy&&!loading&&!last){suggest();paint()}};
  form.onsubmit=async e=>{
   e.preventDefault();
   if(busy||!modal.open||!form.isConnected)return;
   const n=selection(),c=decode(n);if(!c||$('cardMessage').textContent!==c.text||$('cardTo').textContent!==c.who)return;
   changing();hang.disabled=true;notice.textContent='正在儲存，請稍候…';
   try{
    const k=editor(true);
    if(last!==n){nonce=randomHex(8);last=n}
    const res=await request(n+':'+nonce,k);
    if(!Number.isSafeInteger(res.id)||res.id<=0||res.code!==n)throw Error();
    const posted={...c,id:res.id,mine:true};
    items=[posted,...items.filter(v=>v.id!==posted.id)];dirty=true;
    if(form.isConnected&&modal.open)read(posted,()=>menu(),true);else toast('已掛上許願卡 #'+posted.id)
   }catch(err){
    notice.textContent=err.message==='storage'?'請允許網站儲存資料，才能保留取下卡片的權限。':'尚未確認掛卡成功，請在此重試相同祝福，或回許願牆查看。'
   }finally{busy=false;hang.disabled=false;sync()}
  };
  $('cardCancel').onclick=()=>menu();suggest();paint()
 }

 modal.addEventListener?.('close',()=>{
  if(!modal.open&&$('treeBook')){
   render=null;
   body.replaceChildren();
   modal.style.removeProperty('--book-height');modal.style.removeProperty('--book-top')
  }
 });
 trigger.onclick=()=>{
  if(!near()||modal.open||!chatBox.hidden)return;
  menu()
 };
 return {frameStep,tap,toHost,fromGuest,toGuests,offline,updateOthers,menu}
}
const treePost=plazaCards();

function drop(k){
 let p=peers.get(k);if(!p)return;
 releasePeer(k,p)
}
function clean(o,key){
 if(!o||![o.x,o.z,o.face].every(Number.isFinite)||abs(o.x)>40||o.z< -62||o.z>116||abs(o.face)>1e6||![0,1,2,3].includes(o.suit)||typeof o.name!=='string'||!['out','gallery','upper','hall','family','lounge','culture','heritage','museum','conference'].includes(o.zone))return null;
 return {id:key,car:carY(o),mic:o.mic===true,bow:safeBow(o.bow),motion:safeMotion(o.motion),skyShow:safeShow(o.skyShow),signals:safeSignals(o.signals),level:[0,1,2,3].includes(o.level)?o.level:0,name:o.name.slice(0,12)||'旅人',styleId:o.styleId===1?1:0,zone:o.zone,x:o.x,z:o.z,face:o.face,suit:o.suit,message:typeof o.message==='string'?o.message.slice(0,80):'',sent:Number.isFinite(o.sent)?o.sent:0}
}
function libraryPeer(){
 if(window.Peer)return Promise.resolve(window.Peer);
 return new Promise((ok,no)=>{
 let urls=['https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js','https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js'];
 function load(){if(!urls.length)return no();let script=document.createElement('script');script.src=urls.shift();script.referrerPolicy='no-referrer';let timer=setTimeout(next,5000);
 function next(){clearTimeout(timer);script.onerror=script.onload=null;script.remove();if(window.Peer)ok(window.Peer);else load()}
 script.onload=script.onerror=next;document.head.append(script)}
 load()})
}
function safeSend(c,data){try{if(c.open&&!(c.dataChannel?.bufferedAmount>64000)){c.send(data);return true}}catch{}}
// Public world discovery on static hosting. One visitor relays presence,
// never audio. If that browser leaves, the others re-elect and reconnect.
// Only a per-visit random tag and the selected public blessing code go to the lobby.
const lobbyURL="https://andong-park-lobby.greenmail1011.workers.dev/park";
let lobby=null;
function leaveLobby(l){
 fetch(lobbyURL,{method:'POST',body:l.tag+':leave',keepalive:true,credentials:'omit',referrerPolicy:'no-referrer'}).catch(()=>{})
}
function releaseSeat(){
 const l=lobby;lobby=null;
 if(!l)return;
 clearInterval(l.timer);
 if(l.key||l.busy)leaveLobby(l)
}
function lobbyCard(){
 const l=lobby;if(!l?.key||!session?.ready)return;
 if(l.last!==treePost.toHost().blessing&&!l.busy)pollLobby(l)
}
async function pollLobby(l){
 if(lobby!==l||l.busy)return;
 l.busy=true;
 const n=session?.ready?treePost.toHost().blessing:0;
 try{
  const res=await fetch(lobbyURL,{method:'POST',body:l.tag+':'+n,credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8500)});
  if(!res.ok)throw Error();
  const d=await res.json();
  if(lobby!==l){leaveLobby(l);return}
  if(d?.full===true){
   onlineWanted=false;stopWorld('分區已滿');toast('目前各區已滿，可先單人探索，稍後點人數重新加入');return
  }
  if(!d||typeof d.key!=='string'||!/^[a-f0-9-]{36}$/.test(d.key)||!Number.isInteger(d.room)||d.room<1||d.room>10||
   !Number.isInteger(d.total)||d.total<1||d.total>120||!Array.isArray(d.cards)||d.cards.length>=d.total||
   (l.key&&l.key!==d.key))throw Error();
  l.groups=Array.isArray(d.groups)&&d.groups.length<=10?new Map(d.groups.filter(v=>Array.isArray(v)&&Number.isInteger(v[0])&&v[0]>0&&v[0]<=10&&typeof v[1]==='string'&&/^[a-f0-9-]{36}$/.test(v[1]))):new Map();
  l.seat=Number.isInteger(d.seat)&&d.seat>=1&&d.seat<=120?d.seat:0;
  l.total=d.total;l.room=d.room;l.cards=d.cards;l.last=n;l.failed=0;
  if(!l.key){
   l.key=d.key;
   l.timer=setInterval(()=>pollLobby(l),25000);
   connectPeers(true)
  }
  if(session?.ready)treePost.updateOthers(l.cards);
  refresh()
 }catch{
  if(lobby!==l)return;
  if(!l.key){
   releaseSeat();toast('分區暫時無法連線，改用備用園區，僅分享本區祝福');
   connectPeers(true);return
  }
  if(++l.failed>=2||n!==l.last)retryWorld()
 }finally{l.busy=false}
}
function connectWorld(host=true){
 if(!lobbyURL||typeof fetch==='undefined')return connectPeers(host);
 if(!entered||!onlineWanted||document.hidden||session||lobby)return;
 const tag=Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
 lobby={tag,last:0,failed:0};
 network='安排分區中';refresh();pollLobby(lobby)
}

let onlineWanted=false,retryTimer,tries=0;
function stopWorld(status,keepSeat=false){
 if(!keepSeat)releaseSeat();
 let s=session;session=null;treePost.offline();clearTimeout(retryTimer);
 if(s){clearTimeout(s.deadline);clearInterval(s.loop);s.peer?.destroy()}
 leaveVoice();for(let k of peers.keys())drop(k);
 network=status;refresh()
}
function retryWorld(status='重新連線中'){
 stopWorld(status);
 if(onlineWanted&&!document.hidden)retryTimer=setTimeout(()=>connectWorld(),Math.min(18000,700*2**Math.min(tries++,5))+Math.random()*800)
}
function distanceBetween(a,b){
 return Math.hypot(a.x-b.x,a.z-b.z,personY(a)-personY(b))
}
function forListener(data,who,listener){
 const nearby=listener&&distanceBetween(data,listener)<RANGE;
 return {...data,signals:nearby?{[who]:data.signals?.[who]}:{},message:nearby?data.message:'',sent:nearby?data.sent:0}
}
// Groups are only transport shards. Hosts exchange their own members, never a forwarded roster.
function sharedPark(s,active,token){
 const links=new Map(),next=new Map(),here=lobby.room,own=token();
 const address=n=>'andong-gather-'+lobby.groups.get(n);
 const validId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);
 const who=()=>[own,...s.guests.keys()];
 const current=()=>Date.now();
 let last=0,checkAt=0,refreshAt=0;
 s.myId=own;
 function unbind(n,c){
  const link=links.get(n);if(link?.c!==c)return;
  links.delete(n);next.set(n,current()+2800+Math.random()*2300);
  if(active())for(const key of link.members.keys())drop(key);
  try{c.close()}catch{}
 }
 function bind(n,c){
  if(!active()||!c||n===here||links.has(n)||!lobby.groups.has(n)||c.peer!==address(n)){
   c?.close();return
  }
  const link={c,members:new Map(),seen:current()};links.set(n,link);
  c.on('close',()=>unbind(n,c));c.on('error',()=>unbind(n,c));
  c.on('data',data=>{
   if(!active()||links.get(n)!==link||!Array.isArray(data?.actors)||data.actors.length>12)return;
   const actors=new Map(),local=who();
   for(const row of data.actors){
    const a=decodeActor(row);
    if(!a||!validId(a.id)||local.includes(a.id)||actors.has(a.id))return;
    for(const other of links.values())if(other!==link&&other.members.has(a.id))return;
    actors.set(a.id,a)
   }
   for(const k of link.members.keys())if(!actors.has(k))drop(k);
   link.members=actors;link.seen=current();
   for(const a of actors.values())receive(forListener(a,own,{...pos,level,car:ride?.y}))
  })
 }
 s.acceptLink=c=>{
  if(!c.peer?.startsWith('andong-gather-'))return false;
  const n=Number(c.metadata?.bridge);
  if(!Number.isInteger(n)||n<=here||n>10||c.serialization!=='json'){c.close();return true}
  // A newly opened group may not yet appear in the previous lobby snapshot.
  if(c.peer!==address(n)&&!lobby.busy&&current()>=refreshAt){
   refreshAt=current()+3000;
   pollLobby(lobby).then(()=>{if(active()&&c.open)bind(n,c);else c.close()})
  }else bind(n,c);
  return true
 };
 s.forward=(state)=>{
  const now=current(),out=[{...state,id:own}];
  for(const [k,g] of s.guests){
   if(now-g.seen>9500){s.guests.delete(k);drop(k);g.c.close();continue}
   if(g.data)out.push(g.data)
  }
  if(now>=checkAt){
   checkAt=now+1000;
   for(const [n,link] of links)if(!lobby.groups.has(n)||address(n)!==link.c.peer||now-link.seen>(link.c.open?5200:14500))unbind(n,link.c);
   for(const [n] of lobby.groups)if(here>n&&!links.has(n)&&now>=(next.get(n)||0)){
    next.set(n,now+4200);
    try{bind(n,s.peer.connect(address(n),{serialization:'json',reliable:true,metadata:{bridge:here}}))}catch{}
   }
  }
  const across=[];
  for(const link of links.values()){
   if(!link.c.open||now-link.seen>2400)continue;
   across.push(...link.members.values())
  }
  if(now-last>=210){
   last=now;
   for(const {c,members} of links.values())if(c.open){
    const dest=Array.from(members.values());
    safeSend(c,{actors:out.map(a=>encodeActor(a,dest))})
   }
  }
  const all=out.concat(across);
  s.present=all.length;
  // Send the shared compact roster once per tick. Text and voice negotiation are targeted.
  const compact=all.map(a=>encodeActor(a,[]));
  for(const [k,g] of s.guests){
   if(!g.data)continue;
   const side=[];
   for(const a of all){
    if(a.id===k||(!a.message&&!a.signals?.[k]))continue;
    if(distanceBetween(a,g.data)<RANGE)side.push([a.id,a.message,a.sent,a.signals?.[k]||null])
   }
   safeSend(g.c,{who:k,roster:compact,side})
  }
 }
}
function encodeActor(a,dest){
 const round=x=>Math.round(x*100);
 let chat='',to=null;
 for(const p of dest)if((a.message||a.signals?.[p.id])&&distanceBetween(a,p)<RANGE){
  chat=a.message;
  if(a.signals?.[p.id])(to??={})[p.id]=a.signals[p.id]
 }
 return [a.id,round(a.x),round(a.z),round(a.face),a.level,a.suit,a.styleId,a.zone,a.name,a.mic?1:0,a.car??null,a.motion||a.bow||null,a.skyShow||null,chat,chat?a.sent:0,to]
}
function decodeActor(r){
 if(!Array.isArray(r)||r.length!==16||typeof r[0]!=='string'||!/^[a-f0-9]{32}$/.test(r[0])||!r.slice(1,4).every(Number.isFinite))return null;
 return clean({x:r[1]/100,z:r[2]/100,face:r[3]/100,level:r[4],suit:r[5],styleId:r[6],zone:r[7],name:r[8],mic:r[9]===1,car:r[10],motion:r[11],bow:r[11],skyShow:r[12],message:r[13],sent:r[14],signals:r[15]},r[0])
}
function acceptRoster(s,data,ready){
 if(!Array.isArray(data?.roster)||!Array.isArray(data.side)||data.side.length>119||data.roster.length>120||typeof data.who!=='string'||!/^[a-f0-9]{32}$/.test(data.who)||s.myId&&s.myId!==data.who)return;
 const rows=data.roster.map(decodeActor);
 if(rows.some(a=>!a))return;
 const ids=new Set(rows.map(a=>a.id));
 if(ids.size!==rows.length||!ids.has(data.who))return;
 const side=new Map();
 for(const v of data.side)if(Array.isArray(v)&&v.length===4)side.set(v[0],v);
 s.myId=data.who;s.seen=Date.now();s.present=rows.length;
 for(const key of peers.keys())if(!ids.has(key))drop(key);
 for(const a of rows)if(a.id!==s.myId){
  const v=side.get(a.id);
  a.message='';a.sent=0;a.signals={};
  if(v&&distanceBetween(a,{...pos,level,car:ride?.y})<RANGE){
   a.message=typeof v[1]==='string'?v[1].slice(0,80):'';
   a.sent=Number.isFinite(v[2])?v[2]:0;
   a.signals=safeSignals({[s.myId]:v[3]})
  }
  receive(a)
 }
 if(!s.ready){ready();s.send()}
}

async function connectPeers(host=true,section=1){
 const together=!!lobby?.groups?.has(lobby.room);
 const rendezvous=together?'andong-gather-'+lobby.key:lobby?.key?'andong-park-'+lobby.key:'andong-greenmail1011-walk-free-'+section;
 if(session||!entered||!onlineWanted||document.hidden)return;
 let token=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('');
 let s=session={host,section,together,guests:new Map(),ready:false},active=()=>s===session;
 if(host&&together)sharedPark(s,active,token);
 network='連線中';refresh();
 let fail=()=>{if(active())retryWorld()};
 s.deadline=setTimeout(fail,16000);
 function ready(){s.ready=true;if(lobby?.key){s.cardSupport=true;treePost.updateOthers(lobby.cards);lobbyCard()}tries=0;clearTimeout(s.deadline);network='已連線';refresh()}
 function send(){
  if(!active()||!s.ready)return;
  lobbyCard();let state=packet();
  if(!host){
   if(Date.now()-s.seen>9500)return fail();
   safeSend(s.conn,lobby?.key?state:{...state,...treePost.toHost()});return
  }
  if(together){s.forward(state);return}
  if(!lobby?.key)treePost.toGuests(s);
  let list=[{...state,id:'host'}];
  for(let [k,g] of s.guests){
   if(Date.now()-g.seen>9500){s.guests.delete(k);drop(k);g.c.close();continue}
   if(g.data)list.push(g.data)
  }
  for(let [k,g] of s.guests){
   let updates=list.filter(o=>o.id!==k).map(o=>forListener(o,k,g.data));
   safeSend(g.c,{who:k,list:updates});
  }
 }
 s.send=send;
 try{
  let PeerClass=await libraryPeer();if(!active())return;
  let peer=s.peer=new PeerClass(host?rendezvous:'andong-'+token(),{secure:true,debug:0});
  s.loop=setInterval(send,150);
  peer.on('error',e=>{
   if(!active())return;
   if(host&&!s.ready&&e.type==='unavailable-id'){
    stopWorld('連線中',true);connectPeers(false,section);return
   }
   if(host&&s.ready&&['webrtc','peer-unavailable','connection-closed'].includes(e.type))return;
   fail()
  });
  peer.on('disconnected',fail);peer.on('close',fail);
  peer.on('connection',c=>{
   if(active()&&host&&together&&s.acceptLink(c))return;
   if(!active()||!host||c.serialization!=='json'){c.close();return}
   if(s.guests.size>=11){
    const full=()=>{safeSend(c,{full:true});setTimeout(()=>c.close(),900)};
    if(c.open)full();else c.on('open',full);
    return
   }
   let key=token(),g={c,seen:Date.now()};s.guests.set(key,g);
   c.on('data',o=>{
    if(!active()||!s.guests.has(key))return;
    let v=clean(o,key);if(!v)return;
    treePost.fromGuest(g,o);g.seen=Date.now();g.data=v;receive(forListener(v,together?s.myId:'host',{...pos,level,car:ride?.y}))
   });
   let end=()=>{if(active()){s.guests.delete(key);drop(key);refresh()}};
   c.on('close',end);c.on('error',end)
  });
  peer.on('open',()=>{
   if(!active()||s.ready||s.conn)return;
   if(host){ready();return}
   let c=s.conn=peer.connect(rendezvous,{reliable:true,serialization:'json'});
   c.on('open',()=>{if(active())safeSend(c,packet())});
   c.on('data',data=>{
    if(active()&&!lobby?.key&&Array.isArray(data?.publicBlessings)){s.cardSupport=true;treePost.updateOthers(data.publicBlessings);return}
    if(active()&&!lobby&&!s.ready&&data?.full===true){
     stopWorld('安排分區中');
     if(section<10)connectPeers(true,section+1);
     else{onlineWanted=false;stopWorld('分區已滿');toast('各區已滿，可先單人探索，稍後再加入')}
     return
    }
    if(together){if(active())acceptRoster(s,data,ready);return}
    if(!active()||!Array.isArray(data?.list)||data.list.length<1||data.list.length>11)return;
    if(!/^[a-f0-9]{32}$/.test(data.who))return;s.myId=data.who;
    let list=data.list.map((o,i)=>clean(o,i?o?.id:'host'));
    if(list.some((o,i)=>!o||i&&(typeof o.id!=='string'||!/^[a-f0-9]{32}$/.test(o.id))))return;
    let ids=new Set(list.map(o=>o.id));for(let k of peers.keys())if(!ids.has(k))drop(k);
    s.seen=Date.now();list.forEach(receive);if(!s.ready){ready();send()}
   });
   c.on('error',fail);c.on('close',fail)
  })
 }catch{fail()}
}
function travelerPlace(p){
 const {tx:x,tz:z,level:l}=p,zone=roomAt(x,z,l);
 if(p.car!=null)return '東側電梯';if(onEast(x,z))return abs(eastA(x,z))>landingArc?'東側螺旋梯':floorText[l]+'東側電梯口';
 const stage=stageName(x,z,l);if(stage)return stage;
 if(!l&&treeDistance(x,z)<8.5)return '白陽廣場・聖誕樹旁';
 if(roomTitles[zone])return roomTitles[zone];
 if(l===2)return Math.hypot(x,z-cz)<=19.35?'三樓母殿':z<cz&&Math.hypot(x,z-cz)>24?'無憂園':'三樓外圍廊道';
 if(l===1)return onGrand(x,z)?'正面大樓梯':atStair(x,z)?'懸臂梯':'二樓環廊';
 let best=Infinity,near='園區道路';
 for(const [i,[X,Z,L]] of destinations.entries()){
  if(L!==l)continue;
  const d=Math.hypot(X-x,Z-z);
  if(d<best){best=d;near=stops[i][0]+'附近'}
 }
 for(const [title,[X,Z,L]] of walkExtras){
  if(title===circuitTitle)continue;
  const d=Math.hypot(X-x,Z-z);
  if(L===l&&d<best){best=d;near=title+'附近'}
 }
 return near
}
// Keep each row bound to the original session, even for identical nicknames.
// Refresh text in place so a tap cannot accidentally select a different player.
const travelerRows=new Map();
function updateTravelers(){
 const list=$('travelerList'),status=$('network');
 status.textContent=session?.together?'全園 '+(max(lobby.total,peers.size+1)+visitors.length)+' 人 · '+(session.ready?'同場已連線 '+(peers.size+1+visitors.length)+' 人 (含自己)':network):lobby?.key?'全園 '+(lobby.total+visitors.length)+' 人 · 第 '+lobby.room+' 區 · '+(session?.ready?(peers.size+1+visitors.length)+' 人 (含自己)':network):
  session?.ready?'第 '+session.section+' 區 · '+(peers.size+1+visitors.length)+' 人 (含自己)':network;
 $('meetHint').textContent=peers.size?'選一位旅人，沿路走到對方身旁。名單顯示直線距離，小地圖顯示剩餘路程。':onlineWanted&&!session?.ready?'正在連線，稍後會顯示同行旅人。':single&&!onlineWanted?'加入線上園區後，就能走到其他旅人身旁。':'目前只有你在園區，其他旅人加入後會出現在這裡。';
 for(const [key,row] of travelerRows){
  if(peers.get(key)!==row.peer){row.el.remove();travelerRows.delete(key)}
 }
 if(!list.querySelector?.('.visitorRow'))for(const v of visitors){
  const el=document.createElement('button');el.type='button';el.className='item meetRow visitorRow';el.disabled=true;
  el.innerHTML='<span><strong>'+visitorNames[visitors.indexOf(v)]+'</strong><small></small></span><em>虛擬旅伴</em>';list.append(el);v.row=el.querySelector?.('small')
 }
 for(const v of visitors)if(v.row)v.row.textContent=visitorPlace(v);
 for(const [key,peer] of peers){
  let row=travelerRows.get(key);
  if(!row){
   const el=document.createElement('button'),info=document.createElement('span'),label=document.createElement('strong'),where=document.createElement('small'),action=document.createElement('em');
   el.className='item meetRow';el.type='button';info.append(label,where);el.append(info,action);list.append(el);
   el.onclick=()=>{if(meeting?.peer===peer){stopAuto();hide();toast('已停止步行')}else meetTraveler(key,peer)};
   row={el,peer,label,where,action};travelerRows.set(key,row)
  }
  const d=distanceTo(peer),available=Number.isFinite(d),active=meeting?.peer===peer;
  row.label.textContent=peer.name;
  row.where.textContent=available?travelerPlace(peer)+' · '+(d<1?'不到 1 公尺':'約 '+Math.round(d)+' 公尺'):'等待位置更新';
  row.el.disabled=!active&&!available;
  row.action.textContent=active?'停止步行':'走到身旁'
 }
}
function neighbors(){
 show('同行旅人','<div id="network"></div><p id="meetHint"></p><div id="travelerList"></div><details class="meetInfo"><summary>語音距離與連線說明</summary><p class="muted">全園共用一座廣場，點「樹下集合」可步行到聖誕樹旁。上方顯示全園連線數，實際同步人數見同場名單。網路不穩或備用連線時可能只看到部分旅人。文字限附近旅人，語音優先連接附近 6 人。3 公尺內最清楚，12 公尺外聽不到。長按空白鍵說話，或點麥克風持續開麥。線上園區會顯示暱稱與角色位置，麥克風預設關閉。透過 PeerJS 配對時，其他連線者可能得知你的 IP。</p></details>');
 const gather=button('樹下集合',walkToGathering,'primary');
 $('meetHint').before(gather);
 travelerRows.clear();refresh();
 if(single){
  button(onlineWanted?'切換單人探索':'加入線上園區',()=>{
   onlineWanted=!onlineWanted;hide();
   if(onlineWanted){tries=0;connectWorld()}else stopWorld('單人探索')
  });
  if(onlineWanted&&!session?.ready)button('重新連線',()=>{stopWorld('連線中');connectWorld();hide()})
 }
 button('繼續探索',hide)
}
// This dock stays in the HUD. Typing never opens a modal or pauses the world.
const dock=$('chatDock'),chatBox=$('chat'),chatField=$('chatField'),chatLog=$('roomlog');
function jumpLatest(){
 chatLog.scrollTop=chatLog.scrollHeight;
 $('chatLatest').hidden=true
}
function line(sender,msg,self=false){
 let pinned=chatLog.scrollHeight-chatLog.scrollTop-chatLog.clientHeight<10;
 let row=document.createElement('div'),who=document.createElement('b'),content=document.createElement('span');
 who.textContent=sender;content.textContent=msg;
 row.className=self?'mine':'received';row.append(who,content);chatLog.append(row);
 while(chatLog.childElementCount>30)chatLog.firstElementChild.remove();
 dock.classList.add('history');
 if(self||pinned)jumpLatest();else $('chatLatest').hidden=false
}
function dockPosition(){
 let vp=window.visualViewport;
 if(vp)dock.style.setProperty('--keyboard',Math.max(0,innerHeight-vp.height-vp.offsetTop)+'px')
}
function editChat(open){if(open)leaveLens();
 let pinned=chatLog.scrollHeight-chatLog.scrollTop-chatLog.clientHeight<10;
 if(open)releaseLook();
 chatBox.hidden=!open;dock.classList.toggle('editing',open);$('hud').classList.toggle('typing',open);
 $('typeChat').setAttribute('aria-expanded',String(open));
 if(open){releaseTalk();held.clear();axis=[0,0];look=[0,0];refresh();dockPosition();chatField.focus({preventScroll:true})}
 else chatField.blur();
 if(pinned)jumpLatest()
}
function nearbyChat(){editChat(chatBox.hidden)}
chatLog.onscroll=()=>{if(chatLog.scrollHeight-chatLog.scrollTop-chatLog.clientHeight<10)$('chatLatest').hidden=true};
$('chatLatest').onclick=jumpLatest;
$('chatClose').onclick=()=>editChat(false);
chatBox.onsubmit=e=>{
 e.preventDefault();
 let text=chatField.value.trim();if(!text)return;
 message=text.slice(0,80);sent=Date.now();line(name,message,true);visitorHear(message);
 session?.send?.();broadcast();chatField.value='';editChat(false)
};
window.addEventListener('keydown',e=>{
 if(!entered||modal.open||audioPanel.open||e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return;
 if(!chatBox.hidden&&e.code==='Escape'){e.preventDefault();editChat(false);return}
 if(e.code==='Enter'&&!e.repeat&&chatBox.hidden&&!/^(BUTTON|INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName)){
  e.preventDefault();editChat(true)
 }
});
window.addEventListener('pointerdown',e=>{
 if(!chatBox.hidden&&!dock.contains(e.target)&&!$('typeChat').contains(e.target))editChat(false)
},{capture:true,passive:true});
window.visualViewport?.addEventListener('resize',dockPosition);
window.visualViewport?.addEventListener('scroll',dockPosition);

$('people').onclick=neighbors;
if(single){
 network='單人探索';
 window.addEventListener('pagehide',()=>stopWorld('暫離'));
 window.addEventListener('pageshow',()=>connectWorld());
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)stopWorld('暫離');else connectWorld()})
}


// Audio is one way per sender, so a listener never has to grant mic access.
// Only SDP signalling is exchanged through the position channel.
const RANGE=12,NEAR=3,voiceLinks=new Map(),micButton=$('mic');
let voiceContext,micStream=null,micMeter=null,micWanted=false,voiceEpoch=0,voiceNotice=0;
const localKey=()=>single?(session?.together?session.myId:session?.host?'host':session?.myId):id;
function distanceTo(p){
 if(!p||Date.now()-p.seen>2300)return Infinity;
 return Math.hypot(p.tx-pos.x,p.tz-pos.z,(p.car??ground(p.tz,p.tx,p.level))-(ride?.y??ground(pos.z)))
}
function attenuation(d){let t=clamp((RANGE-d)/(RANGE-NEAR),0,1);return t*t*(3-2*t)}
function unlockVoice(){
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC||!window.isSecureContext||!window.RTCPeerConnection)return;
 try{voiceContext??=new AC();if(voiceContext.state!=='running')voiceContext.resume().catch(()=>{})}catch{}
}
window.addEventListener('pointerdown',unlockVoice,{passive:true});
function indicator(){
 micButton.innerHTML='<svg viewBox="0 0 24 24"><path d="M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0ZM5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8'+(micStream?'':'M3 3l18 18')+'"/></svg>';
 micButton.classList.toggle('on',!!micStream);
 micButton.setAttribute('aria-pressed',String(!!micStream));
 micButton.setAttribute('aria-label',micStream?'關閉麥克風':'開啟麥克風');
 micButton.title=micStream?'關閉麥克風':'點擊開麥，或按住空白鍵說話'
}
function meterFor(stream,listen){
 let src=voiceContext.createMediaStreamSource(stream),node=voiceContext.createAnalyser(),gain=voiceContext.createGain();
 node.fftSize=512;gain.gain.value=0;src.connect(node);node.connect(gain);gain.connect(parkOutput(voiceContext,'visitors'));
 let bytes=new Uint8Array(node.fftSize),until=0;
 let el;
 if(listen){el=new Audio();el.muted=true;el.autoplay=true;el.srcObject=stream;el.play().catch(()=>{})}
 return {gain,speaking(){node.getByteTimeDomainData(bytes);let energy=0;for(let v of bytes)energy+=(v-128)**2;
 if(energy/bytes.length>7)until=Date.now()+310;return Date.now()<until},
 close(){src.disconnect();node.disconnect();gain.disconnect();if(el){el.pause();el.srcObject=null}}}
}
function clearLeg(v,type){
 let a=v[type];if(!a)return;
 v[type]=null;a.meter?.close();a.pc.ontrack=null;a.pc.onconnectionstatechange=null;
 a.pc.getSenders().forEach(s=>s.replaceTrack(null).catch(()=>{}));a.pc.close()
}
function abandonVoice(key){
 let v=voiceLinks.get(key);if(v){clearLeg(v,'out');clearLeg(v,'in');voiceLinks.delete(key)}
}
function shutMic(){
 micWanted=false;voiceEpoch++;micStream?.getTracks().forEach(t=>t.stop());micStream=null;
 micMeter?.close();micMeter=null;micButton.classList.remove('talking');indicator();
 for(let v of voiceLinks.values())clearLeg(v,'out')
}
function leaveVoice(){shutMic();for(let k of voiceLinks.keys())abandonVoice(k)}
window.addEventListener('pagehide',leaveVoice);
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)leaveVoice()});
micButton.onclick=async()=>{
 if(micWanted){shutMic();toast('已關閉麥克風');return}
 if(single&&!session?.ready){toast(onlineWanted?'正在連線，請稍後再開麥':'請先點人數，加入線上園區');return}
 if(!window.isSecureContext||!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection){
  toast('麥克風需使用 HTTPS 或本機 localhost。仍可使用文字聊天。');return
 }
 unlockVoice();micWanted=true;let epoch=++voiceEpoch;
 try{
  let stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
  if(epoch!==voiceEpoch){stream.getTracks().forEach(t=>t.stop());return}
  micStream=stream;micMeter=meterFor(stream,false);
  stream.getAudioTracks()[0].onended=()=>{if(micStream===stream)shutMic()};
  indicator();toast('已開麥，優先連接受話範圍內最近的 6 位旅人')
 }catch(e){if(epoch===voiceEpoch){shutMic();toast(e.name==='NotAllowedError'?'未取得麥克風權限，可改用文字聊天':'無法啟用麥克風，請檢查裝置')}}
};
indicator();
function voiceWarning(){
 if(Date.now()-voiceNotice<12000)return;
 voiceNotice=Date.now();toast('部分語音未接通，將自動重試。仍可用文字交談。')
}
function packedSignals(){
 let result={};
 for(let [k,v] of voiceLinks){
  if(!peers.has(k)||distanceTo(peers.get(k))>=RANGE)continue;
  let offer=v.out?.signal,answer=v.in?.signal;
  if(offer||answer)result[k]={offer,answer}
 }
 return result
}
async function gather(pc){
 if(pc.iceGatheringState==='complete')return;
 await new Promise(resolve=>{
  let timer=setTimeout(done,3000);
  function done(){clearTimeout(timer);pc.onicegatheringstatechange=null;resolve()}
  pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')done()}
 })
}
async function connectAudio(v,type,offer){
 const send=type==='out',token=send?crypto.getRandomValues(new Uint32Array(2)).join('-'):offer.token;
 let pc=new RTCPeerConnection({iceServers:single?[{urls:'stun:stun.l.google.com:19302'}]:[]});
 let leg=v[type]={pc,token,started:Date.now()};
 let active=()=>v[type]===leg;
 pc.onconnectionstatechange=()=>{
  if(!active())return;
  if(pc.connectionState==='failed'){clearLeg(v,type);v.retry=Date.now()+3200;voiceWarning()}
 };
 try{
  if(send){
   pc.addTransceiver(micStream.getAudioTracks()[0],{direction:'sendonly',streams:[micStream]});
   await pc.setLocalDescription(await pc.createOffer())
  }else{
   pc.ontrack=e=>{
    if(!active()||e.track.kind!=='audio')return;
    leg.meter?.close();leg.meter=meterFor(new MediaStream([e.track]),true)
   };
   await pc.setRemoteDescription({type:'offer',sdp:offer.sdp});
   await pc.setLocalDescription(await pc.createAnswer())
  }
  await gather(pc);
  if(active())leg.signal={token,sdp:pc.localDescription.sdp}
 }catch{if(active()){clearLeg(v,type);v.retry=Date.now()+3400;voiceWarning()}}
}
function mixVoices(){
 if(!voiceContext||!localKey()||document.hidden||!entered)return;
 let active=0;
 const nearest=Array.from(peers).sort((a,b)=>(distanceTo(a[1])-(voiceLinks.has(a[0])?.55:0))-(distanceTo(b[1])-(voiceLinks.has(b[0])?.55:0)));
 for(let [k,p] of nearest){
  let d=distanceTo(p);p.talking=false;
  if(d>=RANGE||(!micStream&&!p.mic)||active>=6){abandonVoice(k);continue}
  active++;
  let v=voiceLinks.get(k);if(!v){v={};voiceLinks.set(k,v)}
  if(v.retry>Date.now())continue;
  let {offer,answer}=p.signals||{};
  if(micStream&&!v.out)connectAudio(v,'out');
  if(v.out&&answer&&answer.token===v.out.token&&!v.out.answering){
   let leg=v.out;leg.answering=true;
   leg.pc.setRemoteDescription({type:'answer',sdp:answer.sdp}).catch(()=>{if(v.out===leg)clearLeg(v,'out')})
  }
  if(!p.mic||!offer||v.in?.token!==offer.token)clearLeg(v,'in');
  if(p.mic&&offer&&!v.in)connectAudio(v,'in',offer);
  if(v.in?.meter){
   let m=v.in.meter;m.gain.gain.setTargetAtTime(attenuation(d),voiceContext.currentTime,.055);
   p.talking=m.speaking()
  }
  for(let type of ['out','in']){
   let a=v[type];if(a&&Date.now()-a.started>14500&&a.pc.connectionState!=='connected'){
    clearLeg(v,type);v.retry=Date.now()+1500;voiceWarning()
   }
  }
 }
}
function speakerBadge(player,talking){
 let icon=player.speaker;
 if(!icon&&!talking)return;
 if(!icon){
  // Only one speaker icon, no photo, initials, or additional speech banner.
  const map=tex(96,96,c=>{
   c.beginPath();c.arc(48,48,46,0,tau);c.fillStyle='#113934ee';c.fill();
   c.strokeStyle='#b6efd6';c.lineWidth=3;c.stroke();
   c.fillStyle='#fff7dc';c.beginPath();c.moveTo(18,37);c.lineTo(31,37);
   c.lineTo(48,22);c.lineTo(48,74);c.lineTo(31,59);c.lineTo(18,59);c.closePath();c.fill();
   c.strokeStyle='#fff7dc';c.lineCap='round';c.lineWidth=5;
   for(let r of [17,29]){c.beginPath();c.arc(46,48,r,-.77,.77);c.stroke()}
  });
  icon=player.speaker=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));
  player.root.add(icon);icon.renderOrder=3;icon.visible=false
 }
 icon.userData.active=!!talking
}
function bubble(player,msg,talking){
 speakerBadge(player,talking);
 let key=msg;
 if(player.balloonKey===key)return;
 player.balloonKey=key;
 let b=player.balloon;
 if(!msg){if(b)b.visible=false;return}
 if(!b){
  b=player.balloon=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));b.renderOrder=22;
  player.root.add(b)
 }
 b.visible=true;
 let lines=[],chars=Array.from(msg);while(chars.length)lines.push(chars.splice(0,14).join(''));
 let w=max(276,...lines.map(s=>Array.from(s).length*37+58)),h=lines.length*49+39;
 b.material.map?.dispose();
 b.material.map=tex(w,h,c=>{
  c.fillStyle='#fff8e9';c.beginPath();c.roundRect(1,1,w-2,h-16,25);c.fill();
  c.beginPath();c.moveTo(w/2-14,h-17);c.lineTo(w/2,h);c.lineTo(w/2+14,h-17);c.fill();
  c.fillStyle='#123433';c.textAlign='center';c.font='bold 34px sans-serif';
  lines.forEach((s,i)=>c.fillText(s,w/2,49+i*49,w-31))
 });b.material.needsUpdate=true;b.scale.set(w/178,h/178,1);b.position.set(0,2.38+h/356,0)
}
function chatter(){
 mixVoices();
 let talking=!!micMeter?.speaking(),msg=Date.now()-sent<8500?message:'';
 micButton.classList.toggle('talking',talking);bubble(me,msg,talking);
 let badge=$('selfStatus');badge.hidden=me.root.visible||!talking&&!msg;
 if(!badge.hidden){
  if(badge.dataset.speech!==String(talking)){
   badge.dataset.speech=String(talking);
   badge.innerHTML=(talking?icon('sound'):'')+'<span></span>'
  }
  badge.lastElementChild.textContent=msg
 }
 for(let p of [...peers.values(),...visitors.filter(v=>v.shown)])bubble(p.player,Date.now()<p.bubbleUntil&&p.aloud!==false&&distanceTo(p)<RANGE?p.text:'',!!p.talking&&distanceTo(p)<RANGE)
}
function releasePeer(k,p){
 abandonVoice(k);
 p.player.speaker?.material.map?.dispose();p.player.speaker?.material.dispose();
 p.player.balloon?.material.map?.dispose();p.player.balloon?.material.dispose();
 scene.remove(p.player.root);p.tag.material.map?.dispose();p.tag.material.dispose();crowd.release(p);peers.delete(k)
}
$('typeChat').onclick=()=>nearbyChat();
let holdingTalk=false;
function releaseTalk(){
 if(!holdingTalk)return;
 holdingTalk=false;shutMic()
}
window.addEventListener('keydown',e=>{
 if(e.target?.closest?.('#jadeLens')||e.code!=='Space'||!entered||audioPanel.open||modal.open||document.hidden||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||e.target?.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName))return;
 e.preventDefault();
 if(e.repeat||holdingTalk||micWanted)return;
 holdingTalk=true;micButton.onclick()
},true);
window.addEventListener('keyup',e=>{if(e.code==='Space')releaseTalk()},true);
window.addEventListener('blur',releaseTalk);
window.addEventListener('pagehide',releaseTalk);
document.addEventListener?.('visibilitychange',()=>{if(document.hidden)releaseTalk()});

let entered=false,googleProfile=null;
const gate=$('gate');
function decode64url(s){return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))}
async function verifyProfile(credential,nonce){
 // This client-only identity is never used for access control. No ID token leaves the device.
 let [head,body,signature]=credential.split('.'),decode=s=>JSON.parse(new TextDecoder().decode(decode64url(s)));
 let h=decode(head),payload=decode(body);
 if(h.alg!=='RS256'||payload.nonce!==nonce||payload.aud!==cfg.googleClientId||
 !['accounts.google.com','https://accounts.google.com'].includes(payload.iss)||!(payload.exp>Date.now()/1000)||!payload.sub)throw Error();
 let keys=await (await fetch('https://www.googleapis.com/oauth2/v3/certs')).json();
 let key=await crypto.subtle.importKey('jwk',keys.keys.find(k=>k.kid===h.kid),{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
 if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',key,decode64url(signature),new TextEncoder().encode(head+'.'+body)))throw Error();
 return {key:"andong-alias-"+payload.sub,name:String(payload.given_name||payload.name||'').slice(0,12)}
}
// Loop the login score independently of the in-world sounds and guide.
function forestTheme(){
 const a=audioCtx,button=$('forestMusic'),key='andong-forest-muted';
 if(!a?.decodeAudioData||!window.fetch){button.hidden=true;return ()=>{}}
 let muted=false,loading=false,failed=false,buffer,source,start=0,offset=0;
 try{muted=localStorage.getItem(key)==='1'}catch{}
 function render(){
  if(entered)return;
  const active=!!source&&a.state==='running';
  button.textContent='♫ '+(failed?'重試音樂':active?'暫停音樂':loading&&!muted&&a.state==='running'?'載入中…':'播放音樂');
  button.setAttribute('aria-pressed',String(active))
 }
 function stop(fade){
  if(!source)return;
  let {node,gain}=source,t=a.currentTime;
  offset=(offset+t-start)%buffer.duration;
  gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);
  gain.gain.linearRampToValueAtTime(0,t+fade);node.stop(t+fade+.01);
  source=null
 }
 function sync(){
  if(entered||muted||document.hidden||a.state!=='running')stop(.08);
  else if(buffer&&!source){
   let node=a.createBufferSource(),gain=a.createGain();
   node.buffer=buffer;node.loop=true;node.connect(gain).connect(parkOutput(a,'entry'));
   start=a.currentTime;gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.24,start+3);
   node.start(start,offset);source={node,gain}
  }
  render()
 }
 async function load(){
  if(loading||buffer||muted||entered)return;
  loading=true;failed=false;render();
  try{
   const res=await fetch(mediaUrl('forest-morning.mp3'));
   if(!res.ok)throw Error();
   const data=await res.arrayBuffer();
   if(!entered)buffer=await a.decodeAudioData(data)
  }catch{failed=true}
  loading=false;sync()
 }
 button.onclick=()=>{
  muted=!!source||loading&&!muted&&a.state==='running';
  try{localStorage.setItem(key,muted?'1':'0')}catch{}
  if(!muted){a.resume().then(sync).catch(render);load()}
  sync()
 };
 a.addEventListener('statechange',sync);
 document.addEventListener('visibilitychange',sync);
 if(!muted){load();a.resume().then(sync).catch(render)}
 render();
 return ()=>{
  a.removeEventListener('statechange',sync);
  document.removeEventListener('visibilitychange',sync);
  button.onclick=null;stop(1.1);buffer=null
 }
}
// Draw-time work for people and name plates, done before the visitor presses the button.
function warmUp(){
 if(entered||!renderer.initTexture||!renderer.compileAsync)return;
 try{showDocents(0)}catch{}
 const seen=new Set();
 scene.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.map?.image)seen.add(m.map)});
 const queue=[...seen];
 (function next(){
  if(entered)return;
  for(const t of queue.splice(0,4))renderer.initTexture(t);
  if(queue.length)setTimeout(next,40);
  else renderer.compileAsync(scene,cam).catch(()=>{})
 })()
}
// New Year 2027: red lanterns, a countdown and the Teacher's sayings.
// Taiwan time decides what shows; everything switches itself off after 3 January.
const newYear=Date.UTC(2026,11,31,16),festiveEnd=newYear+3*864e5;
const festiveOn=()=>Date.now()<festiveEnd;
function countdownText(now=Date.now()){
 const left=newYear-now;
 if(left<=0)return '2027 新年快樂';
 const t=Math.ceil(left/1000),two=n=>String(n).padStart(2,'0');
 return '距離 2027 還有 '+Math.floor(t/86400)+' 天 '+two(Math.floor(t/3600)%24)+' 時 '+two(Math.floor(t/60)%60)+' 分 '+two(t%60)+' 秒'
}
let festiveGroup=null,signText='',festiveBar=null,wishButton=null,slipButton=null,countChip=null,feedToggle=null,feeding=false;
function canvasMap(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');if(g)draw(g,w,h);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
const paperTurn=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),24);
// Red silk over a warm inner light, with ribs and a gold 福 front and back.
const paperMap=()=>canvasMap(512,128,(g,w,h)=>{
 const v=g.createLinearGradient(0,0,0,h);
 [[0,'#7d0f0c'],[.22,'#c41d14'],[.5,'#ff5a2a'],[.78,'#c41d14'],[1,'#7d0f0c']].forEach(([p,c])=>v.addColorStop(p,c));
 g.fillStyle=v;g.fillRect(0,0,w,h);
 for(let x=0;x<=w;x+=32){g.fillStyle='#4a050566';g.fillRect(x-1.5,0,3,h);g.fillStyle='#ffb46b33';g.fillRect(x+13,0,5,h)}
 g.font='bold 62px serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffdf8a';
 for(const x of [0,256,512])g.fillText('福',x,66)
});
const ny_glowMap=()=>canvasMap(64,64,(g)=>{
 const r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'#ffffffcc');r.addColorStop(.35,'#ffffff55');r.addColorStop(1,'#ffffff00');
 g.fillStyle=r;g.fillRect(0,0,64,64)
});
function glowPoints(count,color,size){
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3));
 const p=new T.Points(geo,new T.PointsMaterial({map:ny_glowMap(),color,size,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 p.frustumCulled=false;return p
}
const hung=[],hungParts=[],ny_dummy=new T.Object3D();let hungGlow=null;
function festiveBuild(){
 festiveGroup=new T.Group();zones.out.add(festiveGroup);
 const rows=[];
 for(const s of [-1,1]){
  const bridge=[],court=[];
  for(let z=96;z>=46;z-=6.25)bridge.push([bridgeX(z)+s*(bridgeW(z)+.75),z]);
  for(let z=41;z>=21;z-=5)court.push([s*7.2,z]);
  rows.push(bridge,court)
 }
 const posts=rows.flat(),wire=[],top=3.75;
 for(const row of rows)row.forEach(([x,z],i)=>{
  const y=ground(z,x,0)+top;hung.push([x,y-.42,z,1]);
  if(!i)return;
  const [px,pz]=row[i-1],py=ground(pz,px,0)+top,at=t=>[px+(x-px)*t,py+(y-py)*t-.5*Math.sin(Math.PI*t),pz+(z-pz)*t];
  for(let k=0;k<8;k++)wire.push(...at(k/8),...at((k+1)/8));
  for(const t of [.33,.67]){const [a,b,c]=at(t);hung.push([a,b-.3,c,.62])}
 });
 const post=new T.InstancedMesh(new T.CylinderGeometry(.04,.055,top,7),new T.MeshBasicMaterial({color:0x4a1c16}),posts.length);
 posts.forEach(([x,z],i)=>{ny_dummy.position.set(x,ground(z,x,0)+top/2,z);ny_dummy.rotation.set(0,0,0);ny_dummy.scale.set(1,1,1);ny_dummy.updateMatrix();post.setMatrixAt(i,ny_dummy.matrix)});
 const wires=new T.BufferGeometry();wires.setAttribute('position',new T.BufferAttribute(new Float32Array(wire),3));
 festiveGroup.add(post,new T.LineSegments(wires,new T.LineBasicMaterial({color:0x6b3a1e})));
 const gold=new T.MeshBasicMaterial({color:0xd9a441});
 for(const [geo,mat,dy] of [
  [paperTurn([[.1,-.25],[.22,-.21],[.31,-.11],[.34,0],[.31,.11],[.22,.21],[.1,.25]]),new T.MeshBasicMaterial({map:paperMap()}),0],
  [new T.CylinderGeometry(.12,.12,.07,14),gold,.275],[new T.CylinderGeometry(.12,.12,.07,14),gold,-.275],
  [new T.CylinderGeometry(.008,.008,.16,5),gold,.38],
  [new T.CylinderGeometry(.025,.075,.3,9,1,true),new T.MeshBasicMaterial({color:0xe9a825,side:T.DoubleSide}),-.46]]){
  const mesh=new T.InstancedMesh(geo,mat,hung.length);hungParts.push([mesh,dy]);mesh.frustumCulled=false;festiveGroup.add(mesh)
 }
 hungGlow=glowPoints(hung.length,0xff6a2a,1.7);
 hung.forEach(([x,y,z],i)=>hungGlow.geometry.attributes.position.setXYZ(i,x,y,z));
 festiveGroup.add(hungGlow);
 swayLanterns(0);skyBuild();restBuild();
}
function swayLanterns(t){
 hung.forEach(([x,y,z,k],i)=>{
  const tilt=Math.sin(t*1.3+i*1.7)*.09;
  for(const [mesh,dy] of hungParts){
   ny_dummy.position.set(x-Math.sin(tilt)*dy*k,y+Math.cos(tilt)*dy*k,z);ny_dummy.rotation.set(0,0,tilt);ny_dummy.scale.set(k,k,k);
   ny_dummy.updateMatrix();mesh.setMatrixAt(i,ny_dummy.matrix)
  }
 });
 for(const [mesh] of hungParts)mesh.instanceMatrix.needsUpdate=true
}
// Sky lanterns: they never stop ny_rising. Phones and slow screens show fewer.
const skyShape=()=>paperTurn([[.27,-.4],[.36,-.12],[.43,.18],[.36,.35],[0,.42]]);
const skyMap=()=>canvasMap(64,128,(g,w,h)=>{
 const v=g.createLinearGradient(0,h,0,0);[[0,'#fff6c8'],[.3,'#ffc04d'],[.75,'#f4762a'],[1,'#c63a1c']].forEach(([p,c])=>v.addColorStop(p,c));
 g.fillStyle=v;g.fillRect(0,0,w,h);g.fillStyle='#7a2a0c40';for(let x=0;x<w;x+=16)g.fillRect(x,0,2,h)
});
const flock=[];let flockMesh=null,flockGlow=null;
// The fireworks' openSky test alone includes the new entrance canopy.
// Use the entire lamp footprint, including the light margin, at the point of release.
function lanternOutside(x,z,l){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!openSky(x,z,l))return false;
 const ax=abs(x),r=Math.hypot(x,z-cz);
 if(l===2)return r>31&&z<cz-1&&r<36.1;
 if(l!==0||r<36.9||roomAt(x,z,l)!=='out')return false;
 if(ax<=10.1&&z<=21.6&&z>=16)return false;
 if(ax>=19.2&&ax<=31.6&&z>=-1&&z<=35.8)return false;
 if(x>=-31.5&&x<=-18.5&&z>=57.5&&z<=82.5)return false;
 return true
}
function visitorUnderSky(){
 return !ride&&lanternOutside(pos.x,pos.z,level)
}
function lampClear(x,z,l){
 return lanternOutside(x,z,l)&&!winterSolid(x,z,.85)
}
function wishOrigin(){
 if(!entered||!festiveOn()||!visitorUnderSky())return null;
 // Check the path from the visitor's hands, including when facing a doorway.
 const dx=sin(yaw),dz=-cos(yaw);
 for(const d of [1.9,1.25,.8,0]){
  const x=pos.x+dx*d,z=pos.z+dz*d;
  if(lampClear(x,z,level)&&lanternOutside(pos.x+dx*d*.5,pos.z+dz*d*.5,level))
   return [x,ground(pos.z,pos.x,level)+2.25,z]
 }
 return null
}
// Over the main building, start above the highest point (including the roof jewel).
// Reserve horizontal room for drift until the lantern clears the roof.
function skyFloor(x,z){
 if(Math.hypot(x,z-cz)<41)return 40;
 if(abs(x)<36&&z<36)return 20;
 return 12
}
const launchSky=(p,spread)=>{
 p.x=Math.random()*110-55;p.z=Math.random()*85-55;
 const low=skyFloor(p.x,p.z);
 p.y=low+Math.random()*(spread?54-low:5);
 p.v=.55+Math.random()*.75;p.k=.8+Math.random()*.7;p.phase=Math.random()*tau
};
function skyBuild(){
 const count=mobile?32:60;
 for(let i=0;i<count;i++){const p={};launchSky(p,true);flock.push(p)}
 flockMesh=new T.InstancedMesh(skyShape(),new T.MeshBasicMaterial({map:skyMap(),side:T.DoubleSide,fog:false}),count);
 flockMesh.frustumCulled=false;flockGlow=glowPoints(count,0xff9a3c,4.2);flockGlow.material.fog=false;
 festiveGroup.add(flockMesh,flockGlow)
}
function skyStep(dt,t){
 const shown=tier>1?Math.ceil(flock.length/2):flock.length,at=flockGlow.geometry.attributes.position;
 flockMesh.count=shown;flockGlow.geometry.setDrawRange(0,shown);
 flock.forEach((p,i)=>{
  p.y+=p.v*dt;
  const nextX=p.x+(Math.sin(t*.21+p.phase)*.25+.12)*dt;
  if(p.y>=skyFloor(nextX,p.z))p.x=nextX;
  if(p.y>58)launchSky(p);
  ny_dummy.position.set(p.x,p.y,p.z);ny_dummy.rotation.set(0,0,Math.sin(t*.8+p.phase)*.07);ny_dummy.scale.set(p.k,p.k,p.k);
  ny_dummy.updateMatrix();flockMesh.setMatrixAt(i,ny_dummy.matrix);at.setXYZ(i,p.x,p.y-.15,p.z)
 });
 flockMesh.instanceMatrix.needsUpdate=true;at.needsUpdate=true
}
// Wish lanterns wait on the plaza until the time the visitor chose.
const wishKey='andong-wishlamps-2027',wishIdeas=['闔家平安','身體健康','學業進步','工作順利','心想事成','世界和平'];
let wishes2027=[];
try{wishes2027=JSON.parse(localStorage.getItem(wishKey)||'[]').filter(w=>w&&typeof w.text==='string'&&Number.isFinite(w.at)).slice(0,5)}catch{}
const saveWishes=()=>{try{localStorage.setItem(wishKey,JSON.stringify(wishes2027))}catch{}};
const restSpots=[[-2.6,33],[2.6,33],[-4,32],[4,32],[0,34.6]],rests=[],ny_rising=[];
const kaiFont='"Kaiti TC","BiauKai","DFKai-SB",serif';
function brushCovers(text){
 const ranges=[];
 document.fonts?.forEach?.(face=>{if(!face.family.includes('Yuji Boku'))return;
  for(const part of face.unicodeRange.split(',')){const [lo,hi]=part.trim().slice(2).split('-');ranges.push([parseInt(lo,16),parseInt(hi||lo,16)])}});
 return [...text].every(ch=>ranges.some(([lo,hi])=>ch.codePointAt(0)>=lo&&ch.codePointAt(0)<=hi))
}
// Draws at once, then again when the brush glyphs have arrived.
function lettered(t,text,paint){
 const g=t.image?.getContext?.('2d');if(!g)return t;
 const run=font=>{paint(g,font);t.needsUpdate=true};run(kaiFont);
 if(text&&brushCovers(text))document.fonts.load('40px "Yuji Boku"',text).then(()=>run('"Yuji Boku",'+kaiFont)).catch(()=>{});
 return t
}
function wishPaint(g,w,h,text,font,size){
 const v=g.createLinearGradient(0,h,0,0);[[0,'#fffbe2'],[.16,'#ffe08a'],[.42,'#ffac3c'],[.7,'#ee6a24'],[1,'#8e2714']].forEach(([p,c])=>v.addColorStop(p,c));
 g.fillStyle=v;g.fillRect(0,0,w,h);
 let seed=7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
 for(let i=0;i<Math.round(w*.8);i++){const x=r()*w,y=r()*h,l=(8+r()*46)*w/1024,a=r()*3.14;g.strokeStyle=r()<.5?'#fff3c01c':'#7a22061c';g.lineWidth=1+r()*2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(a)*l,y+Math.sin(a)*l);g.stroke()}
 for(let i=0;i<4;i++){const x=(i+.5)*w/4;g.fillStyle='#5e180640';g.fillRect(x-w/340,0,w/170,h);g.fillStyle='#fff2b838';g.fillRect(x+w/340,0,w/340,h)}
 if(!text)return;
 const chars=[...text],cols=chars.length>6?[chars.slice(0,Math.ceil(chars.length/2)),chars.slice(Math.ceil(chars.length/2))]:[chars];
 const rows=Math.max(...cols.map(c=>c.length)),step=h*(rows>4?.085:.118);
 g.font=step*size+'px '+font;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#240802';
 for(const x of [0,w/4,w/2,w*3/4,w])cols.forEach((col,i)=>col.forEach((ch,j)=>g.fillText(ch,x+((cols.length-1)/2-i)*step*1.05,h*.66+(j-(rows-1)/2)*step)))
}
const wishMap=text=>lettered(canvasMap(512,256,()=>{}),text,(g,font)=>wishPaint(g,512,256,text,font,1.08));
const wishLamp=text=>{const m=new T.Mesh(skyShape(),new T.MeshBasicMaterial({map:wishMap(text),side:T.DoubleSide,fog:false}));m.scale.setScalar(1.5);return m};
function restBuild(){
 for(const [x,z] of restSpots){const m=wishLamp('');m.scale.setScalar(.8);m.position.set(x,ground(z,x,0)+.35,z);m.visible=false;festiveGroup.add(m);rests.push(m)}
 paintRests()
}
function paintRests(){
 rests.forEach((m,i)=>{
  const text=wishes2027[i]?.text||'';
  if(m.userData.text===text)return;
  m.userData.text=text;m.material.map.dispose();m.material.map=wishMap(text);m.material.needsUpdate=true
 })
}
const nearShape=()=>{
 const g=new T.LatheGeometry([[.23,-.44],[.29,-.3],[.385,-.04],[.445,.18],[.425,.32],[.33,.42],[.17,.475],[0,.49]].map(([r,y])=>new T.Vector2(r,y)),mobile?32:48);
 const p=g.attributes.position;
 for(let i=0;p&&i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(x,z),k=1-.075*Math.max(0,Math.min(1,(y+.44)*2.2))*Math.cos(4*a)+.012*Math.sin(9*a+y*23);p.setX(i,x*k);p.setZ(i,z*k)}
 g.computeVertexNormals?.();return g
};
const nearPaper=text=>{
 const map=lettered(canvasMap(1024,512,()=>{}),text,(g,font)=>wishPaint(g,1024,512,text,font,1.08));map.colorSpace=T.NoColorSpace;
 return new T.ShaderMaterial({side:T.DoubleSide,uniforms:{map:{value:map},time:{value:0}},
  vertexShader:'varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-mv.xyz;gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D map;uniform float time;varying vec2 vUv;varying vec3 vN,vV;void main(){vec3 c=texture2D(map,vUv).rgb;float f=abs(dot(normalize(vN),normalize(vV)));c*=mix(vec3(.66,.5,.42),vec3(1.06),pow(f,.7));float k=1.+.06*sin(time*9.)+.04*sin(time*23.);c*=mix(k,1.,vUv.y);if(!gl_FrontFacing)c=mix(c,vec3(1.,.88,.55),.55*(1.-vUv.y));gl_FragColor=vec4(c,1.);}'})
};
const flameMap=()=>canvasMap(64,64,g=>{const d=g.createRadialGradient(32,32,0,32,32,32);[[0,'#ffffffff'],[.25,'#ffe27aff'],[.6,'#ff7a1ac0'],[1,'#ff4a0000']].forEach(([p,c])=>d.addColorStop(p,c));g.fillStyle=d;g.fillRect(0,0,64,64)});
function nearLamp(text){
 const o=new T.Group(),paper=nearPaper(text),shell=new T.Mesh(nearShape(),paper);o.add(shell);
 const ring=new T.Mesh(new T.TorusGeometry(.232,.011,6,32),new T.MeshBasicMaterial({color:0x6b3a14}));ring.rotation.x=Math.PI/2;ring.position.y=-.44;o.add(ring);
 const sprite=(map,sx,sy,y,opacity)=>{const m=new T.Sprite(new T.SpriteMaterial({map,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity,fog:false}));m.scale.set(sx,sy,1);m.position.y=y;o.add(m)};
 sprite(flameMap(),.17,.3,-.43,1);sprite(ny_glowMap(),2,2,-.08,.45);
 o.userData.paper=paper;return o
}
function flyWish(text){
 const origin=wishOrigin();
 if(!origin){toast('請到戶外空曠處再放天燈');return false}
 const [x,y,z]=origin,m=nearLamp(text);
 m.position.set(x,y,z);m.scale.setScalar(.2);zones.out.add(m);ny_rising.push({m,age:0,text});

 toast(text?'天燈起飛：'+text:'天燈起飛了');return true
}
function launchDue(){
 const due=wishes2027.findIndex(w=>w.at<=Date.now());
 if(due<0||!wishOrigin()||!flyWish(wishes2027[due].text))return;
 wishes2027.splice(due,1);saveWishes();paintRests()
}
function risingStep(dt,visible){
 for(let i=ny_rising.length-1;i>=0;i--){
  const r=ny_rising[i];r.m.visible=visible;r.age+=dt;
  if(!r.lifted&&r.age>=1.2){r.lifted=true;if(visible)me.bow?.(5)}
  // Two seconds in the hands while it fills with warm air, then a slow climb.
  if(r.age<2){const u=Math.min(1,r.age/1.4);r.m.scale.setScalar(.2+.95*u*u*(3-2*u))}
  else{const a=r.age-2;r.m.position.y+=dt*Math.min(1.2,.12+a*.09);r.m.scale.setScalar(1.15+Math.min(a,6)*.06)}
  r.m.rotation.y=Math.sin(r.age*.5)*.35;r.m.rotation.z=Math.sin(r.age*.9)*.05;
  const paper=r.m.userData.paper;if(paper)paper.uniforms.time.value=r.age;
  if(r.age>48){r.m.parent?.remove(r.m);paper?.uniforms.map.value.dispose();r.m.traverse?.(o=>{o.material?.map?.dispose?.();o.material?.dispose?.();if(!o.isSprite)o.geometry?.dispose?.()});ny_rising.splice(i,1)}
 }
}
const taiwanStamp=ms=>new Date(ms+288e5).toISOString().slice(5,16).replace('-','/').replace('T',' ');
function wishBox(){
 if(!wishOrigin()){toast("請到戶外空曠處再放天燈");return}
 document.getElementById('wishBox')?.remove?.();
 const box=document.createElement('div');box.id='wishBox';
 box.style.cssText='position:fixed;inset:0;z-index:20;background:#000b;display:flex;align-items:center;justify-content:center;padding:16px';
 const card=document.createElement('div');
 card.style.cssText='width:min(360px,100%);max-height:88vh;overflow:auto;background:#8f1d1a;border:2px solid #f4c45a;border-radius:16px;padding:16px;color:#fff1c7;display:flex;flex-direction:column;gap:10px';
 card.innerHTML='<b style="font-size:18px">放一盞天燈</b><div id="wishIdeas" style="display:flex;flex-wrap:wrap;gap:6px"></div><input id="wishText" maxlength="12" placeholder="心願（可不寫，最多 12 字）" style="font-size:16px;padding:8px;border-radius:8px;border:0;background:#fff;color:#3a0a08"><div id="wishList"></div><div id="wishRow" style="display:flex;gap:10px;justify-content:flex-end"></div>';
 box.append(card);document.body.append(box);
 // Typing must not walk the character.
 for(const type of ['keydown','keyup'])box.addEventListener(type,e=>e.stopPropagation());
 const q=id=>card.querySelector('#'+id),text=q('wishText');
 const add=(parent,label,f,css='')=>{const b=document.createElement('button');b.type='button';b.textContent=label;b.style.cssText='width:auto;padding:6px 12px;border-radius:999px;border:1px solid #f4c45a;background:#5e0f0d;color:#fff1c7;'+css;b.onclick=f;parent.append(b);return b};
 for(const idea of wishIdeas)add(q('wishIdeas'),idea,()=>text.value=idea);
 const list=()=>{
  q('wishList').replaceChildren();
  wishes2027.forEach((w,i)=>{const row=document.createElement('div');row.textContent='等待中：'+w.text+'（'+taiwanStamp(w.at)+'）';add(row,'取消',()=>{wishes2027.splice(i,1);saveWishes();paintRests();list()},'margin-left:8px;padding:2px 8px');q('wishList').append(row)})
 };
 list();
 add(q('wishRow'),'關閉',()=>box.remove());
 add(q('wishRow'),'放天燈',()=>{if(flyWish(text.value.trim().slice(0,12)))box.remove()},'background:#f4c45a;color:#5e0f0d;font-weight:bold')
}
// The plaza slips carry the Teacher's sayings already used in the mother hall.
const wordLines=quote=>quote.split(/[，。！：　]/).filter(Boolean).flatMap(part=>part.match(/.{1,9}/gu));
function slipImage(quote){
 const c=document.createElement('canvas');c.width=600;c.height=900;const g=c.getContext('2d');
 g.fillStyle='#a51f1b';g.fillRect(0,0,600,900);g.strokeStyle='#f4c45a';g.lineWidth=10;g.strokeRect(28,28,544,844);
 g.fillStyle='#fff1c7';g.textAlign='center';g.font='bold 54px serif';g.fillText('老師的話',300,140);
 const lines=wordLines(quote),step=Math.min(100,420/lines.length);
 g.font='bold 52px serif';lines.forEach((line,i)=>g.fillText(line,300,450+(i-(lines.length-1)/2)*step,500));
 g.font='30px serif';g.fillText('濟公老師慈訓節錄',300,745);g.fillText('安東彌勒山・雲遊山境',300,810);
 return c.toDataURL('image/png')
}
function drawSlip(){
 const [book,quote]=nextWord(),[source,url]=teacherBooks[book];
 document.getElementById('slipBox')?.remove?.();
 const box=document.createElement('div');box.id='slipBox';
 box.style.cssText='position:fixed;inset:0;z-index:20;background:#000b;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px';
 const img=document.createElement('img');img.src=slipImage(quote);img.alt=quote;img.style.cssText='max-width:86vw;max-height:62vh;border-radius:12px';
 const from=document.createElement('a');from.target='_blank';from.rel='noopener noreferrer';from.href=url.includes('#')?url:url+'#:~:text='+encodeURIComponent(quote);from.textContent='出處：'+source+' ↗';from.style.cssText='color:#ffe7ae;font-size:13px;text-align:center';
 const tip=document.createElement('p');tip.textContent='長按圖片可以儲存，傳給親友';tip.style.cssText='color:#fff;margin:0';
 const row=document.createElement('div');row.style.cssText='display:flex;gap:10px';
 const add=(label,f)=>{const b=document.createElement('button');b.type='button';b.className='primary';b.textContent=label;b.style.width='auto';b.onclick=f;row.append(b)};
 add('再抽一句',drawSlip);add('關閉',()=>box.remove());
 box.append(img,from,tip,row);document.body.append(box)
}
function festiveButtons(){
 festiveBar=document.createElement('div');festiveBar.hidden=true;
 festiveBar.style.cssText='position:fixed;right:10px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:4;display:flex;flex-direction:column;gap:8px';
 const make=f=>{const b=document.createElement('button');b.type='button';b.style.cssText='width:auto;padding:8px 14px;border-radius:999px;border:1px solid #f4c45a;background:#8f1d1aee;color:#fff1c7;font-size:14px';b.onclick=f;festiveBar.append(b);return b};
 countChip=document.createElement('div');countChip.style.cssText='padding:4px 10px;border-radius:999px;background:#000a;color:#fff1c7;font-size:12px;text-align:center;white-space:pre-line;font-variant-numeric:tabular-nums';festiveBar.append(countChip);
 wishButton=make(wishBox);wishButton.textContent='🏮 放天燈';
 document.body.append(festiveBar);
 const brush=document.createElement('link');brush.rel='stylesheet';brush.href='https://cdn.jsdelivr.net/npm/@fontsource/yuji-boku@6.0.0/400.css';document.head?.append(brush);
 const style=document.createElement('style');
 style.textContent='body.nyYear:not(.nyFeeding) #deerFoods,body.nyYear:not(.nyFeeding) #feedDeer{display:none!important}';
 document.body.append(style);
 feedToggle=document.createElement('button');feedToggle.type='button';feedToggle.hidden=true;
 feedToggle.style.cssText='position:fixed;left:10px;bottom:calc(108px + env(safe-area-inset-bottom));z-index:4;width:auto;padding:6px 12px;border-radius:999px;border:1px solid #d9c58a;background:#1f4038ee;color:#fff;font-size:13px';
 feedToggle.onclick=()=>{feeding=!feeding};
 document.body.append(feedToggle)
}
function feedStep(hide){
 const near=$('feedDeer')?.hidden===false;
 if(!near||hide)feeding=false;
 document.body.classList?.toggle('nyYear',festiveOn());document.body.classList?.toggle('nyFeeding',feeding);
 if(feedToggle.hidden!==(hide||!near))feedToggle.hidden=hide||!near;
 const label=feeding?'✕ 收起餵食':'🦌 餵麋鹿';if(feedToggle.textContent!==label)feedToggle.textContent=label
}
// Three volleys share one wall clock. Keep the last ten seconds clear for
// the countdown. Do not broadcast automatic shells through the multiplayer channel.
function beforeMidnight(){return Date.now()<newYear}
const plazaScores=[
 fireScore,
 fireScore.map(([t,x,y,z,r,c,k],i)=>[t,-x,y+1,z,r,(c+2)%fireThemes.length,k===7?7:[1,2,4][i%3]]),
 fireScore.map(([t,x,y,z,r,c,k],i)=>[t,x*1.15,y+1.5,z,r,i%2?4:1,k===7?7:[3,1,2][i%3]])
];
plazaScores[2].fountain=true;
let lastGalaSlot=-1;
function plazaGala(){
 const now=Date.now();
 if(!entered||document.hidden||now>=newYear-10000||!visitorUnderSky()||Math.hypot(pos.x,pos.z-site.plaza)>100)return;
 // Each round uses the regular particle budget. Late arrivals start in phase.
 const elapsed=now%20000,part=Math.min(2,Math.floor(elapsed/6000));
 const age=elapsed-part*6000,slot=now-age;
 if(slot+fireLife>newYear-10000||slot===lastGalaSlot||age>4500||shows.length>=(mobile||lite?2:4))return;
 lastGalaSlot=slot;
 skyBloom(0,site.plaza,0,Math.atan2(-pos.x,pos.z-site.plaza),performance.now()-age,false,plazaScores[part])
}
const hand=[],handSize=mobile?40:56,handWishes=['闔家平安','身體健康','學業進步','工作順利','心想事成','世界和平','闔家歡喜','新年快樂','事事如意','天下太平'];
let handMesh=null,handGlow=null,handAt=0;
function handBuild(){
 handMesh=new T.InstancedMesh(skyShape(),new T.MeshBasicMaterial({map:skyMap(),side:T.DoubleSide,fog:false}),handSize);
 handMesh.frustumCulled=false;handGlow=glowPoints(handSize,0xffa444,3);handGlow.material.fog=false;
 for(let i=0;i<handSize;i++)hand.push({on:false});
 festiveGroup.add(handMesh,handGlow)
}
// Three to five plaza visitors take turns: stop, hold the lantern, wish, let go.
function releaseWave(){
 const folk=visitors.filter(v=>!v.travel&&v!==launcher&&onPlaza(v.x,v.z,v.level)&&lanternOutside(v.x,v.z,v.level)).sort((a,b)=>(a.lanternAt||0)-(b.lanternAt||0));
 if(!folk.length)return;
 const want=3+Math.floor(Math.random()*3);
 for(let i=0;i<want;i++){
  const p=hand.find(q=>!q.on),v=folk[i%folk.length],again=Math.floor(i/folk.length);
  if(!p)return;
  const delay=i*.45,f=Math.atan2(-v.x,v.z-site.plaza),side=again*.7;
  const x=v.x+sin(f)*.55+cos(f)*side,z=v.z-cos(f)*.55+sin(f)*side;
  if(!lampClear(x,z,0))continue;
  Object.assign(p,{on:true,t:-delay,x,z,y:ground(z,x,0)+1,v:0,phase:Math.random()*tau});
  v.lanternAt=visitorClock+i*.01;v.face=f;v.hold=delay+2.6;v.busy=delay+4;
  if(!again){gesture(v,5);say(v,'願'+handWishes[Math.floor(Math.random()*handWishes.length)])}
 }
}
function handStep(dt,t){
 if(entered&&t>=handAt){handAt=t+3+Math.random()*3;releaseWave()}
 const at=handGlow.geometry.attributes.position;
 hand.forEach((p,i)=>{
  let k=0;
  if(p.on){
   p.t+=dt;
   if(p.t>2.4){p.v=min(1.35,p.v+dt*.5);p.y+=p.v*dt;const nx=p.x+(sin(t*.5+p.phase)*.18+.1)*dt;if(p.y>=40||lampClear(nx,p.z,0))p.x=nx}
   if(p.y>55)p.on=false;
   else if(p.t>0)k=p.t<2.4?.25+.3*min(1,p.t/1.6):min(.95,.55+(p.t-2.4)*.08)
  }
  ny_dummy.position.set(p.x||0,p.y||0,p.z||0);ny_dummy.rotation.set(0,0,k?Math.sin(t*.9+p.phase)*.06:0);ny_dummy.scale.set(k,k,k);
  ny_dummy.updateMatrix();handMesh.setMatrixAt(i,ny_dummy.matrix);
  at.setXYZ(i,p.x||0,k?p.y-.1:-999,p.z||0)
 });
 handMesh.instanceMatrix.needsUpdate=true;at.needsUpdate=true
}
// Midnight: the last sixty seconds are counted aloud on screen, growing for the final ten, then every lantern goes up at once.
let nyBoard=null,nyBurst=false;
function midnightStep(){
 const left=newYear-Date.now(),show=entered&&left<=60000&&left>-12000;
 if(!show){if(nyBoard&&!nyBoard.hidden)nyBoard.hidden=true;return}
 if(!nyBoard){
  nyBoard=document.createElement('div');nyBoard.setAttribute('aria-live','assertive');
  nyBoard.style.cssText='position:fixed;left:0;right:0;top:24%;z-index:6;pointer-events:none;text-align:center;white-space:pre-line;font-weight:900;color:#fff3d6;text-shadow:0 0 24px #ff9a3c,0 4px 14px #000;font-family:"Noto Serif TC","Songti TC",serif';
  document.body.append(nyBoard)
 }
 nyBoard.hidden=false;
 const text=left>0?String(Math.ceil(left/1000)):'2027\n新年快樂';
 if(nyBoard.textContent!==text){nyBoard.textContent=text;nyBoard.style.fontSize=left>10000?'min(20vw,110px)':left>0?'min(38vw,220px)':'min(15vw,96px)';nyBoard.style.top=left>10000?'14%':'24%'}
 if(left<=0&&!nyBurst){
  nyBurst=true;
  // Start the full score on the countdown cue, once per viewer. Leave room
  // for manual shows in progress and keep the ordinary night cycle separate.
  if(automaticFireworks&&visitorUnderSky()&&Math.hypot(pos.x,pos.z-site.plaza)<=100){
   const now=performance.now();
   autoAt=now+fireLife;
   if(shows.length<(mobile||lite?2:4))
    skyBloom(0,site.plaza,0,Math.atan2(-pos.x,pos.z-site.plaza),now,false)
   // Midnight finale: two more banks of shells open either side of the main show.
   // Desktop only, so phones keep their frame rate.
   if(!mobile&&!lite&&!tier)for(const [side,lag] of [[-21,350],[21,700]])
    skyBloom(0,site.plaza,0,Math.atan2(-pos.x,pos.z-site.plaza),now+lag,false,fireScore.map(([t,x,y,...rest])=>[t,x*.6+side,y+3,...rest]))
  }
  hand.forEach((p,i)=>{if(p.on)return;let x=Math.random()*26-13,z=22+Math.random()*12;
   if(!lampClear(x,z,0)){x=(i%2?1:-1)*(2+Math.random()*3);z=30+Math.random()*4}
   Object.assign(p,{on:true,t:2-Math.random()*2.5,x,z,y:ground(z,x,0)+1,v:0,phase:Math.random()*tau})})
 }
}
let festiveTick=0,festiveFailed=false,festiveAt=0,countSec=0;
// Phones fold the top bar away, so the auto guide switch also sits on the left.
let guideSide=null,guideTick=0;
function guideStep(){
 if(guideTick++%10)return;
 const main=$('guideToggle');if(!main)return;
 if(!guideSide){
  guideSide=document.createElement('button');guideSide.type='button';guideSide.hidden=true;guideSide.setAttribute('role','switch');
  guideSide.style.cssText='position:fixed;left:10px;bottom:calc(150px + env(safe-area-inset-bottom));z-index:4;width:auto;padding:6px 12px;border-radius:999px;border:1px solid #d9c58a;background:#1f4038ee;color:#fff;font-size:13px';
  guideSide.onclick=()=>{main.click();guideTick=0;guideStep()};
  document.body.append(guideSide)
 }
 const note=$('task')?.getBoundingClientRect?.();
 guideSide.style.left=(note?.height?note.left:10)+'px';guideSide.style.top=note?.height?note.bottom+8+'px':'calc(132px + env(safe-area-inset-top))';guideSide.style.bottom='auto'
 if(main.style&&main.style.display!=='none')main.style.display='none';
 const hide=!entered||!!$('panel')?.open||modal.open||audioPanel.open||!chatBox.hidden||!!ride||!$('guideCard')?.hidden;
 if(guideSide.hidden!==hide)guideSide.hidden=hide;
 const on=main.getAttribute('aria-checked')==='true',label='自動導覽 '+(on?'開':'關');
 if(guideSide.textContent!==label){guideSide.textContent=label;guideSide.setAttribute('aria-checked',String(on));guideSide.style.background=on?'#f7d799':'#1f4038ee';guideSide.style.color=on?'#173d3e':'#fff'}
}
function festiveStep(){
 try{guideStep();midnightStep()}catch{}
 if(festiveFailed)return;
 try{
  const on=festiveOn();
  if(on&&!festiveGroup){festiveBuild();festiveButtons();handBuild()}
  if(!festiveGroup)return;
  festiveGroup.visible=on;
  const hide=!on||!entered||modal.open||audioPanel.open||!chatBox.hidden||!!ride;
  feedStep(hide);
  const outside=visitorUnderSky(),showLamps=on&&outside;
  if(wishButton.hidden!==!showLamps){
   wishButton.hidden=!showLamps;
   wishButton.style.display=showLamps?'':'none'
  }
  flockMesh.visible=flockGlow.visible=handMesh.visible=handGlow.visible=showLamps;
  const barShow=hide||feeding?'none':'flex';if(festiveBar.hidden!==(barShow==='none'))festiveBar.hidden=barShow==='none';if(festiveBar.style.display!==barShow)festiveBar.style.display=barShow;
  const t=performance.now()*.001,dt=clamp(t-festiveAt,0,.1);festiveAt=t;
  if(on){skyStep(dt,t);if(outside&&festiveTick%2===0)swayLanterns(t);handStep(dt,t);hungGlow.material.opacity=1-.75*clamp(parkDay.value,0,1)}
  risingStep(dt,showLamps);
  rests.forEach(m=>m.visible=showLamps&&!!m.userData.text&&Math.hypot(m.position.x-pos.x,m.position.z-pos.z)>3.5);
  if(!on)return;
  const sec=Math.floor(Date.now()/1000);
  if(sec!==countSec){countSec=sec;const text=countdownText();if(text!==signText){signText=text;countChip.textContent=text.replace('還有 ','還有\n')}}
  if(festiveTick++%15)return;
  const dock=$('actions')?.getBoundingClientRect?.();
  const lift=(dock?.height>0&&dock.right>innerWidth-190?Math.max(96,innerHeight-dock.top+10):96)+'px';
  if(festiveBar.style.bottom!==lift)festiveBar.style.bottom=lift;
  if(entered&&outside){launchDue()}
 }catch(e){festiveFailed=true;console.warn('festive',e)}
}
function welcome(){
 if(!window.navigator)return;
 const leaveForest=forestTheme();if(carolMode!==2&&sound)fetchCarols(audioCtx);
 if(!single)$('publicNotice').hidden=true;
 if(!$('visitorName').value)$('visitorName').value=name;
 $('enter').disabled=false;$('enter').textContent='以訪客身分進入';$('forestMusic').disabled=false;
 $('jadeEntry').disabled=false;$('jadeEntry').onclick=()=>{enterPark($('visitorName').value);tourJade()};
 $('entry').onsubmit=e=>{e.preventDefault();enterPark($('visitorName').value)};
 function enterPark(alias){
  if(entered)return;
  name=alias.trim().slice(0,12)||name;
  nameplate(me,name);gate.hidden=true;entered=true;leaveForest();unlockVoice();if(sound){try{prepareSound();audioCtx?.resume().catch(()=>{});updateCarols()}catch{}}save();held.clear();
  if(single){onlineWanted=!!$('joinWorld').checked;if(onlineWanted)connectWorld();else refresh()}

 };
 if(!cfg.googleLoginEnabled)return;
 let note=$('accountNote');note.hidden=false;
 note.textContent='Google 登入後直接入園，首次使用名字作為暱稱。可在「角色」修改。';
 if(!cfg.googleClientId||!window.isSecureContext||location.protocol==='file:'||location.origin!==new URL(cfg.publicUrl).origin){
  note.textContent='這裡可用訪客身分參訪。';
  if(cfg.googleClientId){
   let site=document.createElement('a');site.href=cfg.publicUrl;site.textContent='使用 Google 登入請開啟正式網站';site.style.color='#ffe1a6';note.append(site)
  }
  return
 }
 let nonce=crypto.getRandomValues(new Uint32Array(5)).join('-');
 let script=document.createElement('script');script.referrerPolicy='strict-origin-when-cross-origin';script.src='https://accounts.google.com/gsi/client';script.async=true;
 script.onerror=()=>note.textContent='Google 登入服務暫時無法連線，可直接以訪客身分進入。';
 script.onload=()=>{
  try{
   google.accounts.id.initialize({client_id:cfg.googleClientId,nonce,auto_select:false,callback:async r=>{
    try{
     const user=await verifyProfile(r.credential,nonce);if(entered)return;
     googleProfile=user;
     let alias='';
     try{alias=localStorage.getItem(user.key)||''}catch{}
     enterPark(alias||user.name);
    }catch{note.textContent='無法驗證 Google 帳號，請再試一次或以訪客身分進入。'}
   }});
   $('googleSign').hidden=false;
   google.accounts.id.renderButton($('googleSign'),{theme:'outline',size:'large',shape:'pill',locale:'zh_TW'})
  }catch{script.onerror()}
 };document.head.append(script)
}

welcome();loadSections();
