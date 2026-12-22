import * as T from '/three.js'
const V=(...v)=>new T.Vector3(...v), by=id=>document.getElementById(id)
const scene=new T.Scene(), cam=new T.OrthographicCamera(-1,1,1,-1,.01,20)
// Orthographic CPU path for devices without WebGL. Reuses the same posed meshes and camera.
function software(){
 const domElement=document.createElement('canvas'),ctx=domElement.getContext('2d')
 let img,depth,w,h,points=new Float32Array(0)
 const view=new T.Matrix4(),normal=new T.Matrix3(),rgb=new T.Color()
 function setSize(width,height){
  const scale=Math.min(1.6,580/Math.max(width,height))
  w=domElement.width=Math.round(width*scale);h=domElement.height=Math.round(height*scale)
  domElement.style.width=width+'px';domElement.style.height=height+'px'
  img=ctx.createImageData(w,h);depth=new Float32Array(w*h)
 }
 function render(scene,camera){
  if(!img)return
  img.data.fill(0);depth.fill(Infinity)
  scene.updateMatrixWorld();camera.updateMatrixWorld()
  const pv=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  scene.traverseVisible(o=>{
   if(!o.isMesh||o.material.transparent)return
   const g=o.geometry,m=o.material,pos=g.attributes.position.array,nor=g.attributes.normal.array,ix=g.index.array
   view.multiplyMatrices(pv,o.matrixWorld);normal.getNormalMatrix(o.matrixWorld)
   const regionData=g.userData.zone;const v=view.elements,b=normal.elements
   if(points.length<pos.length*4/3)points=new Float32Array(pos.length*4/3)
   rgb.copy(m.color).add(m.emissive.clone().multiplyScalar(m.emissiveIntensity)).convertLinearToSRGB().multiplyScalar(255)
   for(let i=0,j=0;i<pos.length;i+=3,j+=4){
    let x=pos[i],y=pos[i+1],z=pos[i+2]
    points[j]=(1+v[0]*x+v[4]*y+v[8]*z+v[12])*w/2
    points[j+1]=(1-v[1]*x-v[5]*y-v[9]*z-v[13])*h/2
    points[j+2]=v[2]*x+v[6]*y+v[10]*z+v[14]
    x=nor[i];y=nor[i+1];z=nor[i+2]
    const nx=b[0]*x+b[3]*y+b[6]*z,ny=b[1]*x+b[4]*y+b[7]*z,nz=b[2]*x+b[5]*y+b[8]*z
    points[j+3]=.55+(.22*ny+.46*Math.max(0,.4*nx+.68*ny+.59*nz)+.39*Math.max(0,-.44*nx+.54*ny-.7*nz))/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
   }
   for(let i=0;i<ix.length;i+=3){
    if(g.userData.rgb){
     const co=g.userData.rgb,l=3*ix[i],k=3*ix[i+1],q=3*ix[i+2]
     rgb.setRGB(85*(co[l]+co[k]+co[q]),85*(co[l+1]+co[k+1]+co[q+1]),85*(co[l+2]+co[k+2]+co[q+2]))
    }
    const a=ix[i]*4,d=ix[i+1]*4,c=ix[i+2]*4
    const x=points[a],y=points[a+1],u=points[d]-x,v=points[d+1]-y,r=points[c]-x,s=points[c+1]-y,det=u*s-v*r
    if(det>=-.0001)continue
    const l=Math.max(0,Math.floor(x+Math.min(0,u,r))),right=Math.min(w-1,Math.ceil(x+Math.max(0,u,r)))
    const top=Math.max(0,Math.floor(y+Math.min(0,v,s))),bottom=Math.min(h-1,Math.ceil(y+Math.max(0,v,s)))
    for(let j=top;j<=bottom;j++)for(let k=l;k<=right;k++){
     const f=((k-x)*s-(j-y)*r)/det,g=((j-y)*u-(k-x)*v)/det,e=1-f-g
     if(f<-.00001||g<-.00001||e<-.00001)continue
     const t=j*w+k,z=e*points[a+2]+f*points[d+2]+g*points[c+2]
     if(z>=depth[t])continue
     depth[t]=z
     const shade=e*points[a+3]+f*points[d+3]+g*points[c+3]
     let R=rgb.r,G=rgb.g,B=rgb.b
     if(regionData){
      const h=regionData
      const top=h[a]*e+h[d]*f+h[c]*g
      const leg=h[a+1]*e+h[d+1]*f+h[c+1]*g
      if(top>0&&display.value===0){R=35;G=43;B=52}
      if(leg>0){R=26;G=32;B=41}
      if(display.value===1){
       if(h[a+3]*e+h[d+3]*f+h[c+3]*g>0){R=255;G=170;B=69}
       if(h[a+2]*e+h[d+2]*f+h[c+2]*g>0){R=255;G=100;B=31}
      }
     }
     img.data[4*t]=shade*R;img.data[4*t+1]=shade*G;img.data[4*t+2]=shade*B;img.data[4*t+3]=255
    }
   }
  })
  ctx.putImageData(img,0,0)
  const p=V(0,0,.035).project(camera),radius=.46*w/(camera.right-camera.left)
  ctx.globalCompositeOperation='destination-over'
  ctx.beginPath();ctx.ellipse(w*(p.x+1)/2,h*(1-p.y)/2,radius,radius*.15,0,0,Math.PI*2)
  ctx.fillStyle='#090909a0';ctx.fill();ctx.strokeStyle='#58585a';ctx.stroke()
  ctx.globalCompositeOperation='source-over'
 }
 return {domElement,render,setSize,setPixelRatio(){},setClearColor(){},cpu:true}
}
let renderer
try{renderer=new T.WebGLRenderer({alpha:true,antialias:true})}catch{renderer=software()}

renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.setClearColor(0,0)
const palette={}
function paint(color,metalness=.07){return palette[color]??=new T.MeshStandardMaterial({color,metalness,roughness:.57})}
const dark=paint(0x20262e),mid=paint(0x58636b),iron=paint(0xed521d,.38),black=paint(0x202328,.38)
function attach(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
const group=(parent,...xyz)=>attach(parent,new T.Group(),...xyz)
function mesh(parent,geo,mat,...xyz){return attach(parent,new T.Mesh(geo,mat),...xyz)}
const sphere=new T.SphereGeometry(1,24,16)
function oval(parent,mat,x,y,z,w,h,d){
 const o=mesh(parent,sphere,mat,x,y,z);o.scale.set(w,h,d);return o
}
// MakeHuman CC0 base mesh. Nine skeletal poses baked in Blender with preserve-volume skinning.
const source=await (await fetch('/athlete.json')).json()
const binary=Uint8Array.from(atob(source.data),c=>c.charCodeAt(0))
const bytes=new Uint8Array(await new Response(new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
let offset=0
const shorts=n=>{const a=new Uint16Array(bytes.buffer,offset,n);offset+=2*n;return a}
const [count,half,faces]=shorts(3),mapping=shorts(count),indices=shorts(4*faces),tris=[]
for(let i=0;i<indices.length;i+=4){
 const [a,b,c,d]=indices.subarray(i,i+4)
 tris.push(a,b,c,a,c,d)
}
const colors=[],cpuColors=[]
for(let m=0;m<3;m++){
 const src=bytes.subarray(offset,offset+3*half);offset+=3*half
 const rgb=new Float32Array(3*count),srgb=new Float32Array(3*count)
 for(let i=0;i<count;i++)for(let k=0;k<3;k++){
  let val=src[(mapping[i]&32767)*3+k]/255
  srgb[3*i+k]=val;rgb[3*i+k]=T.ColorManagement.toWorkingColorSpace(new T.Color(val,val,val),T.SRGBColorSpace).r
 }
 colors.push(new T.BufferAttribute(rgb,3));cpuColors.push(srgb)
}
const region=new Float32Array(count*4)
for(let i=0;i<count;i++){
 for(let k=0;k<4;k++)region[4*i+k]=(bytes[offset+4*(mapping[i]&32767)+k]-128)/1000
}
offset+=4*half
const frames=[],stride=3*half
for(let n=0;n<9;n++){
 const a=new Float32Array(stride)
 for(let i=0;i<stride;i++){
  const q=((bytes[offset+i]|(bytes[offset+stride+i]<<8))<<16)>>16
  a[i]=q/16000+(n===0?0:n===1?frames[0][i]:2*frames[n-1][i]-frames[n-2][i])
 }
 offset+=stride*2;frames.push(a)
}
const pos=new Float32Array(count*3),geo=new T.BufferGeometry()
geo.setIndex(tris);geo.setAttribute('position',new T.BufferAttribute(pos,3))
const athlete=mesh(scene,geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.74}));athlete.frustumCulled=false
geo.setAttribute('zone',new T.BufferAttribute(region,4))
geo.userData.zone=region
const display={value:0}
athlete.material.onBeforeCompile=shader=>{
 shader.uniforms.display=display
 shader.vertexShader='attribute vec4 zone; varying vec4 areas;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n areas=zone;')
 shader.fragmentShader='uniform float display; varying vec4 areas;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
 #include <color_fragment>
 if(areas.x>0.0 && display<0.5) diffuseColor.rgb=areas.x<.004?vec3(.066,.078,.091):vec3(.018,.025,.034);
 if(areas.y>0.0) diffuseColor.rgb=areas.y<.005?vec3(.05,.065,.083):vec3(.011,.015,.023);
 if(display==1.0){
  if(areas.w>0.) diffuseColor.rgb=vec3(1.,.41,.08);
  if(areas.z>0.) diffuseColor.rgb=vec3(1.,.128,.011)*(0.96+.04*sin(1600.0*areas.z));
 }
 `)
}
const body=group(scene),head=group(scene),sides=[]
const hair=paint(0x201b19),hair2=paint(0x31241d),stubble=paint(0x534034),pupil=paint(0x291f1b)
const hairGroup=group(head),features=group(head)
oval(hairGroup,hair,0,.10,-.003,.082,.059,.099)
oval(hairGroup,hair,0,.08,-.045,.071,.063,.056)
for(let j=0;j<18;j++){
 const u=(j-8.5)/8.5
 const lock=oval(hairGroup,j%4===0?hair2:hair,.067*u,.130-.032*u*u,.042+.006*Math.sin(j),.018,.024,.062-.02*u*u)
 lock.rotation.x=-.19+.09*Math.cos(j);lock.rotation.z=.58;lock.rotation.y=-.32
}
for(const s of [-1,1]){
 const foot=group(scene,.201*s,.001,0);foot.rotation.y=s*.235
 oval(foot,paint(0xaaa9a3),0,.018,.069,.062,.019,.149)
 oval(foot,black,0,.046,.069,.062,.038,.149)
 oval(foot,dark,0,.067,.017,.059,.054,.094)
 for(let i=0;i<4;i++)oval(foot,mid,0,.111-.009*i,.046+.018*i,.037,.003,.006)
 oval(foot,mid,s*.056,.052,.052,.006,.009,.065).rotation.x=.22
 sides.push({foot,elbow:V(),wrist:V(),s,knee:V(),hip:V(),ankle:V(.201*s,.088,0)})
 oval(hairGroup,hair,s*.068,.08,.016,.013,.049,.053)
 oval(features,stubble,s*.031,.049,.101,.022,.003,.006).rotation.z=s*.14
 oval(features,paint(0x806e61),s*.03,.035,.091,.013,.011,.013)
 oval(features,pupil,s*.03,.035,.104,.005,.005,.003)
}
const bell=group(body,0,.34,.293)
oval(bell,black,0,0,0,.104,.099,.102)
oval(bell,dark,0,0,.092,.048,.046,.01)
const bar=new T.CatmullRomCurve3([[-.062,.042,0],[-.088,.143,0],[-.063,.178,0],[.063,.178,0],[.088,.143,0],[.062,.042,0]].map(p=>V(...p)))
mesh(bell,new T.TubeGeometry(bar,48,.012,12,false),black)
for(let s of [-1,1])oval(bell,iron,s*.078,.066,0,.02,.009,.02)
scene.add(new T.HemisphereLight(0xffffff,0x746775,1.02))
for(const [x,y,z,c,i] of [[3,5,4,0xfff3e4,2.9],[-2,3,-3,0xe2efff,4.3],[-2,1,1,0xfad2ba,.5]]){
 attach(scene,new T.DirectionalLight(c,i),x,y,z)
}
const ring=mesh(scene,new T.RingGeometry(.455,.46,96),new T.MeshBasicMaterial({color:0x72777c,side:T.DoubleSide,transparent:true,opacity:.55}),0,0,.035)
ring.rotation.x=-Math.PI/2
for(let i=0;i<12;i++){
 let shade=mesh(scene,new T.CircleGeometry(.46-i*.029,48),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.115,depthWrite:false}),0,.001,.035)
 shade.rotation.x=-Math.PI/2
}
// Each animation is fetched independently. Share the geometry, materials and renderer.
// Five continuous mobility cycles, in metres. Keep the hand targets attached to the bell.
const mobilityViews=[[.82,.02,.917],[.93,.09,1.06],[.622,.02,.924],[1.075,.025,1.19],[.78,.19,.95],[.85,.18,1],[1.07,.04,1.2],[.85,.05,1],[.85,.13,1],[.85,.05,1]]
let mobileRig
function buildMobility(rest){
 const root=group(scene),torso=group(root),skull=group(root),load=group(root)
 const skin=paint(0xcb9573),shirt=paint(0x374552),shorts=paint(0x202a38),trim=paint(0x687988),sole=paint(0xd8d3c9)
 const active=paint(0xff6527),steady=paint(0xffb348),base=paint(0x171e25)
 const parts=[],axis=V(0,1,0)
 function mark(o,region){parts.push([o,o.material,region]);return o}
 function shape(parent,material,profile,depth,region){
  const g=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),20)
  g.scale(1,1,depth)
  return mark(mesh(parent,g,material),region)
 }
 function span(o,a,b){
  const v=b.clone().sub(a)
  o.position.copy(a);o.scale.y=v.length();o.quaternion.setFromUnitVectors(axis,v.normalize())
 }
 function joint(a,b,L,M,hint){
  const v=b.clone().sub(a),d=Math.max(.001,v.length());v.normalize()
  const m=(d*d+L*L-M*M)/(2*d)
  return a.clone().addScaledVector(v,m).addScaledVector(hint.addScaledVector(v,-hint.dot(v)).normalize(),Math.sqrt(Math.max(0,L*L-m*m)))
 }
 shape(torso,shirt,[[-.055,0],[-.035,.128],[.04,.152],[.17,.135],[.26,.144],[.375,.182],[.438,.19],[.485,.16],[.521,.075],[.525,0]],.68,'trunk')
 shape(torso,shorts,[[-.10,0],[-.078,.125],[-.035,.169],[.052,.164],[.092,.15],[.093,0]],.75,'hips')
 shape(torso,base,[[.07,.16],[.09,.155]],.76,'belt')
 oval(torso,skin,0,.54,0,.062,.099,.063)
 // Reuse the athlete's own neutral head geometry and facial details.
 const vertices=new Float32Array(count*3),indices=[]
 for(let i=0;i<count;i++){
  const k=mapping[i],j=3*(k&32767)
  vertices[3*i]=(k>32767?-1:1)*rest.motion[0][j]
  vertices[3*i+1]=rest.motion[0][j+1]-rest.markers[0][4]
  vertices[3*i+2]=rest.motion[0][j+2]-rest.markers[0][5]
 }
 for(let i=0;i<tris.length;i+=3){
  const tri=tris.slice(i,i+3)
  if(tri.every(k=>vertices[k*3+1]>-.123&&Math.abs(vertices[k*3])<.117))indices.push(...tri)
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals()
 g.setAttribute('color',colors[0]);g.userData.rgb=cpuColors[0]
 mesh(skull,g,new T.MeshStandardMaterial({vertexColors:true,roughness:.78}))
 skull.add(hairGroup.clone(),features.clone())
 oval(load,paint(0xf27625,.28),0,-.122,0,.103,.099,.103)
 const handle=new T.CatmullRomCurve3([[-.064,-.07,0],[-.084,.016,0],[-.062,.058,0],[.062,.058,0],[.084,.016,0],[.064,-.07,0]].map(a=>V(...a)))
 mesh(load,new T.TubeGeometry(handle,30,.014,10,false),paint(0xa3a9ad,.6))
 const limbs=[1,-1].map(s=>{
  const thigh=shape(root,shorts,[[-.11,0],[0,.091],[.25,.101],[.63,.086],[.69,.085],[.69,0]],1.04,'thigh')
  const quad=shape(root,skin,[[.56,0],[.6,.081],[.75,.07],[.96,.057],[1,.045],[1,0]],1.09,'thigh')
  const calf=shape(root,skin,[[0,.05],[.18,.061],[.32,.063],[.53,.051],[.85,.033],[1,.035],[1,0]],1.1,'calf')
  const upper=shape(root,skin,[[0,.058],[.2,.062],[.46,.056],[.68,.05],[.94,.039],[1,.038]],1.05,'arm')
  const fore=shape(root,skin,[[0,.036],[.22,.046],[.45,.042],[.86,.028],[1,.026]],1.04,'fore')
  const shoulder=mark(oval(root,skin,0,0,0,.068,.072,.07),'arm')
  const elbow=mark(oval(root,skin,0,0,0,.042,.042,.042),'arm')
  const hand=oval(root,skin,0,0,0,.042,.05,.042)
  const knee=mark(oval(root,skin,0,0,0,.059,.061,.061),'thigh')
  const shoe=group(root)
  oval(shoe,sole,0,-.067,.061,.058,.02,.138)
  oval(shoe,base,0,-.04,.061,.058,.04,.138)
  oval(shoe,shirt,0,-.009,.002,.054,.057,.074)
  for(let j=0;j<3;j++)oval(shoe,trim,0,.013-j*.008,.047+j*.016,.042,.005,.005)
  return {s,thigh,quad,calf,upper,fore,shoulder,elbow,hand,knee,shoe}
 })
 const unit=t=>Math.max(0,Math.min(1,t)),ease=t=>(1-Math.cos(Math.PI*unit(t)))/2
 function move(id,t){
  const f=ease(t<.5?2*t:2-2*t),shift=Math.sin(2*Math.PI*t)
  const one=id===20||id===22
  let pelvis,lean=0,roll=0,twist=0
  if(id===19){pelvis=V(0,.201+.302*ease(f/.55),-.344+.334*ease(f/.55));lean=.08*(1-f)}
  if(id===20){pelvis=V(0,.495-.102*f,-.018);roll=.81*f;twist=.81*f;lean=.29*f}
  if(id===21){pelvis=V(.025-.172*f,.451-.055*f,0);roll=.42*f;twist=-.18*f}
  if(id===22){pelvis=V(0,.758-.31*f,-.12+.22*f);lean=.046}
  if(id===23){pelvis=V(.112*shift,.804-.025*shift*shift,-.12);lean=1.97;roll=-.15*shift;twist=.18*shift}
  // Dynamic lifts. A half cycle switches hands for pulls and swings.
  const phase=t*2%1, side=t<.5?-1:1, arc=Math.sin(Math.PI*phase)**2
  const pulse=(start,peak,end)=>t<peak?ease((t-start)/(peak-start)):1-ease((t-peak)/(end-peak))
  const squat=id===24?f:id===25?pulse(0,.31,.63):0
  const press=pulse(.51,.75,1), pull=ease((Math.min(phase,1-phase)-.065)/.42)
  const hinge=id===26?1-pull:id===27?Math.pow(Math.sin(Math.PI*unit((phase-.14)/.67)),2):id===28?1-ease(t/.27)+ease((t-.73)/.27):0
  if(id>=24){
   const swing=id===27
   pelvis=V(0,.953-.43*squat-(swing?.19:.42)*hinge,-.035-.206*squat-(swing?.27:.175)*hinge)
   lean=.35*squat+(swing?1.02:.92)*hinge
  }
  // Let the hips lead the bell and the unloaded shoulder counterbalance it.
  if(id===27)twist=side*.22*arc
  if(id===26)twist=side*.14*(1-pull)*Math.sin(Math.PI*phase)
  torso.position.copy(pelvis);torso.rotation.set(lean,twist,roll,'ZXY')
  const local=(x,y,z)=>V(x,y,z).applyQuaternion(torso.quaternion).add(pelvis)
  skull.position.copy(local(0,.653,.03));skull.quaternion.copy(torso.quaternion)
  skull.rotateX(id===20?-.49*f:id===23?-.12:.02)
  if(id>=26)skull.rotateX(-.32*hinge)
  if(id===20)skull.rotateZ(-.48*f)
  const shoulder=local(.181,.445,0)
  load.quaternion.copy(torso.quaternion)
  if(id>=24){
   const center=local(0,.445,0)
   load.rotation.set(0,0,0)
   if(id===24){
    const a=1.57*f
    load.position.copy(center).add(V(0,-.586*Math.cos(a),.586*Math.sin(a)+.11*(1-f)))
   }else if(id===25){
    load.rotation.x=Math.PI
    load.position.copy(center).add(V(0,-.085+.658*press,.265-.21*press+.112*Math.sin(Math.PI*press)))
   }else if(id===26){
    const finish=ease((pull-.47)/.53)
    load.rotation.x=-.35*finish
    load.position.set(side*(.10*pull+.112*finish),.225+1.155*pull,.21+.105*pull+.07*Math.sin(Math.PI*pull))
   }else if(id===27){
    const a=1.63-2.12*arc
    load.rotation.x=-a-.16*Math.sin(2*Math.PI*phase)
    // Anchor the grip on the moving shoulder, with a small bend on the return.
    const x=side*.065*arc, reach=.604-.016*arc
    const radius=Math.sqrt(reach*reach-(.145-.065*arc)**2)
    load.position.copy(center).add(V(x,-radius*Math.cos(a),radius*Math.sin(a)))
    load.position.sub(V(0,.057,0).applyQuaternion(load.quaternion))
   }else{
    // Catch by the horns, then pivot the forearms through the curl.
    const curl=pulse(.29,.50,.71)
    load.rotation.x=-.23*(1-hinge)*(1-curl)
    load.position.set(0,.225+1.198*(1-hinge)-.59*curl,.21+.10*(1-hinge)+.183*Math.sin(Math.PI*curl)-.06*curl+.068*Math.sin(Math.PI*hinge))
   }
  }else if(one){
   const hand=shoulder.clone().add(V(id===20?.075*f:.02,.602,.005))
   load.rotation.set(1.04,-1.42,0,'YXZ')
   load.position.copy(hand).sub(V(0,.058,0).applyQuaternion(load.quaternion))
  }else if(id===19){
   const a=ease((f-.15)/.85)*Math.PI
   load.position.copy(local(0,.428+.402*Math.sin(a)+.145*(1-Math.cos(a)),.035+.28*Math.cos(a)))
   load.rotation.set(Math.PI-a,0,0)
  }else{
   load.position.copy(local(0,.356,.233));load.rotateX(Math.PI)
  }
  let links=[]
  for(const l of limbs){
   const s=l.s,h=pelvis.clone().add(V(s*.104,0,0)),sh=local(s*.181,.445,0)
   let k,a,foot=0,yaw=s*.12
   if(id>=24){a=V(s*.22,.088,0);k=joint(h,a,.455,.449,V(s*.26,0,1));yaw=s*.24}
   else if(id===19||((id===20||id===21)&&s<0)){
    k=V(s*.164,.066,id===19?.03:0);a=V(s*.174,.198,-.395);foot=1.14;yaw=0
   }else if(id===20){
    a=V(.183,.088,.445);k=joint(h,a,.445,.433,V(0,1,.9))
   }else if(id===21){
    a=V(.603,.088,.224);k=joint(h,a,.447,.43,V(1,1,.48));yaw=1.13
   }else if(id===22){
    if(s>0){a=V(.135,.088,.427);k=joint(h,a,.45,.44,V(0,1,1))}
    else{a=V(-.154,.207,-.519);k=joint(h,a,.45,.44,V(0,-1,1));foot=1.07;yaw=0}
   }else{
    a=V(.507*s,.088,0);k=joint(h,a,.455,.449,V(s*.34,0,1))
   }
   l.knee.position.copy(k);l.shoe.position.copy(a);l.shoe.rotation.set(foot,yaw,0,'YXZ')
   span(l.thigh,h,k);span(l.quad,h,k);span(l.calf,k,a)
   let w,e
   if(id===26||id===27){
    const swing=id===27
    const reach=s===side?1:swing?ease(1-arc*2.15):ease(1-pull*4)
    const free=swing
     ?sh.clone().add(V(s*(.17+.13*Math.sin(Math.PI*arc)),-.29+.24*arc,.39-.96*arc))
     :sh.clone().add(V(s*(.18-.28*pull),-.28+.255*pull,-.24+.52*pull))
    const grip=V(s*.036,.057,0).applyQuaternion(load.quaternion).add(load.position)
    w=free.lerp(grip,reach)
   }else if(id===28){
    const topGrip=ease((hinge-.15)/.62)
    w=V(s*(.084-.044*topGrip),-.014+.071*topGrip,0).applyQuaternion(load.quaternion).add(load.position)
   }else if(id===24||id===25){
    w=load.position.clone().add(V(s*.088,id===25?.114:.005,0))
   }else if(one&&s<0){
    w=id===20?V(.173-.11*f,.532-.327*f,.45-.176*f):sh.clone().add(V(-.548,.207,.047))
   }else w=V(one?0:s*.084,one?.058:.002,0).applyQuaternion(load.quaternion).add(load.position)
   const hint=id===27?V(s*.56,-.67,-.12):id===26?(s===side?V(s,.19*pull,-.25):V(s,-1.1*pull,-.25)):id===25?V(s*.48,-1,.12):id===28?V(s*(.19+1.3*hinge),-1,-.46):one&&s>0?V(.38,.1,.7):id===19?V(s*.75,-1+1.82*f,1.05):V(s*.56,-1,-.22).applyQuaternion(torso.quaternion)
   e=joint(sh,w,.293,.318,hint)
   span(l.upper,sh,e);span(l.fore,e,w)
   l.hand.position.copy(w);l.shoulder.position.copy(sh);l.elbow.position.copy(e)
   links.push([sh,e,w],[h,k,a])
  }
  const main=[['arm','trunk'],['trunk','arm'],['thigh','hips'],['thigh','hips'],['thigh','hips'],['thigh','hips','arm'],['thigh','hips','arm'],['arm','hips','trunk'],['hips','thigh'],['arm','hips','thigh']][id-19]
  for(const [o,m,key] of parts)o.material=mode!==1?m:main.includes(key)?active:(one&&key==='arm'||key==='trunk'||key==='hips')?steady:m
  return links
 }
 return {root,move}
}
function mobilityDraw(){
 const w=host.clientWidth,h=host.clientHeight
 const lines=mobileRig.move(exercise,cycle)
 const [y,z,radius]=mobilityViews[exercise-19],r=Math.max(radius,(exercise===22?.88:.845)*h/w)/zoom
 cam.top=r;cam.bottom=-r;cam.left=-r*w/h;cam.right=-cam.left
 cam.position.set(4*Math.sin(angle),y+.53,z+4*Math.cos(angle));cam.lookAt(V(0,y,z));cam.updateProjectionMatrix()
 renderer.render(scene,cam)
 if(by('scrub'))by('scrub').value=Math.round(cycle*1000)
 const cues=[['Ustani s peta i podigni teret','Vrati teret pred prsa'],['Otvori grudni koš','Vrati se u poluklek'],['Pomjeri kukove u stranu','Vrati se u sredinu'],['Spusti se u iskorak','Podigni se iz iskoraka'],['Prenesi težinu na jednu stranu','Prenesi težinu na drugu stranu']]
 const dynamic=['Čučanj i predručenje|Ustani i spusti teret', 'Čučanj|Ustani|Potisak iznad glave|Vrati na prsa','Povuci desnom|Odloži i promijeni ruku|Povuci lijevom|Odloži i promijeni ruku','Zamah unazad|Preuzmi lijevom|Zamah unazad|Preuzmi desnom','Nabačaj do prsa|Spusti do kukova|Biceps pregib|Spusti na pod'][exercise-24]?.split('|')
 const part=exercise===28?(cycle<.28?0:cycle<.5?1:cycle<.72?2:3):dynamic?Math.floor(cycle*dynamic.length)%dynamic.length:0
 const label=mode===1?host.dataset.muscles:mode===2?host.dataset.guide:dynamic?dynamic[part]:cues[exercise-19][+(cycle>=.5)]
 if(by('cue').textContent!==label)by('cue').textContent=label
 by('trace').innerHTML=mode!==2?'':lines.map(path=>'<polyline fill="none" stroke-dasharray="4 4" points="'+path.map(v=>{const p=v.clone().project(cam);return [(1+p.x)*w/2,(1-p.y)*h/2].join(',')}).join(' ')+'"/>').join('')
}

const clips=new Map(),clipId=i=>i===7?0:i===10?2:i
async function loadMotion(i){
 if(i>=19){const rest=await loadMotion(6);if(!mobileRig){mobileRig=buildMobility(rest);mobileRig.root.visible=false}return null}
 const key=clipId(i)
 if(!key)return null
 if(!clips.has(key))clips.set(key,(async()=>{
  const res=await fetch('/move'+key+'.json')
  if(!res.ok)throw Error('Clip '+key)
  const data=await res.json()
  const raw=Uint8Array.from(atob(data.data),c=>c.charCodeAt(0))
  const buf=new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const len=3*(data.sym?half:count),motion=[]
  for(let h=0;h<data.markers.length;h++){
   let off=h*2*len,a=new Float32Array(len)
   for(let j=0;j<len;j++){
    let value=((buf[off+j]|(buf[off+len+j]<<8))<<16)>>16
    a[j]=value/8000+(h===0?0:h===1?motion[0][j]:2*motion[h-1][j]-motion[h-2][j])
   }
   motion.push(a)
  }
  return {motion,markers:data.markers,sym:data.sym}
 })().catch(err=>{clips.delete(key);throw err}))
 return clips.get(key)
}
export const prepare=i=>loadMotion(i)
const chair=group(scene),wall=group(scene),bench=group(scene)
function slab(parent,x,y,z,w,h,d,col=mid){
 return mesh(parent,new T.BoxGeometry(w,h,d),col,x,y,z)
}
slab(chair,0,.412,-.33,.43,.039,.35)
slab(chair,0,.642,-.49,.43,.45,.03,dark)
for(const s of [-1,1])for(const z of [-.46,-.20])slab(chair,s*.193,.205,z,.027,.41,.027,dark)
slab(wall,0,.90,.812,.66,1.80,.036,dark)
slab(wall,0,1.32,.757,.66,.008,.006,iron)
slab(bench,0,0,0,.66,.05,.37)
for(const s of [-1,1])slab(bench,s*.29,-.367,0,.031,.71,.28,dark)
const restZones=region.slice()
function setAreas(i){
 region.set(restZones)
 if(![0,6,7].includes(i)){
  const start=frames[0]
  for(let k=0;k<count;k++){
   const j=(mapping[k]&32767)*3,x=start[j],y=start[j+1],z=start[j+2]
   const arm=x>.16&&y>1.13||z>.17&&y>1.12
   let a=-.1,b=-.1
   if([1,8,9,5].includes(i)){
    a=Math.min(.96-y,y-.58,-z+.022,x-.026)
    b=Math.min(y-.99,1.23-y,-z)
   }else if([2,10,11].includes(i)){
    a=Math.min(1.46-y,y-1.22,-z-.02,x-.02)
    if(arm)b=Math.min(y-1.19,1.39-y)
   }else if([14,15,16,4].includes(i)){
    a=i===4?Math.min(x-.145,y-1.33,1.51-y):Math.min(y-1.296,1.461-y,z-.042,.165-x)
    if(arm)b=Math.min(y-1.19,1.395-y)
   }else if(i===18){
    a=Math.max(Math.min(.92-y,y-.50,x-.04),Math.min(x-.145,y-1.20,1.52-y));b=Math.min(y-1.05,1.37-y,.17-x)
   }else if(i===17){
    a=Math.min(.916-y,y-.555,x-.04)
    b=Math.min(.477-y,y-.17,.015-z)
   }else{
    a=Math.min(y-1.05,1.29-y,.178-x)
    if(arm)b=Math.min(y-1.18,1.425-y)
   }
   region[k*4+2]=a;region[k*4+3]=b
  }
 }
 geo.attributes.zone.needsUpdate=true
}
let exercise=0,clip=null,ready=false,mirrorSign=1
const profile=[.74,1.16,1.18,.51,1.06,1.23,1.05,.74,1.07,1.28,1.18,1.16,.52,.49,1.73,1.32,1.28,.59,.72,1.03,-.55,-.26,.97,.48,1.05,.74,.32,.85,.89]
function stageFor(i){
 if(mobileRig)mobileRig.root.visible=i>=19
 athlete.visible=head.visible=body.visible=i<19
 for(const k of sides)k.foot.visible=i<19

 chair.visible=i===6;wall.visible=i===14;bench.visible=i===11||i===15
 bench.position.set(i===11?-.36*mirrorSign:0,i===11?.65:.709,i===11?.414:1.28)
 bell.visible=![6,14,15,16,17].includes(i)
 ring.visible=i<19&&![14,15,16].includes(i)
 setAreas(i)
}
function animatePose(f){
 const h=clip.motion.length-1,a=Math.min(h-1,Math.floor(f*h)),u=f*h-a,t=1-u
 const v=clip.motion[a],w=clip.motion[a+1]
 for(let i=0;i<count;i++){
  const p=clip.sym?mapping[i]:i,j=(p&32767)*3
  pos[i*3]=(p>32767?-1:1)*(v[j]*t+w[j]*u)
  pos[i*3+1]=v[j+1]*t+w[j+1]*u;pos[i*3+2]=v[j+2]*t+w[j+2]*u
 }
 geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()
 display.value=mode;geo.setAttribute('color',colors[mode]);geo.userData.rgb=cpuColors[mode]
 const m=clip.markers[a].map((x,i)=>t*x+u*clip.markers[a+1][i])
 body.position.fromArray(m);body.rotation.x=m[7];head.position.fromArray(m,3);head.rotation.x=m[6]
 for(const k of sides){
  const j=k.s===1?8:22
  k.knee.fromArray(m,j);k.ankle.fromArray(m,j+3);k.hip.set(.11*k.s,m[1],m[2])
  k.foot.rotation.set(m[j+6],m[j+7],0)
  k.foot.position.copy(k.ankle).add(V(0,-.087,0).applyQuaternion(k.foot.quaternion))
  k.elbow.fromArray(m,j+8);k.wrist.fromArray(m,j+11)
 }
 bell.position.copy(V(...m.slice(36,39)).sub(body.position).applyAxisAngle(V(1,0,0),-m[7]))
 if(exercise===18){bell.quaternion.setFromAxisAngle(V(1,0,0),-m[7]).multiply(new T.Quaternion().setFromAxisAngle(V(0,1,0),m[40])).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),m[39]))}else bell.rotation.set(m[39]-m[7],m[40],exercise===4?-.545:0,"XZY")
 features.visible=hairGroup.visible=mode===0
}
function framing(f){
 const i=exercise
 if(i===14)return [.87,.33,.995]
 if(i===15)return [.631,.67,1.02]
 if(i===16)return [.43,.39,.99]
 if(i===4)return [1.02,0,1.13]
 if(i===18)return [1.02,0,1.10]
 if([1,5,8,9].includes(i))return [.89-.24*f,i===5?.18:.045,1-.182*f]
 if([2,10,11].includes(i))return [.68,.095,.789]
 if([0,6,7].includes(i))return [.89-.222*f,0,.986-.21*f]
 return [.9,0,.995]
}
function exerciseCue(phase){
 if(mode===1)return host.dataset.muscles
 if(mode===2)return host.dataset.guide
 const i=exercise
 if([3,12,17].includes(i))return i===17?'Hodanje u mjestu':'Marš u mjestu'
 if(i===18){const t=(cycle*2)%1;return t<.195?'Čučanj':t<.39?'Ustani':t<.49?'Podigni uz prsa':t<.86?(cycle<.5?'Halo · lijevo':'Halo · desno'):'Spusti kettlebell'}
 if(i===13)return 'Stabilno držanje'
 if([2,10,11].includes(i))return phase<2?'Povlačenje':'Kontrolisano spuštanje'
 if(i===4)return phase<2?'Potisak':'Spuštanje'
 if(i===5)return phase<2?'Pregib u kuku':'Opružanje kukova'
 return ['Priprema','Spuštanje','Donji položaj','Podizanje'][phase]
}

function pose(f){
 if(clip)return animatePose(f)
 for(const k of sides){k.foot.position.set(.201*k.s,.001,0);k.foot.rotation.set(0,.235*k.s,0)}
 const a=Math.min(7,Math.floor(f*8)),b=a+1,u=f*8-a,t=1-u
 const v=frames[a],w=frames[b]
 for(let i=0;i<count;i++){
  const p=mapping[i],j=3*(p&32767)
  pos[3*i]=(p>32767?-1:1)*(t*v[j]+u*w[j])
  pos[3*i+1]=t*v[j+1]+u*w[j+1];pos[3*i+2]=t*v[j+2]+u*w[j+2]
 }
 geo.attributes.position.needsUpdate=true;geo.computeVertexNormals()
 display.value=mode;geo.setAttribute('color',colors[mode]);geo.userData.rgb=cpuColors[mode]
 const m=source.markers[a].map((x,i)=>t*x+u*source.markers[b][i])
 body.position.fromArray(m);head.position.fromArray(m,6)
 body.rotation.x=.045+.4*f;head.rotation.x=.025+.075*f
 for(const k of sides){k.hip.set(.11*k.s,m[1],m[2]);k.knee.set(m[3]*k.s,m[4],m[5])}
 bell.rotation.set(-body.rotation.x,0,0)
 bell.position.set(0,.473+.025*f-.116*Math.cos(body.rotation.x),.260-.012*f+.116*Math.sin(body.rotation.x))
 hairGroup.visible=features.visible=mode===0
}
let mode=0,angle=.69,zoom=1,speed=1,cycle=0,last=0,stopped=false,host,drag,active=false
const canvas=renderer.domElement
canvas.setAttribute('aria-label','Goblet čučanj u 3D. Povuci za rotaciju.')
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
canvas.onpointermove=e=>{if(drag!=null){angle+=mirrorSign*(e.clientX-drag)*.015;drag=e.clientX}}
canvas.onlostpointercapture=()=>{drag=null;draw()}
function tip(t){return t<.16?0:t<.49?1:t<.65?2:3}
const tips=['Drži kettlebell uz prsa, objema rukama.','Savij kukove i koljena zajedno. Leđa drži neutralno.','Koljena prate smjer prstiju. Pete ostaju na podu.','Odgurni se cijelim stopalom. Kukovi i prsa se dižu zajedno.']
function draw(){
 if(!ready)return
 const w=host.clientWidth,h=host.clientHeight
 if(!w||!h)return
 if(canvas.clientWidth!==w||canvas.clientHeight!==h)renderer.setSize(w,h)
 if(exercise>=19)return mobilityDraw()
 let f=(1-Math.cos(2*Math.PI*cycle))/2
 if([3,12,17,18].includes(exercise))f=cycle
 if(exercise===7||exercise===10)f=Math.min(1,f*1.27)
 pose(f)
 const [y,z,size]=framing(f)
 const center=V(0,y,z),r=Math.max(size,([15,16].includes(exercise)?.96:.55)*h/w)/zoom
 cam.top=r;cam.bottom=-r;cam.left=-r*w/h;cam.right=-cam.left
 cam.position.set(4*Math.sin(angle),center.y+.61,center.z+4*Math.cos(angle));cam.lookAt(center);cam.updateProjectionMatrix()
 renderer.render(scene,cam)
 if(by('scrub'))by('scrub').value=Math.round(cycle*1000)
 const phase=tip(cycle),legend=by('cue'),overlay=by('trace')
 let message=clip?exerciseCue(phase):mode===1?'Kvadricepsi i gluteusi · Trup i gornja leđa':mode===2?tips[phase]:['Priprema','Spuštanje','Donji položaj','Podizanje'][phase]
 if(legend.textContent!==message)legend.textContent=message
 if(mode!==2){if(overlay.firstChild)overlay.replaceChildren();return}
 const xy=v=>{let p=v.clone().project(cam);return [(1+p.x)*w/2,(1-p.y)*h/2]}
 const dot=v=>{let [x,y]=xy(v);return '<circle cx="'+x+'" cy="'+y+'" r="6"/>'}
 const line=(a,b)=>'<polyline points="'+xy(a)+' '+xy(b)+'" stroke-dasharray="4 3"/>'
 const near=sides[Math.sin(angle)>0?1:0]
 if(clip){
  let top=body.localToWorld(V(0,.47,.02))
  overlay.innerHTML=exercise===18?dot(near.elbow)+dot(near.wrist)+line(near.elbow,near.wrist)+dot(near.knee)+line(near.knee,near.ankle):[2,4,10,11,14,15,16].includes(exercise)?line(top,near.hip)+dot(near.elbow)+dot(near.wrist):[1,8,9,5].includes(exercise)?line(top,near.hip)+dot(near.hip):dot(near.knee)+line(near.knee,near.ankle)
  return
 }
 const local=(x,y,z)=>body.localToWorld(V(x,y,z))
 overlay.innerHTML=phase===0?dot(bell.getWorldPosition(V()))+line(local(-.085,.473+.025*f,.265-.012*f),local(.085,.473+.025*f,.265-.012*f)):
 phase===1?line(local(0,.01,-.144),local(0,.57,-.105))+dot(near.hip):
 phase===2?(Math.abs(Math.sin(angle))>.89?[near]:sides).map(k=>dot(k.knee)+line(k.knee,k.ankle)+dot(k.ankle)).join(''):
 dot(near.hip)+line(near.hip,local(near.s*.197,.446,0))+dot(local(near.s*.197,.446,0))
}
function loop(now){
 if(!host?.isConnected){active=false;return}
 if(renderer.cpu&&now-last<40){requestAnimationFrame(loop);return}
 if((host.dataset.live==='yes'||(host.dataset.live==='study'&&!stopped))&&last)cycle=(cycle+Math.min(80,now-last)*speed/([3,12,17].includes(exercise)?1900:exercise===5?2300:exercise===18?12000:exercise>=24?[3300,4200,5800,4000,5000][exercise-24]:exercise>=19?6000:4500))%1
 last=now;if(host.dataset.live==='yes'||(host.dataset.live==='study'&&!stopped)||drag!=null||canvas.clientWidth!==host.clientWidth||canvas.clientHeight!==host.clientHeight)draw();requestAnimationFrame(loop)
}
async function mount(){
 const node=by('coach')
 if(!node||host===node)return
 const wasStudy=host?.dataset.live==='study'
 const nextId=Number(node.dataset.exercise||0),change=nextId!==exercise||node.dataset.stage!==host?.dataset.stage
 ready=false;host=node
 const result=await loadMotion(nextId)
 if(host!==node||!node.isConnected)return
 clip=result;exercise=nextId;ready=true;host.prepend(canvas)
 canvas.setAttribute('aria-label',node.dataset.label+' · 3D')
 if(change||wasStudy||node.dataset.live==='study'){cycle=0;zoom=1;angle=profile[exercise]}
 mirrorSign=node.dataset.flip==='true'?-1:1
 canvas.style.transform=by('trace').style.transform='scaleX('+mirrorSign+')'
 stageFor(exercise)
 if(host.dataset.live!=='study'){
  // Preserve walking and mobility cadence during guided sessions.
  speed=exercise<19&&exercise!==17?1.25:1
  if(wasStudy){angle=exercise>=19?profile[exercise]:.69;zoom=1;cycle=0;mode=0}}
 if(host.dataset.live==='study'){stopped=false;speed=1;cycle=0;mode=0;zoom=1;angle=profile[exercise]}
 const container=host.closest('.studio')
 function sync(){
  container.querySelectorAll('[data-mode]').forEach((b,i)=>b.setAttribute('aria-pressed',i===mode))
  container.dataset.mode=mode;by('magnify').textContent=zoom===1?'+':'−'
  if(by('slow'))by('slow').textContent=speed===1?'1×':'0.5×'
  if(by('freeze'))by('freeze').textContent=stopped?'Nastavi':'Pauza'
  draw()
 }
 if(by('scrub'))by('scrub').oninput=e=>{cycle=Number(e.target.value)/1000;stopped=true;sync()}
 container.onclick=e=>{
  const b=e.target.closest('button');if(!b)return
  if(b.dataset.mode!==undefined)mode=Number(b.dataset.mode)
  switch(b.id){
   case 'freeze':stopped=!stopped;break
   case 'slow':speed=speed===1?.5:1;break
   case 'rotate':angle+=Math.PI/2;break
   case 'resetCam':angle=profile[exercise];zoom=1;break
   case 'magnify':zoom=zoom===1?1.35:1;break
   case 'front':angle=0;break
   case 'side':angle=Math.PI/2;break
   case 'rear':angle=Math.PI;break
  }
  sync()
 }
 sync();last=0;if(!active){active=true;requestAnimationFrame(loop)}
}
window.mountCoach=mount

window.flipMobility=right=>{
 if(!ready||exercise<19)return
 mirrorSign=right?-1:1
 canvas.style.transform=by('trace').style.transform='scaleX('+mirrorSign+')'
 draw()
}
