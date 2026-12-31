"""Blender Cycles source for the checkout film. Run in background with -- OUT KIND COUNT SIZE SAMPLES."""
import bpy as b
from math import sin,cos,pi,radians
from mathutils import Vector
from pathlib import Path
import sys
out,kind,count,size,samples=sys.argv[sys.argv.index('--')+1:]
count,size,samples=map(int,(count,size,samples))
b.ops.wm.read_factory_settings(use_empty=True)
scene=b.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=samples
scene.cycles.max_bounces=4
scene.cycles.use_animated_seed=False
scene.cycles.use_denoising=False
scene.cycles.use_adaptive_sampling=False
scene.render.use_persistent_data=True
scene.render.resolution_x=scene.render.resolution_y=size
scene.render.resolution_percentage=100
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.render.image_settings.compression=10
scene.render.fps=30
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
world=b.data.worlds.new('Midnight studio')
scene.world=world
world.color=(.072,.088,.14)
b.ops.object.empty_add()
root=b.context.object
root.name='Subject'
def mat(name,color,metal=.0,rough=.3,glow=0):
    m=b.data.materials.new(name);m.use_nodes=True
    p=m.node_tree.nodes['Principled BSDF'].inputs
    p['Base Color'].default_value=(*color,1)
    p['Metallic'].default_value=metal
    p['Roughness'].default_value=rough
    if glow:
        p['Emission Color'].default_value=(*color,1)
        p['Emission Strength'].default_value=glow
    return m
black=mat('Carbon',(.011,.016,.027),.33,.27)
obs=mat('Polished bezel',(.035,.058,.082),.88,.18)
silver=mat('Palladium',(.58,.68,.82),.96,.21)
white=mat('Porcelain',(.86,.94,.99),.18,.28,.18)
gold=mat('Champagne',(.98,.56,.14),.91,.22)
teal=mat('Anodized jade',(.009,.25,.197),.61,.26)
deep=mat('Petrol',(.007,.078,.089),.48,.26)
mint=mat('Phosphor',(.045,1,.67),.1,.21,1.7)
saffron=mat('Tangerine',(1,.138,.014),.2,.19,.78)
def finish(m,bevel=0):
    obj=b.context.object;obj.parent=root;obj.data.materials.append(m)
    if bevel:
        mod=obj.modifiers.new('Edge','BEVEL');mod.width=bevel;mod.segments=4
        obj.modifiers.new('Weighted','WEIGHTED_NORMAL')
    return obj
def box(at,dims,m,r=.02):
    b.ops.mesh.primitive_cube_add(size=1,location=at)
    o=b.context.object;o.dimensions=dims
    b.ops.object.transform_apply(location=False,rotation=False,scale=True)
    return finish(m,r)
def disc(at,r,h,m,edge=.01):
    b.ops.mesh.primitive_cylinder_add(vertices=96,radius=r,depth=h,location=at)
    return finish(m,edge)
def tube(points,m,width=.012):
    data=b.data.curves.new('Trace','CURVE');data.dimensions='3D'
    data.bevel_depth=width;data.bevel_resolution=2
    line=data.splines.new('POLY');line.points.add(len(points)-1)
    for p,v in zip(line.points,points):p.co=(*v,1)
    o=b.data.objects.new('Trace',data);scene.collection.objects.link(o);o.parent=root;data.materials.append(m)
    return o
def arc(x,y,z,r,m,width=.015,start=0,end=2*pi):
    tube([(x+r*cos(start+(end-start)*i/100),y+r*sin(start+(end-start)*i/100),z) for i in range(101)],m,width)
def label(s,x,y,z,h,m,align='CENTER',bold=False):
    b.ops.object.text_add(location=(x,y,z))
    o=finish(m);d=o.data;d.body=s;d.align_x=align;d.align_y='CENTER'
    d.font=b.data.fonts.load('/usr/share/fonts/truetype/dejavu/DejaVuSans'+('-Bold' if bold else 'Mono')+'.ttf',check_existing=True)
    d.size=h;d.extrude=.004;d.bevel_depth=.0018
def card():
    # Rounded laminated card with edge foil and fine guilloche engraving.
    for z,m in [(-.046,black),(-.01,silver),(.023,teal)]:
        ob=box((0,0,z),(4.6,2.87,.45),m,.18)
        ob.scale.z=.09
    for j in range(29):
        f=j/28
        tube([(x,-.9+.19*sin(2.8*x+f*2.6)+f*(1.04+.74*cos(x*1.4))+.39*x,.05)
              for x in [i*.019 for i in range(116)]],gold if j%7==0 else deep,.006)
    label('OLVEN',-1.96,.95,.054,.405,white,'LEFT',True)
    label('DEBIT',1.94,1.01,.055,.177,white,'RIGHT')
    box((-1.51,.08,.063),(.72,.54,.047),gold,.022)
    for y in [-.013,.17]:tube([(-1.87,y,.089),(-1.15,y,.089)],deep,.01)
    for sign in (-1,1):
        tube([(-1.51+sign*.21,.34,.09),(-1.51+sign*.12,.23,.09),(-1.51+sign*.12,-.07,.09),(-1.51+sign*.21,-.18,.09)],deep,.011)
    for i in range(4):arc(-1.07,.07,.061,.09+.063*i,white,.013,-.82,.82)
    label('••••  8042',-1.94,-.87,.063,.34,white,'LEFT')
    disc((1.4,-.92,.07),.26,.017,gold)
    arc(1.72,-.92,.084,.252,white,.023)
def server():
    for i in range(3):
        y=(i-1)*1.04
        box((0,y,0),(3.46,.88,2.36),obs,.15)
        box((0,y,1.15),(3.29,.71,.14),black,.065)
        box((0,y+.36,1.16),(3.02,.027,.05),silver)
        for j in range(17):
            box((-1.36+j*.09,y,1.222),(.044,.4,.032),obs,.014)
        label('0'+str(i+1),.43,y,1.23,.32,white)
        for j in range(3):
            disc((.88+j*.212,y,1.24),.063,.06,mint if j!=i else saffron)
        box((0,y-.46,0),(2.99,.07,2.11),mint)
    for j in range(4):
        box((0,1.49,-.72+.12*j),(2.6,.04,.042),black)
def chip():
    for i in range(4):
        for j in range(13):
            x=(j-6)*.248
            o=box(((x,1.78),(-1.78,x),(x,-1.78),(1.78,x))[i]+(0,),(.137,.54,.14),gold,.04)
            o.rotation_euler.z=i*pi/2
    box((0,0,0),(3.43,3.43,.44),black,.15)
    box((0,0,.22),(3.18,3.18,.09),gold,.042)
    box((0,0,.28),(3.08,3.08,.12),deep,.05)
    box((0,0,.34),(2.85,2.85,.08),obs,.038)
    disc((-1.21,1.22,.39),.063,.024,mint)
    label('CHECKOUT',0,.75,.39,.35,white)
    label('7F2',0,0,.39,1.44,mint,bold=True)
    for j in range(38):
        box(((j-18.5)*.055,-.85,.39),(.014+.011*(j*j%3),.32,.02),gold,.004)
def latte():
    ceramic=mat('Ivory',(.91,.75,.56),.04,.19)
    crema=mat('Toffee',(.52,.19,.041),0,.37)
    coffee=mat('Espresso',(.19,.042,.014),0,.3)
    milk=mat('Foam',(1,.83,.55),0,.55)
    disc((0,0,-.96),2.17,.21,ceramic,.09)
    arc(0,0,-.865,2.06,gold,.025)
    arc(0,0,-.855,1.25,ceramic,.04)
    b.ops.mesh.primitive_cone_add(vertices=144,radius1=.8,radius2=1.41,depth=1.8)
    finish(ceramic,.15)
    arc(1.39,0,.37,.49,ceramic,.126,-1.98,1.98)
    arc(0,0,.879,1.326,ceramic,.089)
    disc((0,0,.902),1.26,.07,coffee)
    disc((0,0,.936),1.208,.01,crema)
    for i in range(17):
        arc(0,0,.944,1.035+i*.01,coffee if i%4 else milk,.004,i*2.4,2.4*i+1.34)
    for i in range(7):
        for sign in [-1,1]:
            b.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=12,location=(sign*(.36-.033*i),-.35+i*.165,.95))
            o=finish(milk);o.scale=(.49-.05*i,.087,.014)
            o.rotation_euler.z=sign*(.78-.06*i)
    tube([(0,-.91,.951),(0,.66,.951)],milk,.035)
def light(at,color,energy,w,h):
    b.ops.object.light_add(type='AREA',location=at)
    a=b.context.object;a.rotation_euler=(-Vector(at)).to_track_quat('-Z','Y').to_euler()
    a.data.shape='RECTANGLE';a.data.size=w;a.data.size_y=h;a.data.energy=energy;a.data.color=color
if kind=="latte":
    light((-3,3,5),(1,.86,.69),440,4,4)
    light((4,-2,3),(1,.85,.74),150,2,4)
else:
    light((-4,3,5),(.7,.95,1),550,5,3)
    light((4,-2,2),(.28,.83,1),380,1.2,6)
    light((1,4,-2),(1,.49,.16),630,5,1)
    light((-2,-4,0),(.14,1,.76),400,4,.6)
b.ops.object.camera_add(location=(0,0,10))
scene.camera=b.context.object;scene.camera.data.lens=57
globals()[kind]()
for i,rot in [(1,(15,-29,-15)),(count,(1,24,10))]:
    if kind=="latte": rot=(-31,-8,-24) if i==1 else (-6,6,18)
    if kind=="server": rot=(-24,-26 if i==1 else 24,4 if i==1 else -4)
    root.rotation_euler=[radians(x) for x in rot];root.keyframe_insert('rotation_euler',frame=i)
scene.frame_start=1;scene.frame_end=count
scene.render.filepath=str(Path(out)/f'{kind}_')
b.ops.file.pack_all()
b.ops.wm.save_as_mainfile(filepath=str(Path(out)/f'{kind}.blend'))
b.ops.render.render(animation=True)
