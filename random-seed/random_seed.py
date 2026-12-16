# in60lines #24
from numpy import *
import random, secrets          # Python's own
import matplotlib.pyplot as plt
T = [0, 3.3, 7.6, 12, 15.7, 20.9, 25.2, 28.6,
     31, 34.3, 41.4, 46.4, 49.5]  # narration
def walk(seed, n=4000):         # random steps
    random.seed(seed)
    turn = [random.gauss(0, .5)
            for i in range(n)]
    w = cumsum(exp(1j * cumsum(turn)))
    w -= w.mean()               # centre
    return w / abs(w).max()     # and fit
A, B = walk(42), walk(43)       # two seeds
ABC = "abcdefghjkmnpqrstuvwxyz23456789"
def password(seed):             # the bad way
    random.seed(seed)
    return "".join(random.choices(ABC, k=10))
DAY = 1767225600                # 1 Jan 2026
SECRET = password(DAY + 37412)  # at 10:23:32
FOUND = next(k for k in range(86400)
             if password(DAY + k) == SECRET)
SAFE = secrets.token_hex(5)     # unguessable
SHOW = ["password: "+p for p in (SECRET,SAFE)]
def frame(t):
    global n, tries
    n = int(interp(t, KN, VN))  # steps drawn
    tries = int(interp(t, *KT))  # guesses
    show(t, n, tries)
    plt.pause(1 / 30)
def show(t, n, k):
    two = int(t > T[3])         # right: 43
    for p, w in zip(path, (A, [A, B][two])):
        p.set_data(w.real[:n], w.imag[:n])
    name.set_text(f"seed {42 + two}")
    guess.set_text(f"try {k + 1:>6,}: "
                   + password(DAY + k))
    guess.set_c("#5e9" if k==FOUND else ".7")
    pw.set_text(SHOW[int(t > T[10])])  # safe?
KN = (0, T[1], T[1]+.1, T[2], T[3], T[3]+.1,
      T[4], T[5], T[5]+.1, T[6])  # redraws
VN = (4000, 4000, 0) * 3 + (4000,)  # steps
KT = ((T[7], T[9], T[10]-2, T[10], T[12]),
      (0, 200, FOUND, FOUND, 86399))
plt.figure(0, (4, 3.8), facecolor="#0a0a10")
path, name = [], []
for x in .02, .51:              # two runs
    ax = plt.axes((x, .34, .47, .5))
    ax.axis("off")
    ax.axis((-1, 1, -1.35, 1))
    path += ax.plot([], [], c="#fc4", lw=.5)
    name += [ax.text(0,-1.3, "seed 42", c="w",
                     size=8, ha="center")]
name = name[1]                  # right one
pw = plt.figtext(.07, .22, "", c="w", size=10,
                 family="mono")
guess = plt.figtext(.07, .13, "", size=10,
                    family="mono")
for t in r_[0:T[-1] + .5:1 / 30]: frame(t)
plt.show()
