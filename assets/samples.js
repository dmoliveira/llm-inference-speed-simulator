(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.TokenSpeedSamples = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  return {
    prose: {
      label: "Plain prose",
      format: "prose",
      text: `The observatory opened its doors just before sunset. Beyond the glass, the hills faded from warm copper to blue, and the first lights appeared in the valley. Mira adjusted the telescope while the rest of the team carried their notebooks to the viewing platform.

They had spent the afternoon preparing a simple experiment. Each evening, they would record the brightness of the same star and compare it with two nearby reference stars. Over several weeks, the measurements might reveal a pattern that was difficult to see in any single observation.

The work began slowly. Clouds crossed the sky, the telescope needed another adjustment, and the team had to agree on how to record uncertain readings. By the time the air settled, their notes already contained several useful details about the conditions.

Later, they reviewed the observations together. One person checked the timestamps, another compared the readings, and Mira wrote a short account of what they had learned. They agreed to repeat the measurements the following evening and keep the original records available for anyone who wanted to examine them.

A clear explanation made the results easier to share. Readers could follow the sequence of observations, understand the uncertainties, and decide which questions deserved another night of work. The experiment was small, but its careful records would help the team build a more complete picture.`
    },
    math: {
      label: "Math explanation",
      format: "math",
      text: `Consider a function f(x) = x² + 3x + 2. We want to find its derivative and use it to locate the minimum of the curve.

The derivative describes the rate at which the function changes. Applying the power rule gives d(x²)/dx = 2x, while d(3x)/dx = 3 and d(2)/dx = 0. Therefore:

    f′(x) = 2x + 3

At a stationary point, the derivative is zero. Solving the equation gives:

    2x + 3 = 0
    2x = −3
    x = −3/2

To determine whether the stationary point is a minimum, calculate the second derivative. Since f″(x) = 2, the curve is convex everywhere and the stationary point is a minimum.

Substituting x = −3/2 into the original function gives:

    f(−3/2) = (−3/2)² + 3(−3/2) + 2
             = 9/4 − 9/2 + 2
             = −1/4

We can check the result by completing the square:

    f(x) = (x + 3/2)² − 1/4

The squared term cannot be negative. Its smallest value is zero, which occurs when x = −3/2. Both methods give the same minimum value, −1/4.

For a general quadratic g(x) = ax² + bx + c with a > 0, the same reasoning gives x = −b/(2a). This formula is useful when comparing the turning points of several curves.`
    },
    code: {
      label: "Python code",
      format: "code",
      text: `from dataclasses import dataclass
from statistics import mean
from typing import Iterable


@dataclass(frozen=True)
class Reading:
    timestamp: int
    value: float


def moving_average(
    readings: Iterable[Reading],
    window: int = 3,
) -> list[Reading]:
    """Return a trailing average for each complete window."""
    if window < 1:
        raise ValueError("window must be positive")

    ordered = sorted(readings, key=lambda item: item.timestamp)
    result: list[Reading] = []

    for end in range(window, len(ordered) + 1):
        segment = ordered[end - window:end]
        average = mean(item.value for item in segment)
        result.append(
            Reading(timestamp=segment[-1].timestamp, value=average)
        )

    return result


def main() -> None:
    readings = [
        Reading(timestamp=1, value=12.0),
        Reading(timestamp=2, value=15.0),
        Reading(timestamp=3, value=18.0),
        Reading(timestamp=4, value=21.0),
        Reading(timestamp=5, value=24.0),
    ]

    for reading in moving_average(readings, window=3):
        print(f"{reading.timestamp}: {reading.value:.2f}")


if __name__ == "__main__":
    main()
`
    },
    mixed: {
      label: "Technical text + math + code",
      format: "mixed",
      text: `Latency matters when a local model answers an interactive question. Suppose a response contains N output tokens and the decoder produces r tokens per second. The generation time is approximately:

    t = N / r

For N = 1,200 and r = 60, generation takes about 20 seconds. At r = 240, the same response takes about 5 seconds. Both calculations exclude prompt processing, network delays, and tool calls.

Here is a small function that compares the two generation times.

    def generation_seconds(tokens: int, rate: float) -> float:
        if tokens < 0 or rate <= 0:
            raise ValueError("Invalid token count or rate")
        return tokens / rate

    slow = generation_seconds(1200, 60)
    fast = generation_seconds(1200, 240)
    print(f"Saved {slow - fast:.1f} seconds")

The difference is 15 seconds for one response. An agent that produces ten similar responses could save roughly 150 seconds of generation time, provided the other steps take the same amount of time.

Real workloads vary. A short answer may be limited by the time to first token, while a long code change may spend more time generating output or running tests. Record each part of the workflow separately to understand where improvements help.

When comparing two systems, keep the prompt, output length, model settings, and hardware conditions as similar as possible. Report the measurements alongside the assumptions so another person can reproduce the comparison.`
    },
    json: {
      label: "Structured JSON",
      format: "code",
      text: `{
  "experiment": "local inference comparison",
  "settings": {
    "model": "example-dense-30b",
    "quantization_bits": 4,
    "context_tokens": 8192,
    "output_tokens": 1200
  },
  "runs": [
    {
      "id": "baseline",
      "decode_tokens_per_second": 30,
      "time_to_first_token_ms": 740,
      "notes": "Single request with a cold prompt cache"
    },
    {
      "id": "optimized",
      "decode_tokens_per_second": 90,
      "time_to_first_token_ms": 510,
      "notes": "Single request with a warm prompt cache"
    },
    {
      "id": "comparison",
      "decode_tokens_per_second": 120,
      "time_to_first_token_ms": 490,
      "notes": "Illustrative values for a simulator example"
    }
  ],
  "validation": {
    "check_output_length": true,
    "check_model_settings": true,
    "repeat_trials": 5,
    "report": ["median", "minimum", "maximum"]
  }
}
`
    }
  };
});
