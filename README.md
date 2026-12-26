# ⚡ TokenSpeed Lab

[![Live site](https://img.shields.io/badge/GitHub%20Pages-live-796bff)](https://dmoliveira.github.io/llm-inference-speed-simulator/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Release](https://img.shields.io/github/v/release/dmoliveira/llm-inference-speed-simulator)](https://github.com/dmoliveira/llm-inference-speed-simulator/releases)
[![Deploy](https://github.com/dmoliveira/llm-inference-speed-simulator/actions/workflows/pages.yml/badge.svg)](https://github.com/dmoliveira/llm-inference-speed-simulator/actions/workflows/pages.yml)

**Experience, compare and understand LLM inference performance.**

![Abstract blue and violet data streams passing through a glass processor](assets/hero.webp)

## ✨ Features

- **Speed simulator** compares up to six streams from 1 to 500 tokens per second. The default speeds are 15, 30, 60, 90, 120, and 240 tokens/s. Compare all streams or focus on one, pause, resume, replay, and auto-scroll each response. Choose prose, math, Python, mixed technical text, JSON, or your own text. Choose standard, extended (3×), or long (8×) sample runs and adjust the display size to suit your screen.
- **Apple Silicon explorer** compares bandwidth-based estimates for M1 through M6 and an adjustable, hypothetical M7 scenario. Switch between available base, Pro, Max and Ultra chips.
- **Inference calculator** estimates dense-model decoding speed from bandwidth, parameter count, quantization, efficiency, memory budget and optional speculative decoding assumptions.
- **Task duration** compares generation times for up to 100,000 output tokens.
- **Performance guide** offers suggested targets for common workloads.

## 🚀 Run locally

From the repository root, start a static HTTP server.

~~~sh
python3 -m http.server 8000
~~~

Open http://localhost:8000. The hardware data is loaded over HTTP. No build step, runtime packages, account, backend, or analytics are required.

## 📐 How estimates work

The simulator approximates one token per four Unicode characters. Actual tokenization varies, especially for code and math. It uses elapsed time to synchronize streams and does not run an actual language model.

The calculator assumes a dense model reads its weights once per output token. Estimated weight size in decimal GB is parameters in billions multiplied by (weight bits + 0.5) / 8. Estimated tokens/s is peak bandwidth multiplied by the selected efficiency divided by estimated weight size. A model is marked as fitting when weights occupy at most 80% of the selected memory. The remaining 20% is a rough allowance for the OS, runtime and KV cache.

These are **theoretical estimates**, not measured benchmarks. Real performance depends on the model, quantization format, context length, compute limits, runtime, and memory pressure. The formula does not model MoE routing. Optional speculation multiplies the estimate by tokens per verification divided by one plus the draft overhead fraction. It assumes a verification costs one ordinary target step and excludes draft memory. M7 is a user-adjustable hypothetical bandwidth scenario, with no claimed specifications. Published chip bandwidth sources are linked in the explorer and recorded in [the dataset](data/apple-silicon.json). The data uses representative top configurations where a tier has multiple variants.

## 🧪 Checks

~~~sh
node --test tests/*.test.cjs
~~~

An optional browser smoke test uses an installed Chrome or Chromium.

~~~sh
node tests/browser-smoke.cjs
~~~

## 🗂️ Project layout

- `index.html` contains the accessible page structure and SEO metadata.
- `assets/` contains the styles, simulator, shared calculations and artwork.
- `data/apple-silicon.json` contains chip bandwidth specifications and source links.
- `tests/` contains calculation and browser checks.
- `.github/workflows/pages.yml` tests and deploys the static site.

## 🎨 Artwork

The processor artwork above also appears in the site's social preview. It was generated with the built-in image tool, which did not expose the model. The prompt is recorded in [the artwork notes](docs/hero-prompt.md).

## 📦 Releases and contributions

See [CHANGELOG.md](CHANGELOG.md) for release notes and [CONTRIBUTING.md](CONTRIBUTING.md) for development guidance. Released under the [MIT license](LICENSE).
