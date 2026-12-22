# Bingo de Natal

A 99-number Christmas bingo. The TV shows the draw, and one phone works as the remote control.

## How to play

You need a laptop with Chrome, a TV, a phone and printed bingo cards.

1. Open the [TV page](https://bingo-tv-one.vercel.app) in Chrome on the laptop. If an old game shows up, press `R` twice to start clean.
2. [Mirror the page to the TV](#mirroring-to-the-tv).
3. Scan the QR code on the TV with the host's phone. The first phone to connect gets control, so do this before the guests arrive.
4. Tap **Sortear número**. The TV rolls the numbers, then shows and says the one drawn.
5. Players mark their cards. When someone calls bingo, open **Ver todos** to check their numbers.
6. For another round, tap **Novo jogo**. The phone stays connected.

Each letter has its own range of numbers:

| B | I | N | G | O |
|---|---|---|---|---|
| 01-20 | 21-40 | 41-60 | 61-80 | 81-99 |

## Controls

Everything is controlled from the host's phone:

| Button | What it does |
|---|---|
| Sortear número | Draws the next number |
| Desfazer | Takes back the last number. It will be the next one drawn |
| Novo jogo | Clears all drawn numbers, after a confirmation |
| Ver todos | Opens the list of drawn numbers |
| Mostrar no telão | Shows or hides the 01-99 board on the TV |
| Voz na TV | Turns the voice that says each letter and number on or off |

The laptop's keyboard also works, as a backup:

| Key | What it does |
|---|---|
| Space | Starts the game, then draws the next number |
| Backspace | Takes back the last number |
| N, twice | Starts a new game |
| C, twice | Disconnects the phone and shows the QR code again, to connect another one. The drawn numbers are kept |
| R, twice | Starts over with a new game and a new QR code. The phone has to scan it again |
| F | Turns fullscreen on or off |

## Mirroring to the TV

You need a TV with Chromecast or Google Cast, on the same network as the laptop.

1. Open the TV page in Chrome.
2. Open the Chrome menu and choose **Cast** (it may be under **Save and share**).
3. Select the TV, with **Cast tab** as the source.
4. Press `F` to make the page fullscreen, so it fills the TV. Chrome needs a key press or click like this one before it plays the voice.
5. Keep the tab open and the laptop awake and plugged in during the game.

The picture and the voice both play on the TV. An HDMI cable also works: choose the TV as the sound output on the laptop.

## Troubleshooting

| Problem | What to do |
|---|---|
| The TV doesn't appear in the Cast list | Check that the laptop and the TV are on the same Wi-Fi, not on a guest network, then restart the TV. If it still doesn't appear, use an HDMI cable |
| The TV shows "Clique na tela para ativar a voz" | Click the page on the laptop, or press `F` |
| There is no voice | Check that **Voz na TV** is on, under **Ver todos** on the phone. Then check the volume of the TV, the laptop and the Chrome tab |
| The voice plays on the laptop instead of the TV | Stop casting, then cast again with **Cast tab** as the source, not the whole screen |
| The phone says "Outro celular já controla este bingo" | Another phone has control. To swap, close the page on the old phone, press `C` twice on the laptop and scan the QR code. The drawn numbers are kept |
| The phone says "Este bingo não existe mais" | The game was replaced. Scan the QR code on the TV |
| "Sem conexão" appears | Check the internet connection. The page reconnects by itself, and no number is lost |
| The phone broke or ran out of battery | Keep playing with the laptop's keyboard, or press `C` twice to connect another phone |
| The laptop page was closed | Open the same address in the same browser. The game continues where it stopped |

## Setup

The site is hosted on Vercel at [bingo-tv-one.vercel.app](https://bingo-tv-one.vercel.app), which serves the `public/` folder. There is no build step.

To run it locally you need [Node.js 22](https://nodejs.org):

```bash
npm run dev
```

Then open <http://localhost:3000>. Locally, games are kept in memory and are lost when the server stops.

A real phone can't open `localhost`. To try the remote locally, open the QR code's address in another window: `http://localhost:3000/controle#` followed by the game ID saved in the TV page's `localStorage`.

To run the tests:

```bash
npm test
```

### Voice

The audio files are already in `public/audio/`, so there is nothing to set up. To create them again, on a Mac:

1. Install the voice generator: `pip install piper-tts`.
2. Download `pt_BR-cadu-medium.onnx` and `pt_BR-cadu-medium.onnx.json` from [piper-voices](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/cadu/medium).
3. Run `python scripts/generate-voice.py pt_BR-cadu-medium.onnx public/audio`.

### Database

On Vercel, games are saved in Upstash Redis, because the TV and the phone need to share the same game. To host your own copy:

1. In your Vercel project, open **Storage** and add **Upstash for Redis**. The free plan is enough.
2. Connect it to the project without a custom prefix. This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`.
3. Redeploy the project.

A game is deleted a week after its last change. No personal data is stored.

## Technical specs

| Part | Choice |
|---|---|
| Pages | HTML, CSS and JavaScript, with no framework or build step |
| Server | Vercel functions that own the draw order and check who may control the game |
| Storage | Upstash Redis, connected through Vercel |
| Sync | The TV page asks for updates every second, and the phone every two seconds |
| Pairing | QR code with the game's address. The first phone to open it becomes the host |
| Voice | One recorded audio file per number, played by the TV page |
| Tests | Node.js built-in test runner |
| Language | Brazilian Portuguese |

## Design

| TV: connect the phone | TV: during the draw |
|---|---|
| ![TV start screen with a QR code](docs/images/tv-connect.png) | ![TV screen with the current number and the board](docs/images/tv-draw.png) |

| Phone: game controls | Phone: drawn numbers |
|---|---|
| <img src="docs/images/phone-game.png" width="260" alt="Phone remote with draw, undo and new game buttons"> | <img src="docs/images/phone-review.png" width="260" alt="Phone screen listing the drawn numbers"> |

## Project structure

```
api/           Server functions: the game, and which phone hosts it
server/        Game rules, access and storage
scripts/       Local development server and voice generator
public/
  index.html     TV page
  controle.html  Phone remote
  css/         Shared styles, TV layout and phone layout
  js/shared/   Code used by both pages. The server uses its number rules too
  js/tv/       TV page code
  js/phone/    Phone remote code
  js/vendor/   QR code library
  audio/       Voice for each number
  fonts/       Self-hosted fonts and their licenses
tests/         Automated tests
docs/          Plan and screenshots
```

## Plan

Requirements, decisions and tickets are in [docs/PLAN.md](docs/PLAN.md).

## License

The code is under the [MIT license](LICENSE). The fonts keep their own licenses: [Source Serif 4](public/fonts/source-serif-4-OFL.txt) (SIL Open Font License) and [Calligraffitti](public/fonts/calligraffitti-LICENSE.txt) (Apache 2.0). The QR code is made with [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT). The audio was generated with [Piper](https://github.com/OHF-voice/piper1-gpl) and its Cadu voice, trained on [public domain recordings](https://github.com/OHF-Voice/voice-datasets) (CC0).
