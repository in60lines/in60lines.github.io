# in60lines #23
from numpy import *
import matplotlib.pyplot as plt
r = random.default_rng(23)
GAS = array([[.5, .1, .9],    # nitrogen
             [.1, 1, .4],     # oxygen, green
             [1, .1, .15]])   # oxygen, red
KM = 0, 100, 200, 999           # colour bands
H, W, HZ = 228, 240, -.3        # px, shore
RAY = r.uniform(-1.1, 1.1, 90)  # curtain rays
hits, sky = 0, zeros((H, W, 3))
def frame(f):
    global hits
    x, km = electrons(f / 30)
    hits += len(x)              # electrons in
    show(f / 30, x, km)
    if f >= 0: plt.pause(1 / 30)
def electrons(t):
    storm = 1 + 4 * exp(-((t - 7.5) / .7)**2)
    n = int(15000 * storm)      # substorm
    x = RAY[r.integers(0, 90, n)] + .03*sin(t)
    x = x + r.normal(0, .012, n)
    km = 90 + r.exponential(45, n)  # stop
    return x, km
def show(t, x, km):
    global sky
    y = base(x, t) + (km - 90) / 320
    b = digitize(km, KM) - 1    # which glow
    new = [ink(x[b == k], y[b == k]) for k in
           range(3)]
    sky = .8 * sky + stack(new, -1) @ GAS
    img.set_data(look(sky))
def base(x, t):                 # curtain foot
    return (.1 + .1 * sin(2.5*x + .4*t)
            + .04 * sin(9*x - 2*t))
def ink(x, y):                  # -> pixels
    return histogram2d(-y, x, (H, W),
                       [[-1, 1], [-1, 1]])[0]
def look(s):
    for k in (1, -1) * 3:       # glow
        s = (s+roll(s,k,0)+roll(s,k,1)) / 3
    top = s.max(-1, keepdims=True)
    a = s / maximum(top, s.max()/7 + 8)
    a[HR:] = a[2*HR-H:HR][::-1] * .35  # lake
    return clip(a, 0, 1)
HR = int((1 - HZ) / 2 * H)      # shore row
plt.figure(0, (4, 3.8), facecolor="k")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
img = ax.imshow(sky, extent=(-1, 1, -1, 1),
                aspect="auto")
S = r.random((300, 2)) * (2, 1.3) - (1, -HZ)
ax.scatter(*S.T, s=1, c="w", alpha=.7, lw=0)
X = linspace(-1, 1, 401)        # pine shore
tall = r.uniform(.05, .18, 23)
cone = 1 - abs((11*X + 11) % 1 - .5) * 2
P = HZ + tall[int_(11*X + 11)] * cone
ax.fill_between(X, HZ-.03, P, color="#13262b")
ax.set(xlim=(-1, 1), ylim=(-1, 1))
for f in range(-30, 330): frame(f)
plt.show()
