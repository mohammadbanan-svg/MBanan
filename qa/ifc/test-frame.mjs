import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const importPath='web-ifc';
const {IfcAPI,IFCCOLUMN,IFCBEAM,IFCSLAB,IFCBUILDINGSTOREY,IFCRELCONTAINEDINSPATIALSTRUCTURE}=await import(importPath);
const api=new IfcAPI();await api.Init();
const model=api.OpenModel(new Uint8Array(await readFile(new URL('./FrameSample.ifc',import.meta.url))));
try{
 const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-5,`${actual} ≠ ${expected}`);
 const get=code=>{const ids=api.GetLineIDsWithType(model,code);return Array.from({length:ids.size()},(_,i)=>api.GetLine(model,ids.get(i)));};
 assert.equal(api.GetModelSchema(model),'IFC4');
 const stats={columns:get(IFCCOLUMN).length,beams:get(IFCBEAM).length,slabs:get(IFCSLAB).length,storeys:get(IFCBUILDINGSTOREY).length};
 assert.deepEqual(stats,{columns:4,beams:2,slabs:2,storeys:2});
 const expected={'Level 01':{elt:['B1','C11','C12','S1'],elev:0},'Level 02':{elt:['B2','C21','C22','S2'],elev:3.3}};
 const levels={};
 for(const rel of get(IFCRELCONTAINEDINSPATIALSTRUCTURE)){
  const storey=api.GetLine(model,rel.RelatingStructure.value), name=storey.Name.value;
  const elt=rel.RelatedElements.map(link=>api.GetLine(model,link.value).Name.value).sort();
  assert.deepEqual(elt,expected[name].elt);
  levels[name]={elt,elev:storey.Elevation.value};
  close(levels[name].elev,expected[name].elev);
 }
 const objects={}, types={C:[.4,3,.6],B:[4,.3,.25],S:[4.8,.2,2.8]};
 api.StreamAllMeshes(model,flat=>{
   const name=api.GetLine(model,flat.expressID).Name.value;
   assert.equal(flat.geometries.size(),1);
   const p=flat.geometries.get(0),geom=api.GetGeometry(model,p.geometryExpressID),m=p.flatTransformation;
   try{
    const v=api.GetVertexArray(geom.GetVertexData(),geom.GetVertexDataSize()), idx=api.GetIndexArray(geom.GetIndexData(),geom.GetIndexDataSize()), tris=idx.length/3,lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    assert.equal(tris,12);
    for(let i=0;i<v.length;i+=6)for(let k=0;k<3;k++){
     const x=m[k]*v[i]+m[k+4]*v[i+1]+m[k+8]*v[i+2]+m[k+12];
     lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);
    }
    const dims=hi.map((x,i)=>x-lo[i]);dims.forEach((v,i)=>close(v,types[name[0]][i]));
    const floor=name[1]==='1'?0:3.3;
    close(lo[1],floor+({C:0,B:3,S:3.3}[name[0]]));
    close(lo[0],name[0]==='C'?(name[2]==='1'?-.2:3.8):name[0]==='B'?0:-.4);
    objects[name]={tris,dims:dims.map(x=>+x.toFixed(5)),AABB:[lo,hi].map(p=>p.map(x=>+x.toFixed(5)))};
   }finally{geom.delete();}
 });
 assert.equal(Object.keys(objects).length,8);
 console.log(JSON.stringify({version:'0.0.81',schema:'IFC4',stats,levels,meshCount:8,triangles:96,objects},null,2));
}finally{api.CloseModel(model);}
