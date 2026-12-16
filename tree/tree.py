# in60lines #01
from numpy import *
import matplotlib.pyplot as plt
import matplotlib.collections as mc
N, I = random.normal, random.randint
def D(a, b): return hypot.reduce(a - b, -1)
L = N((0, 1.7, 0), (.5, .3, .5), (3000, 3))
P = outer(r_[:15], (0, .07, 0))        # trunk
par, B, V, t = [0, *range(14)], L[:0], 0, 0
g, n = D(L, P[14]), full(3000, 14)     # gap
def grow():                # tips seek light
    global P, L, g, n
    s, ok = 0 * P, g < .45
    add.at(s, n[ok], L[ok] - P[n[ok]])
    i = unique(n[ok]); par.extend(i)
    s = s[i] / D(s[i], 0)[:, None]
    d = D(L[:, None], new := P[i] + .02 * s)
    m, a = d.min(1), len(P) + d.argmin(1)
    n, g = where(m < g, a, n), minimum(g, m)
    P, k = r_[P, new], g > .06
    L, n, g = L[k], n[k], g[k]
def bloom():               # flowers at tips
    global B
    B = r_[B, N(P[-I(1, 3000, 25)], .09)]
def fly():                 # wind; we fly in
    global B, V, t
    m = arange(len(B))[:, None] < 1200 * t
    V += N((6, -4, 9), 4, B.shape) * m / 5e4
    B, t = B + V, t + .05 * t * (1 - t) + 1e-3
def frame(f):
    left = len(L)  # lights left
    if left > 60 and g.min() < .45: grow()
    elif len(B) < 2400: bloom()
    else: fly()
    show(f); plt.pause(1 / 30)
def to2d(q, f):            # 3D -> screen
    x, y, z = (q - (0, .5 + .6 * t, 0)).T
    w = (x + 1j * z) * exp(f * 5e-3j)
    k = clip(2.4 / (4.2-1.1*t - w.imag), 0, 9)
    return c_[w.real * k, y * k], k
def show(f):
    p, k = to2d(P, f)
    W.set_segments(stack([p, p[par]], 1))
    w = linspace(1, 0, len(P)) ** 8
    W.set_linewidth((.4 + 8 * w) * k ** .5)
    W.set_color(plt.cm.pink(1.3 * k))  # depth
    pop = 12 + 1800*t*exp(-60*t)  # bloom!
    for a, q in zip(S, (L, B, B)):
        p, k = to2d(q, f); a.set_offsets(p)
        a.set_sizes(pop * k / a.get_alpha())
plt.figure(0, (4, 3.8), facecolor="#0b0a10")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
plt.axis([-.95, .95, -.45, 1.35])
W = ax.add_collection(mc.LineCollection(
    [], capstyle="round"))
S = [plt.scatter([], [], c=c, alpha=a, lw=0)
     for c, a in zip(["#fe9", "#f9c", "#f48"],
                     [.9, .45, .07])]
for f in range(420): frame(f)
plt.show()
