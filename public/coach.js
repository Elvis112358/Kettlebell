import * as T from '/three.js'
const V=(...v)=>new T.Vector3(...v), Y=V(0,1,0), by=id=>document.getElementById(id)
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
   const v=view.elements,b=normal.elements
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
     img.data[4*t]=shade*rgb.r;img.data[4*t+1]=shade*rgb.g;img.data[4*t+2]=shade*rgb.b;img.data[4*t+3]=255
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
const skin=paint(0xc98b68),dark=paint(0x20262e),mid=paint(0x58636b),sole=paint(0xeeeeea),iron=paint(0xed521d,.38),black=paint(0x202328,.38),primary=paint(0xff6424),secondary=paint(0xffbf58)
function attach(parent,obj,x=0,y=0,z=0){parent.add(obj);obj.position.set(x,y,z);return obj}
const group=(parent,...xyz)=>attach(parent,new T.Group(),...xyz)
function mesh(parent,geo,mat,...xyz){return attach(parent,new T.Mesh(geo,mat),...xyz)}
const sphere=new T.SphereGeometry(1,24,16)
function oval(parent,mat,x,y,z,w,h,d){
 const o=mesh(parent,sphere,mat,x,y,z);o.scale.set(w,h,d);return o
}
// Cross-sections run along local Y. Each section defines height, width, depth and anterior offset.
function form(parent,mat,rings){
 let p=[],ix=[],n=32
 rings.forEach(([y,w,d,z=0],i)=>{
  for(let j=0;j<n;j++){
   const a=j*2*Math.PI/n,k=i*n+j,b=i*n+(j+1)%n
   p.push(w*Math.sin(a),y,z+d*Math.cos(a))
   if(i)ix.push(k-n,b-n,k,k,b-n,b)
  }
 })
 let geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setIndex(ix);geom.computeVertexNormals()
 return mesh(parent,geom,mat)
}
function orient(o,a,b){
 const v=b.clone().sub(a);o.position.copy(a);o.quaternion.setFromUnitVectors(Y,v.clone().normalize());o.scale.y=v.length()
}
const hot=[],warm=[]
function mark(obj,list=hot){list.push([obj,obj.material]);return obj}
const jersey=paint(0x425663),hair=paint(0x2f231e),beard=paint(0x54382d),lips=paint(0x834538),seam=paint(0xe38554)
const body=group(scene)
form(body,jersey,[[-.08,.035,.04],[0,.16,.105],[.09,.145,.1],[.15,.132,.094],[.24,.153,.107],[.34,.19,.125],[.43,.20,.12],[.49,.174,.091],[.54,.083,.069],[.55,.045,.04]])
mark(form(body,jersey,[[.104,.143,.1],[.16,.136,.098],[.225,.153,.109],[.28,.172,.115]]),warm)
form(body,skin,[[.485,.075,.065],[.56,.058,.065],[.65,.06,.055]])
form(body,dark,[[-.074,.045,.06],[0,.165,.11],[.096,.149,.107],[.113,.147,.105]])
form(body,black,[[.081,.152,.109],[.105,.151,.107]])
form(body,mid,[[.505,.104,.078],[.534,.085,.076],[.541,.073,.069]])
const head=group(body,0,.57,.018)
form(head,skin,[[0,.026,.04,.044],[.02,.054,.067,.036],[.075,.084,.096,.014],[.147,.09,.106],[.196,.076,.089],[.221,.05,.064],[.234,.001,.001]])
// Layered hairline, jaw and facial landmarks move with the head.
oval(head,hair,0,.155,-.037,.094,.089,.096)
oval(head,hair,0,.205,.012,.093,.052,.102).rotation.x=-.12
oval(head,hair,-.024,.218,.053,.073,.041,.069).rotation.z=.2
oval(head,hair,.041,.201,.041,.055,.034,.069)
form(head,beard,[[-.003,.019,.024,.058],[.008,.045,.057,.039],[.025,.064,.071,.032],[.052,.074,.079,.009]])
oval(head,skin,0,.087,.105,.012,.028,.016)
oval(head,skin,0,.073,.113,.015,.01,.012)
oval(head,lips,0,.046,.106,.024,.003,.004)
for(const s of [-1,1]){
 oval(head,hair,s*.081,.142,.018,.012,.046,.048)
 oval(head,beard,s*.074,.064,.036,.008,.043,.015).rotation.x=-.46
 oval(head,sole,s*.036,.103,.102,.015,.006,.006)
 oval(head,hair,s*.036,.103,.108,.006,.006,.003)
 oval(head,hair,s*.037,.118,.103,.022,.005,.006).rotation.z=.09*s
}
const bell=group(body,0,.347,.227)
oval(bell,iron,0,0,0,.102,.096,.1)
oval(bell,black,0,0,.094,.04,.04,.008)
const bar=new T.CatmullRomCurve3([[-.064,.052,0],[-.085,.147,0],[-.064,.17,0],[.064,.17,0],[.085,.147,0],[.064,.052,0]].map(p=>V(...p)))
mesh(bell,new T.TubeGeometry(bar,48,.016,12,false),black)
const sides=[]
for(const s of [-1,1]){
 oval(head,skin,s*.085,.09,-.005,.016,.028,.016)
 oval(body,jersey,s*.095,.39,.064,.088,.08,.045)
 mark(oval(body,jersey,s*.078,.33,-.091,.074,.13,.033),warm)
 mark(oval(body,dark,s*.068,.014,-.048,.103,.114,.086))
 const shoulder=V(s*.197,.446,0),hand=V(.085*s,.462,.227)
 const axis=hand.clone().sub(shoulder).normalize(),down=V(0,-1,0)
 const elbow=shoulder.clone().lerp(hand,.60).addScaledVector(down.addScaledVector(axis,-down.dot(axis)).normalize(),.242)
 const upper=group(body),fore=group(body);orient(upper,shoulder,elbow);orient(fore,elbow,hand)
 oval(body,jersey,...shoulder.toArray(),.075,.079,.078)
 form(upper,jersey,[[0,.074,.077],[.2,.076,.079],[.46,.067,.071]])
 form(upper,mid,[[.42,.069,.072],[.47,.068,.072]])
 form(upper,jersey,[[.47,.068,.072],[.472,.044,.042]])
 if(s<0)form(fore,black,[[.74,.037,.039],[.84,.035,.037]])
 form(upper,skin,[[0,.06,.062],[.23,.063,.066],[.54,.052,.06],[.9,.042,.041],[1,.039,.04]])
 oval(body,skin,...elbow.toArray(),.042,.043,.042)
 form(fore,skin,[[0,.04,.039],[.27,.048,.046],[.68,.032,.035],[1,.026,.026]])
 oval(body,skin,...hand.toArray(),.042,.05,.041)
 for(let i=0;i<4;i++)oval(body,skin,s*.077,.429+i*.019,.258,.032,.01,.012)
 const foot=group(scene,s*.197,0,0);foot.rotation.y=s*.26
 oval(foot,sole,0,.022,.056,.061,.021,.146)
 oval(foot,dark,0,.048,.059,.057,.038,.14)
 oval(foot,mid,0,.068,.01,.053,.054,.088)
 for(let j=0;j<4;j++)oval(foot,sole,0,.112-j*.009,.045+j*.018,.036,.004,.006)
 oval(foot,seam,s*.053,.057,.042,.006,.012,.065).rotation.x=.15
 const thigh=group(scene),shin=group(scene)
 // Local +Y points from knee to hip, local +Z towards the front of the thigh.
 form(thigh,skin,[[0,.06,.061],[.16,.072,.073],[.48,.086,.093],[.78,.101,.105],[1,.091,.096]])
 form(thigh,dark,[[.26,.075,.085],[.28,.089,.098],[.48,.093,.1],[.80,.107,.114],[1,.096,.099]])
 form(thigh,mid,[[.28,.09,.099],[.31,.091,.1]])
 oval(thigh,seam,s*.098,.62,.011,.007,.273,.008)
 const quad=mark(oval(thigh,dark,0,.51,.054,.078,.46,.056));quad.userData.overlay=true
 mark(oval(thigh,dark,s*.056,.56,.019,.042,.417,.077)).userData.overlay=true
 oval(thigh,skin,0,0,.005,.059,.067,.057).scale.y=.15
 form(shin,skin,[[0,.037,.039],[.16,.037,.042],[.4,.048,.052,-.01],[.65,.061,.068,-.017],[.8,.059,.063,-.012],[1,.053,.051]])
 oval(shin,skin,0,1,0,.056,.13,.057)
 form(shin,sole,[[0,.041,.041],[.17,.041,.045],[.23,.043,.047]])
 sides.push({s,thigh,shin,ankle:V(s*.197,.087,0),knee:V(),hip:V()})
}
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
 const bend=.045+.55*f
 for(const {s,ankle,knee,hip,thigh,shin} of sides){
  knee.set(s*(.191+.067*f),ankle.y+Math.sqrt((.437*Math.cos(bend))**2-(.067*f-.006)**2),.437*Math.sin(bend))
  const dx=knee.x-s*.104,th=Math.asin((.087)/.454)+1.29*f
  const len=Math.sqrt(.454**2-dx**2)
  hip.set(s*.104,knee.y+len*Math.cos(th),knee.z-len*Math.sin(th))
  orient(shin,ankle,knee);orient(thigh,knee,hip)
  body.position.set(0,hip.y,hip.z)
 }
 body.rotation.x=.068+f*.39;head.rotation.x=-body.rotation.x*.77;bell.rotation.x=-body.rotation.x
 // Keep the bell vertical and its handle centred between the hands.
 bell.position.set(0,.462-.115*Math.cos(body.rotation.x),.227+.115*Math.sin(body.rotation.x))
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
 const center=V(0,.91-.175*f,0),r=Math.max(.993-.155*f,.545*h/w)/zoom
 cam.top=r;cam.bottom=-r;cam.left=-r*w/h;cam.right=-cam.left
 cam.position.set(4*Math.sin(angle),center.y+.61,4*Math.cos(angle));cam.lookAt(center);cam.updateProjectionMatrix()
 for(const [list,col] of [[hot,primary],[warm,secondary]]){
  col.emissive.setHex(list===hot?0xff4500:0xffa520);col.emissiveIntensity=.07+.22*f
  for(const [o,normal] of list){o.material=mode===1?col:normal;if(o.userData.overlay)o.visible=mode===1}
 }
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
 overlay.innerHTML=phase===0?dot(bell.getWorldPosition(V()))+line(local(-.085,.462,.227),local(.085,.462,.227)):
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
