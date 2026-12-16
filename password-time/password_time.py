# in60lines #08
from numpy import *
import matplotlib.pyplot as plt
T = [0, 3.9, 7.6, 11.5, 14.2, 17.1, 20, 22.9,
     25.8, 29.2, 34.2, 40.3, 45.8, 48]
RATE = 1e10                     # guesses / s
SETS = [(26, "a-z", "#44eeaa"),
        (94, "a-Z 0-9 #!", "#ff9933")]
PER = (7.5, "years"), (4.94, "days"), (0, "s")
MARK = {0: "1 second", 4.94: "1 day", 7.5:
        "1 year", 17.64: "age of universe"}
def dec(n, k):         # log10 of the seconds
    return n * log10(k) - log10(2 * RATE)
def says(n, j):        # the time, in words
    K, name, _ = SETS[j]; d = dec(n, K)
    u, w = next(x for x in PER if x[0] <= d)
    v = float(f"{10 ** (d - u):.2g}")
    return f"{n} {name}: {v:,.{+(v<10)}f} {w}"
def frame(t):
    global L, i, d
    L = grow(2), grow(6)   # both keyboards
    i = int(t >= T[5]); n = int(L[i])
    d = dec(L[i], SETS[i][0])  # log10 s
    show(t, says(n, i)); plt.pause(1 / 30)
def grow(k):           # each letter: x k
    return interp(t, T[k:k + 3], (8, 12, 16))
def at(q, a):          # 3D helix -> screen
    x, y = cos(a - t / 6), sin(a - t / 6)
    k = 4 / (4 - y)    # perspective
    return c_[x * k, (.13*q - .3*y) * k], k
def show(t, s):
    g = -6 + (U + t) % 1 * (d + 6)  # guesses
    for a, q, b in (dots, X, A), (run, g, g):
        p, k = at(q, 2 * b); a.set_offsets(p)
        a.set_sizes(k+(q<d)*k*(3+6*(q>17.6)))
    for j, (K, *_) in enumerate(SETS[:i + 1]):
        q = dec(r_[4:L[j], L[j]], K)
        p = at(q, 2 * q)[0]
        for b in B[j]: b.set_offsets(p)
    if t > T[10]: s = "dictionary word: <1 ms"
    if t > T[11]:      # the advice, proven
        s = says(12, 0) + "\n" + says(8, 1)
    top.set_text(s); top.set_color(SETS[i][2])
plt.figure(0, (4, 3.8), facecolor="#0b0a10")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
ax.axis([-1.24, 2.22, -2.28, 7.52])
D = linspace(-6, 23, 4000)       # time axis
X = r_[D, repeat([*MARK], 400)]  # + dials
A = r_[D, tile(D[:400], 4) * 1.1]
U = random.default_rng(8).random(3000)
dots = ax.scatter(X, X, c=X, cmap="plasma")
run = ax.scatter(U, U, c="w", alpha=.3, lw=0)
B = [[ax.scatter([], [], z, c, alpha=30 / z)
      for z in (30, 400)] for *_, c in SETS]
for m, s in MARK.items():
    ax.text(1.15, .13 * m, s, c=".7", size=8)
top = plt.figtext(.5, .70, "", size=11,
                  ha="center", va="top")
for t in r_[0:T[-1] + .5:1 / 30]: frame(t)
plt.show()
