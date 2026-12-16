# in60lines #02
# stir a 3D heart into honey... then unstir it
from numpy import *
import matplotlib.pyplot as plt

R1, R2, N = .5, 3.0, 20000   # rod, jar, drops
x, y, z = random.rand(3, 9 * N) * 2.6 - 1.3
a, b = x*x + 2.25*y*y + z*z - 1, x*x + .11*y*y
h = a**3 < b * z**3              # 3D heart
x, y, z = c_[x, .8 * y + 1.7, z][h][:N].T
t = (z - z.min()) / ptp(z)       # dye shade
ink = c_[t**0, .45*t + .08, .45*t + .25]
r, th = hypot(x, y), arctan2(y, x)
k = R1**2 / (R2**2 - R1**2)      # Stokes flow
w = k * (R2**2 / r**2 - 1)  # spin by radius
turns, STEP = 0, 2 * pi / 9    # per frame
CAM = [40, 85, 365, 435], [0, 1, 1, 0]

# way 1: stir it, -1: unstir it
def frame(f, way):
    global th, turns
    th = th + way * STEP * w
    turns += way / 9
    show(f); plt.pause(1 / 30)

def cam(p, f):               # 3D -> screen
    u, a = interp(f, *CAM), .5 * sin(f / 120)
    x, y, z = (p - (0, 1.7 - 1.7 * u, 0)).T
    e = (x + 1j * y) * exp(1j * a)
    k = 5 / (6 + 7*u + .9*e.imag - .44*z)
    s = c_[e.real, .9 * z + .44 * e.imag]
    return s * k[:, None], k
def show(f):
    p, k = cam(c_[r*cos(th), r*sin(th), z], f)
    pop = 1 + 3*exp(-(f-437)**2 / 30)  # back
    for a, s in (drop, 4*pop), (glow, 40*pop):
        a.set_offsets(p); a.set_sizes(s * k)
    for g in rim: g.set_data(*cam(J, f)[0].T)
    e = r_[0, 0, R1 * exp(2j * pi * turns)]
    o = c_[e.real, e.imag, [-1.5, 1.6, 1.6]]
    rod.set_data(*cam(o, f)[0].T)

fig = plt.figure(figsize=(4, 3.8))
fig.set_facecolor("#0b0a10")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
ax.axis([-1.35, 1.35, -.725, 1.84])
q = R2 * exp(1j * r_[0:6.35:.05, nan])
J = r_[c_[q.real, q.imag, q.real * 0 - 1.5],
       c_[q.real, q.imag, q.real * 0 + 1.5]]
RIM = "#c98a3a"                  # amber glass
rim = [ax.plot(0, 0, c=RIM, lw=w, alpha=a)[0]
       for w, a in ((7, .08), (1.2, .8))]
rod, = ax.plot(0, 0, c=RIM, lw=3)
glow = ax.scatter(x, y, c=ink, alpha=.04)
drop = ax.scatter(x, y, c=ink, lw=0)

stir = [0]*45 + [1]*180 + [0]*30
steps = stir + [-1]*180 + [0]*25
for f, way in enumerate(steps): frame(f, way)
plt.show()  # next: #03 snowflake from a name
