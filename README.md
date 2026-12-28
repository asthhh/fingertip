# Fingertip

Ask for a graph. Print it, prick it with a pin, and read it with your hands while the guide talks you across it.

Fingertip is an open agentic website for blind students, their teachers and families. Its agents run in the visitor's browser. They turn a question, a formula, a city's weather or another site's numbers into a page of raised dots with braille labels, then lead the fingers over it: "The lowest place is bottom of a valley. From the corner: 11.5 centimetres right and 0.5 up."

![A drawing of the three steps: print the back and push each dot with a pin, about 7 minutes a sheet, then turn it over and the graph stands up](docs/7-making.jpg)

## Try it in one minute

1. Open https://asthhh.github.io/fingertip/ and press **Feel it now, in the dark**. Sound on; on a phone, sideways.
2. The screen goes black. Move the mouse or a finger. Each dot clicks (and buzzes on Android), and the guide leads you: "Right 4.5, up 2 centimetres".
3. After the last place the sheet appears, with the path your finger took.

The dark sheet is for trying a graph before it is made and for showing sighted people what reading one is like. Arrow keys work too. It does not replace paper.

## Why agents

A chart on a screen is silent to a blind reader, and a tactile sheet cannot explain itself. A person whose hands are on the paper cannot also type. So the guide listens, answers aloud, and knows where every dot is.

## How it works

![A chat beside a sheet of raised dots. The visitor asks: What will next week in Almaty feel like? The guide answers in words, with minus ten point six degrees on Thursday as the lowest](docs/8-agents.png)

| Part | What it does |
|---|---|
| `touch_guide` | Front agent. Talks in short spoken sentences, guides the tour, explains the graph |
| `sheet_maker` | Turns a request into one clear sheet: chooses the kind, works out corners, thins long data |
| `js/sheet.js` | Code, not AI: places every dot, finds highest and lowest places, measures distances |
| `bridge/` | Lets agents on any other site ask for a sheet (`make_touch_link`) and its spoken tour (`read_tour`) |
| `js/feel.js` | The dark sheet: dots that click and buzz, and a guide that leads from place to place |
| `touch.js` | One line for any website: each table of numbers gets a "feel this table" link, in English, Russian or Kazakh, that follows the table when the page changes. Used live by [Fair Turn](https://asthhh.github.io/fairturn/) and [Zhylu](https://asthhh.github.io/zhylu/) |

The model never measures. Every distance and value it speaks comes from `find_on_sheet`, `read_sheet` or `move_tour`. It never copies numbers either: for weather, the site itself takes the forecast from Open-Meteo to the paper (`make_weather_sheet`).

The braille follows the language the visitor writes in, checked by code (`js/tongue.js`). In an early test the model heard "Almaty", chose Kazakh for a question in English, and made up the names of the days.

Visitors need no AI key: the site lends them a small open model, GLM-4.7-Flash, for a few questions a day ([the server's code](https://github.com/asthhh/spadework/tree/main/model)). A key of your own works too. With no model at all the page still draws formulas, lists, shapes and weather, gives the tour, and answers "where is…" by voice.

## Try it

`npm test` needs Node 22 and no packages. To run the site: any web server that sends `Access-Control-Allow-Origin: *`.

## Do the words lead to the right place?

The guide answers "where is the highest point?" in centimetres. `node eval/touch.mjs` checks those sentences on 2,500 random sheets (quadratics, cubics, waves, lines of days, bars). It asks for the highest and the lowest place, reads the sentence back, and compares it with a separate calculation and with the printed dots.

- The value was right in all 5,000 answers.
- The place the words lead to was at most 5.5 mm from a heavy dot. The middle value was 1.2 to 1.7 mm, depending on the kind of sheet. The words are rounded to half a centimetre.

This checks the code that measures. It does not check the language model, and no blind reader has tested a sheet yet.

## Limits

- No blind reader has tested a finished sheet yet. Dot spacing follows published guidance and is tested by computer.
- It cannot read a picture of a graph. It needs numbers, a formula or corners.
- Voice input needs a browser with speech recognition, such as Chrome, which may send the sound to its maker's servers.

## Built with

The layout engine comes from [Pingraph](https://github.com/asthhh/pingraph), by the same author. The agent runtime in `runtime/` is from [agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (see its licence there). Weather: [Open-Meteo](https://open-meteo.com/), CC BY 4.0. Font: Atkinson Hyperlegible Next, SIL OFL. MIT licence.
