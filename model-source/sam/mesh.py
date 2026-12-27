# From the shape to a mesh with bones: the skin is found on a fine grid, thinned out where nothing happens, laid back on the shape, and tied to the bones.
import sys, numpy as np, time
sys.path.insert(0, __file__.rpartition('/')[0] or '.'); import shape as S
from multiprocessing import Pool
from skimage.measure import marching_cubes
F = np.float32; T0 = time.time(); say = lambda *a: print(f'{time.time() - T0:5.1f}s', *a, flush=True)
def work(a): return S.cat(a)
def many(f, p, P, n=60000): return np.concatenate(P.map(f, [p[i:i + n] for i in range(0, len(p), n)]))
def main():
    P = Pool(4); h = .085; lo = np.array([-7.2, -.4, -46.4], F); hi = np.array([7.2, 35.0, 27.4], F); n = np.ceil((hi - lo) / h).astype(int) + 1
    # a rough grid first, and the fine one only near the skin
    m = 6; N = n // m + 2; g = np.stack(np.meshgrid(*[lo[i] + np.arange(N[i]) * h * m for i in range(3)], indexing='ij'), -1).reshape(-1, 3).astype(F); C = many(work, g, P).reshape(N); say('rough', N)
    near = np.abs(C) < h * m * 1.9; V = np.repeat(np.repeat(np.repeat(C, m, 0), m, 1), m, 2)[:n[0], :n[1], :n[2]].copy(); K = np.zeros_like(near); K |= near
    for a in range(3): K |= np.roll(near, -1, a) | np.roll(near, 1, a)
    M = np.repeat(np.repeat(np.repeat(K, m, 0), m, 1), m, 2)[:n[0], :n[1], :n[2]]; I = np.argwhere(M); say('fine', len(I), n)
    V[M] = many(work, (lo + I * h).astype(F), P); v, f, _, _ = marching_cubes(V, 0, spacing=(h, h, h)); v = v + lo; say('skin', len(v), len(f)); np.savez('/tmp/sam/raw.npz', v=v.astype(F), f=f.astype(np.int32))
if __name__ == '__main__': main()
