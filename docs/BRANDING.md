# BranchFlow logo

The selected project logo is [media/branchflow-logo-v3.png](../media/branchflow-logo-v3.png), a 1254 × 1254 PNG. The README uses the full-resolution image; the extension manifest uses the 256 × 256 PNG export at `media/icon.png` to meet Marketplace icon limits. A violet F flows from a white B on a dark background, connecting the product initials with the idea of flow. There are no branch-node dots.

## Rounded BF monogram

Created as a fresh concept with the built-in image generation tool. Selected by the user, saved as `media/branchflow-logo-v3.png`, and used by the extension package and README.

Final prompt:

> Use case: logo-brand. Design a completely fresh logo concept for BranchFlow, a lightweight Git branch manager. Primary request: a rounded, fluid BF monogram. The initials B and F must both be recognizable, elegantly integrated as one compact custom typographic symbol made from two flowing rounded strokes with generous negative space. Give the B two soft open counters, and give the F a clear upright with two short smooth arms. Treat it as carefully drawn modern lettering, not a diagram. The flowing connection between the two initials should suggest effortless movement. Flat white and soft violet mark on a solid near-black square canvas, centered with generous margins, uniform bold strokes, rounded terminals. Restrained, polished, friendly developer-tool identity; readable as a small extension icon. Absolutely no Git branch node dots, no circles attached to letters, no arrows, no literal branch diagrams, no standalone P, no infinity symbol, no complex weaving, no gradients, no 3D, no shadows, no mockup, no wordmark or slogan. Deliver a single finished square icon, not multiple options or a contact sheet.

## Marketplace icon export

The Marketplace rejects icons larger than 1024 × 1024 pixels. The selected original is 1254 × 1254, so `media/icon.png` is a 256 × 256 export made with macOS `sips`, preserving the approved artwork. Regenerate it with:

```sh
sips -z 256 256 media/branchflow-logo-v3.png --out media/icon.png
```

`test/manifest.test.cjs` checks the actual PNG referenced by the manifest so future oversized icon changes fail the test suite.
