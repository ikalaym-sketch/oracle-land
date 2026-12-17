# 版本: r3.790.0 ｜ 說明：把各頭目圖集裡的飛行彈格子剪出來，合成一張小圖集 a/p/fx_foeorb（妖怪遠程彈種用）
# 用法：python3 -I tools/pack_foeorb.py   （在專案根目錄執行）
import json, os
from PIL import Image

SRC = 'a/p/bosses.json'
# 輸出動作名: (來源單位, 來源動作, 取哪幾格)
PICK = {
    'fox':      ('b_kyubi', 'kyubi_fox_fire', [1, 2]),
    'wisp':     ('b_izanami', 'izanami_wisp', [1, 3]),
    'talisman': ('b_seimei', 'fx_talisman_bolt', [1, 2, 3]),
    'tal_hit':  ('b_seimei', 'fx_talisman_hit', [0, 1, 2, 3]),
    'fan':      ('b_osakabe', 'osakabe_fan_orb', [0, 1, 2, 3]),
    'feather':  ('b_mb_suzaku', 'suzaku_feather_fire', [1, 2]),
    'net':      ('b_tsuchigumo', 'tsuchigumo_net_ball', [0]),
    'water':    ('b_kappa', 'kappataisho_water_jet', [2, 3, 4]),
    'fire':     ('b_oni', 'oniking_fire', [0, 1, 2, 3, 4, 5]),
    'poison':   ('b_shuten', 'shuten_poison', [1, 2, 3]),
    'needle':   ('b_osakabe', 'osakabe_needle', [0, 1, 2, 3]),
    'ice':      ('b_ol_chimera', 'fx_ice_spike', [2, 3, 4, 5, 6, 7]),
    'dark':     ('b_omagatsuhi', 'omagatsuhi_dark_orb', [0, 1, 2, 3]),
}
d = json.load(open(SRC))
pages, crops = {}, []
for name, (u, a, idx) in PICK.items():
    F = d[u]['act'][a]['f']
    for i in idx:
        f = F[i]; k = (u, f[7])
        if k not in pages: pages[k] = Image.open('a/p/' + d[u]['pages'][f[7]]).convert('RGBA')
        crops.append((name, pages[k].crop((f[0], f[1], f[0] + f[2], f[1] + f[3])), f))
W, x, y, rh, out = 1024, 1, 1, 0, []
for name, im, f in crops:
    if x + im.width + 1 > W: x, y, rh = 1, y + rh + 2, 0
    out.append((name, im, x, y, f)); x += im.width + 2; rh = max(rh, im.height)
H = y + rh + 1
sheet = Image.new('RGBA', (W, H), (0, 0, 0, 0)); act = {}
for name, im, x, y, f in out:
    sheet.paste(im, (x, y))
    act.setdefault(name, {'loop': True, 'f': []})['f'].append([x, y, f[2], f[3], f[4], f[5], f[6], 0])
sheet.save('a/p/fx_foeorb_0.webp', 'WEBP', quality=88, method=6)
json.dump({'pages': ['fx_foeorb_0.webp'], 'act': act}, open('a/p/fx_foeorb.json', 'w'), separators=(',', ':'))
print('sheet', sheet.size, 'frames', len(out), 'bytes', os.path.getsize('a/p/fx_foeorb_0.webp'))
