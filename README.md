# bhop_endless

A CS2-style bunny hop game. First-person movement with real Source-engine
physics (gravity 800 u/s², jump 301.993, quake air-accelerate) on an endless
randomly generated course of neon pads. Fall and you restart from spawn.

## Controls

| Key | Action |
|---|---|
| W A S D | move (ground only — release W in the air) |
| Space (hold) | auto bunny-hop on every landing |
| Mouse | air-strafe: hold A + turn left, or D + turn right, to gain speed |

## Play

The whole game is one file: open `resources/index.html` in a browser.

## Build the desktop app

Uses [Neutralino](https://neutralino.js.org) (needs Node.js):

```sh
npx @neutralinojs/neu update   # downloads runtime binaries into bin/
npx @neutralinojs/neu build    # outputs exe/binaries into dist/
```

Windows build is `dist/bhop_endless/bhop_endless-win_x64.exe` — keep
`resources.neu` next to it.
