# El árbitro

**Un árbitro de fútbol para Claude Code.** Tú dejas de mirar la pantalla y él te dice cuándo mirar.

[English](README.md)

<p align="center"><a href="img/arbitro-es.mp4"><img src="img/arbitro-es.webp" width="460" alt="La línea del medio campo vibra con cada sonido: un silbato cuando Claude pide permiso, la grada lamentándose cuando fallan las pruebas y un gol cuando termina"></a></p>

<p align="center"><a href="img/arbitro-es.mp4">Míralo con sonido</a> (13 segundos). El vídeo dibuja lo que se oye: en tu pantalla no sale nada, solo suena.</p>

| Qué pasa | Qué suena |
|---|---|
| Claude te pregunta algo, o lleva unos seis segundos esperando tu permiso | El silbato |
| Fallan las pruebas o la compilación, o la respuesta se corta | El VAR, y la grada lamentándose |
| Claude termina un trabajo de 20 segundos o más | Gol |

Las respuestas rápidas no suenan, y el VAR sale como mucho una vez por jugada. Si a Claude le queda trabajo en marcha, el partido
no ha acabado y no hay gol.

## Instalación

Hace falta [Node](https://nodejs.org). En una terminal:

```bash
claude plugin marketplace add cuellardesign/arbitro
claude plugin install arbitro@cuellardesign
```

Abre una sesión nueva y a jugar. Para mandar al árbitro a casa: `claude plugin disable arbitro@cuellardesign`.

## Tus propios sonidos

Mete `silbato.wav`, `gol.wav` y `var.wav` en una carpeta y pon su ruta en la variable de entorno `ARBITRO_SONIDOS`.

## Cómo funciona

Es [un archivo corto](arbitro.js) y tres sonidos. Claude Code lo llama con sus [avisos](https://code.claude.com/docs/en/hooks), él
decide qué suena y nunca toca tu código. Nada sale de tu ordenador. Guarda un archivo diminuto por sesión con la hora a la que
empezó la jugada.

Los sonidos no son grabaciones. [Este guion](sonidos/hacer_sonidos.py) los fabrica desde cero, con grada y todo.

Probado en Windows. En macOS usa `afplay` y en Linux `paplay` o `aplay`; esos dos todavía no los he podido probar.

## Licencia

[MIT](LICENSE), sonidos incluidos. Hecho por [Cuéllar Design](https://github.com/cuellardesign). Sin relación con Anthropic.
