import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {IfcAPI,IFCCOLUMN,IFCBUILDINGSTOREY} from 'web-ifc';
const api=new IfcAPI(); await api.Init();
const model=api.OpenModel(new Uint8Array(await readFile(new URL('./ColumnSample.ifc',import.meta.url))));
try {
 assert.equal(api.GetModelSchema(model),'IFC4');
 const columns=api.GetLineIDsWithType(model,IFCCOLUMN), storeys=api.GetLineIDsWithType(model,IFCBUILDINGSTOREY);
 assert.equal(columns.size(),1); assert.equal(storeys.size(),1);
 const id=columns.get(0);
 assert.equal(id,25);
 const elem=api.GetLine(model,id);
 assert.equal(elem.Name.value,'C-01');assert.equal(elem.Tag.value,'TAG-C01');
 assert.equal(api.GetLine(model,storeys.get(0)).Name.value,'Level 01');
 const props=await api.properties.getPropertySets(model,id,true);
 const fire=props.find(p=>p.Name.value==='Pset_ColumnCommon')?.HasProperties.find(p=>p.Name.value==='FireRating')?.NominalValue.value;
 assert.equal(fire,'R60');
 let meshes=0,tris=0,worldMin=[Infinity,Infinity,Infinity],worldMax=[-Infinity,-Infinity,-Infinity];
 api.StreamAllMeshes(model,flat=>{
  if(flat.expressID!==id)return;
  for(let i=0;i<flat.geometries.size();i++){
   const pg=flat.geometries.get(i), geom=api.GetGeometry(model,pg.geometryExpressID), m=pg.flatTransformation;
   try {
    const v=api.GetVertexArray(geom.GetVertexData(),geom.GetVertexDataSize()), idx=api.GetIndexArray(geom.GetIndexData(),geom.GetIndexDataSize());
    assert.equal(idx.length%3,0);tris+=idx.length/3;meshes++;
    for(let k=0;k<v.length;k+=6)for(let a=0;a<3;a++){
      const n=m[a]*v[k]+m[a+4]*v[k+1]+m[a+8]*v[k+2]+m[a+12];
      worldMin[a]=Math.min(worldMin[a],n);worldMax[a]=Math.max(worldMax[a],n);
    }
   } finally {geom.delete();}
  }
 });
 assert.equal(meshes,1);assert.equal(tris,12);
 const dims=worldMin.map((x,i)=>worldMax[i]-x).sort((a,b)=>a-b);
 assert.ok(dims.every((x,i)=>Math.abs(x-[.4,.6,3][i])<.00001));
 console.log(JSON.stringify({version:'0.0.81',schema:api.GetModelSchema(model),columns:columns.size(),storeys:storeys.size(),elem:{id,name:elem.Name.value,tag:elem.Tag.value,fireRating:fire},meshes,triangles:tris,dimsMetres:dims.map(x=>+x.toFixed(5)),worldAABBMetres:[worldMin,worldMax].map(p=>p.map(x=>+x.toFixed(5)))},null,2));
}finally{api.CloseModel(model);}
