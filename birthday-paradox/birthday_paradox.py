# in60lines #20
from numpy import *
import matplotlib.pyplot as plt
from matplotlib.collections import *
T = [0, 3.8, 7.4, 11.2, 13.8, 17.1, 19.6,
     22.2, 26.5, 31.3, 37.8, 40.8, 42.8]
r = random.default_rng(63)
B = r.integers(0, 365, (10000, 60))  # rooms
HIT = [mean([len({*b[:n]}) < n for b in B])
       for n in range(61)]  # rooms w/ match
CODES = 1 + int(sqrt(2*log(2)*1e6))  # 50%
def frame(t):
    global n
    n = int(interp(t, *KN))  # in the room
    m = int(interp(t, KM, KV))  # curve
    show(t, [*B[0,:n]], m, m - 37*(t > T[7]))
    plt.pause(1 / 30)
def show(t, d, m, k):
    up = [x in d[:i] for i, x in enumerate(d)]
    P = ring(array(d), .62 + .08 * array(up))
    two = array([d.count(x) > 1 for x in d])
    ppl.set(offsets=P, sizes=14 + 24*two,
            fc=list(where(two, GOLD, BLUE)))
    i, j = triu_indices(n, 1)   # every pair
    web.set_segments(stack([P[i], P[j]], 1))
    web.set_alpha(clip(t - T[8], 0, 1) * .2)
    ct.set_text(f"{n} people\n{len(i)} pairs")
    curve.set_data(X[2:m + 1], Y[2:m + 1])
    dot.set_data([X[k]], [Y[k]])
    note.set_text(f"{k} people: {HIT[k]:.0%}")
    note.set_x(clip(X[k], -1, .95))
    note.set_y(Y[k] + .22)
    code.set_alpha(float(t > T[9]))
def ring(day, r):               # calendar
    a = pi/2 - 2*pi * day / 365
    return c_[r * cos(a), r * sin(a) + .34]
KN = (0, T[1], T[1]+.1, T[2]), (23, 23, 1, 23)
KM = sorted([T[3] - .05, T[3], T[7], *T[4:7],
             *add(T[4:7], 1)])  # hold 1 s
KV = 23, 2, 10, 10, 23, 23, 40, 40, 60
X = -1.3 + 2.6 * arange(61) / 60  # people
Y = -1.25 + .55 * array(HIT)  # match share
BLUE, GOLD = "#6cf", "#fc4"
plt.figure(0, (4, 3.8), facecolor="#0a0a12")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
ax.axis([-1.5, 1.5, -1.42, 1.43])
ax.plot(*ring(arange(366), .6).T, c=".3")
ax.plot(X, X*0 - .975, ":", c=".4")  # 50%
web = LineCollection([], color=GOLD, lw=.4)
ax.add_collection(web)
ppl = ax.scatter([], [], s=14, zorder=3)
ct = ax.text(0, .24, "", c="w", ha="center")
curve, = ax.plot([], [], c=GOLD, lw=1.5)
dot, = ax.plot([], [], "o", c=GOLD, ms=4)
note = ax.text(0, 0, "", c=GOLD, size=8,
               ha="center")
code = ax.text(0, -.52, ha="center", c=".9",
       s=f"6-digit codes:\n50% by {CODES:,}")
for t in r_[0:T[-1] + .5:1 / 30]: frame(t)
plt.show()
