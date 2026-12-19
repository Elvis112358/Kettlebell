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
 sides.push({s,knee:V(),hip:V(),ankle:V(.201*s,.088,0)})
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
scene.add(new T.HemisphereLight(0xffffff,0x8c8390,1.55))
for(const [x,y,z,c,i] of [[3,5,4,0xfff7ec,2.1],[-2,3,-3,0xe2efff,3.1],[-2,1,1,0xfad2ba,.5]]){
 attach(scene,new T.DirectionalLight(c,i),x,y,z)
}
const ring=mesh(scene,new T.RingGeometry(.455,.46,96),new T.MeshBasicMaterial({color:0x72777c,side:T.DoubleSide,transparent:true,opacity:.55}),0,0,.035)
ring.rotation.x=-Math.PI/2
for(let i=0;i<12;i++){
 let shade=mesh(scene,new T.CircleGeometry(.46-i*.029,48),new T.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.115,depthWrite:false}),0,.001,.035)
 shade.rotation.x=-Math.PI/2
}
function pose(f){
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
 bell.rotation.x=-body.rotation.x
 bell.position.set(0,.473+.025*f-.116*Math.cos(body.rotation.x),.260-.012*f+.116*Math.sin(body.rotation.x))
 hairGroup.visible=features.visible=mode===0
}
let mode=0,angle=.69,zoom=1,speed=1,cycle=0,last=0,stopped=false,host,drag,active=false
const canvas=renderer.domElement
canvas.setAttribute('aria-label','Goblet čučanj u 3D. Povuci za rotaciju.')
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX}
canvas.onpointermove=e=>{if(drag!=null){angle+=(e.clientX-drag)*.015;drag=e.clientX}}
canvas.onlostpointercapture=()=>{drag=null;draw()}
function tip(t){return t<.16?0:t<.49?1:t<.65?2:3}
const tips=['Drži kettlebell uz prsa, objema rukama.','Savij kukove i koljena zajedno. Leđa drži neutralno.','Koljena prate smjer prstiju. Pete ostaju na podu.','Odgurni se cijelim stopalom. Kukovi i prsa se dižu zajedno.']
function draw(){
 const w=host.clientWidth,h=host.clientHeight
 if(!w||!h)return
 if(canvas.clientWidth!==w||canvas.clientHeight!==h)renderer.setSize(w,h)
 let f=(1-Math.cos(2*Math.PI*cycle))/2
 pose(f)
 const center=V(0,.89-.235*f,0),r=Math.max(.972-.223*f,.545*h/w)/zoom
 cam.top=r;cam.bottom=-r;cam.left=-r*w/h;cam.right=-cam.left
 cam.position.set(4*Math.sin(angle),center.y+.61,4*Math.cos(angle));cam.lookAt(center);cam.updateProjectionMatrix()
 renderer.render(scene,cam)
 if(by('scrub'))by('scrub').value=Math.round(cycle*1000)
 const phase=tip(cycle),legend=by('cue'),overlay=by('trace')
 let message=mode===1?'Kvadricepsi i gluteusi · Trup i gornja leđa':mode===2?tips[phase]:['Priprema','Spuštanje','Donji položaj','Podizanje'][phase]
 if(legend.textContent!==message)legend.textContent=message
 if(mode!==2){if(overlay.firstChild)overlay.replaceChildren();return}
 const xy=v=>{let p=v.clone().project(cam);return [(1+p.x)*w/2,(1-p.y)*h/2]}
 const dot=v=>{let [x,y]=xy(v);return '<circle cx="'+x+'" cy="'+y+'" r="6"/>'}
 const line=(a,b)=>'<polyline points="'+xy(a)+' '+xy(b)+'" stroke-dasharray="4 3"/>'
 const near=sides[Math.sin(angle)>0?1:0]
 const local=(x,y,z)=>body.localToWorld(V(x,y,z))
 overlay.innerHTML=phase===0?dot(bell.getWorldPosition(V()))+line(local(-.085,.473+.025*f,.265-.012*f),local(.085,.473+.025*f,.265-.012*f)):
 phase===1?line(local(0,.01,-.144),local(0,.57,-.105))+dot(near.hip):
 phase===2?(Math.abs(Math.sin(angle))>.89?[near]:sides).map(k=>dot(k.knee)+line(k.knee,k.ankle)+dot(k.ankle)).join(''):
 dot(near.hip)+line(near.hip,local(near.s*.197,.446,0))+dot(local(near.s*.197,.446,0))
}
function loop(now){
 if(!host?.isConnected){active=false;return}
 if(renderer.cpu&&now-last<40){requestAnimationFrame(loop);return}
 if((host.dataset.live==='yes'||(host.dataset.live==='study'&&!stopped))&&last)cycle=(cycle+Math.min(80,now-last)*speed/4800)%1
 last=now;if(host.dataset.live==='yes'||(host.dataset.live==='study'&&!stopped)||drag!=null||canvas.clientWidth!==host.clientWidth||canvas.clientHeight!==host.clientHeight)draw();requestAnimationFrame(loop)
}
function mount(){
 const node=by('coach')
 if(!node||host===node)return
 const wasStudy=host?.dataset.live==='study'
 host=node;host.prepend(canvas)
 if(host.dataset.live!=='study'){speed=1;if(wasStudy){angle=.69;zoom=1;cycle=0;mode=0}}
 if(host.dataset.live==='study'){stopped=false;speed=1;cycle=0;mode=0;zoom=1;angle=.69}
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
   case 'resetCam':angle=.69;zoom=1;break
   case 'magnify':zoom=zoom===1?1.35:1;break
   case 'front':angle=0;break
   case 'side':angle=Math.PI/2;break
   case 'rear':angle=Math.PI;break
  }
  sync()
 }
 sync();last=0;if(!active){active=true;requestAnimationFrame(loop)}
}
window.mountCoach=mount;mount()
