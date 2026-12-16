# in60lines #10
from numpy import *
import matplotlib.pyplot as plt
from matplotlib.textpath import TextPath
NAME, N, BLOW = "Ava", 8, 190  # who, candles
r = random.default_rng(10)
def cake(R, y, h, n):          # 1000s of dots
    a, u = r.random((2, 2000 * n))
    w = R * exp(3.2j * a * (1 + (h == 0)))
    w *= u ** (.5 * (h == 0))  # walls: front
    return c_[w.real, y + h * u, w.imag]
def icing(s):            # the name, piped
    t = TextPath((0, 0), s, .4, "serif:bold")
    c = t.vertices.mean(0)
    q = r.uniform(-1, 1, (40000, 2)) + c
    x, y = (q[t.contains_points(q)] - c).T
    return c_[sin(x), .25 + y, cos(x)] * 1.01
w = .45 * exp(2j * pi * arange(N) / N)
WICK = c_[w.real, 1.25 + 0 * w.real, w.imag]
OUT = BLOW + 12 * (w.real + .45)  # left first
BITS = [cake(1, 0, .5, 6), cake(1, .5, 0, 4),
        cake(.7, .5, .4, 3), icing(NAME),
        cake(.7, .9, 0, 2),    # + candles:
        WICK - r.random((30,1,1)) * (0,.35,0)]
CAKE = vstack([b.reshape(-1,3) for b in BITS])
COL = plt.cm.RdPu(repeat([.35, .3, .12, .9,
      .08, .6], [b.size // 3 for b in BITS]))
P = V = zeros((0, 3)); K = zeros(0)
def frame(f):
    lit = count_nonzero(f < OUT)  # burning
    gas(f); show(f, lit); plt.pause(1 / 30)
def gas(f):              # hot gas is light
    global P, V, K
    s = f < OUT + 45           # flame, smoke
    w = repeat(WICK[s], 14, 0)
    P = r_[P, w + r.normal(0, .012, w.shape)]
    V = r_[V, r.normal(0, .06, w.shape)]
    K = r_[K, f >= OUT[s].repeat(14)]
    V[:, 0] += exp(-((f - BLOW) / 7)**2) / 6
    V[:, 1] += where(K, 1.5, 4.5) / 30  # lift
    V += r.normal(0, .02, V.shape) * K[:,None]
    V *= .93; P += V / 30
    k = P[:, 1] < where(K, 3.2, 1.42)  # fade
    P, V, K = P[k], V[k], K[k]
def cam(p):                    # 3D -> screen
    x, y, z = p.T; k = 5 / (5 - .9*z - .4*y)
    return c_[x * k, (.9*y - .4*z) * k]
def show(f, lit):
    v = .44 + .25 * CAKE[:, 2] + .3 * lit / N
    top.set_color(COL * v[:, None])  # glow
    fire.set_offsets(cam(P))
    fire.set_color(where(K[:, None], .5,
      plt.cm.YlOrRd(6 * P[:, 1] - 7.5))) # hot
    ax.axis(r_[-1.7,1.7,-.88,2.47] * .9996**f)
plt.figure(0, (4, 3.8), facecolor="#120a12")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
top = ax.scatter(*cam(CAKE).T, 7, lw=0)
fire = ax.scatter(0, 0, 14, lw=0)
for f in range(345): frame(f)
plt.show()
