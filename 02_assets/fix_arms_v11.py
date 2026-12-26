import bpy, math
# v11: arm direction fix only, on top of v10.
# Diagnosis (probe v10): forearm +rotZ bends BACKWARD (run hands behind back/up),
# brace upperarm 64deg = horizontal at shoulder height, hands floating above rear rail.
# Fix: forearm bends forward (negative, capped), brace arm lowers to ~42deg
# (reach down-forward to rail), abduction 13->6deg in brace. Nothing else touched.
sc = bpy.context.scene
D = math.radians
def ss(a, b, x):
    t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def lerp(a, b, t): return a + (b - a) * t

frames = list(range(1, 481, 4))
# store original arm rotations first
orig = {}
for f in frames:
    sc.frame_set(f); bpy.context.view_layer.update()
    for rn in ('WORKER_A_Rig', 'WORKER_B_Rig'):
        rig = bpy.data.objects[rn]
        for s in ('L', 'R'):
            for part in ('upperarm', 'forearm'):
                orig[(f, rn, part, s)] = tuple(rig.pose.bones[part + '.' + s].rotation_euler)

for f in frames:
    sc.frame_set(f)
    grip = ss(248, 282, f) * (1 - ss(412, 445, f))
    for rn in ('WORKER_A_Rig', 'WORKER_B_Rig'):
        rig = bpy.data.objects[rn]
        for s, sgn in (('L', 1), ('R', -1)):
            ux, uy, uz = orig[(f, rn, 'upperarm', s)]
            arm_deg = -math.degrees(uz)  # positive = forward raise
            # brace: lower horizontal reach to down-forward grip; keep celeb raise (>100)
            if arm_deg < 100:
                arm_deg = lerp(arm_deg, 42.0, grip)
            abduct = lerp(math.degrees(ux), 6.0 * sgn, grip)
            pb = rig.pose.bones['upperarm.' + s]
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = (D(abduct), uy, D(-arm_deg))
            pb.keyframe_insert('rotation_euler', frame=f)
            fx, fy, fz = orig[(f, rn, 'forearm', s)]
            fore_deg = math.degrees(fz)
            # flip bend direction to forward, cap run fold, brace nearly straight push
            fore_new = -min(abs(fore_deg), 62.0) * 0.8
            fore_new = lerp(fore_new, -8.0, grip)
            pb = rig.pose.bones['forearm.' + s]
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = (fx, fy, D(fore_new))
            pb.keyframe_insert('rotation_euler', frame=f)
print('V11 arm fix keyed')
bpy.ops.wm.save_as_mainfile(filepath='/home/hatch/workspace/goals/clawhunt/files/clawhunt-4623/iterations/warehouse_v11.blend')
