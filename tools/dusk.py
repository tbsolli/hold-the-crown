"""Render original campaign terrain and miniature sheets with Blender 4.3.
Run from the repo root: blender -b -t 2 -P tools/dusk.py -- 0 (or 1, 2, units).
The orthographic ground projection uses the same coordinates as the simulation.
"""
import bpy, math, random, sys, json, os, re
from math import sin,cos,pi,radians
from mathutils import Vector
from random import uniform as U, choice as pick
random.seed(24)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=12
sc.cycles.max_bounces=2
sc.cycles.use_denoising=False
sc.render.film_transparent=True
sc.render.resolution_percentage=100
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
world=bpy.data.worlds.new('Twilight')
sc.world=world
world.color=(.23,.32,.51)
elev=radians(49)
sy=sin(elev)
def camera(w,h,name):
    bpy.ops.object.camera_add(location=(w/2,-h/2/sy-1250*cos(elev),1250*sy),rotation=(pi/2-elev,0,0))
    sc.camera=bpy.context.object
    sc.camera.data.type='ORTHO'
    sc.camera.data.ortho_scale=max(h,w)
    sc.camera.data.clip_end=3000
    sc.render.resolution_x=w*2
    sc.render.resolution_y=h*2
    sc.render.filepath=os.path.abspath('dist/dusk/'+name+'.png')
def light(typ,pos,color,power,r):
    la=bpy.data.lights.new('light',typ)
    ob=bpy.data.objects.new('flame',la)
    sc.collection.objects.link(ob)
    ob.location=pos
    la.energy=power
    la.color=color
    if typ=='SUN':
        ob.rotation_euler=(.43,-.82,-.25)
        la.angle=.14
    else:la.shadow_soft_size=r
light('SUN',(0,0,900),(1,.83,.65),2.35,1)
verts=[];faces=[];indices=[];mats={}
def surface(c):
    if c in mats:return mats[c][0]
    mat=bpy.data.materials.new(c)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    bs=nodes.get('Principled BSDF')
    rgb=tuple((int(c[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
    bs.inputs['Base Color'].default_value=rgb
    if c.endswith('+'):
        mat.cycles.emission_sampling='NONE'
        bs.inputs['Emission Color'].default_value=rgb
        bs.inputs['Emission Strength'].default_value=5
    else:
        n=nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value=.43
        n.inputs['Detail'].default_value=3
        link=mat.node_tree.links.new
        link(nodes.new('ShaderNodeTexCoord').outputs['Object'],n.inputs['Vector'])
        mix=nodes.new('ShaderNodeValToRGB')
        mix.color_ramp.elements[0].position=.22
        mix.color_ramp.elements[0].color=tuple(v*.38 for v in rgb[:3])+(1,)
        mix.color_ramp.elements[1].position=.78
        mix.color_ramp.elements[1].color=tuple(v*1.45 for v in rgb[:3])+(1,)
        link(n.outputs[0],mix.inputs[0]);link(mix.outputs[0],bs.inputs[0])
        bump=nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=.36
        link(n.outputs[0],bump.inputs['Height']);link(bump.outputs[0],bs.inputs['Normal'])
    mats[c]=(len(mats),mat)
    return len(mats)-1
def mesh(v,f,c):
    start=len(verts);verts.extend(v)
    faces.extend(tuple(start+k for k in face) for face in f)
    indices.extend([surface(c)]*len(f))
def box(x,y,z,w,d,h,c,a=0):
    mesh([(x+u*cos(a)-v*sin(a),y+u*sin(a)+v*cos(a),t) for t in (z,z+h) for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]],[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)],c)
def pole(p,q,r,c,n=8,end=None,rough=0):
    P,Q=Vector(p),Vector(q)
    axis=(Q-P).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    ring=[(cos(i*2*pi/n)*u+sin(i*2*pi/n)*v)*(1+U(-rough,rough)) for i in range(n)]
    mesh([tuple(P+b*r) for b in ring]+[tuple(Q+b*(r if end==None else end)) for b in ring],[tuple(reversed(range(n))),tuple(range(n,2*n))]+[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],c)
def cyl(x,y,z,r,h,c,n=12,top=None,rough=0):
    pole((x,y,z),(x,y,z+h),r,c,n,top,rough)
def finish():
    m=bpy.data.meshes.new('Dusk');m.from_pydata(verts,[],faces)
    for _,mat in mats.values():m.materials.append(mat)
    m.polygons.foreach_set("material_index",indices)
    sc.collection.objects.link(bpy.data.objects.new('Frontier',m))
    print(len(verts),'vertices',flush=True)
    bpy.ops.render.render(write_still=True)
stone=['898580','b7aa91','777672','999690','aca18e']
wood='57362a';trim='b18a54';metal='384354';gold='efb343';fire='ff942d+'
def torch(x,y,z,strength=900):
    cyl(x,y,z,1.2,6,wood)
    cyl(x,y,z+5,2,5,fire,7,.3)
    light('POINT',(x,y,z+9),(1,.29,.04),strength,4)
def house(x,y,s):
    w=30*s;d=36*s;h=28*s
    c=pick(['74413b','3f505f','8c4330'])
    box(x,y,0,w,d,h,'bda180')
    for i in [-1,0,1]:box(x+i*(w/2-1),y,0,2,d+2,h,wood)
    for i in [0,h/2,h-1]:box(x,y,i,w+3,d+3,2,wood)
    for u in [-.25,.25]:
        box(x+u*w,y-d/2-1,16*s,6*s,1,7*s,fire)
        box(x+u*w,y-d/2-2,16*s,1,1,7*s,wood)
    for i in range(10):
        width=w*(1-i*.1)
        z=h+i*1.8*s
        box(x,y,z,width,d,2*s,'bba487')
        for k in [-1,1]:
            box(x+k*width/2,y,z,5*s,d+6,2.3*s,c)
            box(x+k*width/2,y-d/2-3,z,5*s,2,2.3*s,wood)
    box(x,y,h+18*s,4,d+8,2,trim)
    box(x-7*s,y+5,h,6,5,23*s,stone[2])
def keep():
    y=-504/sy
    box(210,y,0,440,27,38,'535359')
    for j in range(6):
        for i in range(32):
            box(i*14+(j%2)*7,y-14,j*6,13.6,2,5.6,pick(stone))
    for i in range(27):box(i*16,y,38,10,24,9,pick(stone))
    for x in [38,128,178,242,292,382]:
        large=x in (38,128,292,382)
        h=70 if large else 46
        r=21 if large else 15
        cyl(x,y,0,r,h,'746f6c',16)
        for j in range(h//6):
            for i in range(12):
                a=(i+j*.5)*pi/6
                box(x+r*cos(a),y+r*sin(a),j*6,2,r*.51,5.65,pick(stone),a)
        for j in [h-9,h-4,h]:cyl(x,y,j,r+2,2,wood if j==h-4 else stone[1],16)
        for k in [-1,0,1]:
            a=k*.66
            box(x+r*1.06*sin(a),y-r*1.06*cos(a),h-28,4,1.5,12,fire,a)
        if large:
            for i in range(8):cyl(x,y,h+i*6,27-i*3.2,7,'374863' if i%2 else '46516a',12,22-i*3)
            cyl(x,y,h+48,1,13,gold)
            box(x+6,y,h+54,12,1,7,'ae2d28')
        else:
            for i in range(8):
                a=i*pi/4
                box(x+r*cos(a),y+r*sin(a),h,5,7,7,stone[1],a)
        torch(x,y-25,15,7200)
    box(210,y-16,0,42,6,41,'27202a')
    for i in range(9):box(194+i*4,y-20,0,3.7,3,29+8*sin(pi*i/8),wood)
    for z in [12,24]:box(210,y-22,z,38,2,3,metal)
    for x in [190,230]:torch(x,y-25,28,2200)
def terrain(level):
    random.seed(24 + level if level > 2 else 24)
    biome=[0,1,2,0,1,2,0,0,1,2][level]
    source=open('dist/maps.js').read()
    data=source.split('const maps = ')[1].split(';')[0]
    data=re.sub(r'(\w+):',r'"\1":',data)
    field=json.loads(re.sub(r',\s*([}\]])',r'\1',data))[level]
    depths=[0,90,160,240,315,385,445]
    def lane(path,y):
        for i in range(1,len(depths)):
            if y<=depths[i]:return path[i-1]+(path[i]-path[i-1])*(y-depths[i-1])/(depths[i]-depths[i-1])
        return 210
    def gap(x,y):return min(abs(x-lane(p,y)) for p in field['lanes'])
    camera(420,530,'map'+str(level))
    box(210,-300,-7,600,1000,7,['516132','bdcfdd','553638','996135','aec6ce','533540','264934','304959','909dc5','462933'][level])
    road=[['8e7961','827060','9a876d','a38e70'],['949ba5','788597','a2b5bf'],['935d4e','ae6b4a','815043']][biome]
    for j in range(130):
        y=j*4
        for i in range(55):
            x=i*8+j%2*4;dist=gap(x,y)
            if dist<22+U(-2,2):box(x,-y/sy,-1,U(7.4,8),5,U(1.4,2.2),pick(road),U(-.07,.07))
            elif dist<29:cyl(x,-y/sy,0,U(2,4),U(1,3),pick(stone),6,2,.2)
    homes=[(15,340),(391,362),(55,414),(369,441),(132,81),(279,91)]
    for x,y in homes:
        if gap(x,y)>31:house(x,-y/sy,U(.8,1.25))
    for i in range(1700):
        x=U(-5,425);v=U(-5,505);y=-v/sy
        if gap(x,v)<31 or any(abs(x-u)<31 and -20<v-w<41 for u,w in field['sites']+homes):continue
        if i<255:
            s=U(.55,1.3)
            if biome==2:
                cyl(x,y,0,11*s,U(19,46)*s,'382939',6,4,.4)
                if i%3==0:torch(x+5,y-7,3)
            else:
                cyl(x,y,0,2,40*s,wood)
                for j in range(7):
                    r=(14-j*1.5)*s
                    cyl(x,y,(7+j*5)*s,r,16*s,pick(['93411e','b55c20','bd8530'] if level==3 else ['215356','1f4652','2a5c58'] if level==7 else ['1c4531','2b5435','324e32','3b613e']),15,.3,.48)
                    if biome==1:cyl(x,y,(11+j*5)*s,r*.82,13*s,'e2f1fa',12,.3,.32)
        elif i<560:cyl(x,y,0,U(3,8),U(2,9),pick(stone),7,3,.45)
        else:
            for j in range(5):pole((x,y,0),(x+U(-3,3),y+U(-3,3),U(2,7)),.8,pick(['848a36','9c9a58','415628']) if biome!=1 else 'e0e9fa',3,.05)
    for a in field['lanes']:
        for v in (104,256,355):torch(lane(a,v)+(-26 if a[0]<210 else 26),-v/sy,3,9000)
    keep()
if sys.argv[-1].isdigit():
    terrain(int(sys.argv[-1]))
    finish()

def tower(x,y,tier,kind):
    h=18+tier*4
    r=14+tier
    color=['c9622b','e05025','2facfd','40c681','b352ec','94d738','ab62f3','42b67a','ffbf36'][kind]
    cyl(x,y,0,r+3,4,'4a4243')
    cyl(x,y,2,r-1,h,'554a49',16)
    for j in range(h//4):
        for i in range(12):
            a=(i+j*.5)*pi/6
            box(x+r*cos(a),y+r*sin(a),j*4+2,2,r*.51,3.8,pick(stone),a)
    for i in range(8):
        a=i*pi/4
        X=x+r*cos(a);Y=y+r*sin(a)
        box(X,Y,2,4,4,h,wood,a)
        if tier>=3:cyl(X,Y,h,2,10,metal,6,1)
        if tier==5:cyl(X,Y,h+10,2,7,gold,6,0)
    cyl(x,y-1,h-11,r+1,3,trim)
    cyl(x,y,h,r+3,4,wood)
    cyl(x,y,h+3,r+4,2,gold if tier>=3 else trim)
    cyl(x,y,h+5,r+1,2,metal)
    box(x,y-r-1,h-15,9,2,15,color)
    box(x,y-r-2,h-7,6,1,2,gold)
    box(x,y-r-2,h-11,2,1,9,gold)
    for k in [-1,1]:
        box(x+k*8,y-r,h-13,3,2,8,fire)
    h+=8
    if kind==5:  # alembic and copper flues
        for side in [-1,1]:
            cyl(x+side*12,y+4,h,3,13+tier*2,trim)
            cyl(x+side*12,y+4,h+12+tier*2,4,3,metal)
        cyl(x,y-4,h,6,9,'398451',12,13)
        cyl(x,y-4,h+9,13,8,color+'+',12,5)
        cyl(x,y-4,h+17,5,6,'327563')
        cyl(x,y-4,h+23,7,2,gold)
        return
    if kind==6:  # skull and horns
        for side in [-1,1]:
            pole((x+side*7,y,h+5),(x+side*15,y,h+25),5,'8228ac',6,.4)
        cyl(x,y,h,7,10,'ab9c94')
        cyl(x,y,h+9,11,10,'eadfc5',10,9)
        for side in [-1,1]:
            box(x+side*4,y-9,h+11,6,3,6,'291337')
            box(x+side*4,y-11,h+12,3,1,3,color+'+')
        return
    if kind==7:  # sacred grove
        cyl(x,y,h,6,20,wood,9,3)
        for i in range(7):
            a=i*pi*2/7
            u,v=x+12*cos(a),y+12*sin(a)
            pole((x,y,h),(u,v,h+12),3,wood)
            cyl(u,v,h+9,10,10,pick(['338952','548632','176246']),7,3)
            cyl(u,v-6,h+12,2,4,'99ff77+',6,0)
        cyl(x,y,h+14,13,15,'58a53e',8,0)
        return
    if kind==8:  # winged shrine
        for side in [-1,1]:
            for j in range(4):
                pole((x+side*5,y,h+j*2),(x+side*(12+j*3),y,h+5+j*6),4,'fff3be',5,.3)
        cyl(x,y,h,6,23,gold,6,1)
        cyl(x,y,h+15,4,10,color+'+',6,1)
        for j in range(16):
            a=j*pi/8
            pole((x+10*cos(a),y,h+19+9*sin(a)),(x+10*cos(a+pi/8),y,h+19+9*sin(a+pi/8)),1.4,gold)
        return
    if kind==1:
        for shift in ([-6,6] if tier==5 else [0]):
            p=Vector((x+shift,y-4,h+5));d=Vector((.78,.57,.38))
            pole(p-d*10,p+d*21,7,'444956',14,5)
            for a in (-6,1,17):
                pole(p+d*a,p+d*(a+2),7 if a<10 else 6,trim if tier<3 else gold,14)
            pole(p+d*21,p+d*22,4,'140f14')
        return
    if kind in [0,3]:
        if kind==0:
            for i in range(4):
                a=i*pi/2
                cyl(x+9*cos(a),y+9*sin(a),h,1.8,11,wood)
            for j in range(4):
                cyl(x,y,h+10+j*4,21-j*4,6,'aa4230',8,14-j*4)
            cyl(x,y,h+26,2,5,gold,8,0)
            return
        for u in [-1,1]:
            pole((x-9,y-7,h+3),(x+8-10*u,y+4+13*u,h+7),2.5,trim)
            pole((x+8-10*u,y+4+13*u,h+7),(x+11-9*u,y+7+10*u,h+9),2,color+'+')
        pole((x-11,y-8,h+4),(x+18,y+14,h+10),2.4,wood)
        pole((x+13,y+10,h+10),(x+21,y+16,h+12),5,color+'+',4,0)
        return
    for i in range(4):
        a=i*pi/2
        pole((x+9*cos(a),y+9*sin(a),h),(x+14*cos(a),y+14*sin(a),h+14),3,gold,6,1)
    if kind==2:
        for q in [-8,8,0]:
            cyl(x+q,y,h,2,9,'2369af',5,6)
            cyl(x+q,y,h+9,6,20 if q==0 else 9,'70daff+' if q==0 else '3d9aec',5,.1)
    else:
        cyl(x,y,h,3,11,'7624b8',9,10)
        cyl(x,y,h+11,10,10,color+'+',9,1)
        for i in range(14):
            a=i*pi/7
            pole((x+12*cos(a),y,h+11+12*sin(a)),(x+12*cos(a+pi/7),y,h+11+12*sin(a+pi/7)),1.3,trim)
    light('POINT',(x,y-5,h+14),(.2,.65,1) if kind==2 else (.65,.12,1),3800,4)

def warrior(x,y,k,f,realm=None):
    beat=sin(f*pi/4)
    c=['ba3024','1e749c','617432','b94515','7d3429','9f1245','803b82','9d3721'][k]
    if realm is not None:
        c=['af3ed6','48dafa','ec5023','efa939','a7c6da','cf243a','58b94b','884be8','218ec9','ffd753'][realm]
        for side in [-1,1]:
            for j in range(1+realm%3):
                pole((x+side*5,y+2,16+j*4),(x+side*(13+j*3),y+4,24+j*5),4,c,6,.3)
            if realm%2:
                pole((x+side*4,y,25),(x+side*11,y,36),3,gold,5,0)
        if realm>=4:
            cyl(x+13,y-4,22+beat*2,5,8,c+'+',5,0)
    if k>=6:
        pole((x,y-8,10),(x,y+17,16),5,c,8,0)
        cyl(x,y-8,8,4,7,'342037')
        for side in [-1,1]:
            wing=[(x,y-6,12),(x+side*11,y-8,19+beat*6),(x+side*24,y+5,11+beat*10),(x+side*15,y+4,12+beat*6),(x+side*9,y+11,11+beat*4),(x,y+8,12)]
            mesh(wing,[(0,1,2,3),(0,3,4,5)],c)
            for a,b in [(0,1),(1,2),(1,3),(1,4)]:pole(wing[a],wing[b],.9,'814f41',5,.5)
            cyl(x+side*2,y-12,13,1,1,fire)
        return
    for s in [-1,1]:
        knee=(x+s*3,y-2+s*beat*2,6)
        foot=(x+s*3,y+s*beat*5,2)
        pole((x+s*3,y,12),knee,2.5,wood)
        pole(knee,foot,2.5,metal)
        box(foot[0],foot[1]-1,0,4,6,3,wood)
        pole((x+s*6,y,17),(x+s*9,y-s*beat*3,10),2.5,metal)
        cyl(x+s*6,y,16,4,5,trim if k==5 else '95939c',8,2)
    cyl(x,y,8,6,11,c,10,7)
    cyl(x,y,11,6.6,2,wood)
    cyl(x,y,18,5,7,'313446')
    cyl(x,y,24,6,6,c if k in [2,3] else 'a5a3a1',10,2)
    box(x,y-5,22,8,2,1.3,fire)
    cyl(x,y,24,6.5,1.3,gold if k==5 else trim)
    if k==5:
        for i in range(7):cyl(x+5*sin(i*.9),y+5*cos(i*.9),25,2,9,gold,4,0)
    elif k==4:
        for s in [-1,1]:pole((x+s*4,y,26),(x+s*10,y,33),3,'e8ddba',7,.1)
    else:pole((x,y,29),(x,y+6,31),2,c)
    z=10+beat*2
    pole((x+9,y-2,z),(x+14,y-4,z+16),1.6,'ebe4d9',4,.3)
    if k in [1,4,5]:
        pole((x-7,y-3,14),(x-7,y-7,14),7,gold,10)
        pole((x-7,y-7,14),(x-7,y-8,14),6,c,10)
        pole((x-7,y-8,14),(x-7,y-10,14),2,gold)
def frontier(x,y,k,f):
    # Eight gait frames. The garrison faces uphill, away from the camera.
    beat=sin(f*pi/4)
    if k==3:
        # A long spine, swept horns, animated wings and an ember throat.
        for i in range(12):
            u=x+sin(i*.6+f*pi/4)*max(0,i-4)*.65
            v=y-14+3*i
            r=max(1,7-abs(i-4)*.85)
            cyl(u,v,10,r,r*1.6,'b43524',7,r*.55)
            cyl(u,v,10+r,2,6,'ff942d',5,0)
        for side in (-1,1):
            wing=[(x+side*3,y-4,14),(x+side*12,y-12,25+beat*5),
                  (x+side*28,y+1,14+beat*10),(x+side*21,y+3,11+beat*7),
                  (x+side*15,y+12,10+beat*6),(x+side*8,y+10,9)]
            mesh(wing,[(0,1,2,3),(0,3,4,5)],'982138')
            for i,j in [(0,1),(1,2),(1,3),(1,4),(1,5)]:pole(wing[i],wing[j],1.6,'f3a447',6,.5)
            pole((x+side*3,y-13,17),(x+side*8,y-7,26),2,'f5e2ad',6,0)
            cyl(x+side*3,y-17,15,1.4,2,fire)
        box(x,y-19,11,7,6,4,'823029')
        box(x,y-22,11,6,1,1.6,fire)
        return
    c=['9b2534','587838','9c2449','000000','20858c'][k]
    for side in (-1,1):
        foot=(x+side*3,y+side*beat*4,2)
        pole((x+side*3,y,11),foot,2.7,metal)
        box(foot[0],foot[1],0,5,6,3,wood)
        pole((x+side*5,y,18),(x+side*9,y-side*beat*3,10),3.6,c if k==1 else metal)
        cyl(x+side*6,y,16,4,5,trim if k!=4 else gold,7,3)
    cyl(x,y,7,6,13,c,9,8)
    cyl(x,y,11,7,2,wood)
    cyl(x,y,19,5.5,8,c if k in [1,2] else '909bb9')
    if k in [0,4]:
        d=1 if k==4 else -1
        box(x,y+5*d,21,9,2,2,'0d1326')
        cyl(x,y,25,6,5,metal,9,2)
        pole((x,y,29),(x+beat*2,y-6*d,34),3,c,7,1)
        pole((x-7,y,14),(x-7,y+7*d,14),8,gold,8)
        pole((x-7,y+7*d,14),(x-7,y+8*d,14),6.7,c,8)
        box(x-7,y+9*d,10,2,1,9,'ede6bc')
        box(x-7,y+9*d,14,8,1,2,'ede6bc')
        pole((x+9,y-4,6),(x+10,y+beat*5,32),1,wood)
        cyl(x+10,y+beat*5,29,2.7,7,'e0ecff',5,0)
        box(x,y-6*d,9,11,1,12,c)
        box(x,y-7*d,12,2,1,7,gold)
    else:
        for side in (-1,1):
            pole((x+side*4,y,24),(x+side*10,y,35 if k==2 else 26),3,'edcf99',7,0)
            box(x+side*2,y-5,22,2,2,2,fire)
        if k==1:
            pole((x+8,y,10),(x+13,y-2,24+beat*3),2,wood,7,5)
            cyl(x+13,y-2,20+beat*3,6,8,'674638',8,5)
        else:
            for side in (-1,1):
                pole((x+side*7,y,10),(x+side*17,y-3,22+beat*4),3,fire,5,0)
                pole((x+side*6,y,17),(x+side*12,y+6,29),4,'451b40',6,0)
if sys.argv[-1]=='frontier':
    camera(512,320,'frontier')
    for k in range(5):
        for f in range(8):frontier(f*64+32,-(k*64+46)/sy,k,f)
    finish()
if sys.argv[-1]=='legends':
    camera(288,288,'legends')
    for k,c in enumerate(['ff9534','ff5920','40d9ff','54ffc7','e87bff','bdff47','bc6fff','68ff65','ffce51']):
        x,y=k%3*96+48,-(k//3*96+73)/sy
        tower(x,y,5,k)
        # Gilded outer bastions, floating elemental shards and a royal gate
        for side in [-1,1]:
            u=x+side*25
            for z,r,h,mat in [(0,9,6,metal),(6,7,27,'202945'),(32,8,6,gold),(38,7,12,metal)]:
                cyl(u,y,z,r,h,mat,8)
            for z in [8,17,26,44,50]:cyl(u,y,z,7.6,2,gold,8)
            cyl(u,y,52,7,10,gold,8,.2)
            cyl(u,y,65,1,6,c+'+',5,5)
            cyl(u,y,71,5,10,c+'+',5,.1)
            box(u,y-7,14,4,1,15,c+'+')
            pole((u,y,34),(u+side*11,y,52),4,gold,6,0)
        box(x,y-20,8,16,3,21,'25203b')
        for i in [-1,1]:
            pole((x+i*8,y-22,8),(x+i*8,y-22,28),2,gold)
            pole((x+i*8,y-22,28),(x,y-22,35),2,gold)
        cyl(x,y-23,15,1,7,c+'+',4,5)
        cyl(x,y-23,22,5,7,c+'+',4,0)
    finish()
if sys.argv[-1]=='orders':
    camera(480,384,'orders')
    for k in range(4):
        for f in range(5):tower(f*96+48,-(k*96+73)/sy,f+1,k+5)
    finish()
if sys.argv[-1]=='rulers':
    camera(512,640,'rulers')
    for k in range(10):
        for f in range(8):warrior(f*64+32,-(k*64+46)/sy,5,f,k)
    finish()
if sys.argv[-1]=='units':
    camera(512,512,'units')
    for k in range(8):
        for f in range(8):warrior(f*64+32,-(k*64+46)/sy,k,f)
    finish()
if sys.argv[-1]=='towers':
    camera(480,480,'towers')
    for k in range(5):
        for f in range(5):tower(f*96+48,-(k*96+73)/sy,f+1,k)
    finish()

def kingdom(expanded=False):
    """Districts surrounding the royal road in the kingdom menu."""
    camera(420, 402 if expanded else 268, 'capital' if expanded else 'kingdom')
    box(210, -180, -5, 460, 420, 5, '53623c')
    for j in range(72):
        y = 4*j
        for i in range(55):
            x = i*8+j%2*4
            if abs(x-210) < 23 or abs(y-137) < 14 or (x-210)**2+(y-137)**2 < 34**2:
                box(x, -y/sy, 0, 7.7, 4.9, U(.5,1.5), pick(stone))
    for i in range(880):
        x, y = U(-8,428), U(-20,278)
        if abs(x-210)<34 or abs(y-137)<17:continue
        if x<36 or x>384 or y<12 or (abs(x-210)<57 and y>150):
            s=U(.6,1.3)
            for j in range(5):
                cyl(x,-y/sy,j*8*s,(14-2*j)*s,20*s,pick(['223c35','214434','3d6035']),9,.2,.35)
        else:
            cyl(x,-y/sy,0,U(1,4),U(1,4),pick(stone+['4c7135']),6,.2,.4)
    # Mine entrance, timber shoring and ore tracks
    y=-65/sy
    for i in range(65):
        x=U(48,164)
        cyl(x,y+U(-15,52),0,U(10,24),U(19,56),pick(stone[:3]),6,7,.35)
    box(106,y-32,0,38,15,32,'17131a')
    for x in (85,127):
        box(x,y-40,0,7,8,34,wood)
        torch(x,y-47,15,4300)
    box(106,y-40,32,58,9,7,trim)
    for j in range(9):box(106,y-42-j*6,1,29,3,2,wood)
    for x in (99,113):box(x,y-65,3,2,52,2,metal)
    # Twin forge stacks and furnace
    x,y=310,-75/sy
    house(x,y,1.95)
    for u in (x-42,x+42):
        cyl(u,y,0,15,79,'744033',8,9)
        for z in (22,45,73):cyl(u,y,z,15-z*.07,4,metal,8)
        cyl(u,y,79,7,1,fire)
    box(x,y-41,1,28,9,19,metal)
    box(x,y-46,1,19,2,15,fire)
    light('POINT',(x,y-54,13),(1,.21,.04),9500,6)
    # Academy, gold trim and blue spires
    for x,h in [(66,44),(137,49),(101,74)]:
        y=-216/sy
        cyl(x,y,0,20,h,'c6b18b',12)
        for z in (0,h-8,h):cyl(x,y,z,22,4,trim,12)
        for dx in (-8,8):box(x+dx,y-18,h-24,4,4,12,'78deff+')
        cyl(x,y,h+4,25,42,'28467b',12,1)
        cyl(x,y,h+46,2,7,gold)
    # Drill yard and barracks
    for x in (282,336):house(x,-209/sy,1.57)
    for x in (259,364):
        cyl(x,-236/sy,0,2,67,trim)
        box(x+11,-236/sy,38,22,2,29,'ae3023')
        box(x+11,-236/sy-2,46,4,1,14,gold)
    for x in (178,242):
        for y in (45,111,165,230):torch(x,-y/sy,12,7500)
    y=-137/sy
    cyl(210,y,1,22,6,stone[1],16)
    cyl(210,y,7,17,3,'407697',16)
    cyl(210,y,10,6,29,stone[3])
    for j in range(8):
        a=j*pi/4
        cyl(210+7*cos(a),y+7*sin(a),39,3,14,gold,6,.1)
    torch(210,y,41,6000)
    if expanded:
        box(210,-460,-6,460,260,6,'53623c')
        for j in range(64,104):
            for i in range(55):
                x,v=i*8+j%2*4,4*j
                if (j>=72 and abs(x-210)<23) or (abs(v-270)<14 and abs(x-210)>=23):
                    box(x,-v/sy,0,7.7,4.9,U(.5,1.5),pick(stone))
        for i in range(170):
            x,y=pick([15,165,253,406])+U(-15,15),-U(295,426)/sy
            for j in range(4):
                cyl(x,y,j*8,13-j*2,20,pick(['223c35','214434','3d6035']),9,.2,.35)
        # Observatory rotunda and stone steps
        x,y=103,-350/sy
        for j in range(3):cyl(x,y,j*4,57-j*4,4,stone[3],16)
        cyl(x,y,12,36,39,'234761',16)
        for j in range(12):
            a=j*pi/6
            u,v=x+42*cos(a),y+42*sin(a)
            cyl(u,v,12,4,39,'f2e1b3',8)
            cyl(u,v,45,5,6,gold,8)
            cyl(x+36*cos(a+.26),y+36*sin(a+.26),22,3,17,'76eaff+',8)
        cyl(x,y,51,49,6,gold,16)
        for j in range(6):
            cyl(x,y,57+j*5,45-j*j,5,'238293',16,45-(j+1)**2)
        cyl(x,y,87,9,15,gold,10,1)
        # Armory with crossed blades and a central banner
        x=312
        house(x,y,2.2)
        y-=43
        box(x,y,1,36,4,48,'992337')
        for sign in (-1,1):
            pole((x-sign*21,y-5,8),(x+sign*31,y-5,65),5,'d9ecff',6,2)
            pole((x-sign*24,y-7,27),(x-sign*4,y-7,11),3,gold,6,3)
            torch(x+sign*43,y,19,6800)
        cyl(x,y-9,29,7,12,gold,8,2)
        for u in (178,242):torch(u,-307/sy,12,7500)
    finish()

if sys.argv[-1]=='capital': kingdom(True)
if sys.argv[-1]=='kingdom':
    kingdom()

# Six champions facing the oncoming column. Walk cycle on the left,
# weapon windup, strike and recovery on the right.
def champion(x, y, k, frame):
    walk = frame < 8
    stride = sin(frame*pi/4) if walk else 0
    swing = 0 if walk else [0, -.35, -.65, .25, 1, .7, .35, .1][frame-8]
    lift = abs(stride)*1.8
    cloth = ['156288','4bbccd','c22c20','eee8bf','6936a2','193d48'][k]
    gem = ['ffc234+','68eaff+','ff631d+','ffe983+','de79ff+','48efaf+'][k]
    armor = ['335687','ccedff','77342d','e9aa47','372447','22494c'][k]
    edge = gold if k in (0,2,3) else 'b3e2ee'
    for side in (-1,1):
        foot=(x+side*3.8,y+stride*side*5,2)
        pole((x+side*3,y,12+lift),foot,2.7,metal)
        box(foot[0],foot[1],0,5.8,7,4,armor)
        cyl(foot[0],foot[1],4,3,1.4,edge)
    z=lift
    cyl(x,y,8+z,7,13,armor,8,8)
    cyl(x,y,11+z,7.6,2,edge)
    for side in (-1,1):
        hand=(x+side*10,y+3-side*stride*3+6*swing,14+z-3*swing)
        pole((x+side*6,y,19+z),hand,3,armor)
        cyl(x+side*7,y,17+z,5,2,edge,7,5)
        cyl(x+side*7,y,19+z,5,5,armor,7,2)
        if side==1 or k==4:
            tip=(x+side*(14+5*swing),hand[1]+3+8*swing,hand[2]+17-7*swing)
            if k in (1,2):
                pole((hand[0],hand[1]-3,3),tip,1.35,edge)
                cyl(*tip,4,7,gem,5,0)
                for d in (-1,1):
                    pole(tip,(tip[0]+5*d,tip[1],tip[2]+7),2,edge,6,.3)
            elif k==5:
                for d in (-1,1):
                    end=(hand[0]+d*12,hand[1]-5,hand[2]+d*5)
                    pole(hand,end,1.7,edge,7,.6)
                    pole(end,(hand[0],hand[1]-8,hand[2]),.45,gem)
            else:
                pole(hand,tip,2.4,'edf8ff',5,.2)
                box(hand[0],hand[1],hand[2],10,3,2,edge)
                if k==3:
                    box(tip[0],tip[1],tip[2]-5,13,7,8,edge)
                    box(tip[0],tip[1],tip[2]-5,4,7.4,8.3,gem)
        elif k in (0,3):
            pole(hand,(hand[0],hand[1]+4,hand[2]),9,edge,8)
            pole(hand,(hand[0],hand[1]+5,hand[2]),7,cloth,8)
    # Folded, flared cloak with contrasting inlay.
    for i in range(6):
        a,b=i-3,i-2
        def hem(j):
            return (x+j*3+stride*2,y-10-abs(j%2)*2,5+z+abs(j))
        def neck(j):
            return (x+j*2,y-5,21+z)
        mesh([neck(a),neck(b),hem(b),hem(a)],[(0,1,2,3)],cloth if i not in (0,5) else edge)
    pole((x,y-9,16+z),(x+stride,y-12,9+z),2.4,gem,5,0)
    cyl(x,y,21+z,6,8,armor,10,6.5)
    cyl(x,y,28+z,6.8,1.6,edge)
    if k in (0,3):
        cyl(x,y,29+z,6.5,4,armor,9,2)
        pole((x,y,32+z),(x+stride*3,y-9,37+z),3.7,cloth,7,1)
        if k==3:
            for d in (-1,1):
                pole((x+5*d,y,29+z),(x+12*d,y,36+z),3,'fff7d4',6,0)
    else:
        pole((x,y,28+z),(x-3,y-6,37+z),7.5,cloth,9,.35)
        if k in (1,2):
            for j in (-1,0,1):
                pole((x+j*5,y,29+z),(x+j*8,y,37+z-abs(j)*3),2,gem,5,0)
        if k==5:
            pole((x-8,y-7,8+z),(x+7,y-7,27+z),2.4,wood)
            for j in range(3):
                pole((x+6+j,y-7,25+z),(x+9+j*2,y-7,32+z),1,gem)

if sys.argv[-1]=='champions':
    camera(1024,384,'champions')
    for k in range(6):
        for f in range(16):
            champion(f*64+32,-(k*64+46)/sy,k,f)
    finish()

# Cloaked scouts, mirror bearers and rift walkers face down the roads.
def corrupted(x, y, k, f):
    a=f*pi/4
    color=['7639a9','2871ad','c53b6d'][k]
    glow=['da79ff+','53e4ff+','ff734c+'][k]
    rim=['b6a4dd','f8d869','ffae72'][k]
    z=abs(sin(a))*1.6
    for side in (-1,1):
        foot=(x+side*3,y+side*sin(a)*4,2)
        pole(foot,(x+side*3,y,11+z),2.5,metal)
        box(foot[0],foot[1],0,5,6,3,metal)
        pole((x+side*5,y,18+z),(x+side*9,y-side*sin(a)*3,12+z),3,color)
        cyl(x+side*6,y,17+z,4,4,rim,6,3)
    cyl(x,y,6+z,8,13,color,9,6)
    cyl(x,y,11+z,8,1.6,rim)
    cyl(x,y,18+z,6.8,9,color,10,7)
    pole((x,y,26+z),(x+sin(a)*2,y+4,35+z),7,color,9,1)
    box(x,y-5,20+z,10,3,6,'141026')
    for side in (-1,1):
        box(x+side*2,y-7,22+z,2,2,2,glow)
    if k==1:
        for r,c,dy in [(12,rim,10),(10,color,11),(7,metal,12),(4,glow,13)]:
            pole((x,y-8,13+z),(x,y-dy,13+z),r,c,6)
        for side in (-1,1):
            pole((x+side*4,y,26+z),(x+side*10,y,36+z),2.6,rim,6,0)
    elif k==0:
        for side in (-1,1):
            pole((x+side*8,y,12+z),(x+side*15,y-8,18+z+sin(a)*4),2.2,glow,5,0)
            for i in range(3):
                pole((x+side*4,y,19+z),(x+side*(8+i*3),y+13+i*2,2+i+sin(a+i)*2),3.8,color,6,0)
    else:
        for j in range(6):
            t=a+j*pi/3
            u,v=x+14*cos(t),y+9*sin(t)
            pole((u,v,14+z),(u,v,24+z),2.4,glow,4,0)
        for side in (-1,1):
            pole((x+side*8,y,12+z),(x+side*11,y,28+z),1.4,rim,7,1)
            cyl(x+side*11,y,27+z,3.4,5,glow,6,0)

if sys.argv[-1]=='corruption':
    camera(512,192,'corruption')
    for k in range(3):
        for f in range(8):
            corrupted(f*64+32,-(k*64+46)/sy,k,f)
    finish()
