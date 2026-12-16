After each save point, push it to GitHub.
OpenAI model with “luna” in its name: gpt-5.6-luna
The AI key comes from getKey().
The math helper does not need a pet or game data. The question and answer stay on the page for now.

## How to run
Run `./start.sh`, then open http://127.0.0.1:3000 in a browser.

## What’s done
- Version 1: voice math questions, spoken answers, small-step explanations, and practice problems.
- Typed fallback: students can type a math problem and submit it when talking out loud does not work.
- Practice mode gives a new similar question after each correct answer.
- Number Dash has a map background with paths, numbered landing spots, and eggs with faces. Choosing an egg lands on a number and starts a math question; after three rounds, the Play again button starts a new game.
- Hints recognize common math words and symbols so the hint matches the question better.
- The AI key stays on the server and is loaded only through `getKey()`.
- Browser progress uses localStorage.

## Maybe Later
- Type a problem when talking out loud does not work.
- Report a wrong or unkind answer.
- Check the answer a second way.
- Pick a math topic.
- See how many practice problems were correct.
- Hear the answer again more slowly.
- See a picture model, like grouped dots.

## What’s next
- Test the voice flow with elementary students and improve explanations from their feedback.

Start command: `./start.sh`

## Vercel
The page stays in `public/`, and Vercel runs `api/ask.js` as the small server function. It reuses the server-only `getKey()` helper, so the MindDo token and AI key stay off the page. Browser saving still uses localStorage.

To put it online, import this GitHub repository into Vercel and set these Project Environment Variables:
- `KEYGEN_URL`
- `KEYGEN_TOKEN`

No other Vercel setting is required. The Vercel project should use the repository root and the included `vercel.json`; Vercel will use its built-in Node.js runtime for `api/ask.js`.

## MathSmart website
The front page is now MathSmart, a simple math helper in `public/` with optional study pets. The old Tamagotchi care-and-coins game was removed. Students can choose and name a Dog, Cat, Bunny, Hamster, Turtle, Fox, Owl, Penguin, Frog, or Parrot companion; the chosen name is saved in this browser. The pets do not control the math helper. It uses only HTML, CSS, and JavaScript. The AI request is sent to the server-only `/api/ask` route when the local server or Vercel is running.

The MathSmart page includes a voice helper. It uses the browser microphone and speech synthesis, and sends the question to the server-only `/api/ask` route so the AI key stays off the page. The typing box is the fallback when voice input is unavailable. Pet artwork is CSS-drawn, with no emoji characters.
The AI math response is coached into 2–4 short steps followed by a “Try it” line, so the student can work through the problem instead of only seeing a one-line result.
The first response is now a short spoken hint that does not reveal the result. The student must press “Show me the steps” before the longer AI-coached explanation and practice question appear.
After each AI explanation, the page gives the student a similar practice question with separate Check and Show me a hint buttons.
After three practice questions are answered correctly in a row, MathSmart unlocks the Number Dash mini-game. The game has a Replay game button so it can be played again.
