"""Original Radiance terrain and miniature models. Render with tools/radiance.sh."""

import json
import os
import random
import re
import sys
from math import cos, sin, pi, hypot
from random import choice as pick, uniform as U

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(__file__))
from dusk import box, camera, cyl, finish, light, mesh, pole, sc, sy, world

# Warm key, blue sky fill and a broad, cool rim on the shaded side.
world.color = (0.34, 0.49, 0.74)
sun = next(l for l in bpy.data.lights if l.type == "SUN")
sun.energy, sun.angle = 3.35, 0.18
sun.color = (1, 0.87, 0.68)
sc.cycles.samples = 6
sc.cycles.max_bounces = 1
sc.view_settings.view_transform = "Khronos PBR Neutral"
sc.view_settings.look = "None"
sc.view_settings.exposure = -0.28

# Use solid colours on the facets. Variation is authored in geometry and palettes.
import dusk


def enamel(c):
    if c not in dusk.mats:
        mat = bpy.data.materials.new(c)
        mat.use_nodes = True
        bs = mat.node_tree.nodes.get("Principled BSDF")
        rgb = tuple((int(c[i : i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4)) + (1,)
        bs.inputs["Base Color"].default_value = rgb
        bs.inputs["Roughness"].default_value = 0.74
        if c.endswith("+"):
            mat.cycles.emission_sampling = "NONE"
            bs.inputs["Emission Color"].default_value = rgb
            bs.inputs["Emission Strength"].default_value = 1.55
        if c in ("ffc452", "bad8ef"):
            bs.inputs["Metallic"].default_value = 0.45
            bs.inputs["Roughness"].default_value = 0.35
        dusk.mats[c] = (len(dusk.mats), mat)
    return dusk.mats[c][0]


dusk.surface = enamel

gold, honey, bronze = "ffc452", "ffee9a", "b5632b"
timber, oak, pine = "532b33", "965233", "cf8452"
iron, steel, ivory = "1b203c", "bad8ef", "ffedba"
lamp, coral, sky = "ffa327+", "dd292f", "45eafe+"
slates = ["253565", "304984", "3468aa", "4c90c2"]
masonry = ["a68f89", "c7b2a1", "ddd1b9", "a8a4a3"]


def gem(x, y, z, r, h, c, n=6):
    cyl(x, y, z, 0.2, 0.42 * h, c, n, r)
    cyl(x, y, z + 0.42 * h, r, 0.58 * h, c, n, 0.15)


def dome(x, y, z, r, h, c, n=8):
    # Irregular faceted ellipsoids for canopies and clouds of moss.
    rows, faces = [], []
    for j, (size, dz) in enumerate(((0.6, -0.8), (1, -0.2), (0.85, 0.5), (0.36, 0.91))):
        for i in range(n):
            a = (i + 0.5 * (j % 2)) * 2 * pi / n
            w = r * size * U(0.84, 1.16)
            rows.append((x + w * cos(a), y + w * sin(a), z + h * (dz + U(-0.08, 0.08))))
            if j:
                a, b = (j - 1) * n + i, (j - 1) * n + (i + 1) % n
                faces.extend([(a, b, a + n), (b, b + n, a + n)])
    mesh(rows, faces + [tuple(reversed(range(n))), tuple(range(3 * n, 4 * n))], c)


def spire(x, y, z, r, h, colors):
    for j, c in enumerate(colors):
        n = len(colors)
        cyl(
            x,
            y,
            z + j * h / n,
            r * (1 - j / n),
            h / n + 1,
            c,
            12,
            max(0.3, r * (0.81 - (j + 1) * 0.81 / n)),
        )
    cyl(x, y, z + h, 1.8, 6, gold, 8, 0.5)


def castle(level):
    # Gate at x=210 aligned with the end of every lane.
    y = -505 / sy
    roofs = [
        slates,
        ["14435e", "19628d", "268eac", "8eeafa"],
        ["541634", "9e2140", "c02e3a", "ef5b29"],
        ["79302e", "bd4225", "ed5724", "ff9526"],
        slates,
        ["412148", "71355b", "ad4251", "de4430"],
        ["134442", "136458", "1e9173", "6cba69"],
        ["2d246a", "563897", "8543bd", "cf75eb"],
        slates,
        ["681925", "a52321", "df481a", "ff9322"],
        ["076e79", "0fa29c", "2ebcb5", "facc58"],
        ["681c47", "a72e5e", "e4547f", "ff9c95"],
        ["1c3557", "29577c", "427c8b", "9be6d8"],
        ["364991", "2d80dd", "62d2ff", "d4ecff"],
        ["421932", "7d1828", "c13324", "f56822"],
        ["034439", "007d69", "03ba76", "ffd650"],
        ["3b1b61", "612886", "9e4fea", "edbffa"],
        ["543428", "9d5030", "c96926", "ffc165"],
        ["123156", "236588", "68d1c7", "e0fffe"],
        ["271a44", "552459", "812078", "fb5ee4"],
    ][level]
    box(210, y, -2, 435, 32, 44, "625469")
    for i in range(5):
        for j in range(29):
            box(j * 16 + i % 2 * 8, y - 16, 1 + i * 8, 15.6, 4, 7.6, pick(masonry))
    for z, c in ((8, "817276"), (33, iron), (36, gold), (43, ivory)):
        box(210, y, z, 440, 38, 3, c)
    for i in range(27):
        box(i * 16, y, 46, 10, 34, 9, "d3c4ad")
        box(i * 16, y, 55, 12, 36, 2, ivory)
    for x in (38, 128, 178, 242, 292, 382):
        gate = x in (178, 242)
        r, h = (15, 52) if gate else (22, 69)
        cyl(x, y, -2, r, h + 2, "857283", 16)
        for i in range(7):
            a = i * pi / 6
            u, v = x + r * cos(a), y - r * sin(a)
            cyl(u, v, 1, 3, h - 12, "d1c0a7", 6, 2.5)
        for z, c, t in [(3, iron, 5), (10, bronze, 4), (h - 12, ivory, 4), (h - 6, iron, 6), (h, gold, 3)]:
            cyl(x, y, z, r + 3, t, c, 16)
        for dx in (-0.5, 0.5):
            u, v = x + r * dx, y - 0.9 * r
            box(u, v - 1, h - 32, 6, 4, 16, iron)
            box(u, v - 3, h - 29, 3, 2, 12, lamp)
        if gate:
            for j in range(8):
                a = j * pi / 4
                cyl(x + 14 * cos(a), y + 14 * sin(a), h + 3, 4, 8, ivory, 5)
            cyl(x, y, h + 3, 10, 5, iron)
            gem(x, y, h + 7, 6, 16, lamp)
        else:
            if level in (10, 12, 17):
                # Bulb-shaped observatories with a gilt finial.
                for j in range(8):
                    r1, r2 = (23, 26, 27, 26, 23, 18, 12, 6, 2)[j : j + 2]
                    cyl(x, y, h + 3 + 5 * j, r1, 5, roofs[j // 2], 16, r2)
                cyl(x, y, h + 10, 27.5, 2, gold, 16)
                gem(x, y, h + 42, 4, 10, gold)
            elif level in (11, 15, 18):
                # Stacked pavilion roofs.
                for j in range(3):
                    cyl(x, y, h + 3 + 13 * j, 30 - j * 6, 13, roofs[j], 8, 13 - j * 5)
                    cyl(x, y, h + 2 + 13 * j, 31 - j * 6, 2, gold, 8)
                gem(x, y, h + 40, 4, 10, gold)
            elif level >= 10:
                cyl(x, y, h + 3, 25, 6, roofs[0], 10)
                for i in range(8):
                    a = pi * i / 4
                    cyl(x + 18 * cos(a), y + 18 * sin(a), h + 8, 6, 23, roofs[2], 5, 0.1)
                gem(x, y, h + 6, 13, 40, roofs[3] + "+")
            else:
                spire(x, y, h + 3, 30, 43, roofs)
            cyl(x, y, h + 45, 1.1, 16, gold)
            mesh(
                [
                    (x, y, h + 61),
                    (x + 10, y + 1, h + 60),
                    (x + 21, y - 2, h + 56),
                    (x + 11, y, h + 51),
                    (x, y, h + 52),
                ],
                [(0, 1, 3, 4), (1, 2, 3)],
                coral,
            )
    box(210, y - 20, 0, 39, 5, 40, iron)
    for j in range(9):
        box(194 + j * 4, y - 24, 0, 3.6, 4, 28 + 9 * sin(j * pi / 8), oak if j % 2 else timber)
    for z in (7, 22):
        box(210, y - 27, z, 38, 3, 3, iron)
        for x in (196, 203, 217, 224):
            box(x, y - 29, z + 1, 2, 1, 2, gold)
    for j in range(13):
        a = j * pi / 12
        x, z = 210 + 21 * cos(a), 26 + 14 * sin(a)
        cyl(x, y - 25, z, 4, 7, gold if j == 6 else ivory, 6)


# turf, road, water, ripples, rock, canopy from shade to sun
lands = [
    "58914a e3ac6d 128db5 70edff 516772 135542 248044 67ae35 b2ce46",
    "a9d6ee b6b4be 2269ac 80eaff 3b5286 123b5b 1f6380 95d5f6 f5fcff",
    "5b3542 cd7350 e8360b ffc728 382036 6b183d be3244 e45a21 ffc82e",
    "b98138 e8b771 137f93 6ffbdf 844448 9d2537 e84717 ff8314 ffd329",
    "dce8f4 94adbd 195097 51efef 44508c 18386d 285589 88bde6 ffffff",
    "764039 d48e5c c52022 ff8b22 371d34 7b1c33 b3262d fb641c ffa921",
    "2b6946 c99859 12675f 4eeaba 3b4652 103f36 126953 39934a bccc32",
    "315373 9281ad 23399b 16dfef 35335c 1a3969 2267a0 7b42af dc79e8",
    "6daac9 d1d4cb 0d559d 41ebff 395684 0c4871 318daa bbeaff f9fcff",
    "56344c c18459 f14514 ffd537 371e3e 672340 a32446 c84137 ffab25",
    "e7a758 b86d41 00958c 79fff4 a7533d 0b5746 358553 47b469 e9d762",
    "6c875a f9cb9b 146e81 7fd9cb 575768 98294e ce3a62 ff7390 ffc6c3",
    "317e71 ccb388 1c4672 62ffe0 405562 174e48 2c7f6c 87c772 d2d24e",
    "557fa4 e3edfb 1d458f 71ecff 273c79 233483 4184c7 49c5ff e4ffff",
    "4d2933 a77958 f55503 ffd82a 291f31 4a1632 872631 da5220 fa9f29",
    "19634a e8b46c 058376 b7ffe5 395053 124139 07786d 58c94d d2ef8a",
    "27275d 917da8 52147c 70c2ff 221b3d 2d1763 533596 c960d6 64dcff",
    "ae482a f7bc6b 274b73 7ee5f4 732838 7c2732 a34524 e38e3d f5b943",
    "d1ecdf 7296a8 12425c 62ffcd 39566b 113f59 136474 61d8c4 dffef5",
    "2b143b 966281 d2149b ffb7f0 27112b 431c4f 762665 cb337b fc68f3",
]


def grove(x, y, r, level, colors):
    snow = level in (1, 4, 8, 13, 18)
    if level in (10, 12, 15):
        # Splayed palm fronds.
        h = 2 * r
        cyl(x, y, -1, r * 0.19, h + 1, oak, 7, r * 0.1)
        for j in range(9):
            a = j * 2 * pi / 9
            w = r * U(0.89, 1.33)
            z = h + U(0.17, 0.72) * r
            tip = (x + w * cos(a), y + w * sin(a), h - U(0, 0.52) * r)

            def blade(side):
                return (
                    x + 0.6 * w * cos(a) - side * 0.24 * w * sin(a),
                    y + 0.6 * w * sin(a) + side * 0.24 * w * cos(a),
                    z,
                )

            mesh(
                [(x, y, h), blade(-1), blade(0), blade(1), tip],
                [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)],
                pick(colors[:3]),
            )
        return
    if level in (13, 16):
        for j in range(4):
            a = j * pi / 2
            p = Vector((x, y, 0))
            q = Vector((x + 0.56 * r * cos(a), y + 0.56 * r * sin(a), r * U(0.8, 1.8)))
            pole(p, q, r * 0.4, colors[j % 2], 5, r * 0.33)
            pole(q, q + (q - p) * 0.37, r * 0.33, colors[2 + j % 2], 5, 0.1)
        return
    if level == 17:
        w = r
        for j in range(4):
            cyl(x, y, j * 0.63 * r, w, 0.65 * r, colors[j], 7, w * 0.86, 0.16)
            w *= 0.82
        return
    if level in (2, 5, 9, 14, 19):
        for side in (-0.65, 0, 0.65):
            h = r * U(1.1, 2.6)
            cyl(x + side * r, y, 0, r * 0.6, h, pick(["42203b", "2c2336", "593046"]), 6, r * 0.44, 0.12)
            if not side:
                gem(x, y, h, r * 0.35, r * 1.2, "f257ed+" if level == 19 else "ff6022+")
        return
    cyl(x, y, -1, r * 0.23, r * 1.9, timber, 7, r * 0.11)
    if snow or (level == 0 and random.random() < 0.24):
        for j in range(4):
            w = r * (1 - j * 0.17)
            z = r * (0.56 + j * 0.58)
            cyl(x, y, z, w, r * 1.25, colors[min(j, 1 if snow else 2)], 9, 0.14, 0.17)
            if snow:
                cyl(x, y, z + 0.22 * r, w * 0.88, r * 1.13, colors[2 + j % 2], 9, 0.18, 0.13)
    else:
        for i in range(6):
            a = i * 2.51
            u, v = x + r * 0.61 * cos(a), y + r * 0.61 * sin(a)
            h = r * U(1, 1.8)
            pole((x, y, r * 0.6), (u, v, h), r * 0.14, timber, 5, r * 0.07)
            dome(u, v, h, 0.69 * r, 0.66 * r, colors[i % 2])
        for i in range(3):
            a = i * 2.09
            dome(
                x + r * 0.42 * cos(a),
                y + r * 0.45 * sin(a),
                r * 1.98,
                0.72 * r,
                0.68 * r,
                colors[2 if i != 1 else 1],
            )
        dome(x - r * 0.14, y + r * 0.08, r * 2.47, 0.6 * r, 0.39 * r, pick(colors[2:]))


def windmill(x, y):
    cyl(x, y, 0, 16, 42, "f3d296", 12, 11)
    for z, r in [(4, 16), (18, 15), (35, 13), (40, 15)]:
        cyl(x, y, z, r, 3, timber)
    spire(x, y, 43, 20, 19, ["92272b", "db3723", "f65a20"])
    box(x, y - 15, 0, 9, 4, 14, timber)
    box(x, y - 17, 5, 4, 2, 5, lamp)
    pole((x, y, 41), (x, y - 20, 41), 4, bronze)


def sanctuary(x, y, level):
    cold = level in (1, 4, 8, 13, 18)
    c = sky if cold else "ff6d19+" if level in (2, 5, 9, 14, 19) else "c37bff+"
    for j in range(3):
        cyl(x, y, j * 3, 23 - j * 3, 3, masonry[j], 8)
    for side in (-1, 1):
        u = x + side * 14
        cyl(u, y, 9, 6, 29, iron, 6, 4)
        for z in (11, 28, 37):
            cyl(u, y, z, 6, 3, gold, 6)
        pole((u, y, 39), (x, y, 52), 4, ivory, 6, 2)
    gem(x, y, 15, 8, 26, c)
    light("POINT", (x, y - 7, 27), (0.2, 0.8, 1) if cold else (1, 0.28, 0.15), 5300, 6)


def terrain(level):
    random.seed(256 + level)
    with open("dist/maps.js") as f:
        source = f.read()
    data = source.split("const maps = ")[1].split(";")[0]
    field = json.loads(re.sub(r",\s*([}\]])", r"\1", re.sub(r"(\w+):", r'"\1":', data)))[level]
    depths = json.loads(source.split("const depths = ")[1].split(";")[0])

    def lane(path, v):
        for i in range(1, len(depths)):
            if v <= depths[i]:
                return path[i - 1] + (path[i] - path[i - 1]) * max(0, v - depths[i - 1]) / (
                    depths[i] - depths[i - 1]
                )
        return 210

    def gap(x, v):
        return min(abs(x - lane(path, v)) for path in field["lanes"])

    def river(x):
        return field["river"] + 9 * sin(0.027 * x + level) + 6 * cos(0.051 * x)

    def bank(x):
        return 22 + 5 * cos(0.067 * x + level)

    lava = level in (2, 5, 9, 14, 19)
    snow = level in (1, 4, 8, 13, 18)
    turf, road, water, foam, rock, *colors = lands[level].split()
    camera(420, 530, "map" + str(level))
    box(210, -300, -16, 600, 1000, 11, water + "+" if lava else water)
    for side in (-1, 1):
        # Broken stone ledges above a continuous winding river.
        for x in range(-30, 460, 6):

            def edge(t):
                return -(river(t) + side * bank(t)) / sy

            far = -840 if side == 1 else 140
            mesh(
                [
                    (x, far, 0),
                    (x + 6, far, 0),
                    (x + 6, edge(x + 6), 0),
                    (x, edge(x), 0),
                    (x, edge(x), -9),
                    (x + 6, edge(x + 6), -9),
                ],
                [(0, 1, 2, 3)],
                turf,
            )
            box(x + 3, edge(x), -7, 7, 10, 6, rock)
            if gap(x, river(x)) > 22:
                dome(x, edge(x), -1, U(3, 8), U(2, 6), pick([rock, *colors[:1]]))
                if not lava:
                    dome(x, edge(x), 2, U(2, 5), 2, pick(colors[1:3]))
    for _ in range(340):
        x = U(-10, 430)
        v = river(x) + U(-0.94, 0.94) * bank(x)
        box(
            x,
            -v / sy,
            -5,
            U(1, 18),
            U(0.3, 2),
            U(0.2, 0.7),
            pick([foam, water, foam + "+" if lava else "c2f3ff"]),
            U(-0.15, 0.15),
        )
    # Lane ribbons share the exact center line with the enemy simulation.
    for k, path in enumerate(field["lanes"]):
        for i in range(-3, 97):
            v = i * 5
            x = lane(path, v)
            nx = lane(path, v + 5)
            j = abs(v - river(x))
            cross = j < bank(x) + 5
            z = 0.28 + 0.12 * k
            # Offset shared bridge decks at forks to avoid coincident faces.
            for width, col, dz in [(22, rock if cross else oak, 0), (19, road, 0.03)]:
                mesh(
                    [
                        (x - width, -v / sy, z + dz),
                        (nx - width, -(v + 5) / sy, z + dz),
                        (nx + width, -(v + 5) / sy, z + dz),
                        (x + width, -v / sy, z + dz),
                    ],
                    [(0, 1, 2, 3)],
                    col,
                )
            if cross:
                box(
                    (nx + x) / 2,
                    -(v + 2.5) / sy,
                    1 + k * 0.21,
                    45,
                    6.2,
                    1,
                    pick([oak, pine, "ad6742"]),
                    U(-0.02, 0.02),
                )
            else:
                for t in range(4):
                    u = x + U(-17, 17)
                    cyl(
                        u,
                        -(v + U(0, 5)) / sy,
                        z + 0.06,
                        U(0.55, 2.4),
                        0.16 + 0.027 * t,
                        pick([road, ivory if snow else "edbd80", road]),
                        5,
                    )
            for side in (-1, 1):
                u = x + side * 21
                if gap(u, v) < 19:
                    continue
                if cross:
                    pole(
                        (u, -v / sy, 4 + k * 0.3),
                        (nx + side * 21, -(v + 5) / sy, 4 + k * 0.3),
                        2.1,
                        timber,
                        6,
                    )
                    if i % 3 == 0:
                        cyl(u, -v / sy, k * 0.3, 2.6, 10, timber, 8)
                        cyl(u, -v / sy, 7 + k * 0.3, 2.7, 2, gold, 8)
                elif i % 2 == 0:
                    cyl(u + U(-2, 2), -v / sy, 0, U(2, 4), U(1, 3), pick([rock, *masonry[:2]]), 6, 1, 0.3)
    # Worn paving stones and faint wheel ruts.
    rng = random.Random(45 + level)
    pavement = [
        "cf955a",
        "a5a8b4",
        "c46148",
        "dba561",
        "889eac",
        "c88150",
        "b4884e",
        "8273a1",
        "bec7bd",
        "ad7454",
        "a45934",
        "e1b689",
        "ac9264",
        "c7e2f8",
        "915d42",
        "d0994c",
        "82659c",
        "e6a355",
        "618296",
        "804364",
    ][level]
    for k, path in enumerate(field["lanes"]):
        for v in range(0, 467, 6):
            x = lane(path, v)
            if abs(v - river(x)) < bank(x) + 4:
                continue
            for side in (-1, 1):
                u = x + side * rng.uniform(7, 15)
                if gap(u, v) < 6:
                    continue
                if rng.random() < 0.72:
                    box(
                        u,
                        -v / sy,
                        0.78 + 0.1 * k,
                        rng.uniform(3, 8),
                        rng.uniform(3, 7),
                        0.22 + v * 0.0005,
                        pavement,
                        rng.uniform(-0.17, 0.17),
                    )
    # Protected footprints keep landmarks and trees clear of all build sites.
    occupied = [(x, y, 26) for x, y in field["sites"]]

    def clear(x, v, r):
        return (
            gap(x, v) > r + 20
            and abs(v - river(x)) > bank(x) + 0.8 * r
            and all(hypot(x - a, v - b) > 0.88 * (r + w) for a, b, w in occupied)
        )

    mill = None
    for n in range(2):
        options = [
            (x, v)
            for x in range(30, 395, 7)
            for v in range(66, 391, 8)
            if clear(x, v, 29) and gap(x, v - 22) > 42 and (x < 210) == (n == 0)
        ]
        if not options:
            continue
        x, v = pick(options)
        occupied.append((x, v - 4, 43))
        if level in (10, 12, 17):
            y = -v / sy
            for j in range(4):
                box(x, y, j * 5, 40 - j * 6, 40 - j * 6, 5, masonry[j])
            cyl(x, y, 20, 12, 23, bronze, 4, 7)
            cyl(x, y, 43, 8, 12, gold, 4, 0.1)
            gem(x, y - 9, 25, 3, 10, sky)
        elif level in (11, 15, 18):
            y = -v / sy
            for dx in (-12, 12):
                cyl(x + dx, y, 0, 4, 36, coral, 8)
                cyl(x + dx, y, 0, 6, 8, iron)
            for z in (24, 35):
                box(x, y, z, 44, 6, 4, coral)
            box(x, y, 39, 50, 10, 4, iron)
            box(x, y - 4, 22, 9, 4, 16, gold)
        elif n == 0 and level in (0, 3, 6):
            windmill(x, -v / sy)
            mill = [x, round(v + 20 * sy - 41 * cos(dusk.elev), 1)]
        elif n == 1 and level in (0, 3, 6, 7):
            dusk.house(x, -v / sy, 1.14)
        else:
            sanctuary(x, -v / sy, level)
    for i in range(1100):
        x, v = U(-14, 434), U(-5, 470)
        r = U(9, 18) if i < 510 else U(4, 9)
        if not clear(x, v, r) or gap(x, v - r * 1.24) < r + 17:
            continue
        occupied.append((x, v - r * 0.35, r * 0.81))
        y = -v / sy
        if i < 510 and r > 8:
            grove(x, y, r, level, colors)
        else:
            dome(x, y, 1, r, r * 0.7, rock if i % 3 == 0 else pick(colors[:2]))
            dome(x - 1, y, r * 0.51, r * 0.86, r * 0.35, colors[3] if snow else pick(colors[1:]))
    for i in range(1400):
        x, v = U(-5, 425), U(-5, 455)
        if gap(x, v) < 23 or abs(v - river(x)) < bank(x):
            continue
        y = -v / sy
        if i % 5 == 0:
            for j in range(3):
                cyl(
                    x + U(-4, 4), y + U(-3, 3), 0, U(1, 3), U(1, 3), pick([rock, *colors[:2]]), 6, 0.5, 0.35
                )
        elif i % 4 == 0:
            for j in range(5):
                cyl(
                    x + U(-5, 5),
                    y + U(-4, 4),
                    0,
                    U(0.6, 1.7),
                    U(1, 4),
                    pick([ivory, colors[3], gold] if not snow else ["f4ffff", sky]),
                    5,
                )
        else:
            for j in range(4):
                pole((x, y, 0), (x + U(-4, 4), y + U(-3, 3), U(2, 6)), 1.2, pick(colors[1:]), 4, 0.1)
    # The same anchors are used by the canvas for lanterns and sails.
    for path in field["lanes"]:
        for v in (104, 256, 355):
            x = lane(path, v) + (-26 if path[0] < 210 else 26)
            if gap(x, v) < 19 or any(hypot(x - a, v - b) < 26 for a, b in field["sites"]):
                continue
            y = -v / sy
            cyl(x, y, -5, 2, 18, timber)
            cyl(x, y, 10, 4, 2, iron, 6)
            cyl(x, y, 12, 3, 6, lamp, 6)
            cyl(x, y, 18, 5, 5, iron, 6, 0.4)
            light("POINT", (x, y, 14), (1, 0.32, 0.04), 2200, 4)
    assert mill == field.get("mill"), "Update mill in maps.js to " + str(mill)
    castle(level)
    finish()


target = sys.argv[-1]
if target.startswith("land"):
    terrain(int(target[4:]))


# Tower rows follow legendRows in art.js. The rear half of the plinth is kept
# low so the weapon remains visible even at phone scale.
def bastion(x, y, k, tier):
    royal = tier == 8
    t = min(5, tier)
    r = 15 + t
    h = 14 + t * 3 + (3 if royal else 0)
    stone = ["947f75", "c3afa3", "d3c4b4", "c5c3b6", "ffecb2"][t - 1]
    accent = ["c92725", "df3d13", "1167db", "07844d", "7523bb", "729e0b", "5e1979", "237640", "ffc932"][k]
    aura = ["ff9323+", "ff3c0b+", sky, "47ffa4+", "fb5dff+", "c7ff1b+", "bf53ff+", "9cff45+", "ffdf65+"][k]
    frame = gold if t >= 3 else bronze if t == 2 else oak
    base = timber if k in (0, 3, 7) else iron
    cyl(x, y, 0, r + 3, 5, iron, 10)
    cyl(x, y, 4, r + 2, 3, frame, 10)
    cyl(x, y, 7, r, h - 5, base if t == 1 else stone, 10, r - 3)
    for j in range(8):
        a = pi * j / 4 + pi / 8
        u, v = x + r * cos(a), y + r * sin(a)
        pole((u, v, 3), (u - 3 * cos(a), v - 3 * sin(a), h), 2.6, base, 6, 2)
        if t > 1:
            cyl(u, v, 4, 3, t + 2, frame, 6)
    for z, w, d, c in [(h - 3, r, 4, base), (h, r + 3, 4, frame), (h + 3, r + 1, 3, iron)]:
        cyl(x, y, z, w, d, c, 12)
    if t >= 3:
        for j in range(8):
            a = pi * j / 4 + pi / 8
            u, v = x + r * cos(a), y + r * sin(a)
            cyl(u, v, h + 5, 3, 6, accent if t == 3 else frame, 5, 2.5)
            if t >= 5:
                cyl(u, v, h + 11, 2.7, 6, ivory, 5, 0.1)
    for side in (-1, 1):
        box(x + side * 9, y - r + 3, 8, 3, 3, h - 10, lamp if k in (0, 1, 3) else aura)
    box(x, y - r, 6, 10, 3, h - 5, accent)
    gem(x, y - r - 2, h * 0.5, 3, 8, aura)
    if t >= 4:
        for side in (-1, 1):
            u = x + side * r
            cyl(u, y, 0, 5, 6, frame, 8)
            cyl(u, y, 6, 4, h + 2, base, 8)
            cyl(u, y, h + 8, 5, 3, frame, 8)
            cyl(u, y, h + 11, 5, t * 2, accent, 7, 0.1)
    h += 6
    if k == 0:
        # Ranger lookout with scalloped vermilion shingles.
        for side in (-1, 1):
            cyl(x + side * 10, y - 6, h, 2, 12, frame)
            box(x + side * 5, y - 6, h + 1, 2, 4, 6, lamp)
        cyl(x, y, h, 8, 13, timber)
        spire(x, y, h + 9, r + 6, 20 + t * 2, ["991735", "d52b25", "f1521d", "ff9327"][: min(4, 2 + t)])
        for j in range(8):
            a = j * pi / 4
            pole(
                (x + (r + 6) * cos(a), y + (r + 6) * sin(a), h + 9),
                (x, y, h + 30 + t * 2),
                0.95,
                frame if t >= 3 else timber,
                5,
                0.4,
            )
        cyl(x, y, h + 28 + t * 2, 1, 11, gold)
        box(x + 6, y, h + 32 + t * 2, 12, 2, 7, coral)
    elif k == 1:
        # Mortar with a recessed bore, trunnions and hot shot.
        for side in (-1, 1):
            pole((x + side * 8, y, h + 5), (x + side * 15, y, h + 5), 7, oak, 10)
            pole((x + side * 14, y, h + 5), (x + side * 17, y, h + 5), 4, frame, 10)
        for offset in [-8, 8] if t == 5 else [0]:
            p = Vector((x + offset, y + 4, h + 5))
            d = Vector((0.52, -0.38, 0.77))
            w = 7 if t == 5 else 10
            pole(p - d * 5, p + d * 25, w + 1, iron, 16, w - 1)
            for n in (0, 12, 23):
                pole(p + d * n, p + d * (n + 3), w + 1, frame, 16)
            pole(p + d * 26, p + d * 27, w - 1, "391726", 16)
            pole(p + d * 27, p + d * 27.4, w - 3, "ff5321+" if t > 2 else "0b0a19", 16)
        for u in (-8, 0, 8):
            dome(x + u, y - 9, h + 3, 4, 5, "e33718")
    elif k == 2:
        for j in (-1, 1):
            p = Vector((x + j * 7, y, h))
            q = Vector((x + j * (14 + t), y + 3, h + 17 + t * 2))
            pole(p, q, 4, "24b6f7", 5, 7)
            pole(q, q + (q - p) * 0.51, 7, sky, 5, 0.1)
        cyl(x, y - 4, h, 4, 15, "0067d9", 6, 10)
        cyl(x, y - 4, h + 15, 10, 18 + t * 2, "52dcff", 6, 0.1)
        pole((x, y - 14, h + 15), (x, y - 4, h + 32 + t * 2), 2, "cbffff+", 5, 0.1)
    elif k == 3:
        # Torsion bow, pivot and mint-tipped bolt.
        p = Vector((x, y, h + 13))
        d = Vector((0.66, 0.69, 0.28))
        normal = Vector((-0.72, 0.69, 0))
        cyl(x, y, h, 8, 11, oak, 10)
        pole(p - d * 22, p + d * 20, 4.5, oak, 6)
        for side in (-1, 1):
            q = p + d * 7 + side * normal * 17
            end = q + side * normal * (7 + t) - d * 10
            pole(p + d * 6, q, 4.8, accent, 6, 3.5)
            pole(q, end, 3.6, frame, 6, 2)
            pole(end, p - d * 17, 1, ivory, 5)
        pole(p - d * 21 + Vector((0, 0, 4)), p + d * 23 + Vector((0, 0, 4)), 1.6, ivory)
        pole(p + d * 18 + Vector((0, 0, 4)), p + d * 31 + Vector((0, 0, 4)), 6, aura, 4, 0.1)
    elif k == 4:
        cyl(x, y, h, 10, 10, accent, 8, 5)
        for j in range(3):
            cyl(x, y, h + j * 5, 12 - j * 2, 2, frame, 12)
        for j in range(24):

            def orbit(a):
                return (x + 17 * cos(a), y + 6 * sin(a), h + 22 + 17 * sin(a))

            pole(orbit(j * pi / 12), orbit((j + 1) * pi / 12), 1.9, gold)
        dome(x, y, h + 22, 10, 11, "ad29fe")
        gem(x, y - 9, h + 16, 4, 12, "ffd6ff+")
        for side in (-1, 1):
            gem(x + side * 17, y, h + 15, 4, 14, aura)
    elif k == 5:
        for side in (-1, 1):
            u = x + side * 13
            cyl(u, y + 7, h, 4, 14 + t * 3, bronze)
            for z in (h + 7, h + 12 + t * 3):
                cyl(u, y + 7, z, 5, 4, frame)
            cyl(u, y + 7, h + 16 + t * 3, 3, 1, iron)
        cyl(x, y - 4, h, 8, 10, "155243", 12, 15)
        cyl(x, y - 4, h + 10, 15, 7, "90e620", 12, 12)
        cyl(x, y - 4, h + 17, 12, 6, aura, 12, 5)
        cyl(x, y - 4, h + 23, 5, 7, "5ca356")
        cyl(x, y - 4, h + 29, 8, 3, frame)
        for j in range(3):
            dome(x + j * 5 - 5, y - 4, h + 34 + 4 * j, 2.6, 2.6, aura)
    elif k == 6:
        for side in (-1, 1):
            pole((x + side * 10, y, h), (x + side * 19, y, h + 20), 6, accent, 6, 4)
            pole((x + side * 19, y, h + 20), (x + side * 14, y, h + 35), 4, ivory, 5, 0.2)
        cyl(x, y - 3, h, 8, 13, "ab8793", 9)
        dome(x, y, h + 17, 14, 14, ivory)
        for side in (-1, 1):
            box(x + side * 5, y - 11, h + 11, 8, 5, 8, iron)
            gem(x + side * 5, y - 14, h + 12, 2.4, 6, aura)
        for u in (-5, 0, 5):
            box(x + u, y - 11, h + 2, 4, 3, 6, ivory)
    elif k == 7:
        for j in range(5):
            a = j * 2 * pi / 5
            pole((x + 16 * cos(a), y + 16 * sin(a), h - 6), (x, y, h + 14), 4, oak, 7)
            pole((x, y, h + 8), (x + 17 * cos(a), y + 14 * sin(a), h + 25), 4, oak, 6, 2)
            dome(x + 14 * cos(a), y + 14 * sin(a), h + 23, 11, 9, ["17764c", "49bc3d", "a1d82d"][j % 3])
            gem(x + 15 * cos(a), y + 14 * sin(a) - 7, h + 15, 2, 6, aura)
        dome(x, y, h + 32, 14, 12, "83ce26")
        gem(x, y - 6, h + 4, 5, 14, "74fff2+")
    else:
        for side in (-1, 1):
            for j in range(5):
                pole(
                    (x + side * 4, y, h + 4 + j * 2),
                    (x + side * (16 + 2 * j), y + 4, h + 7 + j * 7),
                    4,
                    ivory,
                    5,
                    0.1,
                )
        cyl(x, y, h, 8, 23, gold, 8, 3)
        for j in range(12):
            a = j * pi / 6
            pole((x, y, h + 25), (x + 16 * cos(a), y, h + 25 + 16 * sin(a)), 3, gold, 5, 0.15)
        dome(x, y - 3, h + 25, 9, 9, aura)
    if royal:
        for side in (-1, 1):
            u = x + side * 26
            cyl(u, y, -1, 9, 9, gold, 8)
            cyl(u, y, 8, 8, 34, iron, 8, 6)
            for z in (14, 38, 44):
                cyl(u, y, z, 8, 3, gold, 8)
            box(u, y - 7, 19, 4, 3, 14, aura)
            pole((u, y, 35), (u + side * 11, y, 59), 4, ivory, 6, 0.2)
            gem(u, y, 47, 7, 25, aura)
        for dx in (-1, 1):
            pole((x + dx * 10, y - 20, 6), (x + dx * 10, y - 20, 24), 2, gold)
            pole((x + dx * 10, y - 20, 24), (x, y - 21, 34), 2, gold)
        gem(x, y - 22, 11, 6, 17, aura)


if target in ("royal-towers", "royal-orders", "royal-legends"):
    name = target.split("-")[1]
    sc.cycles.samples = 10
    if name == "legends":
        camera(288, 288, name)
        for k in range(9):
            bastion(k % 3 * 96 + 48, -(k // 3 * 96 + 73) / sy, k, 8)
    else:
        rows = 5 if name == "towers" else 4
        camera(480, 96 * rows, name)
        for k in range(rows):
            for i in range(5):
                bastion(i * 96 + 48, -(k * 96 + 73) / sy, k + (5 if rows == 4 else 0), i + 1)
    finish()


def wheel(x, y, z, side, r, beat):
    pole((x, y, z), (x + side * 4, y, z), r, iron, 12)
    u = x + side * 4
    pole((u, y, z), (u + side, y, z), r - 1.1, oak, 12)
    for j in range(6):
        a = beat + pi * j / 3
        pole((u + side, y, z), (u + side, y + (r - 1) * cos(a), z + (r - 1) * sin(a)), 0.65, gold, 4)
    pole((u, y, z), (u + 2 * side, y, z), 1.8, bronze)


def ram(x, y, a):
    for d in (-1, 1):
        for offset in (-10, 10):
            wheel(x + d * 10, y + offset, 6, d, 6, a)
        for offset in (-9, 9):
            box(x + d * 9, y + offset, 6, 3, 3, 14, bronze)
        pole((x, y + 13, 23), (x + d * 13, y + 13, 16), 2, gold)
        for j in range(6):
            box(x + d * (1 + j * 2), y, 23 - j * 1.2, 3, 26, 2.6, coral if j % 2 else "992233")
    box(x, y, 5, 20, 28, 4, timber)
    p = y - 17 + sin(a) * 2
    pole((x, y + 11, 12), (x, p, 12), 4, oak)
    pole((x, p, 12), (x, p - 5, 12), 6, steel)
    pole((x, p - 5, 12), (x, p - 9, 12), 4, iron, 6, 0.1)


def soldier(x, y, k, f, realm=None):
    a = f * pi / 4
    beat = sin(a)
    if k == 11:
        ram(x, y, a)
        return
    if k in (6, 7):
        dusk.warrior(x, y, k, f)
        return
    boss = realm is not None
    if boss:
        cloth = [
            "6010a9",
            "0184ba",
            "cc2b14",
            "ba491b",
            "4b658e",
            "ae0a39",
            "267334",
            "60219e",
            "125aa9",
            "ad1623",
        ][realm]
        glow = ["dc7dff+", sky, lamp, "ffca17+", sky, "ff2914+", "74ff26+", "cb58ff+", sky, "ffce27+"][
            realm
        ]
    else:
        cloth = [
            "dd252c",
            "3159b5",
            "6e9739",
            "ff7316",
            "a43d25",
            "dd291f",
            "",
            "",
            "212948",
            "0d9757",
            "6d1794",
        ][k]
        glow = lamp if k not in (9, 10) else "82ff85+" if k == 9 else "d36eff+"
    armor = gold if boss else steel if k in (0, 1, 8) else bronze
    mage = k in (9, 10) or realm in (1, 6, 7)
    heavy = k in (4, 8) or boss
    r = 8 if heavy else 6
    z = 1.5 * abs(beat)
    # Eight phases with alternating knee lift, planted heels and arm swing.
    for side in (-1, 1):
        lift = max(0, side * cos(a)) * 3
        foot = (x + side * 3.6, y + side * beat * 5, 2 + lift)
        knee = (x + side * 4, foot[1] * 0.54 + y * 0.46 - 2, 7 + lift)
        pole((x + side * 3, y, 12 + z), knee, 3, cloth)
        pole(knee, foot, 2.8, iron)
        box(foot[0], foot[1] - 1, lift, 6, 7, 4, timber)
        pole((x + side * r, y, 18 + z), (x + side * (r + 4), y - side * beat * 3, 11 + z), 3, iron)
        cyl(x + side * (r + 4), y - side * beat * 3, 10 + z, 3.3, 5, armor, 7)
        cyl(x + side * r, y, 16 + z, 5 if heavy else 4, 6, armor, 8, 3)
    if mage or boss:
        cyl(x, y + 2, 4 + z, 11, 17, cloth, 10, 5)
        cyl(x, y + 2, 5 + z, 11.3, 2, armor)
    cyl(x, y, 8 + z, r, 13, cloth, 9, r + 1)
    cyl(x, y, 11 + z, r + 0.8, 3, iron)
    box(x, y - r - 1, 11 + z, 4, 2, 3, gold)
    cyl(x, y, 18 + z, r + 1, 3, armor)
    mask = "372439" if not mage else "261036"
    cyl(x, y - 1, 20 + z, 7, 10, mask, 10)
    box(x, y - 7, 22 + z, 11, 2, 4, "0e0b20")
    for side in (-1, 1):
        box(x + side * 3, y - 8, 23 + z, 3, 1, 1.8, glow)
    cyl(x, y - 1, 26 + z, 8, 5, cloth if mage or k in (2, 3, 5) else iron, 10, 6)
    cyl(x, y - 1, 25 + z, 8.6, 2, armor)
    if boss:
        for j in range(7):
            b = 2 * pi * j / 7
            cyl(x + 6 * cos(b), y - 1 + 6 * sin(b), 29 + z, 2.6, 8 + 2 * (j % 2), gold, 5, 0.1)
        cyl(x, y - 1, 29 + z, 7.4, 3, gold)
        gem(x, y - 8, 27 + z, 2, 6, glow)
        for side in (-1, 1):
            if realm in (1, 3, 6, 7):
                for j in range(3):
                    pole(
                        (x + side * 7, y + 4, 13 + j * 3),
                        (x + side * (23 - j * 3), y + 6, 19 + j * 8 + beat),
                        4,
                        [cloth, armor, glow][j],
                        6,
                        0.1,
                    )
            elif realm in (2, 4, 5):
                pole((x + side * 6, y, 25), (x + side * 14, y, 29), 4, armor, 6, 3)
                pole((x + side * 14, y, 29), (x + side * 16, y, 40), 3, glow, 6, 0.1)
            else:
                pole((x + side * 8, y, 19), (x + side * 14, y + 5, 31), 4, armor, 6, 0.2)
    elif mage:
        cyl(x, y, 30 + z, 6, 9, cloth, 8, 0.1)
    elif k in (2, 4):
        for side in (-1, 1):
            pole((x + side * 5, y, 26 + z), (x + side * 13, y, 34 + z), 3.4, ivory, 6, 0.2)
    else:
        pole((x, y, 30 + z), (x, y + 7, 35 + z), 3.5, cloth, 6, 2)
        pole((x, y + 7, 35 + z), (x + beat * 3, y + 12, 27 + z), 2.5, cloth, 6, 0.2)
    v = y - beat * 3
    if mage:
        pole((x + 11, v, 3), (x + 14, v, 28), 1.6, gold)
        gem(x + 14, v, 25, 5, 11, glow)
        if k == 9:
            box(x + 14, v, 29, 14, 3, 3, honey)
            box(x + 14, v, 24, 3, 3, 14, honey)
    elif k == 5:
        # The fuse itself is animated in canvas to indicate chill and sprint.
        cyl(x + 10, y - 7, 6, 7, 16, coral, 10)
        for h in (7, 18):
            cyl(x + 10, y - 7, h, 7.5, 3, gold, 10)
        cyl(x + 10, y - 7, 22, 2, 4, iron)
    else:
        pole((x + r + 2, v, 7), (x + r + 7, v - 2, 21), 1.7, oak, 6)
        if k == 4 or realm in (0, 4, 5):
            box(x + r + 7, v - 2, 18, 12, 9, 11, iron)
            box(x + r + 7, v - 2, 21, 13, 10, 5, glow if boss else bronze)
        else:
            pole((x + r + 5, v - 1, 16), (x + r + 10, v - 2, 33), 3.6, glow if boss else steel, 5, 0.1)
            box(x + r + 6, v - 1, 16, 10, 3, 2, gold)
    if k in (1, 8) or (boss and not mage):
        u = x - r
        pole((u, y - 3, 14), (u, y - 8, 14), 9, armor, 8)
        pole((u, y - 8, 14), (u, y - 10, 14), 7, cloth, 8)
        pole((u, y - 10, 14), (u, y - 12, 14), 3, glow, 6)


if target in ("royal-units", "royal-rulers"):
    bosses = target == "royal-rulers"
    rows = 10 if bosses else 12
    sc.cycles.samples = 8
    camera(512, rows * 64, target.split("-")[1])
    for row in range(rows):
        for f in range(8):
            # Reset the geometry seed per frame to avoid shimmer.
            random.seed(45 + row)
            soldier(32 + 64 * f, -(row * 64 + 46) / sy, 4 if bosses else row, f, row if bosses else None)
    finish()
