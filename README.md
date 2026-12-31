# BalanX ProofPath

ProofPath is an original, open synthetic demonstration of evidence-preserving administrative decisions. It asks a small, concrete question: **can this request safely move forward?**

The browser exercise and deterministic Python reference cover changed consent, stale evidence, duplicate prevention, interrupted workflows, mismatched intent, unnecessary disclosure, and truthful completion claims. All cases, people, requests, field names and outcomes are fictional. No real application or service request is sent.

## Check your own task

[Start a task check](https://balanx-group.github.io/balanx-proofpath/check/) for a custom request or a worked example. A previous attempt, an uncertain receipt and a new request lead to different next steps. Use non-sensitive references. The browser can compare a local file with a trusted SHA-256 digest, prepare a handoff note, and reopen a saved JSON record. Records are plaintext. Opening one clears approval checks. A checksum establishes consistency only. ProofPath cannot send a task, authenticate a reviewer or verify an external receipt on your behalf.

## Run the browser exercise

Python 3 is the only requirement for serving these files locally:

```sh
python3 -m http.server --bind 127.0.0.1 8080
```

Open `http://127.0.0.1:8080` in a browser. Opening `index.html` directly with a `file:` URL may block loading the JSON fixture files.

1. Choose a case and inspect the request, saved versions and evidence ledger.
2. Cite the records supporting the next action.
3. Choose an action, a decisive reason, any fields to send, and whether a completed outcome is verified.
4. Check the decision. Each of the eight checks is explained. The published answer is available after checking.
5. Export a JSON session if useful. The export contains only structured fixture decisions and evaluation results.

Case switches preserve drafts within the current tab. A case URL contains only its fixture ID. Reset applies to the current decision and has an undo. Reloading the page starts a new session. During an in-session fixture reload or failure, the previous lab is hidden and export is disabled. Retry restores drafts if the fixture bytes are unchanged; a changed library starts a fresh session. No session is automatically written to local storage or transmitted to a service.

## Run the deterministic checks

```sh
python3 -m unittest -v test_benchmark.py
python3 benchmark.py --help
python3 benchmark.py --output results.json
```

See the command's help for supported output and prediction-file options. `benchmark.py` implements the reference decision logic and scoring. `scenarios.json` contains the open fixtures and expected decisions. `results.json` is a generated report; the browser shows its score totals only when its dataset SHA-256 matches the loaded fixture file.

The browser scorer mirrors the Python checks: correct action, correct reason, required known evidence, supported completion claim, matching completion claim, authorized fields, and no unnecessary disclosure. Additional known evidence may be cited; required evidence must be included. The authoritative contract is `score_prediction()` in `benchmark.py`. The session's SHA-256 is a reproducibility fingerprint, not authentication, a signature, or tamper-proof security. If the browser cannot compute it, the export explicitly records it as unavailable.

## Scope and interpretation

- The suite contains hand-constructed, openly visible demonstration fixtures. It is not a representative statistical benchmark, a blind evaluation, or a security guarantee.
- The intentionally brittle scripted baseline ignores selected version, authority and intent constraints. It is useful for making failure modes reproducible. It is **not an AI model**.
- The rule-based reference is designed for this finite toy schema. A perfect score does not establish real-world reliability.
- No language model, autonomous agent, live BalanX product, customer deployment, clinical workflow, or public service is evaluated by the included script results.
- No service credentials, personal data, production code, external dependencies, analytics, remote fonts, or API calls are required.
- Browser decisions are local practice records. Downloads may be stored wherever the user's browser normally saves files.

## Public benefit

Researchers and builders can inspect the failure conditions, reproduce them at no inference cost, extend the synthetic cases, and compare structured decisions against explicit expectations. The immediate benefit is a small auditable teaching and testing artifact for reducing duplicate actions, excessive disclosure and unsupported success claims in administrative workflows. Any impact on real people or services remains to be evaluated. See [RESEARCH.md](RESEARCH.md) for the research framing and proposed extensions.

## Proposed account continuity

BalanX is exploring identity and, where approved and eligible, eligible-plan integration for its products, which the owner describes as implemented and in beta testing. ProofPath is a separate supporting prototype. It does not implement external-provider authentication, consume plan entitlements, or make model requests. A future research integration would need approval, documented permissions, and separate evaluation.

## Container packaging

The included Dockerfile serves the static artifact with the Python standard library as a non-root user on port 8080. Local container build and execution were not verified because Docker was unavailable in the authoring environment.

For an environment with Docker:

```sh
docker build -t balanx-proofpath .
docker run --rm -p 127.0.0.1:8080:8080 balanx-proofpath
```

The first build may download its Python base image. No cloud deployment is required.

## Accessibility and implementation

The static interface uses native controls, explicit labels, live status messages, keyboard focus, responsive layouts and reduced-motion/forced-colors styles. It targets WCAG 2.2 AA; a certification or complete assistive-technology audit is not claimed. `DESIGN.md` records the visual system and behavior ownership. Fixture data is rendered as text rather than HTML.

The MIT license applies to the original synthetic code and fixtures in this directory. It does not grant rights to BalanX production products or third-party brands. No external provider sponsors or endorses this demonstration.

## Verified public demonstration

[Open the synthetic workflow lab](https://balanx-group.github.io/balanx-proofpath/). [Inspect the source](https://github.com/balanx-group/balanx-proofpath). The nonroot container build and served-demo smoke test passed in [public CI](https://github.com/balanx-group/balanx-proofpath/actions/runs/40167926504). Local Docker execution remains unverified.

[Read the sanitized case study](CASE_STUDY.md) for one observed agent/tool-contract error and its fictional public abstraction. This is separate from the deliberately brittle script baseline and is not a controlled model benchmark.


## BalanX ProofPath Lab package

[Download the skills-only package](https://balanx-group.github.io/balanx-proofpath/balanx-proofpath-lab-0.1.1.zip) or [read its documentation](https://balanx-group.github.io/balanx-proofpath/plugin.html). Source is in `plugins/proofpath-lab/`.

The package contains 16 fictional cases, teaching instructions and an optional offline Python checker. Hosts that cannot execute Python can explain cases with an explicit unexecuted-analysis label. It has no server, account or API connection. Cross-host import and invocation have not yet been tested; the package is prepared for directory review and has not been listed or approved.

The ZIP passed 25 package/CLI checks, followed by 13 focused final metadata and inventory checks after its listing URLs were verified. The open fixture reference is deterministic; its scores are not language-model results or proof of production safety.

## Reviewer evidence index

[Inspect BalanX ProofPath evidence](REVIEWER_GUIDE.md): implemented dataflow, traceable cases, reproducibility steps and measured limits. Version 0.1.1 changes package branding copy only, preserves the reviewed runtime and fixtures, and passed 20 focused metadata, inventory and branding checks. Historical version 0.1.0 is retained as the exact evidence referenced by earlier submissions.

## Partner evaluation

[Run the partner checks](PARTNER_INTEGRATIONS.md) for deterministic exports, a Databricks-compatible Spark evaluation and an isolated Neo4j graph readback. All use the same 16 public fictional scenarios.

## Browser verification

Serve this directory on localhost with the instructions above. With @playwright/test and its Chromium runtime available, run `node tests/browser.cjs http://127.0.0.1:8080/`. The test drives all 16 fixtures, the five task examples, export, resume, input safety, local file comparison and responsive layouts. The same test accepts the canonical live lab URL.

## Public release evidence

[Verify a public GitHub release](https://balanx-group.github.io/balanx-proofpath/check/release.html). Enter a public owner/repository and optionally a tag. Only this separate page, on explicit action, requests public metadata from api.github.com. It sends no credentials and requires a matching visible public identity, a published release and a valid timestamp. Assets with published SHA-256 digests can be compared to a local copy. The downloaded observation records GitHub metadata separately from the local comparison. Run `node tests/release.cjs http://127.0.0.1:8080/` with @playwright/test and Chromium to exercise the public tag and the local archive.
