# Local charter decisions

The Star Wars dashboard uses browser-side llama.cpp via the MIT-licensed @wllama/wllama 4.1.0. The files in vendor/wllama are the unmodified esm/index.min.js, esm/wasm/wllama.wasm and LICENCE from that npm release. No model weights are committed.

Open the HTTPS site or serve colonai-hud on localhost. Use Qwen downloads a pinned Qwen 2.5 0.5B Instruct Q4_K_M GGUF from Hugging Face (491 MB) and uses browser storage for repeat visits. Open GGUF reads a trusted local Qwen 2.5 Instruct model for this tab only. Both modes run on the visitor's CPU. Select Use local policy to release the model and turn off automatic loading. Clearing site data removes the cache and resets saved world progress.

New sessions begin with local rules until the visitor chooses a model. Existing records keep their original source. The model chooses an allowed action and a factor from the briefing. The displayed explanation uses the recorded values. Eris can book cover only if it is affordable and arrives in time. If inference fails or times out, the result is labeled Local policy.

To verify, load the model, then restart in a fresh test session and pause. Advance through watches 2 and 3. Confirm the charter shows both local LLM sources and the registry lists each action and its supporting evidence. The browser network panel should have no remote decision requests. Test the rules-only path and cancellation separately. The legacy Worker under workers/bespin is no longer called.

## Shared Observatory runtime

The three worlds load `colonai-hud/local-inference.js`. The Qwen preference retains its original Bespin key for existing visitors. It applies across the three worlds on this origin. A manually opened file must be selected again after navigation.

* Everhome asks the model for each settler’s next task when their shift finishes. Multiple shifts finishing together are processed in sequence. Urgent reassignments and new enterprises take precedence. **Assign selected** and **Assign all 24** request immediate replacements. Each prompt includes the settler’s role, values, ambition, river warning, stock levels, and available tasks. Simulation time waits while the model chooses. Cancelling a full round keeps the existing work. **Current assignments** shows the source of each task.
* **Call council** snapshots the 24 settlers and five motions, then runs one constrained local request per settler per motion. Each brief includes the settler’s role, values and baseline preference (the existing signed score mapped to a 0–100 rating). An approval chooses the first option, a rejection the second. Individual invalid answers use labeled policy choices. Cancellation or loss of the engine discards the unfinished round. Finished votes update the council, profiles and forecasts and persist through routine ticks and reloads. Call another council to reconsider changed conditions or select **Use policy votes** to restore continuous rules-based voting.
* Westeros runs one local inference per voter in sequence. Each voter sees the treaty type, partner, their own value, active factors and baseline support. The returned approval or rejection counts directly. The latest ballot shows the source and selected evidence for each voter. If a vote is unavailable, only that vote uses a baseline probability draw. Ties withhold consent.
* Star Wars keeps the Kes and Eris charter choices. The opening watch initializes even when the model is still loading.

With Playwright and Edge installed, run `node local-inference.test.cjs https://evermootllc.github.io/investor-deck/colonai-hud/` from colonai-hud. This uses an isolated browser, downloads Qwen, then blocks external HTTPS requests while exercising the three worlds and returning to Everhome.
