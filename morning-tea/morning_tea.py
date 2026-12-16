# in60lines #13
from numpy import *
import matplotlib.pyplot as plt
from matplotlib.textpath import TextPath as TP
W, H = 200, 190
y, x = mgrid[1:-1:H * 1j, -1:1:W * 1j]
half = lambda y: .26 + .05*cos(4.8*(y + .92))
CUP = (abs(x) < half(y)) & (abs(y+.35) < .57)
GLASS = abs(abs(x) - half(y) - .05) < .014
GLASS &= abs(y + .29) < .66
BAG = (abs(x-.06) < .07) & (abs(y-.12) < .09)
BAG |= (abs(x-.06) < .005) & (abs(y-.28)<.17)
r = random.default_rng(13)
P = r.normal((.06, .12, 0), .02, (22200, 3))
P[:, 2] = sort(r.random(22200)) * 1.8 - .91
S = r.random((5000, 2)) * (.5, 1) - (.25, -.2)
g = TP((0,0), "good morning", 9, "serif:bold")
q = r.random((40000, 2)) * (80, 16) - (0, 4)
q = q[g.contains_points(q)][:len(S)]
Q = (q - q.mean(0)) * .022 + (0, .58)
def brew(f):                # tea sinks
    X, Y, R = P[:60 * f].T  # R: its rest
    Y += clip(minimum(R, .22)-Y, -.012, .003)
    X += .006 * sin(11*Y + 3*X + f/7)
    X += r.normal(0, .02, len(X)) * (Y<R+.02)
    X[:] = clip(X, -half(Y)-.02, half(Y)+.02)
def frame(f):
    global brewed, done
    brew(f); steam(f); tea = ink(P[:60*f])
    brewed = 100 * mean(tea[CUP] > .15)
    if brewed > 96: done = minimum(done, f)
    show(f, tea); plt.pause(1 / 30)
def steam(f):               # rises, writes
    U, V = S.T
    V += .008 * (f < done); V[V > 1] -= .78
    U += .004 * sin(7*V - f/9 + 5*U)
    if f > done: S[:] += (Q - S) * .06
def show(f, tea):
    t = (clip(tea*.8, 0, 1) * CUP)[..., None]
    w = (1.2 - S[:, 1]) / 4 + .25*(f > done)
    c = SUN * (1 + .15 * CUP[..., None] - t)
    c += t * SUN * (1, .3, .13) * 1.4  # amber
    c[GLASS] += .3; c[BAG] = (.85, .74, .52)
    c *= 1 + .6 * exp(-(f - done)**2 / 60)
    c += .5 * ink(S, w)[..., None]   # steam
    img.set_data(clip(c, 0, 1))
def ink(A, w=None):         # bits -> pixels
    a = histogram2d(-A[:, 1], A[:, 0], (H, W),
        [[-1, 1]] * 2, weights=w)[0]
    for s in (1, -1) * 3:   # soften
        a = (a+roll(a, s, 0)+roll(a, s, 1))/3
    return a
plt.figure(0, (4, 3.8), facecolor="#1a0d06")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
SUN = (.95, .6, .3) * clip(1.1 - hypot(x + 1,
      y - .9) / 2.4, .15, 1)[..., None]
img = ax.imshow(SUN); done = 999
for f in range(40): brew(f)
for f in range(40, 370): frame(f)
plt.show()
