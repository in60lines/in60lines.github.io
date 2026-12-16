# in60lines #18
from numpy import *
import matplotlib.pyplot as plt
T = [0, 4.3, 10, 13.6, 16.8, 20.5, 24.9, 27.6,
     32.3, 34.9, 40.1, 42.6, 44.9]
LBF = 4.45        # newtons in one pound-force
K = 40            # thruster firings (model)
PUSH = 49 / K     # km each one moves the path
def lowest(k, fixed):           # km over Mars
    seen = PUSH * k             # read as N*s
    sent = PUSH * k * LBF       # was lbf*s
    return 226 - (sent - seen) * (not fixed)
def at(x, h):                   # km -> screen
    return x, -.55 + h/330 - .45*x*x
def frame(t):
    global low
    k = int(interp(t, KT, (K, K, 0, 0, K)))
    low = lowest(k, t > T[9])   # real path
    show(t, k, interp(t, XT, XV))
    plt.pause(1 / 30)
def show(t, k, x):
    nav.set_data(*at(S, 226 + 400*S*S))
    real.set_data(*at(S, low + 400*S*S))
    ok = t > T[9]               # fixed run
    h = low + 400*x*x           # probe height
    burn = h < 80 and not ok    # too deep
    probe.set_offsets([at(x, h)])
    probe.set_color("#f60" if burn else "w")
    probe.set_alpha(1 - (T[8] < t < T[9]))
    real.set_color("#5e9" if ok else "#fc4")
    fire.set_text(f"thruster firings: {k}")
    tag.set_text(f"real path: {low:.0f} km")
    tag.set_position(
        (0, maximum(-.47 + low/330, -.2)))
KT = 0, T[1], T[1]+.1, T[2], T[6]
XT = 0, T[1], T[1]+.1, T[7], T[8], T[9], T[11]
XV = -.2, -.1, -.9, 0, .4, -1, 1
S = linspace(-1.2, 1.2, 200)    # path samples
plt.figure(0, (4, 3.8), facecolor="#05050a")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
Y, X = mgrid[1:-1:228j, -1.05:1.05:240j]
H = (Y + .55 + .45*X*X)[..., None] * 330  # km
SKY = exp(-abs(H) / 45) * (.5, .25, .3)
MARS = (1 + Y[..., None]) * (.55, .22, .1)
ax.imshow(clip(where(H < 0, MARS, SKY), 0, 1),
          extent=(-1.05, 1.05, -1, 1))
ax.plot(*at(S, 80 + 0*S), ":", c="#f44")
ax.text(0, -.46, "80 km: survival", size=8,
        c="#f44", ha="center")  # lower: burns
nav, = ax.plot([], [], "--", c="#6cf", lw=1)
real, = ax.plot([], [], c="#fc4", lw=1.5)
probe = ax.scatter([], [], s=30, zorder=3)
ax.text(0, .36, "navigation: 226 km",
        size=8, c="#6cf", ha="center")
kw = dict(size=8, ha="center")
fire = ax.text(0, -.7, "", c=".8", **kw)
tag = ax.text(0, 0, "", c="#fc4", **kw)
ax.axis((-1.05, 1.05, -1, 1))
for t in r_[0:T[-1] + .5:1 / 30]: frame(t)
plt.show()
