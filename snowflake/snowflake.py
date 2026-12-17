# in60lines #03
from numpy import *
import matplotlib.pyplot as plt
NAME = "Mia"                 # try yours
rng = random.default_rng([*map(ord, NAME)])
beta = .4 + rng.uniform(-.03, .03)  # humidity
gamma = 1e-4 + rng.uniform(0, 4e-4)  # vapor
i, j = mgrid[:241, :241] - 120   # hex grid
X, Y = j + i / 2, i * sqrt(3) / 2
s = where((D := hypot(X, Y)) < 3, 1, beta)
HEX = (1,0),(-1,0),(0,1),(0,-1),(1,-1),(-1,1)
SNOW = rng.uniform(-1, 1, (600, 3)) + (0,0,2)
S0, size, turn, f, end = s, 122, 0, 0, 164
def near(a):                 # 6 neighbours
    return sum([roll(a, d, (0, 1))
                for d in HEX], 0)
def freeze():                # Reiter's model
    global s
    edge = near(s >= 1) + (s >= 1) > 0
    u = where(edge, 0, s)
    u += (near(u) - 6 * u) / 12  # diffuses
    s = u + where(edge, s + gamma, 0)
    s[[0, -1]] = s[:, [0, -1]] = beta
def frame(f):
    global size, cells, turn, s
    if f == 30: s, size = S0, 3
    for _ in range(9 * (size < 122)): freeze()
    turn = clip((f + 135 - end) / 90, 0, 1)
    size, cells = show(f); plt.pause(1 / 30)
def show(f):                 # 3D + sunlight
    m = s >= 1; H = where(m, s - 1, 0)
    g = maximum(1.2 * D[m].max() + 2, 24)
    gx, gy = [(H - roll(H, 1, k))[m] * 40
              for k in (1, 0)]
    spin = exp(2j*pi*(turn - .1))  # about x
    n = (1j - gy) * spin     # surface normal
    sun = abs(.3*gx + .3*n.real + .9*n.imag)
    sun = (sun / hypot(hypot(gx, gy), 1))**40
    c = plt.cm.Blues(.55 - H[m] / H.max() / 2)
    c[:, :3] += sun[:, None] * (1 - c[:, :3])
    e = (Y[m] + 12j * H[m]) * spin  # depth
    k = 4 * g / (4 * g - e.imag)  # nearer
    p = c_[X[m], e.real] * k[:, None]
    pop = 123 + (turn > 0) * 123*exp(-30*turn)
    for sc, w in (glow, 7.5), (flake, 1.25):
        sc.set_offsets(p); sc.set_color(c)
        sc.set_sizes((w * pop / g * k) ** 2)
    y = (SNOW[:,1] - f*(SNOW[:,2]//1)/end) % 1
    sky.set_offsets(c_[SNOW[:,0],2*y-1]*g*1.3)
    ax.axis(g * r_[-117, 117, -89, 133]/100)
    return g, m.sum()
plt.figure(0, (4, 3.8), facecolor="#0b0a10")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
sky = plt.scatter([], [], 9, "w", alpha=.25)
glow, flake = [plt.scatter([], [], marker="h",
    alpha=a, lw=0) for a in (.06, 1)]
while D[s >= 1].max() < 100:  # grow it once
    end += 1; [freeze() for _ in range(9)]
while f < end: frame(f := f + 1)
plt.show()
