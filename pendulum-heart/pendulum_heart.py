# in60lines #05
# the heart curve is 6 pendulums in disguise
from numpy import *
import matplotlib.pyplot as plt
import matplotlib.collections as mc

# (swing, speed) of each pendulum on the pen
X = [(12, 1), (-4, 3)]           # left-right
Y = [(13, 1), (-5, 2), (-2, 3), (-1, 4)]
DRAG, TUNE = .012, .006          # air, detune
HEARTS = 25                      # pen stops
T = linspace(0, 2 * pi * HEARTS, 160 * HEARTS)

def pen(t):                # 6 swings -> 1 dot
    e = exp(-DRAG * t)
    x = sum([a * sin(f * t) for a, f in X], 0)
    y = sum([a * cos(f * (1 + TUNE) * t)
             for a, f in Y], 0)
    z = -t / 4             # each one sinks
    return c_[x, y, z] * e[:, None]

P, E = pen(T), exp(-DRAG * T)[1:]
n, hearts = 1, 0
def frame(f):
    global n, hearts
    k = f if f > 15 else 999   # end first
    n = minimum(len(T), int(4.5*k + k*k/50))
    hearts = n // 160          # finished
    show(f); plt.pause(1 / 30)
def cam(p, f):             # 3D -> screen
    a = interp(f, (0, 140, 350, 395, 440),
               (0, .35, .55, 1.25, 0))
    x, y, z = p.T
    w = (x + 1j * z) * exp(1j * a)
    k = 70 / (70 - w.imag)
    return c_[w.real * k, y * k + 2]

def show(f):
    s = cam(P, f)
    seg = stack([s[:-1], s[1:]], 1)[:n]
    pop = 1 + 3 * exp(-(f - 345)**2 / 40)
    for c, w in (glow, 7), (ink, .9):
        c.set_segments(seg)
        c.set_linewidth(w * pop * E[:n])
    tip.set_offsets(s[n:n + 1])

fig = plt.figure(figsize=(4, 3.8))
fig.set_facecolor("#0b0a10")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
ax.axis([-25, 25, -19, 28.5])
C = plt.cm.spring(linspace(0, 1, len(E)))
def lines(a):              # 4000 strokes
    L = mc.LineCollection([], alpha=a)
    L.set_color(C)
    return ax.add_collection(L)
glow, ink = lines(.06), lines(.9)
tip = ax.scatter([], [], s=30, c="w", lw=0)

for f in range(440): frame(f)
plt.show()
