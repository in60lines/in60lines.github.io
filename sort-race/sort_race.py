# in60lines #12
from numpy import *
import matplotlib.pyplot as plt
from itertools import islice
T = [0, 4.5, 9.2, 13.1, 17, 19.6, 21.5, 24.4,
     28, 31.6, 37.3, 39.3, 41.8]  # narration
N = 1000                        # numbers
def bubble(a):                  # swap pairs
    for i in range(N):
        for j in range(N - 1 - i):
            if a[j] > a[j + 1]:
                a[j], a[j+1] = a[j+1], a[j]
            yield j             # 1 comparison
def quick(a, lo=0, hi=N - 1):   # split in two
    if lo >= hi: return
    p, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < p:
            a[i], a[j] = a[j], a[i]; i += 1
        yield j                 # 1 comparison
    a[i], a[hi] = a[hi], a[i]
    yield from quick(a, lo, i - 1)
    yield from quick(a, i + 1, hi)
data = random.default_rng(12).permutation(N)
A, B = list(data), list(data)
Q, Z = len([*quick([*data])]), N*(N-1)//2
S = 300 + (Q-300) / (T[3]-T[2]) * (T[5]-T[2])
K = [((0, T[2], T[3]), (0, 300, Q)),
     ((0, T[2], T[5], T[6]), (0, 300, S, Z))]
G, n, c = [quick(A), bubble(B)], [0]*2, [0]*2
def frame(t):                   # same pace
    for k in 0, 1:              # until T[5]
        m = int(interp(t, *K[k])) - n[k]
        for c[k] in islice(G[k], m): n[k] += 1
    show(t); plt.pause(1 / 30)
def show(t):
    for k, a in enumerate((A, B)):
        v = array(a) / N        # value=colour
        w = (.3 + .7*v) * E * exp(1j*t / 5)
        dots[k].set_offsets(c_[w.real + X[k],
                               .6 * w.imag])
        dots[k].set_color(plt.cm.hsv(v))
        dots[k].set_sizes(5+90*(E == E[c[k]]))
        ok = n[k] == (Q, Z)[k]  # sorted
        s = f"{NAME[k]}\n{n[k]:,} comparisons"
        txt[k].set_text(s + " ✓" * ok)
        txt[k].set_color(("w", "#5e9")[ok])
    top.set_alpha(float(t > T[6]))
plt.figure(0, (4, 3.8), facecolor="#0b0a10")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
ax.axis([-2.2, 2.2, -1.6, 1.6])
E = exp(2j*pi/N * arange(N)); X = -1.1, 1.1
NAME = "quicksort", "bubble sort"
dots = [ax.scatter([], [], lw=0) for x in X]
txt = [ax.text(x, -.9, "", size=8, va="top",
               ha="center") for x in X]
top = ax.text(0, -.8, f"{Z//Q}x the work",
              c="#f66", size=14, ha="center")
for t in r_[0:T[-1] + .5:1 / 30]: frame(t)
plt.show()
