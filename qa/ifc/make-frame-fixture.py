#!/usr/bin/env python3
"""Build a public, synthetic IFC4 mock project; not an engineering model."""
from pathlib import Path
lines=[]
counter=0
def add(expr):
    lines.append(f'#{len(lines)+1}={expr};')
    return f'#{len(lines)}'
def uid():
    global counter
    counter+=1
    return f"'{counter:022}'"
def agg(xs):
    return '('+','.join(xs)+')'
def pt(*coords):
    return add('IFCCARTESIANPOINT('+agg([f'{v:.5f}' for v in coords])+')')
origin=pt(0,0,0)
z=add('IFCDIRECTION((0.,0.,1.))')
x=add('IFCDIRECTION((1.,0.,0.))')
axes=add(f'IFCAXIS2PLACEMENT3D({origin},{z},{x})')
beam_axes=add(f'IFCAXIS2PLACEMENT3D({origin},{x},{z})')
context=add(f"IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-5,{axes},$)")
unit=add('IFCSIUNIT(*,.LENGTHUNIT.,$,.METRE.)')
units=add(f'IFCUNITASSIGNMENT(({unit}))')
project=add(f"IFCPROJECT({uid()},$,'Synthetic two-storey frame',$,$,$,$,({context}),{units})")
def placement(parent,pos):
    at=add(f'IFCAXIS2PLACEMENT3D({pt(*pos)},{z},{x})')
    return add(f'IFCLOCALPLACEMENT({parent},{at})')
bp=placement('$',(0,0,0))
building=add(f"IFCBUILDING({uid()},$,'Synthetic Frame',$,$,{bp},$,$,.ELEMENT.,$,$,$)")
add(f'IFCRELAGGREGATES({uid()},$,$,$,{project},({building}))')
s0=add(f'IFCAXIS2PLACEMENT2D({pt(0,0)},$)')
def shape(sx,sy,d,ax):
    profile=add(f'IFCRECTANGLEPROFILEDEF(.AREA.,$,{s0},{sx:.5f},{sy:.5f})')
    solid=add(f'IFCEXTRUDEDAREASOLID({profile},{ax},{z},{d:.5f})')
    rep=add(f"IFCSHAPEREPRESENTATION({context},'Body','SweptSolid',({solid}))")
    return add(f'IFCPRODUCTDEFINITIONSHAPE($,$,({rep}))')
cs=shape(.4,.6,3,axes)
bs=shape(.3,.25,4,beam_axes)
ss=shape(4.8,2.8,.2,axes)
storeys=[]
for i,elev in enumerate([0.,3.3],start=1):
    sp=placement(bp,(0,0,elev))
    storey=add(f"IFCBUILDINGSTOREY({uid()},$,'Level {i:02}',$,$,{sp},$,$,.ELEMENT.,{elev:.5f})")
    storeys.append(storey)
    members=[]
    for j,cx in enumerate([0.,4.],start=1):
        p=placement(sp,(cx,0,0))
        members.append(add(f"IFCCOLUMN({uid()},$,'C{i}{j}',$,$,{p},{cs},'C{i}{j}',.COLUMN.)"))
    p=placement(sp,(0,0,3.15))
    members.append(add(f"IFCBEAM({uid()},$,'B{i}',$,$,{p},{bs},'B{i}',.BEAM.)"))
    p=placement(sp,(2,0,3.3))
    members.append(add(f"IFCSLAB({uid()},$,'S{i}',$,$,{p},{ss},'S{i}',.FLOOR.)"))
    add(f'IFCRELCONTAINEDINSPATIALSTRUCTURE({uid()},$,$,$,{agg(members)},{storey})')
add(f'IFCRELAGGREGATES({uid()},$,$,$,{building},{agg(storeys)})')
out=Path(__file__).with_name('FrameSample.ifc')
out.write_text("""ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('ViewDefinition [ReferenceView]'),'2;1');
FILE_NAME('FrameSample.ifc','2026-12-11T00:00:00',('Banan AI Test'),('Synthetic'),'fixture','fixture','');
FILE_SCHEMA(('IFC4'));
ENDSEC;
DATA;
"""+'\n'.join(lines)+'\nENDSEC;\nEND-ISO-10303-21;\n')
print(f'{out.name}: {len(lines)} IFC records')
