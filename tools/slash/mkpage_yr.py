import os
G='/home/claude/yrgif/g'
fire=[('atk_normal_1','普攻 1 段','交接 N／R／D 隨機一張（不連續同款）'),('atk_normal_2','普攻 2 段','同上'),('atk_combo_finisher_1','普攻收招（螺旋）','P05 雙股纏刺'),
('br_BRT','分支・橫掃（按住）','A09 環'),('br_BRP','分支・挑突（停頓）','S06'),
('mv_long_pierce','長穿','M01'),('mv_tip_probe','探尖','M02'),('mv_intercept_thrust','攔刺','M03'),('mv_double_thrust','雙節連刺','M04 雙股 → 收尾 M01'),
('mv_side_gap','側隙','M05／S02'),('mv_rising_point','昇點','M06 ×2'),('mv_ground_sweep','掃地封步','M07'),('mv_shaft_break','破柄','照舊（M08 未換）'),
('mv_pulling_retreat','拉退','A04'),
('sk_skill_ryusei','流星突','S01 → S02（最後一刺照舊）'),('sk_skill_senso','旋槍','S02 連刺（照原本扁度）'),('sk_skill_shoryu','昇龍','S06 → M06 → S07'),('sk_skill_sorin','槍林','S01 → S08 長線'),
('hd_y_hyakusen','秘傳・百穿','長度分 M02／M04／P05'),('hd_y_shoryu','秘傳・昇龍天穿','同上'),('hd_y_ryusei','秘傳・流星槍','同上'),('hd_y_kaiten','秘傳・迴天','同上'),('hd_y_bakuryu','秘傳・縛龍','同上'),
('ul_x','奧義・龍牙','U04（每 10 刺一次 U05）')]
els=[('thunder','雷'),('water','水'),('ice','冰'),('wind','風')]
elacts=[('mv_long_pierce','長穿'),('mv_intercept_thrust','攔刺'),('mv_rising_point','昇點')]
def art(pre,a,n,note):
    if not os.path.exists(f'{G}/{pre}_{a}_A.gif'): return ''
    return f'<article><h3>{n}<small>{note}</small></h3><div class="pair"><figure><figcaption>原來</figcaption><img loading="lazy" src="g/{pre}_{a}_B.gif" alt="{n} 原來"></figure><figure><figcaption class="aft">新（交接外形）</figcaption><img loading="lazy" src="g/{pre}_{a}_A.gif" alt="{n} 新"></figure></div></article>'
secs='<section data-e="fire">'+''.join(art('fire',a,n,note) for a,n,note in fire)+'</section>'
for e,en in els:
    secs+=f'<section data-e="{e}" hidden>'+''.join(art(e,a,n,'') for a,n in elacts)+'</section>'
nav='<button data-e="fire" class=on>火（全部招式）</button>'+''.join(f'<button data-e="{e}">{n}</button>' for e,n in els)
html=f'''<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>長槍刀光交接外形</title>
<meta name="claude:search" content="長槍普攻、招式、秘傳、奧義改交接外形（原本刀光畫法），原來與新版動圖對照。">
<style>:root{{color-scheme:light dark;--bg:light-dark(#f6f1ea,#16110d);--ink:light-dark(#1f1712,#f1e7dc);--line:light-dark(#e2d6c8,#3a2d24);--fire:#e0531c;--card:light-dark(#fffaf4,#1f1813);--mut:light-dark(#6d5b4d,#b9a796)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Noto Sans TC",system-ui,sans-serif}}main{{max-width:1240px;margin:0 auto;padding:16px}}
h1{{font-size:clamp(26px,4vw,40px);line-height:1.1;margin:8px 0}}p,ul{{margin:0 0 12px}}article{{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;margin:12px 0}}h3{{margin:0 0 8px}}h3 small{{font-weight:400;font-size:13px;color:var(--mut);margin-left:10px}}
nav{{display:flex;gap:6px;flex-wrap:wrap;position:sticky;top:0;background:var(--bg);padding:8px 0;z-index:2}}nav button{{font:inherit;padding:8px 16px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}}nav button.on{{background:var(--fire);color:#fff;border-color:var(--fire)}}
.pair{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:8px}}figure{{margin:0}}figcaption{{font-size:13px;margin:2px 0}}.aft{{color:var(--fire);font-weight:700}}img{{width:100%;display:block;border-radius:6px;background:#000}}</style></head>
<body><main><h1>長槍刀光：改交接外形</h1>
<p>外形照交接圖；畫法同野太刀／打刀（墨帶、屬性外緣、燒散）。刺擊全部在角色身前、不穿過身體；無白線。約 1/2 速。</p>
<ul><li>叉形、纏刺（N02／N03／N04／N07／N09、M04、P05）拆成上股＋下股（＋中芯）分開畫，外緣火舌只長在該股外側。</li>
<li>照舊未換：破柄（M08）、柄門（A07）、凝點全蓄（A03）、流星突最後一刺（S03）、P06、各種命中／雷擊／地面元件。</li></ul>
<nav>{nav}</nav>{secs}</main>
<script>document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{{document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('section[data-e]').forEach(s=>s.hidden=s.dataset.e!==b.dataset.e);scrollTo(0,0);}});</script></body></html>'''
open('/home/claude/yrgif/index.html','w').write(html); print(len(html))
