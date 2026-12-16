# in60lines #14
from numpy import *
import matplotlib.pyplot as plt
r = random.default_rng(14)
N = 40000                    # stars
R = 15 * r.random(N)**1.7 + .2   # kpc out
A = 2 * pi * r.random(N)     # angle
Z = r.normal(0, .3, N)       # disc depth
KM = 3.086e16 / 3.156e13     # kpc @ 1 km/s
def speed(R):                # km/s, flat
    return 230 * (1 - exp(-R / 1.2))
W = speed(R) / R / KM        # rad per Myr
SUN = 8.2                    # kpc: us
YEAR = 2 * pi * SUN / speed(SUN) * KM
ARM = 28 / KM                # arm pattern
def frame(f):
    global t
    t = f * .95              # million years
    show(f, A + W * t)
    plt.pause(1 / 30)
def show(f, a):
    arm = cos(2 * (a - ARM*t - 4.7*log(R)))
    arm = maximum(arm, 0) ** 6   # young stars
    x, y = R * cos(a), R * sin(a)
    Y = .72 * y + .7 * Z - 2.4   # tilted view
    c = [ink(x, Y, o+k*arm) for o, k in TONE]
    c = dstack(c) * (1+exp(-(t-YEAR)**2/200))
    img.set_data(clip(.15*c+.3*soft(c), 0, 1))
    s = SUN * exp(1j * speed(SUN)/SUN/KM * t)
    path.append((s.real, .72 * s.imag - 2.4))
    sun.set_data(*zip(*path[-1:]))
    lap.set_data(*zip(*path))
    here.set_position(path[-1])
    here.set_ha(SIDE[int(s.real > 0)])
def ink(x, y, w):            # stars -> pixels
    return histogram2d(-y, x, (228, 240), BOX,
                       weights=w)[0]
def soft(a):                 # glow
    for s in (1, -1) * 4:
        a = (a+roll(a, s, 0)+roll(a, s, 1))/3
    return a
plt.figure(0, (4, 3.8), facecolor="#03030a")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
TONE = (.3, .6), (.22, .8), (.14, 1.3)  # blue
BOX = [[-15.2, 15.2], [-16, 16]]  # kpc
img = ax.imshow(zeros((228, 240, 3)),
                extent=(-16, 16, -15.2, 15.2))
path = []                    # our sun's lap
SIDE = "left", "right"       # label
lap, = ax.plot([], [], c="#ffcc55", lw=1.3)
sun, = ax.plot([], [], "o", c="#ffcc55", ms=5)
here = ax.text(0, 0, " you are here ", size=8,
               c="#ffcc55", va="center")
here.set_backgroundcolor("#03030a99")
here.set_zorder(1)           # dot on top
for f in range(300): frame(f)
plt.show()
