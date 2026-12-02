# Neon Voidstrike

![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)
![Rank](https://make.fun/badge/veneraxyz/best-arcade-game-20261201-2000-entry-v1/rank.svg)
![Reward](https://make.fun/badge/veneraxyz/best-arcade-game-20261201-2000-entry-v1/reward.svg)

Competition: [Make the best arcade game](https://make.fun/c/best-arcade-game-20261201-2000)

## The game

**Neon Voidstrike** is an original wave-based vertical arcade shooter drawn
entirely with canvas primitives in a bold neon style. You pilot a small cyan
dart at the bottom of the arena while waves of drones descend from the top.
The one rule, learnable in ten seconds: **shoot every drone before it crosses
the bottom line — a drone that slips past costs you a life, just like a ram
or a hit from enemy fire.** The bottom line is drawn as a glowing **void
rift**: a torn red-magenta band labelled "VOID RIFT · NOTHING CROSSES" that
pulses brighter, redder and thicker as the nearest drone closes in on it, so
the danger reads at a glance.

## How to play

- **Move:** WASD, arrow keys, or the mouse (hold click to steer while firing).
- **Fire:** SPACE / Z, or hold the mouse button.
- **Restart:** R, SPACE, or click on the game-over screen — restart is instant.
- You have **3 lives**. The HUD always shows SCORE (top left), WAVE (top
  centre) and LIVES (top right) on one screen during play.
- The game-over screen shows your final score and the wave you reached.

## Scoring — risk pays

- Weaver 100 · Diver 150 · Orbiter 200 · Bulwark 500 base points.
- **Point-blank bonus:** killing a drone in the lower third of the arena pays
  +50%, and its score popup says so — e.g. "150 CLOSE! +50%" — so the risky
  position and the payoff are visibly connected in a single frame.
- **Graze bonus:** skimming a drone or an enemy bolt inside your graze ring
  (drawn around the ship) scores +25 × combo and raises your combo multiplier
  (up to ×9). **Each drone and each enemy bolt can grant graze credit only
  once** — it is marked grazed, so circling a single drone cannot farm combo;
  only fresh exposure pays. When a graze registers, a popup appears at the
  drone itself ("GRAZE +25 x2") in the current combo colour and the graze
  ring briefly flashes and pulses. Every kill is multiplied by the current
  combo. Taking a hit or letting the combo timer run out resets the combo
  to ×1.
- **Wave clear bonus:** 250 × wave number.

## Waves

Each wave mixes four drone families with readable patterns: **Weavers** sweep
side to side, **Divers** hover then dive straight at you, **Orbiters** drift
in wide circles, and **Bulwarks** are slow green tanks that shoot back. Waves
get denser and faster as the wave number climbs, and every fourth wave leads
with a Bulwark.

On top of the procedural mix, specific waves are **authored formations with
their own identities**, announced by a banner at wave start (e.g. "WAVE 5 —
CROSSFIRE"): a **V-formation of Weavers** ("VANGUARD V", wave 3), a
**flanking pair of Divers converging from both edges** ("CROSSFIRE", wave 5),
an **Orbiter ring/screen** ("ORBITAL SCREEN", wave 6), and a **Bulwark
escorted by Weavers** ("BULWARK ESCORT", wave 8), with later waves reprising
them. Formation waves hold their procedural filler far back, so each shape
gets the stage alone and the player gets a brief recovery breather after it.

## Tech

Plain static files, vanilla JavaScript ES modules, no libraries, no network
requests, no external assets. Sound is synthesized live with WebAudio.
Open `game/index.html` via any static file server in desktop Chrome.
