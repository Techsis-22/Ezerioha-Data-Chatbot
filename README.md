# Ezerioha, the data chatbot

**A small chatbot that explains 18 data projects and common data words in plain English.** It is free to run, keeps questions private and says so when it has no answer.

**[Try Ezerioha live](https://techsis-22.github.io/Ezerioha-Data-Chatbot/)**

**Made by:** [Techsis-22](https://github.com/Techsis-22), with help from an AI assistant

**Tools:** JavaScript, HTML, CSS

![Ezerioha answering a question](chatbot.png)

## What it does

- Answers questions typed in everyday words, and copes with small spelling mistakes.
- Remembers the project being discussed, so "what tools did it use?" makes sense.
- Explains data words such as dashboard, KPI, median and A/B test.
- Only gives answers prepared in advance, so it cannot make things up.
- Keeps personal details out of its answers.

## How it works

1. It tidies the question: small letters, no filler words, spelling fixed.
2. It looks for a project name, then for clear words such as "dashboard" or "median".
3. If there are none, it scores the question against example questions. Rare words count more than common ones.
4. If the best score is too low, it says it has no answer.

Everything runs in the browser. There is no server, no AI service and no tracking.

## How well does it understand?

I tested it with 41 new questions it had never seen: 31 correct (76%), 7 where it said it had no answer, and 3 wrong. I then taught it the phrasings it missed, so 76% is the fair figure for new wording. The buttons always work.

## Limits

- It matches words. It does not understand meaning, so unusual questions may be missed.
- I wrote the test questions with my AI assistant. Other people will ask in other ways.
- It only speaks English.

## Run it yourself

Download the files and open `index.html`. To change an answer, edit `knowledge.js`, then run `node test.js`.

Font: [Schibsted Grotesk](https://fonts.google.com/specimen/Schibsted+Grotesk), SIL Open Font License.
