# in60lines #22
from numpy import *
import matplotlib.pyplot as plt
T = [0, 4.2, 7.5, 11, 14.5, 18.4, 21.3, 24.5,
     30.6, 34.8, 37, 41.1, 44.6]  # narration
TENTH = floor(.1 * 2**23) / 2**23  # 24 bits
V = 2001     # m/s: GAO 687 m per .3433 s
GATE = 275   # m: radar window (model)
def drift(h):                   # error, s
    ticks = round(h * 36000)    # tenths
    return ticks * .1 - ticks * TENTH
def frame(t):
    global h, err
    h = interp(t, KT, KH)       # hours on
    h %= 8 if t > T[9] else 1e9   # restarts
    err = drift(h)
    show(h, err * V)            # metres off
    plt.pause(1 / 30)
def show(h, off):
    win.set_x(off - GATE / 2)
    ok = abs(off) < GATE / 2
    win.set_color("#5e9" if ok else "#f55")
    clock.set_text(f"running {h:5.1f} h\n"
                   f"off by  {err:.4f} s")
    gap.set_text(f"window off {off:.0f} m "
                 f"({off / GATE:.0%})")
    H = linspace(0, h, 80)
    line.set_data(H, drift(H))
    dot.set_data([h], [err])
KT = (0, 1.2, 1.3, T[1], T[1]+.1, T[4],
      T[4]+1, T[5], T[5]+1, T[6], T[7],
      T[7]+.1, T[8]-.5, T[9], T[9]+.1, T[12])
KH = (100, 100, 0, 100, 0, 8, 8, 20, 20, 100,
      100, 0, 100, 100, 0, 40)  # hours
plt.style.use("dark_background")
plt.figure(0, (4, 3.8), facecolor="#07080c")
top = plt.axes((.05, .47, .9, .27))
top.axis("off")
top.set(xlim=(-300, 900), ylim=(0, 1))
win = plt.Rectangle((0, .2), GATE, .6)
win.set_alpha(.4)
top.add_patch(win)
top.plot(0, .5, "o", c="w")  # the Scud
top.text(0, .88, "Scud", ha="center", size=8)
top.text(-270, .02, "radar window", size=8,
         c=".6")
gap = top.text(-270, -.3, "", size=8)
clock = plt.figtext(.07, .83, "", size=9,
                    va="top", family="mono")
low = plt.axes((.2, .18, .7, .18))
low.set(xlim=(0, 100), ylim=(0, .36),
        xlabel="hours running")
low.set_ylabel("clock off (s)")
low.set_facecolor("none")
line, = low.plot([], [], c="#fc4")
dot, = low.plot([], [], "o", c="#fc4", ms=4)
for t in r_[0:T[-1] + .5:1 / 30]: frame(t)
plt.show()
