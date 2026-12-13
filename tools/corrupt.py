#!/usr/bin/env python3
"""腐化外觀（龍篇腐化人形）：在打包時直接畫進圖集（WebGL 層前後順序正確、執行時零成本）。
做法：交接的手繪暗紫脈絡（Hyakki_Dragon_Ridge/layers/L3 四條）隨機旋轉散佈成一張紋理（固定亂數種子，
     每格用同一張、對齊腳底錨點 → 動作中紋路不跳），只畫在角色身上（透明度內縮 3px）；皮膚色偏灰紫；外圍一圈淡紫光。
用法：from corrupt import Corruptor; C = Corruptor(L3資料夾); im2 = C.apply(im, ax, ay)"""
import os, random
import numpy as np, cv2
from PIL import Image

class Corruptor:
    def __init__(self, l3dir, seed=7, size=1600, n=70):
        rnd = random.Random(seed); strips = [Image.open(os.path.join(l3dir, '%02d.png' % i)).convert('RGBA') for i in range(4)]
        tex = Image.new('RGBA', (size, size))
        for k in range(n):
            s = strips[rnd.randrange(4)]; sc = rnd.uniform(0.55, 0.95)
            s = s.resize((int(s.width * sc), int(s.height * sc)), Image.LANCZOS).rotate(rnd.uniform(-75, 75), expand=True, resample=Image.BICUBIC)
            tex.alpha_composite(s, (rnd.randrange(-80, size - 80), rnd.randrange(-40, size - 40)))
        a = np.asarray(tex).astype(np.float32)
        al = cv2.dilate(a[..., 3], np.ones((3, 3), np.uint8)) / 255.0   # 加粗一點：遊戲畫面上縮很小
        col = np.zeros_like(a[..., :3]); col[...] = (58, 18, 74)            # 脈絡本體：深紫黑
        glow = np.clip(cv2.GaussianBlur(al, (0, 0), 4.0) * 1.6, 0, 1)                  # 脈絡外圍的紫光
        self.vein = al; self.glow = glow; self.size = size

    def apply(self, im, ax, ay):
        """im：RGBA 原尺寸格；ax,ay：腳底錨點（紋理以錨點對齊，同一角色每格紋路固定在身上同一處）"""
        a = np.asarray(im.convert('RGBA')).astype(np.float32); H, W = a.shape[:2]; pad = 12
        A = a[..., 3] / 255.0
        # 紋理取樣：紋理中心 (800, 1100) 對齊錨點
        ox, oy = int(800 - ax), int(1100 - ay)
        def crop(T):
            out = np.zeros((H, W), np.float32); x0, y0 = max(0, ox), max(0, oy); x1, y1 = min(self.size, ox + W), min(self.size, oy + H)
            if x1 > x0 and y1 > y0: out[y0 - oy:y1 - oy, x0 - ox:x1 - ox] = T[y0:y1, x0:x1]
            return out
        V, Gl = crop(self.vein), crop(self.glow)
        inner = cv2.erode((A > 0.6).astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.float32)
        inner = cv2.GaussianBlur(inner, (0, 0), 1.5)
        rgb = a[..., :3]
        # 皮膚偏灰紫（膚色＝R>G>B、飽和中等、不太暗）
        R, Gc, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
        skin = ((R > Gc + 8) & (Gc > B) & (R - B > 30) & (R - B < 140) & (R > 95)).astype(np.float32)
        skin = cv2.GaussianBlur(skin, (0, 0), 1.2) * 0.6
        lum = (0.3 * R + 0.59 * Gc + 0.11 * B)[..., None]
        grey = np.concatenate([lum * 0.86, lum * 0.82, lum * 0.98], axis=2)
        rgb = rgb * (1 - skin[..., None]) + grey * skin[..., None]
        # 整體稍微壓暗、偏冷
        rgb = rgb * np.array([0.9, 0.86, 0.95], np.float32)
        # 紫光（脈絡周圍）＋脈絡
        g = (Gl * inner)[..., None]; rgb = rgb * (1 - g * 0.55) + np.array([170, 80, 235], np.float32) * g * 0.55
        v = (V * inner * 0.9)[..., None]; rgb = rgb * (1 - v) + np.array([58, 18, 74], np.float32) * v
        out = np.dstack([np.clip(rgb, 0, 255), a[..., 3]])
        # 外圍淡紫光（畫在角色後面）
        big = np.zeros((H + pad * 2, W + pad * 2, 4), np.float32); big[pad:pad + H, pad:pad + W] = out
        rim = cv2.GaussianBlur(cv2.dilate((A > 0.3).astype(np.float32), np.ones((5, 5), np.uint8)), (0, 0), 4.5) * 0.42
        rimb = np.zeros((H + pad * 2, W + pad * 2), np.float32); rimb[pad:pad + H, pad:pad + W] = rim
        fa = big[..., 3] / 255.0; ra = rimb * (1 - fa)
        col = np.array([128, 52, 196], np.float32)
        big[..., :3] = (big[..., :3] * fa[..., None] + col * ra[..., None]) / np.maximum(fa + ra, 1e-4)[..., None]
        big[..., 3] = np.clip((fa + ra) * 255, 0, 255)
        return Image.fromarray(big.astype(np.uint8), 'RGBA'), ax + pad, ay + pad
