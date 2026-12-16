# in60lines #15
from numpy import *
import matplotlib.pyplot as plt
Y, X = mgrid[3.9:-1.8:228j, -3:3:240j]
snow = 1.0*(YARD := abs(Y) < 1.35)  # 10 cm
CELL = .1 * .025 * .025 / .45  # m3 a pixel
GOAL = array([.45, .33, .22])  # radius, m
B0 = array([[0., 0, 0, .004]]*3)   # u v z m3
B = c_[0*B0[:, :2], (0,.8,1.36), 4.2*GOAL**3]
C = array([-1.3 - .8j, 1.3 - .6j, 1.4j])
def frame(f):
    global litres, done, B
    if f == 0: B, done = B0, 999   # restart
    R = cbrt(B[:, 3] * 3 / 4 / pi)
    for k in where(R < GOAL)[0]: roll(k, f, R)
    if all(R >= GOAL): done = minimum(done, f)
    litres = 1000 * B[:, 3].sum()
    show(f, R); plt.pause(1 / 30)
def roll(k, f, R):             # gathers snow
    p = C[k] + (1.4-f/250)*exp(1j*(f/22+2*k))
    u, v = B[k, :2] = p.real, p.imag
    foot = hypot(X - u, Y/.45 - v) < .7 * R[k]
    B[k, 3] += CELL * snow[foot].sum()
    snow[foot] = 0
def show(f, R):
    if f > done:               # stack them
        z = cumsum(2 * R - .1) - 2 * R + .1
        B[:, 2] += (z - B[:, 2]) * .1
        B[:, :2] *= .9
    g = GRASS + snow[..., None]*(.76, .76, .9)
    for (u, v, z, _), r in zip(B, R):  # shade
        g[hypot(X-u, (Y-.45*v)/.3) < r] *= .7
    c = where(YARD[..., None], g, SKY)
    for k in argsort(B[:, 2] - 5 * B[:, 1]):
        u, v, z, _ = B[k]; r = R[k]
        nx, ny = (X-u)/r, (Y-.45*v-z)/r - 1
        nz = sqrt(maximum(0, 1-nx*nx-ny*ny))
        l = .55 + .45*(.7*nz + .5*ny - .4*nx)
        m = nz > 0             # a ball, lit
        c[m] = l[m, None] * (.92, .95, 1)
    if f > done + 40:          # face
        a, b = X - B[2,0], Y - B[2,2] - R[2]
        c[hypot(abs(a)-.09, b-.085)<.038] = 0
        c[(0 < a) & (abs(b) < .055-a/5)] = (
            1, .5, .1)         # carrot nose
    c *= 1 + .5*exp(-(f-done-45)**2 / 80)
    img.set_data(clip(c, 0, 1))
    F[:, 1] = (F[:, 1] + 1.785) % 5.7 - 1.8
    F[:, 0] += .004 * sin(f / 9 + 3 * F[:, 1])
    flakes.set_offsets(F)
plt.figure(0, (4, 3.8), facecolor="#0b1830")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
GRASS = array((.12, .16, .1)); done = -99
SKY = (6 - Y[..., None]) * (.03, .04, .06)
F = random.random((400, 2)) * 6 - (3, 1.8)
img = ax.imshow(SKY, extent=(-3,3,-1.8,3.9))
flakes = ax.scatter(*F.T, s=2, c="w", lw=0)
ax.axis((-2.55, 2.55, -1.4, 3.45))   # zoom
for f in range(-20, 330): frame(f)
plt.show()
