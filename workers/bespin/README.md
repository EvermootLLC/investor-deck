# Bespin decision Worker

Use a Workers Free account and enable Workers AI. The account owner must accept Meta’s terms for the [Llama 3.2 11B model](https://developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct/). This project never submits license acceptance automatically.

From this directory run `npx wrangler login` and `npx wrangler deploy`. Put the resulting HTTPS Worker URL with the path `/decision` in the Star Wars index.html meta tag named `bespin-decision-endpoint`. The URL is public. Workers AI runs via the AI binding and requires no browser credentials. The Worker accepts the Observatory origin and limits requests per IP. Keep the account on Free to cap usage at the free allowance.

In Last Lantern’s Registry, verify a newly completed decision names the model. Missing configuration, network failures, invalid decisions and exhausted quota produce a labeled local decision.

## Decision validation

The Worker asks Llama for an action and short reason separated by a vertical bar. It also accepts a JSON object containing action and reason. It normalizes case and surrounding whitespace, then verifies the action against the options available for that briefing. An invalid response can trigger one new inference if the first call completed within 6.5 seconds. This can consume two model calls per incoming request.

Run `node --test worker.test.mjs` for the simulated binding tests. A successful test run and a Git push do not deploy the Cloudflare Worker. Run a Wrangler dry run and deploy separately. To verify production, start fresh browser sessions and check both POST responses at /decision for HTTP 200, the expected model ID and a permitted action. Confirm the charter identifies both Kes and Eris as Model. An unavailable service or invalid final answer must remain visibly labeled as local policy in the client.
