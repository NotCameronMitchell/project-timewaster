# The Long Eve

It has been Christmas Eve for nineteen days. Somebody has taken the church bell to pieces, and morning will not come until it rings.

A short role-playing game in sixteen colours. Open `index.html` in a browser; there is nothing to build or install.

| Key | |
| --- | --- |
| Arrows or WASD | walk, choose |
| Z, Enter or Space | talk, act, confirm |
| X or Esc | satchel, go back |
| M | sound on or off |

Phones get an on-screen pad.

Your candle is your light, and also a weapon. It burns down as you walk, and braziers restore it and save the game. In a fight, every creature warns you a turn before its worst blow, so guard then: it also sets up a stronger hit. Most things can be talked to. There are two endings.

## Code

Plain scripts, loaded in this order: `fonts` (bitmap glyphs), `gfx` (the 240x160 indexed screen, drawing and candlelight), `sprites`, `portraits`, `audio`, `ui`, `world` (maps), `battle`, `story` (people, quests, endings), `main` (input and loop).

Title lettering is rasterised from Jacquard 12 and 24, copyright 2023 The Soft Type Project Authors, under the SIL Open Font License 1.1.
