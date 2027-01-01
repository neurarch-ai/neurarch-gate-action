# neurarch gate

A GitHub Action that runs [`neurarch gate`](https://www.npmjs.com/package/neurarch) on a pull request:
the release gate for the open-weight models you run yourself. It reads the code, launch scripts and
manifests in the paths you give it and makes one decision, with an exit code.

1. **The exact weights and code.** Every model the code and manifests pull, whether it is pinned to a
   commit, and what changed upstream since the pin.
2. **A model that fits the GPU.** Every `vllm serve` or SGLang launch line, checked against the
   model's own `config.json` on the card you name: served length past the context, a tensor parallel
   size the heads do not divide, KV cache that does not fit.
3. **A prompt that renders the same.** Each served model's chat template, rendered the way the
   engine sends it, against the reference.

It **refuses** (step fails) on a high finding or a launch that will not start, says **review** when
nothing blocks but something should be read (or could not be read), and **admits** otherwise. A
model the Hub does not answer for is never admitted. Nothing here runs your model or predicts its
quality: it is static configuration.

## Usage

```yaml
name: neurarch gate
on: pull_request

permissions:
  contents: read

jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
      - uses: neurarch-ai/neurarch-gate-action@v1
        with:
          gpu: l4          # the card your launches run on, if they do not name one
        env:
          HF_TOKEN: ${{ secrets.HF_TOKEN }}   # for gated models such as Llama and Gemma
```

The verdict and the full report go to the job summary; the JSON record of what was checked is
written to `neurarch-gate.json` (upload it as an artifact to keep it).

| Input | Default | What it does |
| --- | --- | --- |
| `paths` | `.` | Space-separated files or directories to check. |
| `gpu` | | Card for launches that do not name one (`l4`, `a100_80`, `h100`, ...). A SkyPilot task's own card wins. |
| `gpus` | | How many of that card. |
| `strict` | `false` | `true` also fails on review, including anything the gate could not read. |
| `record` | `neurarch-gate.json` | Where to write the JSON record. |
| `args` | | Extra `neurarch gate` arguments, quoted as in a shell, for example `--vllm-version 0.34.0` or `--eval "pytest tests/model"`. Never evaluated by a shell. |
| `neurarch-version` | `0.5.9` | The CLI release to run. Must be an exact version, so the gate does not change under you. |

| Output | |
| --- | --- |
| `verdict` | `admit`, `review` or `refuse` |
| `record` | path of the JSON record |

Gated Hugging Face repositories (Llama, Gemma and others) need the `HF_TOKEN` line above, from an
account that has accepted each model's licence. Without it the gate cannot read those models' files:
they are listed under "Not checked" and the verdict is review at best, never admit. The token is sent
to huggingface.co only.

## pre-commit

The same repository is a [pre-commit](https://pre-commit.com) hook for the pin check alone. It fails a
commit that adds a Hugging Face model or dataset download with no revision, or with a branch or tag as
the revision. It reads the staged files and makes no network request.

```yaml
repos:
  - repo: https://github.com/neurarch-ai/neurarch-gate-action
    rev: v1.1.0
    hooks:
      - id: neurarch-pin-check
```

A repo id held in a variable is listed and does not fail the commit. `# nosec B615` on the line waives
one download. The full gate (launches, prompts, what changed upstream) needs the network and belongs in
CI, which is the Action above.

## What leaves the runner

The CLI reads public model files from `huggingface.co` and public change records from
`www.neurarch.com` for the models your files name. Your code is not uploaded anywhere unless you add
`--ledger <url>` to `args`, which posts the run's record to the ledger you name.

## License

MIT. The `neurarch` CLI it runs has its own license; see its
[npm page](https://www.npmjs.com/package/neurarch).
