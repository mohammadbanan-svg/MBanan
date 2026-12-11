import {IfcAPI,IFCCOLUMN,IFCBEAM,IFCSLAB,IFCBUILDINGSTOREY} from './node_modules/web-ifc/web-ifc-api.js';
import * as T from './node_modules/three/build/three.module.js';
const canvas=document.querySelector('#view'), status=document.querySelector('#status'), file=document.querySelector('#file');
const api=new IfcAPI(); api.SetWasmPath(new URL('./node_modules/web-ifc/',import.meta.url).href,true);
const scene=new T.Scene(); scene.background=new T.Color('#15243a');
const camera=new T.PerspectiveCamera(42,1,.01,10000), content=new T.Group();scene.add(content);
const g=new T.GridHelper(6,12,0x59748e,0x30475f);scene.add(g);
const sun=new T.DirectionalLight('#ffffff',2.4);sun.position.set(1,3,2);scene.add(sun,new T.HemisphereLight('#cfebff','#576678',2.5));
const target=new T.Vector3();
const types={columns:IFCCOLUMN,beams:IFCBEAM,slabs:IFCSLAB};
const palette={columns:[59,234,189],beams:[255,184,99],slabs:[126,175,252],other:[185,204,217]};
const filters=[...document.querySelectorAll('[data-member]')];
const count=document.querySelector('#visible-count');
const nf=new Intl.NumberFormat('fa-IR');
let radius=7,defaultRadius=7,yaw=.76,pitch=.36,drag=null,renderer,model=null,selection=0;
function updateFilters(){
  const allowed=new Set(filters.filter(x=>x.checked).map(x=>x.dataset.member));
  const visible=new Set();
  for(const mesh of content.children){
    mesh.visible=mesh.userData.kind==='other'||allowed.has(mesh.userData.kind);
    if(mesh.visible)visible.add(mesh.userData.id);
  }
  window.visibleMembers=visible.size;
  count.textContent='اعضای قابل‌مشاهده: '+nf.format(visible.size);
  draw();
}
function zoom(f){radius=Math.max(1,Math.min(1e6,radius*f));draw();}

function cpuFallback() {
  const ctx=canvas.getContext('2d'); if(!ctx)throw Error('No Canvas rendering context');
  let pw,ph;
  const a=new T.Vector3(), b=new T.Vector3(), c=new T.Vector3(), n=new T.Vector3(), light=new T.Vector3(.5,1,.65).normalize();
  return { mode:'Canvas 2D (software projection)',
    setSize(w,h){if(w!==pw||h!==ph){canvas.width=pw=w;canvas.height=ph=h;}},
    render(_,camera){
      camera.updateMatrixWorld();content.updateMatrixWorld(true);
      ctx.fillStyle='#15243a';ctx.fillRect(0,0,pw,ph);
      const screen=p=>[(p.x+1)*pw*.5,(1-p.y)*ph*.5];
      const faces=[];
      for(const obj of content.children){
        if(!obj.visible)continue;
        const arr=obj.geometry.attributes.position,ix=obj.geometry.index.array;
        for(let i=0;i<ix.length;i+=3){
          a.fromBufferAttribute(arr,ix[i]).applyMatrix4(obj.matrixWorld);
          b.fromBufferAttribute(arr,ix[i+1]).applyMatrix4(obj.matrixWorld);
          c.fromBufferAttribute(arr,ix[i+2]).applyMatrix4(obj.matrixWorld);
          n.subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).normalize();
          const lit=.30+.70*Math.abs(n.dot(light));
          a.project(camera);b.project(camera);c.project(camera);
          if(Math.min(a.z,b.z,c.z)>1||Math.max(a.z,b.z,c.z)<-1)continue;
          faces.push({xyz:[screen(a),screen(b),screen(c)],depth:(a.z+b.z+c.z)/3,lit,col:obj.userData.color});
        }
      }
      faces.sort((a,b)=>b.depth-a.depth);
      for(const t of faces){
        const [[x,y],[u,v],[p,q]]=t.xyz;
        ctx.fillStyle='rgb('+t.col.map(x=>Math.round(x*t.lit)).join(',')+')';
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.lineTo(p,q);ctx.closePath();ctx.fill();
      }
    }};
}
const draw=()=>{if(!renderer)return;const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();camera.position.set(radius*Math.cos(pitch)*Math.sin(yaw),radius*Math.sin(pitch),radius*Math.cos(pitch)*Math.cos(yaw)).add(target);camera.lookAt(target);renderer.render(scene,camera);};
const clear=()=>{for(const child of [...content.children]){content.remove(child);child.geometry.dispose();child.material.dispose();} if(model!==null){api.CloseModel(model);model=null;}};
function load(bytes){
 clear();let meshes=0,tris=0;
 try{model=api.OpenModel(bytes,{COORDINATE_TO_ORIGIN:true});
 if(model<0||!api.IsModelOpen(model))throw Error();
 const kindById=new Map(), totals={};
 for(const [kind,type] of Object.entries(types)){
   const ids=api.GetLineIDsWithType(model,type,true);
   totals[kind]=ids.size();
   for(let i=0;i<ids.size();i++)kindById.set(ids.get(i),kind);
 }
 api.StreamAllMeshes(model,flat=>{
   const kind=kindById.get(flat.expressID)||'other',color=palette[kind];
   for(let i=0;i<flat.geometries.size();i++){
    const p=flat.geometries.get(i), geom=api.GetGeometry(model,p.geometryExpressID);
    try{
     const v=api.GetVertexArray(geom.GetVertexData(),geom.GetVertexDataSize()), ix=api.GetIndexArray(geom.GetIndexData(),geom.GetIndexDataSize());
     if(!ix.length)continue;
     meshes++;tris+=ix.length/3;
     if(meshes>10000||tris>(renderer.mode==='WebGL 2'?1500000:25000))throw Error('LIMIT');
     const xyz=new Float32Array(v.length/2),n=new Float32Array(xyz.length);
     for(let j=0,k=0;j<v.length;j+=6,k+=3){xyz.set(v.subarray(j,j+3),k);n.set(v.subarray(j+3,j+6),k);}
     const b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(xyz,3));b.setAttribute('normal',new T.BufferAttribute(n,3));b.setIndex(new T.BufferAttribute(new Uint32Array(ix),1));
     const mesh=new T.Mesh(b,new T.MeshStandardMaterial({color:'rgb('+color.join(',')+')',metalness:.12,roughness:.46,side:T.DoubleSide}));
     mesh.userData={id:flat.expressID,kind,color};mesh.applyMatrix4(new T.Matrix4().fromArray(p.flatTransformation));content.add(mesh);
    }finally{geom.delete();}
   }
 });
 if(!meshes)throw Error();
 const box=new T.Box3().setFromObject(content),size=box.getSize(new T.Vector3()); box.getCenter(target);
 radius=defaultRadius=Math.max(1,size.length()*1.8);yaw=.76;pitch=.36;g.scale.setScalar(Math.max(1,size.length()/3));
 g.position.set(target.x,box.min.y-.006,target.z);
 camera.near=Math.max(.001,radius/3000);camera.far=radius*300;
 const data={schema:api.GetModelSchema(model),...totals,storeys:api.GetLineIDsWithType(model,IFCBUILDINGSTOREY).size(),meshes,tris,mode:renderer.mode};
 status.textContent=data.schema+' · '+nf.format(data.storeys)+' طبقه';
 for(const field of filters){field.checked=true;document.querySelector('[data-total='+field.dataset.member+']').textContent=nf.format(totals[field.dataset.member]);}
 window.demoData=data;updateFilters();
 }catch(e){if(model<0)model=null;clear();window.demoData=null;for(const x of document.querySelectorAll('[data-total]'))x.textContent='۰';status.textContent=e.message==='LIMIT'?'مدل برای این نمایشگر آزمایشی بزرگ است.':'هندسهٔ قابل نمایش پیدا نشد یا فایل IFC معتبر نیست.';updateFilters();}
}
canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(!drag)return;yaw+=(e.clientX-drag[0])*.009;pitch=Math.max(-1.3,Math.min(1.3,pitch+(e.clientY-drag[1])*.007));drag=[e.clientX,e.clientY];draw();});
for(const k of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(k,()=>drag=null);
canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(e.deltaY*.001));},{passive:false});
for(const el of filters)el.addEventListener('change',updateFilters);
document.querySelector('#zoom-in').onclick=()=>zoom(.82);
document.querySelector('#zoom-out').onclick=()=>zoom(1/.82);
document.querySelector('#reset-view').onclick=()=>{yaw=.76;pitch=.36;radius=defaultRadius;draw();};
new ResizeObserver(draw).observe(canvas);
file.addEventListener('change',async()=>{
 const f=file.files[0];if(!f)return;
 const token=++selection;
 if(f.size>20*1024*1024){status.textContent='سقف آزمایشی ۲۰ مگابایت است.';return;}
 try{const bytes=new Uint8Array(await f.arrayBuffer());if(token===selection)load(bytes);}
 catch{if(token===selection)status.textContent='خواندن فایل ممکن نبود.';}
});
try{
 try{renderer=new T.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true});renderer.mode='WebGL 2';renderer.setPixelRatio(Math.min(2,devicePixelRatio));}catch{renderer=cpuFallback();}
 await api.Init();file.disabled=false;
 const res=await fetch('./FrameSample.ifc');if(!res.ok)throw Error();
 const bytes=new Uint8Array(await res.arrayBuffer());if(selection===0)load(bytes);
}catch(e){status.textContent='راه‌اندازی نمایشگر WebGL یا موتور IFC ممکن نشد.';window.demoError=String(e);}
