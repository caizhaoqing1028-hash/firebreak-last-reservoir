"""Run in Blender with -- <path to a sand3d checkout> to rebuild the valley trees."""
import json
import math
from pathlib import Path
import random
import struct
import sys
from functools import lru_cache

from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(sys.argv[sys.argv.index("--") + 1]).resolve() / "src"))
import sand3d as s3d

s3d.empty_scene()
s3d.units("m")
target = Path(__file__).resolve().parents[1] / "game" / "assets" / "trees.glb"
target.parent.mkdir(parents=True, exist_ok=True)
rng = random.Random(2837)
tau = 2 * math.pi
trees = {}


@lru_cache(None)
def form(sides, taper):
    """Triangulate a unit sand3d solid once. Reuse its topology for whorls and limbs."""
    with s3d.facets(sides):
        if taper is None:
            obj = s3d.sphere("Crown", 2)
        else:
            obj = s3d.cone("Branch", 2, 1, taper * 2)
    mesh = obj.data
    mesh.calc_loop_triangles()
    verts = [v.co.copy() for v in mesh.vertices]
    faces = [tuple(f.vertices) for f in mesh.loop_triangles]
    return verts, faces


def paint(name, verts, faces, rgb, shadow=.48):
    low = min(p.z for p in verts)
    span = max(p.z for p in verts) - low
    for face in faces:
        tone = rng.uniform(.84, 1.07)
        for index in face:
            x, y, z = verts[index]
            t = (z - low) / span
            power = (shadow + (1 - shadow) * t) * tone
            tint = (power * (.76 + .24*t), power, power * (1.18 - .30*t))
            color = tuple(round(255 * min(1, a*b)) for a, b in zip(rgb, tint))
            trees.setdefault(name, []).append(((x, z, -y), color))


def branch(name, start, end, radius, color, taper=.46, sides=5):
    points, faces = form(sides, taper)
    origin = Vector(start)
    delta = Vector(end) - origin
    rotation = Vector((0, 0, 1)).rotation_difference(delta.normalized())
    verts = [origin + rotation @ Vector((x*radius, y*radius, z*delta.length)) for x, y, z in points]
    paint(name, verts, faces, color, .62)


def whorl(name, offset, zbase, radius, height, phase, color, sides=12):
    points, faces = form(sides, 0)
    verts = []
    for x, y, z in points:
        angle = math.atan2(y, x)
        lobe = round(sides*angle/tau) % 2
        radius_at = radius * (1-.31*lobe) * rng.uniform(.89, 1.09)
        x1 = math.cos(phase+angle)*radius_at*(1-z)
        y1 = math.sin(phase+angle)*radius_at*(1-z)
        drop = (1-z) * (.15*height*lobe + rng.uniform(-.13, .19))
        verts.append(Vector((offset[0]+x1, offset[1]+y1, zbase+z*height+drop)))
    paint(name, verts, faces, color)


def cluster(name, center, radii, color):
    points, faces = form(6, None)
    verts = []
    for x, y, z in points:
        k = rng.uniform(.86, 1.14)
        verts.append(Vector((center[0]+x*radii[0]*k, center[1]+y*radii[1]*k, center[2]+(z-1)*radii[2]*k)))
    paint(name, verts, faces, color, .32)


def circular(a, r, z):
    return r*math.cos(a), r*math.sin(a), z


bark = (.21, .104, .047)
branch("Spruce", (0, 0, -1), (.1, 0, 8.95), .32, bark, .18, 7)
for j in range(6):
    whorl("Spruce", (.02*j, 0), 1.48+j*1.195, 2.18-.25*j, 3.55-.19*j,
          j*.82, (.103+j*.017, .34+j*.043, .195+j*.013))
    if j < 4:
        for k in range(3):
            a = j*1.75+tau*k/3
            offset = circular(a, 1.45-.22*j, 0)
            whorl("Spruce", offset, 1.31+j*1.31, .97-.11*j, 1.76, a, (.16, .40, .18), 6)

branch("StonePine", (0, 0, -.94), (.51, 0, 5.8), .48, bark, .49, 6)
branch("StonePine", (.49, 0, 5.7), (-.15, .4, 8.72), .28, bark)
for i in range(7):
    z = 3.8+i*.59
    point = circular(i*2.4, 1.93-i*.16, z+1.45)
    branch("StonePine", (.38, 0, z-.7), point, .19, bark)
    whorl("StonePine", point, z+.57, 1.91-i*.095, 2.17, .81*i, (.22, .42+i*.024, .15), 10)
whorl("StonePine", (-.18, .42), 7.67, 1.75, 2.62, .46, (.29, .61, .21))

branch("Maple", (0, 0, -.96), (-.33, .12, 6.7), .49, bark, .42, 6)
for i in range(6):
    point = circular(i*2.4, 2.36-.15*i, 5.42+.53*i)
    branch("Maple", (-.16, 0, 2.72+i*.41), point, .22, bark)
    cluster("Maple", point, (1.98, 2.04, 2.29), (.99, .41+.079*i, .09))
cluster("Maple", (0, .12, 8.19), (2.46, 2.63, 2.38), (1., .83, .16))

charcoal = (.081, .058, .058)
branch("Snag", (0, 0, -1.14), (.23, .16, 5.54), .49, charcoal, .66, 7)
branch("Snag", (.23, .16, 5.39), (-.13, 0, 9.65), .32, (.128, .085, .063), .28, 6)
for i in range(8):
    a, z = i*2.38, 2.65+.67*i
    elbow = circular(a, 1.48-.08*i, z+.86)
    point = circular(a-.1, 1.86-.055*i, z+2.24)
    branch("Snag", (.12, .13, z), elbow, .19, charcoal, .64, 4)
    branch("Snag", elbow, point, .13, (.26, .093, .033), .18, 4)
    if i % 2:
        branch("Snag", elbow, circular(a+.53, 2.35, z+1.22), .091, charcoal, .16, 4)

# A small GLB subset with four identity nodes, flat triangles and linear vertex colours.
binary = bytearray()
doc = {"asset": {"version": "2.0", "generator": "Firebreak / sand3d " + s3d.__version__},
       "scene": 0, "scenes": [{"nodes": list(range(len(trees)))}], "nodes": [],
       "meshes": [], "accessors": [], "bufferViews": []}
for mesh_id, (name, rows) in enumerate(trees.items()):
    doc["nodes"].append({"mesh": mesh_id, "name": name})
    attrs = {}
    for field, kind, fmt, column in (("POSITION", 5126, "<fff", 0), ("COLOR_0", 5121, "<BBBx", 1)):
        start = len(binary)
        data = [row[column] for row in rows]
        for v in data:
            binary.extend(struct.pack(fmt, *v))
        view = {"buffer": 0, "byteOffset": start, "byteLength": len(binary)-start,
                "byteStride": struct.calcsize(fmt), "target": 34962}
        entry = {"bufferView": len(doc["bufferViews"]), "componentType": kind, "count": len(rows), "type": "VEC3"}
        if column == 0:
            entry["min"] = [min(axis) for axis in zip(*data)]
            entry["max"] = [max(axis) for axis in zip(*data)]
        else:
            entry["normalized"] = True
        attrs[field] = len(doc["accessors"])
        doc["accessors"].append(entry)
        doc["bufferViews"].append(view)
    doc["meshes"].append({"name": name, "primitives": [{"attributes": attrs, "mode": 4}]})
    print(name, len(rows)//3, "triangles")
doc["buffers"] = [{"byteLength": len(binary)}]
header = json.dumps(doc, separators=(",", ":")).encode()
header += b" " * (-len(header) % 4)
glb = struct.pack("<4sIIII", b"glTF", 2, 28+len(header)+len(binary), len(header), 0x4E4F534A)
target.write_bytes(glb + header + struct.pack("<II", len(binary), 0x004E4942) + binary)
print(s3d.__version__, s3d.fingerprint(), target, target.stat().st_size)
