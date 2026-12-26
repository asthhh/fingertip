# Fingertip

Ask for a graph. Print it, prick it with a pin, and read it with your hands while the guide talks you across it.

Fingertip is an open agentic website for blind students, their teachers and families. Its agents run in the visitor's browser. They turn a question, a formula, a city's weather or another site's numbers into a page of raised dots with braille labels, then lead the fingers over it: "The lowest place is bottom of a valley. From the corner: 11.5 centimetres right and 0.5 up."

## Why agents

A chart on a screen is silent to a blind reader, and a tactile sheet cannot explain itself. A person whose hands are on the paper cannot also type. So the guide listens, answers aloud, and knows where every dot is.

## How it works

| Part | What it does |
|---|---|
| `touch_guide` | Front agent. Talks in short spoken sentences, guides the tour, explains the graph |
| `sheet_maker` | Turns a request into one clear sheet: chooses the kind, works out corners, thins long data |
| `js/sheet.js` | Code, not AI: places every dot, finds highest and lowest places, measures distances |
| `bridge/` | Lets agents on any other site ask for a sheet (`make_touch_link`) and its spoken tour (`read_tour`) |
| `touch.js` | One line for any website: each table of numbers gets a "feel this table" link |

The model never measures. Every distance and value it speaks comes from `find_on_sheet`, `read_sheet` or `move_tour`.

Without an AI key the page still draws formulas, lists, shapes and weather, gives the tour, and answers "where is…" by voice.

## Try it

`npm test` needs Node 22 and no packages. To run the site: any web server that sends `Access-Control-Allow-Origin: *`.

## Limits

- No blind reader has tested a finished sheet yet. Dot spacing follows published guidance and is tested by computer.
- It cannot read a picture of a graph. It needs numbers, a formula or corners.
- Voice input needs a browser with speech recognition, such as Chrome, which may send the sound to its maker's servers.

## Built with

The layout engine comes from [Pingraph](https://github.com/asthhh/pingraph), by the same author. The agent runtime in `runtime/` is from [agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (see its licence there). Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Font: Atkinson Hyperlegible Next, SIL OFL. MIT licence.
