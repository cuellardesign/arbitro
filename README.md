# Árbitro

**A football referee for Claude Code.** You stop watching the screen, and it tells you when to look.

[Español](README.es.md)

<p align="center"><a href="img/arbitro-en.mp4"><img src="img/arbitro-en.webp" width="460" alt="The halfway line shakes with every sound: a whistle when Claude asks for permission, the crowd groaning when the tests fail and a goal when it finishes"></a></p>

<p align="center"><a href="img/arbitro-en.mp4">Watch it with sound</a> (13 seconds). The video draws what you hear: nothing shows up on your screen, it only makes sounds.</p>

| What happens | What you hear |
|---|---|
| Claude asks you something, or has waited about six seconds for your OK | The whistle |
| The tests or the build fail, or the turn is cut short | VAR, and the crowd groaning |
| Claude finishes a job that took 20 seconds or more | Goal |

Quick answers stay silent, and VAR sounds once per turn at most. If Claude still has work running in the background, the match
is not over and there is no goal.

## Install

You need [Node](https://nodejs.org). In a terminal:

```bash
claude plugin marketplace add cuellardesign/arbitro
claude plugin install arbitro@cuellardesign
```

Start a new session and play. To send the referee home: `claude plugin disable arbitro@cuellardesign`.

## Your own sounds

Put `silbato.wav`, `gol.wav` and `var.wav` in a folder and point the `ARBITRO_SONIDOS` environment variable to it.

## How it works

It is [one short file](arbitro.js) and three sounds. Claude Code calls it through [hooks](https://code.claude.com/docs/en/hooks),
it decides what to play and never touches your code. Nothing leaves your computer. It keeps one tiny file per session with the
time the turn started.

The sounds are not recordings. [This script](sonidos/hacer_sonidos.py) builds them from scratch, crowd included.

Tested on Windows. On macOS it uses `afplay` and on Linux `paplay` or `aplay`; I haven't been able to test those two yet.

## License

[MIT](LICENSE), sounds included. Made by [Cuéllar Design](https://github.com/cuellardesign). Not affiliated with Anthropic.
