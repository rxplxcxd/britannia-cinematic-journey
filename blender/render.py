import bpy, math, sys
sys.path.insert(0, '/tmp/work')
import britannia as B
from mathutils import Vector
B.build()
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24
sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1280, 640
# world sky
w = bpy.data.worlds.new("W"); sc.world = w; w.use_nodes = True
nt = w.node_tree; bg = nt.nodes['Background']
sky = nt.nodes.new('ShaderNodeTexSky')
try: sky.sky_type = 'NISHITA'
except: pass
nt.links.new(sky.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 0.35
sun = bpy.data.objects.new("Sun", bpy.data.lights.new("Sun", 'SUN')); sc.collection.objects.link(sun)
sun.data.energy = 3.5; sun.rotation_euler = (math.radians(55), 0, math.radians(140))
# water
bpy.ops.mesh.primitive_plane_add(size=2000, location=(0, 0, 0))
wat = bpy.context.active_object
m = B.mat('Water', B.srgb('#0b2233'), 0.0, 0.08); wat.data.materials.append(m)
cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam")); sc.collection.objects.link(cam); sc.camera = cam
def shot(name, loc, target, lens=35):
    cam.location = loc; cam.data.lens = lens
    d = Vector(target) - Vector(loc); cam.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    sc.render.filepath = f'/tmp/work/{name}.png'; bpy.ops.render.render(write_still=True)
views = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['side','q_bow','q_stern','close']
V = {
 'side':   ((150, 0, 12), (0, 0, 10), 35),
 'q_bow':  ((95, -110, 22), (0, -10, 9), 35),
 'q_stern':((80, 95, 18), (0, 5, 9), 35),
 'close':  ((22, -25, 6), (6, -8, 5), 28),
 'top':    ((0, 0, 220), (0, 0.01, 0), 35),
}
for v in views: shot(v, *V[v])
print("DONE")
