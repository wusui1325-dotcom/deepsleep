# DeepSleep

A 1:1 DeepSeek Web UI parody where every prompt triggers a **Human Verification (人機驗證)** challenge asking *you* to answer your own question first — then streams your answer back as the AI's reply, using the time you spent answering as the **Deep Thinking (深度思考)** duration.

Live site: [https://deepsleep.wusper.com](https://deepsleep.wusper.com)

## Features

- **1:1 DeepSeek Web Interface**: Faithful light & dark themes, collapsible sidebar with local chat history, DeepThink (R1) and Web Search pills, and clean message bubbles.
- **Human Verification Modal**:
  - Title: `人機驗證`
  - Description: `需要進行人機驗證，請先回答以下問題`
  - Gray dashed rounded box displaying the user's question
  - Answer input box and `驗證` button
- **Authentic Streaming Playback**: Streams the submitted answer in random 1–3 character chunks at random intervals between `0.05s` and `0.2s`.
- **Deep Thinking Duration**: Records the exact elapsed time during human verification and displays it in the collapsible `已深度思考（用時 X 秒）` section.
- **Zero Dependencies**: Pure HTML, CSS, and vanilla JavaScript — ready for instant static deployment on Cloudflare Pages.

## License

MIT
