import bpy, math
sc=bpy.context.scene
D=math.radians
def ss(a,b,x):
    t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def lerp(a,b,t): return a+(b-a)*t
def wp(points,f):
    # smoothstep-interpolated waypoints [(frame,x,y)]
    if f<=points[0][0]: return points[0][1],points[0][2]
    for (f0,x0,y0),(f1,x1,y1) in zip(points,points[1:]):
        if f<=f1:
            t=ss(f0,f1,f); return lerp(x0,x1,t),lerp(y0,y1,t)
    return points[-1][1],points[-1][2]

# --- sample existing robot path first ---
robot=bpy.data.objects['ROBOT_Root']
rpos={}
for f in range(1,481):
    sc.frame_set(f); rpos[f]=tuple(robot.location)
# smooth robot x with decel ease: blend original toward monotone ease after 280
def robot_pos(f):
    x,y,z=rpos[f]
    # add inertia: lateral sway damped in push phase, body rock handled in rot
    return x,y,0.0

# clear actions we rewrite
def clear_anim(o):
    if o.animation_data: o.animation_data.action=None
for n in ['WORKER_A_Rig','WORKER_B_Rig','ROBOT_Root']:
    clear_anim(bpy.data.objects[n])
cams=['CAM_Shot1_Wide','CAM_Shot2_Tracking','CAM_Shot3_Contact','CAM_Shot4_Pullback']
for n in cams:
    clear_anim(bpy.data.objects[n]); clear_anim(bpy.data.objects[n+'_Target'])

# worker run waypoints converging to rear-drag brace offsets
# brace offset from robot center: A(-1.28,-0.78) B(-1.28,+0.78)
paths={
 'WORKER_A_Rig':[(1,-6.2,-2.45),(105,-6.2,-2.45),(140,-5.4,-2.1),(185,-3.1,-1.65),(225,-0.4,-1.45),(255,1.15,-1.4)],
 'WORKER_B_Rig':[(1,-2.5,2.45),(105,-2.5,2.45),(140,-2.9,2.1),(185,-2.2,1.8),(225,-0.2,1.55),(255,1.15,0.35)],
}
offsets={'WORKER_A_Rig':(-1.28,-0.78),'WORKER_B_Rig':(-1.28,0.78)}
phase={'WORKER_A_Rig':0.0,'WORKER_B_Rig':2.1}
prev={}
step=4
for f in range(1,481,step):
    rx,ry,_=robot_pos(f)
    # robot: yaw from velocity + roll into snake + decel pitch rock
    rx2,ry2,_=robot_pos(min(480,f+8)); rx1,ry1,_=robot_pos(max(1,f-8))
    yaw=math.atan2(ry2-ry1,max(.2,rx2-rx1))*.8
    speed=(rx2-rx1)/16*24
    roll=D(2.2)*math.sin(f*.055)*(1-ss(300,400,f)) + D(1.0)*math.sin(f*.11)*ss(265,300,f)*(1-ss(380,430,f))
    pitch=D(-1.6)*ss(280,340,f)*(1-ss(390,450,f)) + D(.8)*math.sin(f*.09)*(1-ss(300,400,f))
    robot.location=(rx,ry,0.012*abs(math.sin(f*.14))*(1-ss(320,410,f)))
    robot.rotation_euler=(roll,pitch,yaw)
    robot.keyframe_insert('location',frame=f); robot.keyframe_insert('rotation_euler',frame=f)
    for name in paths:
        rig=bpy.data.objects[name]; ox,oy=offsets[name]
        wx,wy=wp(paths[name],f)
        brace=ss(248,282,f)
        bx,by=rx+ox,ry+oy
        # after stop: step out to flank, face robot/camera
        out=ss(412,445,f)
        fx,fy=(rx-1.15 if oy<0 else rx-1.75), (ry-1.3 if oy<0 else ry+1.15)
        x=lerp(lerp(wx,wy and wx,bx and brace) if False else lerp(wx,bx,brace),fx,out)
        y=lerp(lerp(wy,by,brace),fy,out)
        # velocity / gait phase from actual movement
        px,py=prev.get(name,(x,y)); dist=math.hypot(x-px,y-py); prev[name]=(x,y)
        phase[name]+=dist/0.78*math.pi  # stride ~0.78m per half cycle
        run=ss(108,135,f)*(1-ss(240,268,f))
        idle=1-ss(105,130,f)
        celeb=ss(418,448,f)
        ph=phase[name]
        bob=(0.055*abs(math.sin(ph))*run + 0.008*math.sin(f*.09+(0 if 'A' in name else 2))*idle
             + 0.02*math.sin(f*.16)*brace*(1-celeb))
        rig.location=(x,y,bob)
        # yaw: face velocity while running, face robot (+X, slight inward) while bracing
        if dist>0.004:
            vyaw=math.atan2(y-py,x-px)
        else:
            vyaw=0.0
        inward=D(14) if oy<0 else D(-14)
        yaw_w=lerp(vyaw,inward,brace)
        yaw_w=lerp(yaw_w, D(-38) if oy<0 else D(38), celeb)  # turn toward camera side
        rig.rotation_euler=(0,0,yaw_w)
        rig.keyframe_insert('location',frame=f); rig.keyframe_insert('rotation_euler',frame=f)
        # ---- pose ----
        # pitch convention: rotZ negative = limb forward / spine lean forward
        lean=lerp(D(4)*idle + D(19)*run, D(-13)-D(7)*ss(300,360,f)+D(9)*ss(385,420,f)+D(1.2)*math.sin(f*1.7)*brace*(1-celeb), brace)  # brace: lean back resisting drag
        lean=lerp(lean,D(2),celeb)
        sway=D(3.5)*math.sin(ph)*run + D(2)*math.sin(f*.07)*idle
        pose={}
        pose['root']=(sway*.4,D(-6)*math.sin(ph)*run,-lean*.35)
        pose['spine']=(sway,D(9)*math.sin(ph)*run,-lean)
        # head: look toward robot while idle, forward run, down at grip brace, up celeb
        pose['head']=(0,0,-lerp(D(-4),D(9),brace)+D(3)*math.sin(f*.05)*idle)
        grip=brace*(1-celeb)
        for s,sgn in [('L',1),('R',-1)]:
            sw=math.sin(ph+(0 if s=='L' else math.pi))
            # legs: run cycle / brace staggered dig / idle
            thigh_run=D(58)*sw-D(6); shin_run=D(18)+D(78)*max(0,math.sin(ph+(0 if s=='L' else math.pi)-1.35))**1.5
            # brace: front leg (L for A, R for B) bent forward, rear leg straight back, heel dig shuffle
            front = (s=='L') if oy<0 else (s=='R')
            shuffle=D(4)*math.sin(f*.22+(0 if front else 2.5))*grip
            thigh_brace=(D(38) if front else D(-34))+shuffle
            shin_brace=(D(30) if front else D(7))-shuffle*.6
            thigh=lerp(D(2)*sgn, thigh_run, run); shin=lerp(D(3),shin_run,run)
            thigh=lerp(thigh,thigh_brace,grip); shin=lerp(shin,shin_brace,grip)
            thigh=lerp(thigh,D(3)*sgn,celeb); shin=lerp(shin,D(4),celeb)
            pose['thigh.'+s]=(D(3)*sgn*(1-grip)+D(7)*sgn*grip,0,-thigh)
            pose['shin.'+s]=(0,0,shin)  # shin bends backward = +rotZ relative
            # arms: run swing opposite legs; brace: reach forward to grip rear rail (IK-ish fixed angles)
            arm_run=D(52)*-sw-D(8)
            # shoulder height ~1.42-lean shift; grip target forward .62 down .55 from shoulder
            arm_brace=D(64)+D(3)*math.sin(f*.2+sgn)*grip
            fore_brace=D(9)
            arm=lerp(D(4),arm_run,run); fore=lerp(D(14),D(72)+D(22)*-sw,run)
            arm=lerp(arm,arm_brace,grip); fore=lerp(fore,fore_brace,grip)
            # celeb: A raises L arm, B pats robot with R arm forward
            if celeb>0:
                if 'A' in name and s=='L':
                    arm=lerp(arm,D(158),celeb); fore=lerp(fore,D(10),celeb)
                elif 'B' in name and s=='R':
                    arm=lerp(arm,D(72),celeb); fore=lerp(fore,D(6),celeb)
                else:
                    arm=lerp(arm,D(6),celeb); fore=lerp(fore,D(16),celeb)
            pose['upperarm.'+s]=(D(7)*sgn*(1-grip)+D(13)*sgn*grip,0,-arm)
            pose['forearm.'+s]=(0,0,fore)
        for bone,rot in pose.items():
            pb=rig.pose.bones[bone]; pb.rotation_mode='XYZ'; pb.rotation_euler=rot
            pb.keyframe_insert('rotation_euler',frame=f)
    # ---- cameras: low angle, subjects centered ----
    camdefs={
     'CAM_Shot1_Wide':((-12.6+2.8*ss(1,120,f),-1.85,2.2),(rx+.8,0,0.9),32),
     'CAM_Shot2_Tracking':((rx-4.4,-2.8,1.6),(rx-.1,ry*.35,0.9),34),
     'CAM_Shot3_Contact':((rx-4.35,-2.85,1.3),(rx-0.6,ry*.4,0.9),36),
     'CAM_Shot4_Pullback':((rx+3.2+2.0*ss(409,480,f),-2.85,1.6+0.9*ss(409,480,f)),(rx-0.5,0,0.9),36),
    }
    for n,(loc,tgt,lens) in camdefs.items():
        cam=bpy.data.objects[n]; cam.location=loc; cam.data.lens=lens
        cam.keyframe_insert('location',frame=f)
        t=bpy.data.objects[n+'_Target']; t.location=tgt; t.keyframe_insert('location',frame=f)
        cam.data.dof.focus_distance=math.dist(loc,tgt)


# --- v10: cargo inertia sway + beacon pulse/green + robot headlight ---
for n in ('Robot_Cargo','Robot_CargoTape'):
    o=bpy.data.objects.get(n)
    if o:
        base=tuple(o.location)
        for f in range(1,481,4):
            sway=math.radians(3.2)*math.sin(f*.06)*(1-ss(300,405,f))+math.radians(1.5)*math.sin(f*.13)*ss(280,330,f)*(1-ss(390,440,f))
            o.rotation_euler=(sway,math.radians(2)*math.sin(f*.045+1)*(1-ss(310,410,f)),0)
            o.location=(base[0],base[1]+.03*math.sin(f*.06)*(1-ss(300,405,f)),base[2])
            o.keyframe_insert('rotation_euler',frame=f); o.keyframe_insert('location',frame=f)
bl=bpy.data.objects.get('BeaconLight')
if bl and bl.type=='LIGHT':
    if bl.animation_data: bl.animation_data.action=None
    for f in range(1,481,4):
        pulse=.5+.5*math.sin(f*.55)
        stopped=ss(398,425,f)
        bl.data.energy=lerp(60+260*pulse,90,stopped)
        bl.data.color=(lerp(1,.15,stopped),lerp(.12,1,stopped),lerp(.05,.3,stopped))
        bl.data.keyframe_insert('energy',frame=f); bl.data.keyframe_insert('color',frame=f)
        rx,ry,_=robot_pos(f); bl.location=(rx-.85,ry+.32,1.05); bl.keyframe_insert('location',frame=f)
# headlight spot parented to robot
old=bpy.data.objects.get('RobotHeadlight')
if old: bpy.data.objects.remove(old,do_unlink=True)
ld=bpy.data.lights.new('RobotHeadlight','SPOT'); ld.energy=260; ld.color=(1,.85,.6); ld.spot_size=math.radians(42); ld.spot_blend=.5
hl=bpy.data.objects.new('RobotHeadlight',ld); sc.collection.objects.link(hl)
hl.parent=robot; hl.location=(1.05,0,.8); hl.rotation_euler=(math.radians(82),0,math.radians(-90))
# --- fix worker skinning bind (v7 rebuild left meshes unparented at origin) ---
from mathutils import Matrix,Vector
sc.frame_set(1); bpy.context.view_layer.update()
bind={'WORKER_A':Vector((-6.2,-2.45,0)),'WORKER_B':Vector((-2.5,2.45,0))}
for o in list(bpy.data.objects):
    for tag,off in bind.items():
        if o.name.startswith(tag+'_') and o.type=='MESH':
            o.data.transform(o.matrix_world); o.data.transform(Matrix.Translation(off))
            o.parent=bpy.data.objects[tag+'_Rig']
            o.matrix_parent_inverse=Matrix.Translation(-off)
            o.location=(0,0,0); o.rotation_euler=(0,0,0); o.scale=(1,1,1)
print('V10 anim keyed, eevee samples',sc.eevee.taa_render_samples,'motionblur',sc.render.use_motion_blur)
bpy.ops.wm.save_as_mainfile(filepath='/home/hatch/workspace/goals/clawhunt/files/clawhunt-4623/iterations/warehouse_v10.blend')
