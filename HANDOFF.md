# おうちをまもろう (couple-td) — Handoff notes for the next Claude session

## Project
- Co-op tower defense browser game for 2 phones (the user + girlfriend), UI in Japanese hiragana.
- Live: https://z200-web.github.io/couple-td/  (GitHub Pages, repo **Z200-WEB/couple-td**, branch `main`)
- Dev mode: add `?dev=1` → DEV panel (spell select, Lv1/2/3/MAX, cast, 🧟+20 dummies, 🧹, ▶Wave, speed, zoom). In DEV waves never end and casting works in build phase.
- Played on iPhone Safari, mostly **landscape**.

## How to work with this user
- **Always reply in Burmese (မြန်မာ).** Short, clear, bullet style.
- Work "as pro"; use free/CC0 assets only. User gave blanket OK for downloads/deploys.
- Workflow for each new spell/feature: **explain the plan first** → user OKs → build it in **dev mode first** → show a screenshot → user confirms on phone → then put it into the normal game.
- Ultimates (MAX) must be rough/flashy, anime/Genshin style.

## Tech stack / files (all plain JS, no build step, no React)
- `index.html` — layout + all CSS; loads `world3d.js?v=`, `game.js?v=`, `sound.js?v=`
- `game.js` — game logic, networking (PeerJS, host-authoritative), UI, spells (`HEROES`, `SPL`, `castSpell`), waves (`makeWave`), build/upgrade, DEV panel (`const DEV = /[?&]dev=1/...`)
- `world3d.js` — three.js r170 3D world + impact kit (`__hitStop`, `__punch`, `__lines`; `__impact` disabled at user's request)
- `units3d.js` — 3D units/enemies (lift / petrify tint)
- `vfx3d.js` — VFX core, imports `elemfx.js?v=` and `qfx.js` (three.quarks particles)
- `elemfx.js` — spell VFX: `SPELLS[hero+slot]` e.g. `shino5`, `mike6`, `taro5`, plus helpers (`mfx`, `magicCircle`, `spikes`, `fall`, `flatBand`, `groundCut`, `bolt3`, `bigHit`, `kick`...)
- `sound.js` — `Snd.sfx(name,{v,rate,dur})`, `Snd.duck`; ultimate sounds listed in `UFILES`, files in `sfx/*.mp3`
- **Cache versions must be bumped on every deploy**: elemfx `?v=` inside vfx3d.js → vfx3d `?v=` inside world3d.js → world3d/game/sound `?v=` inside index.html. (Current: game v83, world3d v86, vfx3d v70, elemfx v52, sound v25, sfxgen v3, units3d v40.)
- Deploy (Claude, when GitHub isn't linked to the session): in the user's Chrome open /upload/main, rebuild each changed file in-page from raw.githubusercontent at HEAD + line patches, check lengths, set them on the file input via DataTransfer, commit directly to main, then confirm the new `?v=` is live on Pages.
- Deploy = upload changed files at https://github.com/Z200-WEB/couple-td/upload/main (sounds: /upload/main/sfx) → "Commit directly to main" → wait ~100 s for Pages.

## Spell system
- 2 spells per element for now (others commented out as "paused" in `SPL`).
- `SPL[id] = [hero, slot, ultSlot, LVT]`; Lv1–3 values from LVT, Lv4 = ULTIMATE (the hero `sp[slot]` def). `spAt(id, lv)`.
- Spells picked from level-up cards (5 slots).
- Controls: ML-style round skill buttons bottom-right; **tap = auto target, press & drag = aim, release = cast** (`AIM`, `aimMove`, `castSpell(p, slot, aim)`).

| Element | Spell 1 | Spell 2 | Status |
|---|---|---|---|
| 🔥 Shino | Explosion (f0) | Fire Blast (f1) | ✅ in game |
| 🌪️ Mike | ゴッドトルネード (w0) | かまいたち / MAX 千の風刃 iai dash (w1) | ✅ in game |
| ⛰️ Taro | ロックウェーブ / MAX 大地の怒り (s0): forward spike mountains + castle-sized barrier mountain (30 s, HP); **🔥 any fire spell on the mountain = explode + lava pool** | メテオロック / MAX 天星→**天割り** (s1): sky dims, gold rift tears open, huge rift high in the sky (camera pulls back via `__pull`), a gold-veined meteor boulder (`mkMeteor`, NOT spiky like s0) grows out and drops 2.5× higher, crater + rubble (no ground cracks, no spikes), boulder stays as barrier (same as s0, 🔥 lava works) | ✅ both in game (user approved 天割り v2) |
| ❄️ Shiro | 氷鏡 / MAX 千年氷華 (i0, k:'mirror'): 6 ice mirrors + reflection cuts; MAX ice lotus, ice coffins (stun) then shatter | 狐火 / MAX 九尾氷神 (i1, k:'fox'): homing foxfire spirits (pend `eid`); MAX nine-tailed spirit fox, howl, TIME STOP (all stunned), tail sweep shatter | DEV-only, waiting for phone check |
| ✨ Momo | 月の結界 / MAX 月宮 (l0, k:'barrier'): moon dome zone pushes enemies out (zone `push`) + heals castle; MAX full moon rises, moonbeam on every enemy, full repair + tower buff + castle dome | プリズム / MAX 天の川 (l2, k:'prism'): crystal → rainbow lasers hopping enemies; MAX magical-girl flash + Milky Way band + comet shower | DEV-only, waiting for phone check |
| 🌑 Kuro | 影縫い / MAX 月蝕 (d0, k:'bind'): kunai pin shadows (stun) + threads, shadow hands drag; MAX red eclipse, afterimage behind every enemy, sheathe line, all fall at once | 影領域 / MAX 黒猫領域展開 (d1, k:'domain'): living-ink zone with shadow cuts; MAX domain dome, red eyes, giant fang maw CHOMP | DEV-only, waiting for phone check |

## Recently added gameplay/UI
- 🔨 Build mode button (map taps only build in build mode; buildable hexes highlighted).
- Build: tap a card → info + ✅たてる confirm (landscape: sheet is a left side panel).
- "おなじタワー ぜんぶ" upgrade-all button (same tower type).
- Boss rounds (every 5 waves): whole army from ONE side (left/right alternating), 35% more, faster.
- Difficulty 😈じごく (hell): hp ×5.5, count ×2.3.
- Joystick multi-touch fix (buttons work while holding the joystick).

## Next tasks
1. ✅ 天割り done.
2. ❄️✨🌑 all 6 spells built in DEV (v68) — user tests them all at once, then fix feedback and move them out of DEV (`DEV ? new : old` in `SPL` i0/i1/l0/l2/d0/d1).
   - VFX kit in elemfx: `timeline()`, `anim()`, `dimSky()`, `spiritMat()`, `billboard()`, moon/eclipse/Milky-Way/ink shaders; camera pull `window.__pull` (world3d).
3. ❄️ rework v69 (DEV, after user feedback "ice/light/dark not good yet"):
   - 氷鏡 Lv1-3: thick mirror panes w/ Shiro reflection, crack per hit, glass shatter. MAX 千年氷華: magic circle → lotus grows in 4 stages → Perfect flash → ice shockwave (R=12) freezes enemies 1.8s (bosses slowed) → lotus stays 30s as a barrier (S.mts kind:'lotus', cold slow aura) → shatters.
   - 狐火 Lv1-3: small Fox-model foxes run & bite. MAX 九尾氷神: 2.2s summon ritual (Shiro rooted+invulnerable: h.invT, window.__castLock) → fox (Khronos Fox glTF, own tail bone hidden, 9 crystal ice tails) dashes, fights 15s with HP bar (S.sums, kind 'fox9', stepSums AI; snapshot `sm`, window.__SUMS) → leaves, or explodes if killed.
   - Reactions: lotus+🔥 = 水蒸気爆発 steamBurst; lotus+🌪️tornado = 氷嵐, 天割り mountain+🌪️ = 砂嵐 (stormReact: r×2.2, time×2.5).
   - Ult kit: cutIn(), frostScreen(), glassShatter(), aurora(), iceMat(); GTAO skips objects with userData.noAO (skinned fox was black).
   - Sounds: the ❄️ pack is generated in the browser by sfxgen.js (Web Worker → AudioBuffers, names in sound.js GEN list) — no mp3 upload needed. Fox model loads models/fox.glb, else jsdelivr gh KhronosGroup/glTF-Sample-Assets. Credit in index.html credits.
   - v70 feedback fixes: no screen-glass/frost overlays; EVERY ultimate (lv4, A.u) plays the #cutin with the game paused 1.15 s (host window.__hsUntil + everyone's __castLock), then the spell VFX starts (setTimeout go); combo text off (combo() returns early); storm reaction absorbs the God Tornado visual (TORN[zone id] K handle → original fades, the storm swells from its size, one funnel). No reaction labels (user said no).
   - v71 ✨ l0 rework (user asked: moon alone looked weak → add the sun; barrier must be cast from Momo onto the castle, wider): 日月の結界 Lv1-3 = sun & moon orbs arc from Momo to the castle, meet, gold+silver dome on the CASTLE (tg forced to CASTLE, r 3.5/4/4.5, zone t0 = dl .8, sun burn + moon heal/push), sun & moon orbit the dome. MAX 日月天宮 (was 月宮): sun + full moon rise, alternating sun (burn) / moon (stun) beams on every enemy, double dome r 5.5 for 12 s, walls & towers fully repaired. sunTex() added. v72: more sparkle (user: もっと壮大・きらきら・星) — star kit starTex()/starfield() (one twinkling Points draw)/shootingStar(); star trails on the orbs, star burst, star ring orbiting the dome; MAX starry sky + shooting stars + 12-star constellation ring round the castle dome. v73 (user: 自分中心・3倍・広がる・魔法陣なし): barrier is now centred on MOMO (tg = hero), radius ×3 (Lv 10.5/12/13.5, MAX br 16.5, MAX damage radius = br); sun & moon swirl up round her, then the dome SPREADS out (dome(o.grow)); no rune/magicCircle; MAX constellation = 16 stars on the rim; walls/towers inside the dome are repaired.
   - v74 ✨ second light spell (DEV slot l2) = SWORD SUMMON (user: Gilgamesh-style concept, original look; white + gold): k 'swords', HEROES.momo.sp[7]. Lv 光剣召喚: 3/5/7 gold gates behind Momo, 6/12/21 swords fire, stick, burst into stars. MAX 千剣・天光: 50 gates in a 3-row fan, 500 swords over 3 s (one InstancedMesh + halo copy), forest of blades, all burst at f.fin (fin damage r 15). swordGeo()/gateTex(); sounds sword_shing/gate_open/sword_fire/sword_hit generated in sfxgen. プリズム/天の川 (sp[6], k 'prism', momo6 VFX) are PARKED for a later star spell — code kept. v75 (user): gates arc CONCAVE round Momo — `(` not `)` (back = base − f²·k), MAX gates open slowly from the centre outward (~2.5 s, dl 2.6) with star flashes + rumble, barrage lasts 7 s and builds up (tt ∝ (i/N)^0.7). v76: gates are now pools of LIQUID GOLD (user disliked the sun-like gate and the rift try): rippleGate() + RIPGFS shader (molten-gold ripples, fake sky reflection, melts into the air at the rim, bulges when a sword pushes out: g.pt → uPush; output pow 2.2 for the output pass), open 1.5 s / close 1.5 s, sound ripple_drop. MAX dl 4.3 (pools open centre→out, big centre pool first), Lv dl 1.6. Preview page for the shader: /home/claude/ripview (not in repo). v77 (user): gold almost gone — the gate is now borderless RIPPLES OF WHITE LIGHT (2-3 thin rings, clear centre, fade into the air, additive; a sword rings it hard), half size, and depth-scaled along the `(` arc: higher on screen = farther = smaller (×0.6 … ×1.2, g.ds). v78 (user: too dim, more epic, tall ovals): rings ~2× brighter + soft aura glow, gates scaled (.72, 1.3) = tall ovals and a bit bigger; MAX: when every gate is open one bright pulse (g.fl) runs through all of them with a sword_shing.
   - v77 game: ✨ LIGHT spells are now in the NORMAL game (user OK): l0 = 日月の結界 / MAX 日月天宮, l2 = 光剣召喚 / MAX 千剣・天光 (DEV gating removed; old 女神の祝福 / プリズム forms no longer used).
   - v78 game: ❄️ ICE spells (i0 氷鏡/千年氷華, i1 狐火/九尾氷神) now in the NORMAL game too. 💥 エクスプロージョン MAX twice as big (r 4.4 → 8.8; VFX: S 2, stack h ×2.6, shells 30/21 high, H 14). ✨ 日月の結界 Lv1-3 radius halved (5.25 / 6 / 6.75); MAX unchanged.
   - v79 🌑 dark spell 1 (DEV slot d0), Captain-Yami-inspired (feel only; own names): k 'yami', HEROES.kuro.sp[7]. Lv 宵断ち: a darkness-cloaked katana (katana()/katanaGeo()) beside Kuro throws 1/2/3 crescent cuts (line pend), the air tears open behind each (voidStrip() shader). MAX 黒月閃: the blade forms slowly out of darkness (dl 1.8), one stroke across the densest cluster splits the world along a 34-long line (stun + small dmg), the void stays open, click (blade melts into the dark, sh 1.1) → full damage on the line, then a black crescent moon bursts (r 5). 影縫い/月蝕 (kuro sp[5], k 'bind', kuro5 VFX) PARKED. v80 (user: like Yami's 次元斬り — a vertical cut, the world slides apart): new post pass `slice` in world3d + window.__slice(A, B, {off, w, rev, open, hold, close, flip}) — the picture is cut along the projected line and the halves slide apart, then snap back with a flash. MAX line is now near-vertical (tilt ±0.22) through the densest crowd; razor-thin cuts (thin voidStrip + thin crescent); Lv cuts slide the world a little too.
   - v81-82 (user: don't split the world; a slash, and along the cut small vertical dimension tears; no explosions; damage only at the click; try a final giant vertical black line, remove if it looks bad): __slice no longer called (pass kept, unused). New dimCut(x,y,H,T,{w,tilt,open,lift}) = standing vertical VSFS tear. Lv: tears on each enemy hit. MAX: hairline voidStrip + a tear on every enemy on the line held until the click, then they shut with flashes + a giant 22-tall dimCut at the cluster. Black moon / explosions / moon pend removed; MAX d 3200. MAX target search radius 12 (stays on screen); yami VFX gets inView() enemies.
   - v83 (user rejected the tears; studied the GIF again): black/white/gray only, NO purple (katana recoloured neutral). Slash = inkFin(): the upper half of a crescent standing up out of the ground, one sharp tip at the top, white razor edge in front, torn ink behind; finRun() sweeps it straight from Kuro at the target with a white afterimage, scarLine() + ink smoke behind. Along its path window.__glass(A,B,{H,rise,hold,fade,flashAt}) (world3d post pass, up to 4 panes) raises ONE continuous pane of glass from the ground toward the sky — seen through it the world is grayscale, jagged top edge, white rim — then it fades slowly. Lv: fin R 4.5, pane H 6. MAX: fin R 20 (bigger than the castle), pane H 46 rising over the hold, click → damage, pane fades. MAX line now runs straight from Kuro toward the densest crowd within 12. __slice/shard ideas dropped (slice pass code still in world3d, unused).
   - Next: user check of 宵断ち/黒月閃, then 🌑 spell 2 (影領域 / 黒猫領域展開) — ask the user first; 天の川 parked for a star spell.
4. Later: element reactions / couple fusion (🔥+⛰️ lava already works as the first one).
