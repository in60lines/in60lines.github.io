# in60lines #06
# 1500 fireflies, no leader. Watch them sync.
from numpy import *
import matplotlib.pyplot as plt
import matplotlib.collections as mc

N, K = 1500, 1.4                 # bugs, pull
rnd = random.default_rng(6)
box = (-4, 0, -4), (4, 2.5, 4)
p = rnd.uniform(*box, (N, 3))    # in the air
ph0 = rnd.uniform(0, 2 * pi, N)  # clocks
ph = 0 * ph0                     # end first
w = rnd.normal(2 * pi * .8, .3, N)  # own beat
v, dt, sync = 0 * p, 1 / 30, 0
X, Z = rnd.uniform(-6, 6, (2, 40))   # trees
def near(q):               # who sees whom
    d = exp(-hypot.reduce(q[:, None] - q, -1))
    return d / d.sum(1)[:, None]
def frame(f):
    global ph, sync
    if f == 12: ph = ph0   # then restart
    pull = sum(near(p)*sin(ph-ph[:, None]), 1)
    ph += dt * (w + K * pull)
    sync = 100 * abs(exp(1j * ph).mean())
    fly(); show(f); plt.pause(1 / 30)

def fly():                 # slow wander
    global p, v
    v = .97 * v + rnd.normal(0, .003, (N, 3))
    p = p + v
def cam(q, f):             # 3D -> screen
    x, y, z = (q - (0, 1.3, 0)).T
    u = (x + 1j * z) * exp(-1.6e-3j * f)
    k = 7 / (10 - u.imag)
    return c_[u.real * k, y * k], k

def show(f):
    a = ph % (2 * pi)      # flash at 0
    g = exp(-a*a/.08) + exp(-(a-2*pi)**2/.02)
    s, k = cam(p, f)
    for b, z in (bug, 25), (halo, 500):
        b.set_offsets(s)
        b.set_sizes(z * k * (.04 + g))
    L = g.mean()           # light on the bark
    t = cam(c_[r_[X, X], r_[X*0 - 1, X*0 + 7],
               r_[Z, Z]], f)[0]
    tr.set_segments(stack(split(t, 2), 1))
    tr.set_color((.06+.6*L, .07+.5*L, .04))

fig = plt.figure(figsize=(4, 3.8))
fig.set_facecolor("#05070a")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
ax.axis([-4.4, 4.4, -3.1, 5.3])
tr = mc.LineCollection([], lw=3)    # trunks
ax.add_collection(tr)
halo = ax.scatter([], [], c="#cf4", alpha=.04)
bug = ax.scatter([], [], c="#efa", lw=0)
for f in range(450): frame(f)
plt.show()
