# Local charter decisions

The Star Wars dashboard uses browser-side llama.cpp via the MIT-licensed @wllama/wllama 4.1.0. The files in vendor/wllama are the unmodified esm/index.min.js, esm/wasm/wllama.wasm and LICENCE from that npm release. No model weights are committed.

Open the HTTPS site or serve colonai-hud on localhost. Use Qwen downloads a pinned Qwen 2.5 0.5B Instruct Q4_K_M GGUF from Hugging Face (491 MB) and uses browser storage for repeat visits. Open GGUF reads a trusted local Qwen 2.5 Instruct model for this tab only. Both modes run on the visitor's CPU. Select Use local policy to release the model and turn off automatic loading. Clearing site data removes the cache and resets saved world progress.

New sessions begin with local rules until the visitor chooses a model. Existing records keep their original source. The model chooses an allowed action and a factor from the briefing. The displayed explanation uses the recorded values. Eris can book cover only if it is affordable and arrives in time. If inference fails or times out, the result is labeled Local policy.

To verify, load the model, then restart in a fresh test session and pause. Advance through watches 2 and 3. Confirm the charter shows both local LLM sources and the registry lists each action and its supporting evidence. The browser network panel should have no remote decision requests. Test the rules-only path and cancellation separately. The legacy Worker under workers/bespin is no longer called.

## Shared Observatory runtime

The three worlds load `colonai-hud/local-inference.js`. The Qwen preference retains its original Bespin key for existing visitors. It applies across the three worlds on this origin. A manually opened file must be selected again after navigation.

* Everhome uses the selected settler’s work choices after a completed shift or on **Choose now**. Other settlers, emergencies, economics and council projections keep their simulation rules.
* Westeros asks the model to emphasize values, relations or commitments at dispatch and ratification. Each voter adds half the signed points in that group to baseline support, capped at ±10 points and bounded to 4–96%. Independent rolls decide the votes. Ties withhold consent. Forecasts show baseline support. A model failure leaves those odds unchanged.
* Star Wars keeps the Kes and Eris charter choices. The opening watch initializes even when the model is still loading.

With Playwright and Edge installed, run `node local-inference.test.cjs https://evermootllc.github.io/investor-deck/colonai-hud/` from colonai-hud. This uses an isolated browser, downloads Qwen, then blocks external HTTPS requests while exercising the three worlds and returning to Everhome.
