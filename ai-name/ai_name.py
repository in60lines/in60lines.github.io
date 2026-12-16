# in60lines #07
# a tiny AI learns a name from dots alone
from numpy import *
import matplotlib.pyplot as plt
from matplotlib.textpath import TextPath as T

NAME, LR = "Sofia", .0003
r = random.default_rng(7)
y, x = mgrid[.5:-.5:60j, -1:1:150j]
X = c_[x.ravel(), y.ravel()]
ink = T((0, 0), NAME, prop={"weight": 900})
v = ink.vertices; s = 1.8 / ptp(v[:, 0])
o = (v.min(0) + v.max(0)) / 2 * s
want = ink.contains_points((X + o) / s) * 1.
B = r.normal(0, 4, (2, 64)) * pi   # wiggles
F = c_[sin(X @ B), cos(X @ B)]
W = [r.normal(0, .3, (128, 96)), zeros(96),
     r.normal(0, .3, (96, 1)), zeros(1)]
M, V = [0 * w for w in W], [0 * w for w in W]
out, acc, top = 0 * want, 0, 999

def frame(f):
    global out, acc, top
    out = want if f < 20 else learn()  # end
    acc = 100 * mean((out > .5) == want)
    if acc > 99.5 and top > f > 19: top = f
    show(f); plt.pause(1 / 30)
def learn():
    h = tanh(F @ W[0] + W[1])
    p = 1 / (1 + exp(-h @ W[2] - W[3]))[:, 0]
    d = (p - want)[:, None] / len(X)   # error
    dh = d @ W[2].T * (1 - h * h)
    G = F.T @ dh, dh.sum(0), h.T @ d, d.sum(0)
    for i, g in enumerate(G):        # Adam
        M[i] = .9 * M[i] + .1 * g
        V[i] = .999 * V[i] + .001 * g * g
        W[i] -= LR * M[i] / (V[i]**.5 + 1e-8)
    return p
def cam(f):                # 3D -> screen
    t = interp(f, (0,60,180,250), (0,0,.6,.1))
    x, y = X.T; z = .3 * out   # ink rises
    w = (y + 1j * z) * exp(1j * t)   # tilt
    k = 3 / (3 - w.imag)
    return c_[x * k, w.real * k], k

def show(f):
    s, k = cam(f)
    c = plt.cm.magma(.15 + .85 * out)
    pop = 1 + 2 * exp(-(f - top)**2 / 30)
    for a, z in (dot, 6), (glow, 60):
        a.set_offsets(s); a.set_color(c)
        a.set_sizes(z * k * pop * (.1 + out))

plt.figure(0, (4, 3.8), facecolor="#0b0a10")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
ax.axis([-1.15, 1.15, -.97, 1.21])
glow = ax.scatter(*X.T, alpha=.05, lw=0)
dot = ax.scatter(*X.T, lw=0)
for f in range(360): frame(f)
plt.show()
