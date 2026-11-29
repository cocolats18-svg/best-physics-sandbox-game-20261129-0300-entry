# Tumbleworks — Physics Sandbox

[![Make the best physics sandbox game](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/cocolats18-svg/best-physics-sandbox-game-20261129-0300-entry/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/cocolats18-svg/best-physics-sandbox-game-20261129-0300-entry/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300)

An original 2D physics sandbox game for the [best physics sandbox game](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300) competition on make.fun. Build towers from balls, crates and planks with your own small physics engine, then smash them with the crane's wrecking ball — or beat the challenge: build above the gold star line and hold the tower steady for 5 seconds.

## How to play

- **Build**: pick Ball, Crate or Plank in the toolbar (keys 1–3) and click the yard to place parts. Scroll the mouse wheel to rotate a plank before placing it.
- **Grab**: drag parts around with the Grab tool (key 6).
- **Erase**: remove a part with the Erase tool (key 5).
- **Wrecking ball**: press W or the Wrecking ball button — the crane swings its 500 kg steel ball into your tower. Press again to cut the rope and let it fly free.
- **Challenge**: build above the gold star line and keep stability above 75% for 5 seconds to win +500 points.
- **Gravity**: Earth, Moon or Heavy (key G). **Space** pauses, **D** builds a demo tower, **R** resets, **C** clears.

## The game

- `game/index.html` — the page, toolbar and HUD.
- `game/src/engine.js` — the original 2D rigid-body physics engine (circles and oriented boxes, SAT collision, impulses, friction, rope constraints).
- `game/src/world.js` — sandbox state: spawning, the demo tower, the crane and wrecking ball, the tower challenge and the score.
- `game/src/render.js` — canvas drawing: sky, yard, star line, crane, materials, banners.
- `game/src/input.js` — mouse and keyboard play.
- `game/src/ui.js` — the build toolbar and HUD.
- `game/src/scenes.js` — preset yards (`?scene=tower|collapse|build|win`) used for the screenshots.
- `game/src/particles.js` — dust, sparks and confetti.
- `game/src/audio.js` — synthesized Web Audio sounds, no audio files.

The game is static files only and plays with no network request. `main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

## License

MIT — see [LICENSE](LICENSE).
