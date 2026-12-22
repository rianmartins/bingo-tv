# Bingo de Natal: plan

Status: **approved on 2026-12-22**. Each ticket ends with an acceptance test, and the next one starts only after it passes.

Design: made in Figma. Screenshots are in the [README](../README.md#design).

## Requirements

- 99 numbers, random, no repeats, drawn manually.
- A TV page opens in Chrome on the laptop and is cast to the TV as a tab.
- One host phone controls the game: draw, undo, new game (with confirmation).
- All screen text is in Brazilian Portuguese.
- Free Brazilian Portuguese voice. If it can't be free, it is dropped.
- The phone has a screen to review every drawn number. A switch there shows or hides the 01-99 board on the TV. It starts visible.
- On each draw, the TV rolls through numbers still in play for about 2.5 seconds before revealing the drawn one.
- Refreshing either page doesn't lose the game.
- Hosted on a personal Vercel account.

Out of scope: digital cards, automatic winner checking, game history, automatic draws.

## What the Figma file defines

- TV screen at 1920 x 1080, with a waiting state and a drawn state.
- The current number, the last 3 numbers (newest highlighted) and a 01-99 board. The newest number is bright red; earlier ones are dark red.
- Column ranges, read from the TV frames and cards 01-06:

| B | I | N | G | O |
|---|---|---|---|---|
| 01-20 | 21-40 | 41-60 | 61-80 | 81-99 |

## Decisions

| # | Topic | Decision |
|---|---|---|
| 1 | Figma has no phone screens | Design them in Figma first, in the TV's visual style |
| 2 | Figma's TV screen has a "Sortear número" button, but the phone does the drawing | Show a count there instead, such as "7 de 99 sorteados". The laptop's space bar still draws, as a backup |
| 3 | The large number has no column letter on the TV | Keep it that way: the letter badge is hidden in Figma. The letter still shows in the last 3 numbers |
| 4 | Repository visibility | Public |

## Technical approach

| Part | Choice |
|---|---|
| Pages | HTML, CSS and JavaScript, no framework or build step |
| Server | Vercel functions that own the draw order and check who may control the game |
| Storage | Upstash Redis free tier, connected through Vercel |
| Sync | The TV page asks for updates every second |
| Pairing | QR code on the TV page. The first phone to scan it becomes the host, and later scans are refused. The laptop can release the host if the phone has to be swapped |
| Voice | Prerecorded audio files, one per number, played by the TV page |

Why audio files: Chrome's built-in speech is free, but it is likely to play from the laptop instead of the TV when casting a tab. Ordinary page audio is carried by tab casting, which was confirmed on the real TV in ticket 6.

## Design phase (before any code)

Phone screens in the same Figma file, using the TV's stripes, cream panel, colours and fonts, with only what the host needs to control the game.

The Figma screens are arranged by stage, with the TV on the top row and the phone below.

| Stage | TV | Phone |
|---|---|---|
| 1. Connect | Conectar celular (QR code) | 01 Escanear código |
| 2. Start | Início | 02 Início |
| 3. Draw | Sorteio 01-06 | 03 Durante o jogo |
| 4. Review numbers | Board visible, or Tabela oculta | 04 and 05 Números sorteados |
| 5. New game and end | - | 06 Confirmar novo jogo, 07 Todos os números sorteados |
| 6. Notices | - | 08 Sem conexão, 09 Outro celular no controle |

The QR code in Figma is illustrative. The app generates the real one.

**Approved on 2026-12-22.**

## Tickets

### 1. Repository, README and hosting
Create the public GitHub repository `bingo-tv` with this plan and a first README: purpose, screenshots, technical specs, and placeholders for setup, controls and mirroring.
Set up Vercel hosting with a placeholder page.
**Acceptance test:** read the README on GitHub and open the hosted page.

### 2. TV screen and casting check
Build the TV screens from Figma (QR code, board visible, board hidden) with sample numbers, not connected to a game yet. Includes identifying the Figma fonts and confirming they can be used on the web.
**Acceptance test:** compare it with Figma, then cast the tab to your TV. Check that it fills the screen, no edges are cut off, and numbers are readable from the sofa.

### 3. Game rules
Draw, undo and new game, saved on the server. The TV page shows real draws, using the laptop keyboard for now.
Automated tests: all 99 numbers appear exactly once; a double press draws once; undo returns the last number, which is drawn next.
**Acceptance test:** draw, undo, refresh the page, and start a new game.

### 4. Phone remote
Phone page built from the approved Figma screens, QR pairing and the one-host rule. Works at the public address, on Wi-Fi or mobile data.
Includes the drawn-numbers screen and the switch that shows or hides the TV board.
**Acceptance test:** scan, draw, undo and start a new game from your phone. Review the drawn numbers, then hide and show the TV board. Then scan with a second phone and check it is refused.

### 5. Put it online
Connect the Redis database to the Vercel project created in ticket 1.
**Acceptance test:** open the public address on the laptop, draw some numbers, then refresh and find the same game.

### 6. Voice (optional)
Free Brazilian Portuguese audio for the 99 numbers, with an on/off switch on the phone. It says only the letter and number, such as "Letra B, número sete", when the number is revealed.
**Acceptance test:** cast the tab and check that the sound comes from the TV. If it can't be free, or doesn't work, we drop it.

### 7. Rehearsal and final README
Complete the setup, how-to-play, mirroring and troubleshooting instructions.
**Acceptance test:** follow only the README and play a full round with the printed cards.

Ticket 5 was done before ticket 4, so the phone remote could be tested at the public address.

Tickets 1-5 are enough to play on Christmas. Ticket 6 can be skipped if time is short.

## Prerequisites

| When | What |
|---|---|
| Ticket 2 | A TV with Chromecast or Google Cast, on the same network as the laptop |
| Ticket 5 | An Upstash Redis database, added through Vercel |
