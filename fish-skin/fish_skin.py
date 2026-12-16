# in60lines #11
# nobody paints a fish: two chemicals do
from numpy import *
import matplotlib.pyplot as plt

W, H = 240, 228
y, x = mgrid[1:-1:H * 1j, -1.05:1.05:W * 1j]
BODY = ((x + .15) / .72)**2 + (y / .42)**2 < 1
FINS = (abs(y) < x - .42) & (x < .95)  # tail
FINS |= (y > 0) & (y < .62 - .9 * abs(x + .1))
EYE = hypot(x + .62, y - .08) < .045
r = random.default_rng(11)
U, V = 1 + 0 * x, 0 * x   # two chemicals
s = (x < -.5) & (r.random((H, W)) < .02)
V[BODY & s] = .9          # specks at the head
F = .039 - .008 * (x + .9)  # head: spots
k = .065 - .005 * (x + .9)   # tail: maze
def lap(Z):              # spreads out
    return (roll(Z, 1, 0) + roll(Z, -1, 0)
            + roll(Z, 1, 1) + roll(Z, -1, 1)
            - 4 * Z)
def react(n):
    global U, V
    for _ in range(n):
        uvv = U * V * V            # V eats U
        U += .16 * lap(U) - uvv + F * (1 - U)
        V += .08 * lap(V) + uvv - (F + k) * V
        U[~BODY], V[~BODY] = 1, 0  # skin only
def frame(f):
    global ink, done
    react(27)
    ink = 100 * mean(V[BODY] > .2)  # painted
    if ink > 36:             # at the tail
        done = minimum(done, f)
    show(f); plt.pause(1 / 30)
def show(f):
    p = clip(4 * V, 0, 1)[..., None]  # ink
    wave = sin(9*x + f/7) * sin(7*y - f/11)
    c = (1 - p) * GOLD + p * (.04, .07, .2)
    pop = .5 * exp(-(f - done)**2 / 50)
    c *= (LIT + .12 * wave + pop)[..., None]
    c[hypot(x+.62, y-.08) < .07] = 1
    c[EYE] = 0
    img.set_data(dstack([clip(c, 0, 1), A]))
    ax.set_ylim(H + B[f] - 25, B[f] - 25)
def blur(a):
    for _ in range(12): a = (a + lap(a) / 5)
    return a
plt.figure(0, (4, 3.8), facecolor="#04121f")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
GOLD = array((1, .58, .16))
LIT = .45 + .7 * blur(1. * BODY) ** .5
A = clip(BODY + .55 * FINS + EYE, 0, 1)
B = 4 * sin(arange(420) / 25)  # it floats
img = ax.imshow(0 * dstack([x] * 4))
react(400); done = 999      # first specks
for f in range(345): frame(f)
plt.show()
