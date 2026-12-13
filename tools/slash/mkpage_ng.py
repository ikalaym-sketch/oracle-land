import os
G='/home/claude/nggif/g'
fire=[('atk_normal_1','普攻 1 段','十款筆觸隨機（N01～N09、B01），照洗牌樣板的曲線'),('atk_normal_2','普攻 2 段','同上，不連續同款'),('atk_normal_3','普攻 3 段','橫掃 N01／逆挑 N03；圓舞照舊'),('atk_combo_finisher_2','普攻收招','B03 下劈 → B04 十字橫掃'),
('br_BRT','分支・車輪（按住）','照舊（繞身迴旋）'),('br_BRP','分支・滑翔（停頓）','照舊（繞身迴旋）'),
('mv_gliding_wing','滑翼','M01'),('mv_side_wave','側浪','M02 → S02'),('mv_retreat_swallow','退燕','M03'),('mv_wide_leaf','寬葉','M04'),('mv_fan_sweep','扇掃','S01／A04 交替'),
('mv_around_diagonal','環斜','照舊（繞身迴旋）'),('mv_reverse_leaf','反葉','M07 → A05'),('mv_low_leaf','低葉','M08'),('mv_reverse_whirl','反旋','照舊（繞身迴旋）'),('mv_sinking_leaf','沉葉','A01'),
('sk_skill_arashi','嵐','S01／S02 交替'),('sk_skill_chidori','千鳥','S01／S02（整圈照舊）'),('sk_skill_enbu','燕舞','S01～S05 循環'),('sk_skill_senpu','旋風薙','環照舊 → S09 重劈'),
('hd_g_kuen','秘傳・颶燕','M04（環照舊）'),('hd_g_ranyou','秘傳・嵐葉舞','M02 → M07 → M08'),('hd_g_fuujin','秘傳・風神降','M01 → S03 → P04'),('hd_g_sougetsu','秘傳・雙月','M02 → M04'),('hd_g_narukami','秘傳・鳴神薙','M04')]
els=[('thunder','雷'),('water','水'),('ice','冰'),('wind','風')]
elacts=[('mv_wide_leaf','寬葉'),('mv_around_diagonal','環斜'),('mv_reverse_leaf','反葉')]
def art(pre,a,n,note):
    if not os.path.exists(f'{G}/{pre}_{a}_A.gif'): return ''
    return f'<article><h3>{n}<small>{note}</small></h3><div class="pair"><figure><figcaption>原來</figcaption><img loading="lazy" src="g/{pre}_{a}_B.gif" alt="{n} 原來"></figure><figure><figcaption class="aft">新（交接外形）</figcaption><img loading="lazy" src="g/{pre}_{a}_A.gif" alt="{n} 新"></figure></div></article>'
secs='<section data-e="fire">'+''.join(art('fire',a,n,note) for a,n,note in fire)+'</section>'
for e,en in els:
    secs+=f'<section data-e="{e}" hidden>'+''.join(art(e,a,n,'') for a,n in elacts)+'</section>'
nav='<button data-e="fire" class=on>火（全部招式）</button>'+''.join(f'<button data-e="{e}">{n}</button>' for e,n in els)
html=f'''<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>薙刀刀光交接外形</title>
<meta name="claude:search" content="薙刀普攻、招式、技、秘傳改交接外形（原本刀光畫法），原來與新版動圖對照。">
<style>:root{{color-scheme:light dark;--bg:light-dark(#f6f1ea,#16110d);--ink:light-dark(#1f1712,#f1e7dc);--line:light-dark(#e2d6c8,#3a2d24);--fire:#e0531c;--card:light-dark(#fffaf4,#1f1813);--mut:light-dark(#6d5b4d,#b9a796)}}
:root[data-theme=light]{{color-scheme:light}}:root[data-theme=dark]{{color-scheme:dark}}*{{box-sizing:border-box;min-width:0}}
body{{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 "Noto Sans TC",system-ui,sans-serif}}main{{max-width:1240px;margin:0 auto;padding:16px}}
h1{{font-size:clamp(26px,4vw,40px);line-height:1.1;margin:8px 0}}p,ul{{margin:0 0 12px}}article{{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:12px;margin:12px 0}}h3{{margin:0 0 8px}}h3 small{{font-weight:400;font-size:13px;color:var(--mut);margin-left:10px}}
nav{{display:flex;gap:6px;flex-wrap:wrap;position:sticky;top:0;background:var(--bg);padding:8px 0;z-index:2}}nav button{{font:inherit;padding:8px 16px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}}nav button.on{{background:var(--fire);color:#fff;border-color:var(--fire)}}
.pair{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:8px}}figure{{margin:0}}figcaption{{font-size:13px;margin:2px 0}}.aft{{color:var(--fire);font-weight:700}}img{{width:100%;display:block;border-radius:6px;background:#000}}</style></head>
<body><main><h1>薙刀刀光：改交接外形</h1>
<p>外形照交接圖；畫法同野太刀／長槍（墨帶、屬性外緣、燒散）。招式大小以交接圖為上限、在身前；普攻用交接曲線＋筆觸輪廓。約 1/2 速。</p>\n<ul><li>繞身一圈的迴旋（普攻圓舞、車輪、滑翔、環斜、反旋、旋風薙、翼架、各整圈）照原本刀光。</li><li>壓扁的弧（縱比小）火舌收窄，避免鋸齒。</li><li>照舊未換：命中 F 系列、地風 A07、震地 A09、扇尾 M05、千鳥殘光 S06、P01～P03、P06～P09、奧義 U 系列；立架拒／翼架為反擊招（錄影未觸發）。</li></ul>\n<nav>{nav}</nav>{secs}</main>
<script>document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{{document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('section[data-e]').forEach(s=>s.hidden=s.dataset.e!==b.dataset.e);scrollTo(0,0);}});</script></body></html>'''
open('/home/claude/nggif/index.html','w').write(html); print(len(html))
