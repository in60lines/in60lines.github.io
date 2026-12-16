# in60lines #25
from numpy import *
import matplotlib.pyplot as plt
r = random.default_rng(25)
N = 300                         # dots per arm
s = sqrt(r.random(N)) * 3 * pi  # spiral angle
A = c_[s * cos(s), s * sin(s)] / 10
P = r_[A, -A] + r.normal(0, .02, (2*N, 2))
Y = r_[zeros(N), ones(N)][:, None]  # arm
def brain():                    # random start
    g = random.default_rng(7)
    W = [g.normal(0, 1, (2, 32)), zeros(32),
         g.normal(0, .2, (32, 32)), zeros(32),
         g.normal(0, .2, (32, 1)), zeros(1)]
    return W, [(0, 0)] * 6
def run(W, X):                  # 2-32-32-1
    a = tanh(X @ W[0] + W[1])
    b = tanh(a @ W[2] + W[3])
    return a, b, 1/(1 + exp(-b @ W[4] - W[5]))
def learn(W, M, k):             # Adam step
    a, b, p = run(W, P)
    e = (p - Y) / len(P)        # how wrong
    gb = e @ W[4].T * (1 - b*b)
    ga = gb @ W[2].T * (1 - a*a)
    G = [P.T @ ga, ga.sum(0), a.T @ gb,
         gb.sum(0), b.T @ e, e.sum(0)]
    for i, g in enumerate(G):
        m = .9 * M[i][0] + .1 * g
        v = .999 * M[i][1] + .001 * g * g
        M[i] = m, v
        W[i] -= .02 * m / (1 - .9**k) / (
            sqrt(v / (1 - .999**k)) + 1e-8)
def frame(f):
    global W, M, steps, acc
    if f == 45: (W, M), steps = brain(), 0
    for i in range(2 * (f >= 45)):
        steps += 1; learn(W, M, steps)
    acc = ((run(W, P)[2] > .5) == Y).mean()
    show(f); plt.pause(1 / 30)
def show(f):
    p = run(W, GRID)[2].reshape(160, 160, 1)
    pop = 1 + exp(-((f - 225) / 10)**2)
    sure = abs(p - .5) * .65 + .07  # dim
    img.set_data(clip((p*GOLD + (1-p)*BLUE)
                      * sure * pop, 0, 1))
GOLD, BLUE = array([[1, .6, .1], [.1, .5, 1]])
X = linspace(-1.1, 1.1, 160)
GRID = dstack(meshgrid(X, -X)).reshape(-1, 2)
W, M = brain()
for k in range(1, 601): learn(W, M, k)  # end
steps = 600
plt.figure(0, (4, 3.8), facecolor="k")
ax = plt.axes((0, 0, 1, 1)); ax.axis("off")
img = ax.imshow(zeros((160, 160, 3)),
                extent=(-1.1, 1.1, -1.1, 1.1))
ax.scatter(*P.T, 5, ["#6cf"]*N + ["#fc4"]*N,
           edgecolors="w", lw=.4)
for f in range(330): frame(f)
plt.show()
