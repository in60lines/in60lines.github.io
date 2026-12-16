# in60lines #19
from numpy import *
import matplotlib.pyplot as plt
from matplotlib.collections import *
N = 1400                      # seeds
n = arange(N)
r = sqrt(n + 1) / sqrt(N)     # even spacing
GOLD = 180 * (3 - sqrt(5))    # 137.508 deg
F = 0, 40, 100, 150, 200, 245, 330  # frame
D = GOLD, GOLD, 90, 120, 137, GOLD, GOLD
def frame(f):
    global deg
    deg = interp(f, F, D)     # turn per seed
    fit = exp(-((deg - GOLD) / .15)**2)
    show(f, radians(deg) * n + f/400, fit)
    plt.pause(1 / 30)
def show(f, a, fit):
    pop = 1 + exp(-((f - 255) / 12)**2)
    seeds.set_offsets(c_[r*cos(a), r*sin(a)])
    band = (n % 34 % 2 * fit)[:, None]
    c = (SEED + band * GLOW) * pop  # spirals
    seeds.set_color(clip(c, 0, 1))
    ring = array([1.03, 1.13 + .3*fit])
    w = P + f / 400           # petals wilt
    x = outer(cos(w), ring)
    y = outer(sin(w), ring)
    petals.set_segments(dstack([x, y]))
    petals.set_alpha(.3 + .7 * fit)
SEED = c_[.3 + .2*r, .15 + .1*r, .05 + 0*r]
GLOW = array([.55, .4, 0])    # gold seeds
YEL = "#f5c400"               # petals
P = arange(55) * 2 * pi / 55  # petal angles
plt.figure(0, (4, 3.8), facecolor="#070a06")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
ax.set(xlim=(-1.68,1.68), ylim=(-1.75,1.45))
petals = LineCollection([], lw=11, color=YEL,
                        capstyle="round")
ax.add_collection(petals)
seeds = ax.scatter(r, r, s=7 + 8*r, lw=0,
                   zorder=2)
for f in range(330): frame(f)
plt.show()
