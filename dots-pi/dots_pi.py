# in60lines #16
from numpy import *
import matplotlib.pyplot as plt
T = [0, 2.4, 6.3, 9.5, 12.6, 14.8, 17.5, 20.6,
     24.5, 28.2, 31.7, 34]  # narration
W, H = 240, 228
Y, X = mgrid[1.2:-1.2:H*1j, -1.26:1.26:W*1j]
U, V = X / .9, (Y - .03) / .55  # the board
BOARD = (abs(U) < 1) & (abs(V) < 1)
EDGE = (abs(U) < 1) & (V < -1) & (V > -1.12)
RING = abs(hypot(U, V) - 1) < .015  # circle
DOTS = random.default_rng(1370).random(
    (2, 2_500_000)) * 2 - 1     # x, y
KN = (T[0], .8, T[1], T[4], T[4]+1.3, T[5],
      T[5]+1.6, T[6], T[7], T[-1])
KV = 6.3, 0, 1.5, 2, 2, 4, 4, 6, 6, 6.39
BOX = [[-1.2, 1.2], [-1.26, 1.26]]  # screen
hits, inside, total = zeros((H,W,2)), 0, 0
def frame(t):
    global est, inside, total
    n = int(10 ** interp(t, KN, KV))  # dots
    if n < total: hits[:] = inside = total = 0
    throw(DOTS[:, total:n])
    est = 4 * inside / total    # pi?
    show(); plt.pause(1 / 30)
def throw(d):
    global inside, total
    x, y = d; i = x*x + y*y < 1  # in circle?
    inside += i.sum(); total += len(x)
    for k, s in enumerate((i, ~i)):
        hits[..., k] += histogram2d(
            -.03 - .55*y[s], .9*x[s], (H, W),
            BOX)[0]
def show():
    a = 1 - exp(-hits / (1 + total / 1.5e4))
    c = BG + RING[..., None] * (1, .3, .2)
    c += a[..., :1] * (1, .35, .2)  # inside
    c += a[..., 1:] * (.25, .45, 1)  # outside
    img.set_data(clip(c, 0, 1))
    x, y = DOTS[:, maximum(total-300,0):total]
    new.set_offsets(c_[.9*x, .55*y+.03])
    new.set_color("w" if total > 2000 else
        where(x*x+y*y < 1, "#fa6", "#6af"))
    s = f"{est:.5f}"            # gold = right
    ok = argmin([*map(str.__eq__, s, PI), 0])
    gold.set_text("π ≈ " + s[:ok])
    grey.set_text("π ≈ " + s)
    num.set_text(f"{total:,} dots")
plt.figure(0, (4, 3.8), facecolor="#07070c")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
BG = (BOARD * .1 + EDGE * .2)[..., None] + .03
img = ax.imshow(BG, extent=(*BOX[1], *BOX[0]))
new = ax.scatter([], [], s=9, c="w", lw=0)
PI, kw = "3.14159", dict(size=20, ha="left",
                         family="monospace")
grey = ax.text(-.95, -.85, "", c="#777", **kw)
gold = ax.text(-.95, -.85, "", c="#fc4", **kw)
num = plt.figtext(.4,.04,"",c="#999",size=8)
for t in r_[0:T[-1] + .5:1 / 30]: frame(t)
plt.show()
