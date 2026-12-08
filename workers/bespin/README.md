# Bespin decision Worker

Use a Workers Free account and enable Workers AI. The account owner must accept Meta’s terms for the [Llama 3.2 11B model](https://developers.cloudflare.com/workers-ai/models/llama-3.2-11b-vision-instruct/). This project never submits license acceptance automatically.

From this directory run `npx wrangler login` and `npx wrangler deploy`. Put the resulting HTTPS Worker URL with the path `/decision` in the Star Wars index.html meta tag named `bespin-decision-endpoint`. The URL is public. Workers AI runs via the AI binding and requires no browser credentials. The Worker accepts the Observatory origin and limits requests per IP. Keep the account on Free to cap usage at the free allowance.

In Last Lantern’s Registry, verify a newly completed decision names the model. Missing configuration, network failures, invalid decisions and exhausted quota produce a labeled local decision.
