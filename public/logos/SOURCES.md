# Logo sources

Checked 2026-12-11. Drawa is not affiliated with any of these companies; the footer line should say so.

## antigravity.svg (Google Antigravity, product icon, monochrome)

- Source: https://antigravity.google/press ("Icon - one color", https://antigravity.google/assets/image/brand/antigravity-icon__one-color.svg)
- Guidelines: https://partnermarketinghub.withgoogle.com/brands/google/use-cases/product-co-branding/
  - "Use product icons only when necessary. For example, you could show a grid of products that are compatible with your services [...] Make sure it doesn't seem like this is coming from Google."
  - "If you're using our trademarks, include a legal line in the footer or other appropriate area of your product, website, or other materials." (e.g. "Google Antigravity is a trademark of Google LLC.")
  - "Don't use product icons by themselves", so keep the name next to it.
- Also: https://about.google/brand-resource-center/brand-elements/#product-icons says "Make sure your brand is more prominent than Google's product icon." The same page asks for a Partner Marketing Hub approval request for product icons in general; the compatibility page above is the more specific rule for a "works with" grid.
- Changed: took Google's own one-color variant, replaced its single fill `#202124` with `currentColor`, removed `width`/`height`. Path unchanged. Google also ships a white variant, so black or white via `currentColor` stays within the official set; don't tint it with a brand accent.

## opencode.svg (OpenCode, simple wordmark, monochrome)

- Source: https://opencode.ai/brand ("Simple wordmark, light", https://opencode.ai/brand/files/opencode-wordmark-simple-light.svg). Repo: https://github.com/anomalyco/opencode (code is MIT; the marks are trademarks, not MIT).
- Guidelines: https://opencode.ai/brand
  - "Plugins, providers and tools that work with OpenCode, and projects built with it, can say so. Use a badge or a partner lockup, and name your project so it is clear that it is yours."
  - Simple wordmark: "A single-color version of the wordmark, for print, embroidery and places that only allow one color." Use "simple dark on light colors, simple light on dark colors."
  - "Do not recolor the logo in new colors." "Do not use a single bright color." "Do not put other words next to the logo."
  - Clear space: two strokes on every side (a wordmark stroke is a seventh of its height). Minimum wordmark size 117 x 21px.
  - "OpenCode and the OpenCode logo are trademarks of Anomaly. Do not use them to suggest that Anomaly endorses or sponsors you [...]"
- Changed: replaced the eight `fill="black"` paths with one `fill="currentColor"` on the root, removed the no-op full-canvas mask and clipPath, removed `width`/`height`. Paths unchanged. Only render it in the page's near-black or near-white text color. The wordmark spells the name, so don't add an "OpenCode" text label beside it.
- Note: the page prefers an official "Works with OpenCode" badge (https://opencode.ai/brand, "Works with" section) for READMEs and sites. The wordmark is used here because the row mixes several products.

## claude-code (Anthropic): text wordmark, no SVG saved

- Guidelines: https://www.anthropic.com/legal/trademark-guidelines (effective Aug 1, 2024)
  - "You may only use our trademarks as specifically permitted by us and only in materials we approve beforehand."
  - "No alterations of our trademarks (changes to color, font, proportion, or otherwise) are permitted."
  - "If you have an existing business relationship with Anthropic and want to use our trademarks in a press release, on your website, or in another context, please email marketing@anthropic.com."
- Decision: logos need prior approval and can't be recolored, so use plain text "Claude Code".

## codex (OpenAI): text wordmark, no SVG saved

- Guidelines: https://openai.com/brand/
  - "Don't: Use the logo without permission or outside OpenAI's terms."
  - API Developers: "everything about your app, product or company (including name, logo, description, slogan, tagline and screenshots) should be your own and should be free of OpenAI's brands (including products, services or model names; logos; or trademarks)."
  - "DON'T add any colors to the Blossom", "DON'T use the Blossom as the primary branding"; logo permission requests go to partnercomms@openai.com.
  - Non-partnerships: "If you are not an official partner, please don't use "collaborated with," "worked with," or "partnered with," in any form."
- No separate Codex product mark on the brand page; the only marks offered are the OpenAI wordmark and Blossom (https://cdn.openai.com/brand/openai-logos.zip).
- Decision: permission is required, so use plain text "Codex".
