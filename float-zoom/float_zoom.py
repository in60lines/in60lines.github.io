# in60lines #04
import math
from decimal import Decimal as D
import numpy as np
import matplotlib.pyplot as plt
T = [0, 4.9, 7.2, 9.9, 11.6, 13.6, 21.2, 24.7,
     30.4, 33.1, 35.6]  # narration (s)
a, b = D(.1 + .2), D(.3)     # stored values
ZT = [0, 1.8, T[1], T[3], T[4], T[6], T[7]]
ZK = [16, 0, 0, 15.2, 16, 16, 0]  # 10^k
num, den = (.1).as_integer_ratio()  # 2**55
bits = f"0.{num:055b}"[:30] + "..."
close = math.isclose(.1 + .2, .3)
money = D("0.1") + D("0.2")
def zoom_to(t):              # the number line
    k = np.interp(t, ZT, ZK)
    pt.set_data([float(a - b) * 10**k], [0])
    pt.set_mec("#f66" if k > 15.5 else "C1")
    n = min(2 + int(k), 19)  # digits seen
    sa.set_text(f"0.1+0.2 = {a:.{n}f}")
    sb.set_text(f"    0.3 = {b:.{n}f}")
    for m, tk in (1, big), (2, small):
        x = np.r_[-99:100] * 10 ** (k % 1 - m)
        tk.set_data(x, 0 * x)  # tick marks
    small.set_alpha(k % 1)   # finer ticks
    return k
def say(t):                  # type it out
    for i, txt, s in SAY:
        n = 1 + int(12 * (t - T[i]))  # typed
        if t >= T[i]: txt.set_text(s[:n])
def frame(t):
    k = zoom_to(t)
    say(t); plt.pause(1 / 30)
def L(y, s, c, x=""):        # a line of text
    t = fig.text(.5, y, x, size=s, color=c)
    t.set(ha="center", va="top"); return t
plt.rcParams["font.family"] = "monospace"
fig = plt.figure(figsize=(4, 3.8))
fig.set_facecolor("#0b0a10")
ax = fig.add_axes([.03, .36, .94, .18])
ax.axis("off"); ax.axis([-1, 1, -1, 1])
ax.axhline(0, c="#666", lw=1)
big, = ax.plot([], [], "|", ms=16, c=".55")
small, = ax.plot([], [], "|", ms=7, c=".4")
ax.plot(0, 0, "|", ms=44, mew=3, c="#4ea")
pt, = ax.plot(0, 0, "oC1", ms=14, mew=3)
top = L(.8, 15, "w", "0.1 + 0.2 == 0.3")
res = L(.72, 13, "#f66")
sa, sb = L(.63, 8, "C1"), L(.57, 8, "#4ea")
why = L(.3, 11, ".8")
SAY = [(4, res, f"-> {.1 + .2 == .3}"),
       (5, why, "0.1 in binary:\n" + bits),
       (6, why, f"stored:\n{D(.1):.28f}..."),
       (7, why, f"math.isclose:\n-> {close}"),
       (8, why, "Decimal 0.1 + 0.2\n"
                f"-> {money}")]
for f in range(int(30 * T[-1]) + 15):
    frame(f / 30)
plt.show()
