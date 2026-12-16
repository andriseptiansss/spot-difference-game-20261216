# Twin Greenhouses

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/andriseptiansss/spot-difference-game-20261216/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/andriseptiansss/spot-difference-game-20261216/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

A spot the difference game I built for the make.fun bounty above. Two glasshouses sit side by side and they are near enough identical, except a few things have quietly changed in one of them. A pot is the wrong colour, the clock says a different time, a snail has moved in where no snail was before. Ring them all before the light runs out.

There are three glasshouses to get through. The morning one is gentle, five differences and ninety seconds. Then it rains, the conservatory gets gloomier, and by the moonlit one you are down to seventy seconds with seven things hiding and an owl that may or may not be asleep. The cat sleeps through all of it, which feels about right for a cat.

## Playing

Click a difference in either picture, left or right, both work. The ring shows up on both sides so you can see what you found. The big counter at the top says how many are still hiding. Wrong clicks cost five seconds, so clicking everything in sight is a bad plan, I checked. Hints ring one hiding spot in amber for a moment and cost 50 points. Finding things back to back builds a streak that pays extra, and finishing with time left over pays 10 points a second.

Keyboard works too if you would rather not use the mouse. Arrow keys move the ring, Enter marks the spot, Tab jumps the ring to the other picture. H is a hint, P pauses, R restarts the glasshouse, M turns the little chimes off.

## Running it

No build step and nothing to install. Open `game/index.html` in a browser, or serve the folder if you prefer:

```
node serve.ts
```

then open http://localhost:8080. Everything is drawn with canvas shapes in the browser, there are no image or sound files to load, so it plays fine offline.

The hand-in program is `main.ts`. It copies `game/` and `screenshots/` to the output folder and writes the dossier the judge reads:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How it is put together

`game/src/levels.js` holds the three glasshouses, their colours and the list of what changes in each one. `game/src/draw.js` paints a panel, both panels from the same code so they match leaf for leaf apart from the differences. `game/src/game.js` is the hunt itself, clicks, timer, streaks, hints and the screens in between. `game/src/sound.js` makes the chimes with WebAudio. Screenshots were taken from the running game in Chromium using the `?shot=` staging the game supports, the exact frames are listed in `shots.json`.
