"""soft.py IN.npz OUT.jpg : the picture of the light, without the grain that the calculation leaves"""
import sys, numpy as np
from PIL import Image
from skimage.restoration import denoise_nl_means, estimate_sigma
R = np.load(sys.argv[1])['room'].astype(float); g = np.array([.55 / np.median(R[..., 0][R[..., 0] > 0]), .5 / np.percentile(R[..., 1][R[..., 1] > 0], 95), .5 / np.percentile(R[..., 2][R[..., 2] > 0], 97)]); r = np.sqrt(np.clip(R * g / 4, 0, 1)); out = []
for i in range(3):
    c = r[..., i]; mask = R.sum(-1) > 0; s = float(np.median(np.abs(c[1:-1, 1:-1] - (c[:-2, 1:-1] + c[2:, 1:-1] + c[1:-1, :-2] + c[1:-1, 2:]) / 4)[mask[1:-1, 1:-1]]) / .6745 / 1.118); q = denoise_nl_means(c, patch_size=5, patch_distance=8, h=.9 * s, sigma=s, fast_mode=True); q = denoise_nl_means(q, patch_size=3, patch_distance=5, h=.5 * s, sigma=.35 * s, fast_mode=True); out.append(q); print('grain', round(s, 4), 'left', round(float(np.abs(q - c)[mask].mean()), 4))
Image.fromarray((np.stack(out, -1)[::-1] * 255 + .5).clip(0, 255).astype(np.uint8)).save(sys.argv[2], quality=91, subsampling=0)
