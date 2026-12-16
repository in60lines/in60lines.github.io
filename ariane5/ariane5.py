# in60lines #21
# Ariane 5, 1996: one number too big
import numpy as np
import matplotlib.pyplot as plt

T = [0, 4, 7.4, 10, 15, 22, 25.9, 30.5, 34.8,
     38.9, 42.9, 45.5]  # narration (s)
LIM = 2**15 - 1              # int16 max
FAIL, END = 36.7, 39.0       # s after launch
K = {"Ariane 4": .2, "Ariane 5": 1.0}
def bh(f, k):                # model: grows
    return LIM * k * (f / FAIL) ** 2
def int16(v):                # Ada: no wrap
    return int(v) if v <= LIM else "ERROR"
def clock(t):                # story -> flight
    x = [T[i] for i in (1, 5, 7, 9, 9, 10)]
    y = [0, FAIL, END, END, 0, END]
    return np.interp(t, x, y, END, END)
def frame(t):
    f = clock(t)
    v = bh(f, K["Ariane 5"])
    show(f, v, t)
    plt.pause(1 / 30)
def pos(f):                  # swerve at FAIL
    x = np.maximum(f - FAIL, 0) ** 2
    return np.c_[x, f / 3]
def show(f, v, t):
    bad = int(f >= END)
    rocket.set_data(*pos(f).T)
    rocket.set(marker="^*"[bad], ms=12+18*bad)
    rocket.set_color("r" if bad else "#4af")
    d = (t - T[7]) % 4       # debris loops
    bits.set_offsets(pos(END) + V * d
                     - [0, d * d / 2])
    bits.set_visible(bad)
    for b, k in zip(bars, K.values()):
        b.set_height(min(bh(f, k), LIM * 1.3))
    out.set_text(f"t+{f:4.1f}s  BH={v:,.0f}\n"
                 f"int16(BH) -> {int16(v)}")
    out.set_color("#f55" if f > FAIL else "w")
plt.style.use("dark_background")
fig = plt.figure(figsize=(4, 3.8))
fig.set_facecolor("#0b0a10")
sky = fig.add_axes([.08, .2, .42, .52])
sky.axis("off"); sky.axis([-2, 6, -2, 14])
rocket, = sky.plot([], [])
V = np.random.randn(40, 2) * 2
bits = sky.scatter(*V.T, s=6, c="#fb2")
gauge = fig.add_axes([.56, .2, .34, .52])
gauge.axis("off"); gauge.set_ylim(0, 45000)
bars = gauge.bar([0, 1], 0, color=".45")
bars[1].set_color("#fb2")
gauge.axhline(LIM, c="#f55", lw=2)
gauge.text(-1.3, LIM, "32,767", c="#f55")
for i, n in enumerate(K):
    gauge.text(i - .4, 4.2e4, n, size=8)
out = fig.text(.5, .04, "", ha="center")
for i in range(int(30 * T[-1]) + 15):
    frame(i / 30)
plt.show()
