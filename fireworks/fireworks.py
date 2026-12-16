# in60lines #17
from numpy import *
import matplotlib.pyplot as plt
from matplotlib.textpath import TextPath as TP
WORD = "2027"                 # or a name
r, W, H = random.default_rng(17), 240, 228
g = TP((0, 0), WORD, 10, "sans:bold")
q = r.random((40000, 2)) * 40 - (0, 10)
q = q[g.contains_points(q)][:1200]
SHAPE = (q - q.mean(0)) / 560  # star speeds
S = zeros((0, 10))  # xy v rgb age life fuse
GO = {-60: -.5, -30: .4, 0: 0, 30: -.6,  # x
      55: .55, 80: -.1, 105: .3, 170: 0}
FINAL,UP,GOLD = 170,[[0,.064]],(.6,.42,.16)
def add(p, v, c=(1, .9, .7), l=1.65, f=-1):
    global S
    o = ones((len(v), 1))
    S = r_[S, c_[p*o, v, c*o, 0*o, l*o, f*o]]
def burst(p, f):
    if f>FINAL: return add(p,SHAPE,GOLD,4.8)
    a = r.uniform(-pi, pi, 300)  # a sphere
    z = r.uniform(-1, 1, (300, 1))  # of stars
    v = .02 * c_[cos(a), sin(a)] * sqrt(1-z*z)
    add(p, v, r.random(3)/2 + .5, 2.5 + z)
def frame(f):
    if f in GO: add((GO[f], -1), UP, f=50)
    step(f); stars = len(S)
    if f >= 0: show(f); plt.pause(1 / 30)
def step(f):
    global S
    S[:, :2] += S[:, 2:4]; S[:, 2:4] *= .965
    S[:, 3] -= 4e-4; S[:, [7, 9]] += 1/30, -1
    for p in S[S[:, 9] == 0, :2]: burst(p, f)
    for p in S[S[:, 9] > 0, :2]:  # trail
        add(p, [[0, -.005]], (1, .6, .3), .7)
    S = S[S[:, 7] < S[:, 8]]  # burnt out
def show(f):
    global glow
    b = 1 - S[:, 7] / S[:, 8]  # fades
    b *= r.uniform(.6, 1, len(b))  # twinkles
    new = [ink(b*S[:, k]) for k in (4, 5, 6)]
    glow = glow * .8 + dstack(new)
    c = SKY + .6 * glow + soft(glow)
    img.set_data(clip(c, 0, 1))
def ink(w):          # stars -> pixels
    return histogram2d(-S.T[1], S.T[0],
                (H, W), BOX, weights=w)[0]
def soft(a):
    for s in (1, -1) * 4:
        a = (a+roll(a, s, 0)+roll(a, s, 1))/3
    return a
plt.figure(0, (4, 3.8), facecolor="#02030a")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
BOX = [[-1, 1], [-1.05, 1.05]]
SKY = (1.5 - linspace(1, -1, H)[:, None, None]
       ) * (.015, .02, .05)
glow = zeros((H, W, 3))
img = ax.imshow(SKY + glow)
for f in range(-60, 330): frame(f)
plt.show()
