# in60lines #09
from numpy import *
import matplotlib.pyplot as plt
W, H = 240, 228                  # grains
y, x = mgrid[1:-1:H * 1j, -1.05:1.05:W * 1j]
M = (x/.55)**2 + ((y+.42)/.55)**2 < 1  # body
M |= x**2 + (y - .3)**2 < .38**2       # head
M |= (abs(abs(x) - .28) < .45 * (.98 - y)) \
     & (y > .5)                        # ears
M |= (abs(x - .66 - .18 * sin(3 * y)) < .07) \
     & (y > -.97) & (y < -.1)          # tail
S, TOP, ROOM = 0 * x, M.argmax(0), M.sum()
ROWS = [(S[p:-1:2], S[p + 1::2], M[p + 1::2])
        for p in (0, 1)]  # above / below
SIDE = [(s_[:-1], s_[1:]), (s_[1:], s_[:-1])]
def frame(f):
    global grains, full, done
    for _ in range(8): pour(f); fall()
    grains = count_nonzero(S)
    full = 100 * grains / ROOM
    if full > 99.5 and done > f: done = f
    if f >= 0: show(f); plt.pause(1 / 30)
def pour(f):             # nozzle sweeps
    C = flatnonzero((M & (S == 0)).sum(0))
    if len(C) == 0: return
    c = C[int(len(C) * (.5 + sin(f/13)/2.1))]
    C = C[abs(C - c) < 4]; R = TOP[C]
    e = S[R, C] == 0     # one grain each
    S[R[e], C[e]] = 99 + f // 30   # new layer
def fall():              # drop, else slide
    for s, b, m in ROWS:
        go = (s > 0) & (b == 0) & m
        b[go] = s[go]; s[go] = 0
        random.shuffle(SIDE)
        for i, j in SIDE:
            a, c, k = s[:,i], b[:,j], m[:,j]
            go = (a > 0) & (c == 0) & k
            c[go] = a[go]; a[go] = 0
def blur(a):             # soft, for light
    for _ in range(9):
        a = mean([roll(a, s, s % 2)
                  for s in r_[-2:3]], 0)
    return a
def show(f):
    rgb = plt.cm.Spectral(S * .618 % 1)
    rgb[..., :3] *= LIT[..., None]
    rgb[..., 3] = S > 0; sand.set_data(rgb)
    pop = exp(-(f - done)**2 / 40)  # full!
    glass.set_alpha(.4 + .6 * pop)
plt.figure(0, (4, 3.8), facecolor="#0b0a10")
ax = plt.axes((.04, .09, .78, .62))
done = 999; random.seed(9)   # full at frame
Z = blur(M * 1.) * M                   # depth
LIT = .5 + .5 * sqrt(Z) - random.rand(H, W)/6
G = ones((H, W, 4)) * (.75, .9, 1, 1)  # glass
G[..., 3] = blur(1. * (M & (Z < .6)))
glass, sand = ax.imshow(G), ax.imshow(G * 0)
ax.set_aspect("auto"); ax.axis("off")
for f in range(-200, 372): frame(f)
plt.show()
