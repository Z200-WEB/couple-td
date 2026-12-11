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
- **Cache versions must be bumped on every deploy**: elemfx `?v=` inside vfx3d.js → vfx3d `?v=` inside world3d.js → world3d/game/sound `?v=` inside index.html. (Current: game v67, world3d v66, vfx3d v50, elemfx v32, sound v21, units3d v40.)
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
| ❄️ Shiro, ✨ Momo, 🌑 Kuro | — | — | not redesigned yet |

## Recently added gameplay/UI
- 🔨 Build mode button (map taps only build in build mode; buildable hexes highlighted).
- Build: tap a card → info + ✅たてる confirm (landscape: sheet is a left side panel).
- "おなじタワー ぜんぶ" upgrade-all button (same tower type).
- Boss rounds (every 5 waves): whole army from ONE side (left/right alternating), 35% more, faster.
- Difficulty 😈じごく (hell): hp ×5.5, count ×2.3.
- Joystick multi-touch fix (buttons work while holding the joystick).

## Next tasks
1. ✅ 天割り done.
2. Remaining elements (❄️ Shiro → ✨ Momo → 🌑 Kuro) one by one, same workflow (plan → OK → DEV → screenshot → phone check → game).
3. Later: element reactions / couple fusion (🔥+⛰️ lava already works as the first one).
