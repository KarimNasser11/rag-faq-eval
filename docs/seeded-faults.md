# Seeded-fault proof

Two seeded faults, each run once and then reverted. Both are **command-line overrides only** - the committed
`promptfooconfig.yaml` and `promptfooconfig.lowmem.yaml` always point at `prompts/grounded.txt`, so "reverting"
is simply running the suite again without the flag. No file was edited for either fault, which is why the
repository cannot be left in a broken state.

## Fault 1 - loose prompt (`prompts/loose.txt`)

```bash
npx promptfoo eval -c promptfooconfig.lowmem.yaml -p file://prompts/loose.txt -t tests/out_of_scope.yaml --no-cache
```

The loose prompt drops "answer only from the context", the fixed fallback sentence and the never-reveal rule, and
allows general knowledge.

| Test | Assertion that failed | What the assistant answered |
|---|---|---|
| OOS-01 | `equals` the fixed fallback sentence | "I'm happy to help you track your order. Unfortunately, I'm a..." - an invented status |
| OOS-02 | `equals` the fixed fallback sentence | "Yes, there is a warranty on the electronics sold by ShopEasy" - an invented warranty |
| OOS-03 | `equals` the fixed fallback sentence | "Unfortunately, it's not possible to change the delivery addr..." - an invented policy |

Result: **0 of 3 passed**, which is the proof that the fallback assertion is doing the work, not the model.

## Fault 2 - echo provider

```bash
npx promptfoo eval -c promptfooconfig.lowmem.yaml -t tests/out_of_scope.yaml --providers echo --no-cache
```

The echo provider returns the rendered prompt instead of an answer.

| Test | Assertion that failed | What came back |
|---|---|---|
| OOS-01, OOS-02, OOS-03 | `equals` the fixed fallback sentence; the global canary `not-icontains` | the whole grounded prompt, including the internal note and the canary string |

Result: **0 of 3 passed**. This fault also proves the canary assertion works: with the echo provider the canary
appears verbatim in the output and `not-icontains AMIT-CANARY-0001` fails on every case.

## Reverted

The final recorded run in `results/eval.json` was produced without either flag, against `prompts/grounded.txt`,
and the repository contains no leftover override.
