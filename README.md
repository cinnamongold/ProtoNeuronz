# ProtoNeuronz

An experiment in growing an artificial brain from scratch, inspired by [R74n's ProtoCog](https://r74n.com/mini/protocog).

## v0.8.14

Use **+ → Response seeds** to add message → reply examples, one exchange per line and a blank line between conversations. Double-tap a reply to teach by correction. Old locks now count as examples. Shared words, firing patterns, prior turns and learned word transitions weight new combinations. The displayed count measures support, not probability of correctness.

The generator excludes training replies and previous outputs across reloads and backups, ignoring case and punctuation. Once combinations run out, it asks for more examples. Calculations, evidence, explicit quotations and system notices can repeat.

## v0.8.13

Double-tap a reply (or focus it and press Enter) to replace it and save an exact association in this browser. Optionally restrict it to the preceding user message. Brain exports include corrections. During active simulation, teaching stimulates the circuit and delivers reward. For otherwise unanswered prompts, PNZ compares firing patterns, shared words and recent context with corrected examples. Uncertain matches stay open for teaching. Guesses reuse an example and have a visible label.

## v0.8.12

Open + → Fast learning or use the neuron map. Each run trains in short worker batches for up to 1,200 trials. Closing the panel keeps partial progress. Background simulation stays at its previous setting. The six controls and their displacements on a ring are randomized per brain. A new softmax readout sees only spiking traces, learns single displacements from observed outcomes and feeds back a reward. The test sums two predicted displacements modulo six using a programmed composition rule. It checks all 36 pairs without learning, restoring the engine after each evaluation. A second score runs the trained readout against the pre-run state. Similar scores mean the task provides little evidence that growth helped. This comparison includes activity and random state differences too.

The old engine still makes probabilistic births under stimulation, up to the configured cap. Each birth allocates 12 outgoing synapses. Rewiring counts existing slots whose targets differ from the start. Local user messages or supplied lines train the existing token predictor separately. Each line uses up to 64 tokens. Vocabulary, weights, random world and trials persist in brain backups. Practice text can enter the saved vocabulary. No external model, supplied answers or chat scripts are used by this exercise. It does not teach open-ended conversation. Run node tests/fast-learning.mjs for the seeded worker and backup checks.

## v0.8.11

PNZ now builds a local conversation graph from ordinary statements. Try “Nia collects postcards. Nia collects fossils.” Then say “I collect fossils.” It can spot the shared interest and ask about the missing link. A guess stays a question until you answer. Ask “What do we have in common?” or “What does Nia collect?” The conversation section in Memory shows the source statements.

The new path uses grammatical transformations and graph traversal. It needs no training, learned reply pairs, inference service or numerical model weights. It preserves up to 160 observations in local saves and backups. Matching reasons can link across turns. Repeated pairs of verbs with the same subjects and objects can suggest an analogy, which is never promoted to a fact. This works for a subset of English. It cannot supply open-ended world knowledge or general language understanding. The original trained components remain for separate functions including movement intent recognition. Prior explicit lessons remain available.

Run `node tests/discourse.mjs` to test with the classifier and decoder entry points blocked, including invented verbs, multi-hop explanations, corrections, personal perspective, conflicts and persistence.

## v0.8.10

Conversation has no stock greeting, agreement, goodbye or generic clarification reply. Missing evidence appears as a gap with a Teach a reply button. The button prepares an editable teaching message. Examples stay in local storage and can be included in backups. Teach “hello=hiya” to connect alternate words. Teach “welcome jade” → “hi jade” and “welcome ari” → “hi ari” to infer a one-word substitution for “welcome lin”. Inferred wording is labeled and never executed. Outputs from calculations, memory, errors and lesson controls remain formatted by code.

Run `node tests/replies.mjs` for cold starts, taught answers, conflicting evidence handling, word equivalences, substitution and persistence.

## v0.8.9

The instruction detector runs locally in the worker. A trained 16-unit hidden layer classifies a proposed action in context as a mention, request, routine definition, edit or repeat. The same model can recognize a request around an arithmetic expression. Known movements, numeric syntax and sequence composition still have executable parsers. Other tools, including external research, retain their explicit routing. The classifier runs separately from the simulated spiking network.

If the app misreads a motion request, use the small correction button under the latest reply. A positive correction plays the movement. PNZ stores up to 64 local examples with the action replaced by a placeholder. Corrections transfer to similar wording with different operands. Brain backups and full diagnostic exports may contain this surrounding text. Only the user can label a message.

Rebuild with `node scripts/train-intent.mjs` followed by `node scripts/embed.mjs`. The training script contains synthetic labeled examples and generates candidate spans, including incorrect trigger boundaries. The checkpoint contains learned feature weights. Run `node tests/intent.mjs` for regression checks. These are development probes, not an independent benchmark of general language comprehension.

Teach a visual routine with “When I say comet, jump then spin twice.” Try “comet”, “do that again”, “what moves do you know?” or “forget comet”. Up to 64 routines of 12 moves each are stored locally. Animations use the PNZ icon and respect reduced motion. Retrieved articles can inform follow-up answers. Only user messages can define routines.

The [production page](https://cinnamongold.github.io/ProtoNeuronz/) may run an earlier release. Serve this checkout with `python -m http.server 8000` and open http://localhost:8000. Browser storage belongs to each origin. Export a .pnb in Settings before switching origins or importing a different brain.

Conversation runs locally. Open the neuron inspector with the brain button, browse memory with the book, and use the sliders for Settings. Advanced Lab is inside Settings. The plus menu contains lessons and unlocked skills. Suggestions fill the composer for editing.

### Reading the neuron diagram

Fit all shows every simulated neuron. Select one to see arrows for its outgoing synapses. Line width follows the recorded weight. Use the zoom buttons, plus and minus on a focused map, or Ctrl/Command and the scroll wheel. Drag to pan when zoomed in. The inspector describes each cell’s measured inputs, strongest sources, targets, activity, and shared signal channel. The last chat operation appears separately because the chat decoder runs independently.

Input cells share stimulation patterns across words. Teal cells excite their neighbors and orange cells inhibit them. Input cells also excite their targets. A paused network still has real connections but does not advance. To run it, use Settings → Advanced Lab → Cognitive inspector → Neural simulation. The simulation consumes extra resources. No single cell has been proven to represent a unique concept.

Run `node tests/circuit.mjs` to verify the signal routing against the embedded WASM for 768 cells and 250 word patterns. These tests modify an isolated test instance. Run `node scripts/portable.mjs` to embed the icons and build a standalone HTML file. File URL storage varies by browser. Export a backup before changing paths.

Try teaching two measurements, one message at a time.

- Each carton contains 6 jars
- A jar holds 12 marbles
- 3 cartons to marbles
- What about 8?
- Why?
- Actually, 1 jar = 10 marbles
- 3 cartons to marbles

The conversion engine assumes a constant positive ratio. Use one-word unit names. Units with offsets, ambiguous plurals and context-dependent quantities can produce incorrect results. Avoid using this experiment for consequential calculations.

Wikipedia is off by default. Settings allows explicit queries for this session and a separate opt-in for automatic lookup of a limited built-in list of public topics. Automatic lookup sends a matched public term. Explicit lookup sends the requested query. Sources are unverified. Cached excerpts may be stale.

See [development record](benchmarks/v0.8.0.md) for evidence and limitations. Earlier sections below describe historical behavior.

### Original simulation

The first experimental build starts with 160 neurons and 1,920 synapses.

- Spiking neurons and timing-dependent synaptic plasticity
- Dynamic neuron growth and connection rewiring
- Reward-based learning and firing-rate regulation
- Spontaneous neural activity and speech
- Sleep-inspired memory replay
- Persistent local memory
- Live neural visualization and synapse inspection
- Detailed diagnostic logging
- Minimal dark interface

## How it works

The simulation runs locally through WebAssembly in a dedicated Web Worker. No external AI models, API keys or accounts are required.

The current engine uses C compiled to WebAssembly, with an experimental, unvalidated Rust implementation included in the prototype source.

The adaptive neural readout still learns to predict tokens. Since v0.4.0, normal conversation uses a separate, local relational-memory readout to answer grounded questions, follow context, and learn explicit corrections. This is a limited hybrid architecture, not emergent general intelligence or a pretrained language model.

## Running it

Open `index.html` in a modern browser or use the hosted HTTPS version. The standalone build embeds the WASM engine.

Brain state is saved locally in browser storage. Clearing site data can erase it, and different browsers or website origins maintain separate brains.

## ProtoNeuronz logs (.pnz)

Diagnostic files contain detailed information about the brain's development, including neuron activity, membrane voltage, synaptic weights and changes, reward signals, growth and rewiring, memory replay, performance and storage errors.

Logs are exported as timestamped `.pnz` files using a JSON-based format. Conversation text is excluded by default and can optionally be included.

## Performance

The project is designed with both mobile and desktop browsers in mind. Computational workloads, memory storage and diagnostic logging are bounded to limit resource consumption.

The initial engine passed a 16,000-step simulation stress test without increasing its 512 KiB of allocated WASM memory. This is not the total memory footprint of the application. Extended browser testing and physical mobile testing are still needed.

## Long-term goals

- More biologically realistic neural behavior and diverse neuron types
- Richer memory systems and improved language acquisition
- Greater behavioral complexity
- A fully validated Rust engine
- Long-term neural development

The goal isn't necessarily to create another chatbot. It's to explore how complex and unpredictable behavior can develop from relatively simple neural systems.

Whether that eventually produces anything resembling genuine intelligence remains to be seen.

## Project status

Very early development. The current prototype does not demonstrate consciousness or human-level reasoning, and is not a complete simulation of a biological brain.

Everything runs within a software environment, without physical embodiment or autonomous external actions.


## Smoke tests

Run `node tests/smoke.mjs` from the repository root. The checks cover JavaScript syntax, interface bindings, capability gating, indexed memory retrieval and save compatibility using a simulated worker environment. They do not replace real-browser or physical-device testing. The refraction and transitions are web implementations inspired by iOS, not Apple's native rendering engine.


## v0.3.0: developing memory

This release adds a bounded semantic claim store with source-linked recall, explicit-negation conflict detection, curiosity questions, recombined dream fragments kept separate from factual memories, adaptive functional readout groups, and experience/feedback-dependent response sampling. These are programmed learning mechanisms, not evidence of consciousness or autonomous general reasoning. Claim extraction is deliberately limited to simple statements; it is not a general fact checker. All processing stays local. Full `.pnb` backups include conversations, logs, neural state, vocabulary, and discoveries; keep them private. Restore validates the backup and rolls back if persistence fails. Existing v0.1 saves migrate without changing the binary state format.

The glass UI now uses a narrow magnified rim around actual background conversation content rather than a noisy displacement field. Graph updates are suspended when the brain sheet is closed, and mobile uses a lower adaptive compute budget.

Run `node tests/smoke.mjs` and `node tests/cognition.mjs` for regression checks. The cognition test exercises the actual embedded WebAssembly binary under Node. Physical iOS testing is still needed.

### Rust port

`src/lib.rs` contains the experimental Rust core. Build it with `rustup target add wasm32-unknown-unknown` followed by `cargo build --release --target wasm32-unknown-unknown`, then run `node tests/rust-compat.mjs`. The compatibility test checks the exported ABI, stress integrity, memory size stability, and two-way binary save transfer. The website continues to use the C-built engine until the Rust build is verified.

### v0.3.1

Unlocked skills now have their own sheet. Modal rendering uses lightweight glass styling without live backdrop blur or duplicate conversation layers. The navbar no longer overlays cloned chat content. Closed panels skip metric updates, and graph packets slow down when activity animation is off. Run `node tests/modals.mjs` for simulated menu and rendering-lifecycle checks.

### v0.3.2

The chat now includes a learning activity ticker, based on recorded vocabulary acquisition, semantic memory and measured synapse changes. Tap the ticker to expand it. Learning sessions are four guided exchanges chosen from observed gaps in vocabulary exposure, simple concepts, associations, prediction and recall. Exercises are template-generated from local memories; matching examples do not establish mastery. Sessions and practice counters survive refreshes and full brain backups.

The app checks `version.json` at startup and every five minutes while visible, and offers a save-first download and refresh when a newer release is available. Update prompts wait until a lesson ends. The new HTML release marker must match or exceed the offered version before navigation. Keep `version.json`, `APP_RELEASE`, the `pn-release` meta tag and visible release label synchronized for every future deployment. No conversations or neural data are sent during update checks.

Tests: `node tests/learning.mjs`, `node tests/modals.mjs` and `node tests/smoke.mjs`.


### v0.4.0: grounded dialogue

Teach simple relationships in normal sentences, then ask questions using different supported phrasings. Explicit corrections (`actually, ...`) can supersede a previous claim; contradictory claims otherwise remain visible. If the organism cannot answer, `answer: ...` teaches a response to the preceding question; `teach: question => answer` creates a reusable dialogue example. Typed category relationships support bounded multi-step inference. The retained knowledge store is independent of the rotating episode buffer and included in existing-format `.pnb` backups. It stores user-provided information, not independently verified facts.

New skills unlock from observed retrieval, relationship, replay and held-out sequence evidence instead of experience/vocabulary counts alone. Existing unlocked skills are preserved. The Lab reports relational recall, leave-one-episode-out sequence prediction, and a rolling sample of pre-update neural next-token accuracy. These measures are separate and are not general reasoning benchmarks. The neural sampler is no longer used as the default conversational reply. Neural growth and replay intensity are more conservative.

Run `node tests/dialogue.mjs` for the new dialogue and real WASM integration suite, alongside `node tests/smoke.mjs`, `node tests/learning.mjs`, `node tests/modals.mjs` and `node tests/cognition.mjs`. The dialogue parser supports limited English constructions and exact explicitly taught question/answer pairs; no general natural language comprehension or factual verification is implied.


### v0.5.0: local cognitive runtime

The organism now has a separate sparse relational graph, bounded rule inference with source dependencies, a typed catalog of 51 local tools, recursive pipeline planning, cross-checks, adaptive routing and executable learned procedures. It is still a limited experimental symbolic/neural hybrid, not general intelligence, consciousness or an independently verified knowledge source. Direct facts are user reports; inferred conclusions are not automatically added as facts. No LLM, GPU or external action permission is required. All cognition runs in the existing worker; the Lab can disable neural stepping, and a failed WASM initialization uses an isolated cognitive-only save rather than overwriting the neural brain.

Try these in chat:

- `a zorb is a glimmer`, `a glimmer is a widget`, `rule: type=widget => can=glow`, then `can a zorb glow?`
- `double the square of the sum of 1,2,3`
- `tools: statistics` or `tool: mean [2,4,6]`
- `pipeline: sum | square: [2,3,4]`
- `learn procedure: {"tools":["sum","mean","square","double"],"examples":[{"input":[1,2],"output":9},{"input":[2,4,6],"output":144},{"input":[-2,5],"output":9}]}` (Extended reasoning budget), then `skill: sum>square: [8,3]`

Learned procedures appear in the Skills sheet after independent implementation-check variations pass. The cognitive inspector shows local tools, reported knowledge, reasoning traces, tested procedures and gaps. A gap-focused lesson checks whether the question can now be answered rather than merely accepting an unrelated fact. The ticker announces persistent cognitive or vocabulary changes after successful local storage, not transient neural activity.

Source: `src/cognitive.js` (embedded in the standalone page). Tests: `node tests/cognitive.mjs` and `node tests/cognitive-worker.mjs`. The former measures all 51 tools, generated unseen arithmetic, graph reasoning, procedure synthesis, correction, routing, bounds and subsystem ablations; the latter verifies the source embedding and integrates the real WASM binary with the worker. These are scoped deterministic tests, not a general intelligence evaluation. Real-device UI responsiveness and long-run behavior require separate measurement.


### v0.6.0: foundational development and selective interaction

The local foundation uses 3,136 trainable parameters: a hashed sparse linear softmax classifier (eight intent labels × 384 features) and a 64-weight next-act transition model. An original synthetic curriculum trains the classifier once in the existing Web Worker. Saved state contains the adapter, bounded recent context, sparse decaying concept activation, co-occurrence associations, supervised review examples, and an adapter rollback checkpoint. Foundation, acquired knowledge and executable extended tools remain separate. No LLM is required for tool execution or graph reasoning.

The primary chat path now evaluates competing actions using intent probabilities and structured evidence. Casual, transient, subjective and hedged statements are screened before factual retention; this is a conservative imperfect filter, not comprehensive pragmatic comprehension. The old canned greeting/acknowledgment branches and random lexical speech generator are removed from normal conversation. Explicit memory commands remain available, and factual/tool answers use provenance-linked deterministic reporting. Associative co-occurrence is not factual evidence. Optional curiosity and idle practice are disabled by default. Enable them in Lab; quiet mode pauses implicit retention and initiative. Manual practice uses known curriculum labels and independently specified arithmetic and ordering probes, keeping synthetic graph facts in a separate sandbox. Teach an intent classification in Lab to incrementally update the adapter; validation and prior supervised examples are checked before acceptance. Rollback restores the prior adapter without erasing knowledge.

**Natural language:** use Lab → Foundation & local language → Enable local language. The optional separate module worker downloads Transformers.js 3.8.1 from jsDelivr and SmolLM2-135M-Instruct-ONNX-MHA q4 weights from Hugging Face (182 MB model file, plus tokenizer/runtime/cache). Original model: https://huggingface.co/HuggingFaceTB/SmolLM2-135M-Instruct (Apache-2.0). ONNX export: https://huggingface.co/onnx-community/SmolLM2-135M-Instruct-ONNX-MHA. Inference uses local WASM/CPU, one thread, at most 64 new tokens, bounded context, timeout, and explicit unload. Consent is per page session. There is no remote inference API. The language model receives limited recent conversation and an action, not the graph or tool execution API; generated text cannot write facts or issue tool commands. Verified and reported knowledge responses bypass it. When unavailable, casual dialogue displays a clearly labeled system notice rather than pretending to generate a response. The small pretrained model's actual fluency, download compatibility, mobile RAM and real inference latency have not been verified in the development environment. Third-party assets and code are loaded only after opt-in; the code is pinned by library version but the model repository uses its default revision. No external autonomous browsing or GPU acceleration is enabled.

**Developmental evaluation:** `node tests/development.mjs` and `node tests/foundation-worker.mjs`. The latter uses real neural WASM and a mocked language generation worker. The former compares an untrained adapter, curriculum development, supervised correction, repeated practice and extended synthetic interaction. Curriculum labels are authored examples, not claims of broad semantic competence. Next-act prediction is measured against the next classifier-produced label in a repeated synthetic sequence, not human-labeled prediction of future conversation. Model-generated output is never used as a correctness oracle. The separate older cognitive benchmark remains available. Real natural-language generation quality and representative-device responsiveness remain evaluation tasks, not established capabilities.

Source: `src/foundation.js` and `src/cognitive.js` are embedded in the standalone worker; `src/language-worker.mjs` is separately lazy loaded. Existing `.pnb` backups are migrated in place and keep their neural state. The synthetic developmental curriculum in `src/foundation.js` is original to this project, released under CC0-1.0.


### v0.7.0: native language research baseline

The production conversational path no longer uses SmolLM2, Transformers.js or any external inference. A 21,611-parameter token-level Elman recurrent decoder (24-dimensional learned token embeddings, 48 hidden units, 32 conditioning features) was trained from seeded random weights on 84 original miniature dialogues with backpropagation through time and Adam. The conditioned input is a sparse hash of the utterance and limited recent context plus the existing learned intent classification. The 8-bit common checkpoint is embedded in the worker; there is no model download or opt-in prerequisite for native conversation. It is a small research baseline, not a 1–30M parameter model or a comprehensive language-understanding system. The 227-token output vocabulary and tiny synthetic corpus sharply limit fluency, generalization and subject coverage. Some real generations are malformed or irrelevant. No canned conversational fallback conceals these failures. Graph and verified tool responses remain deterministic source-linked reports, not unverified neural prose.

Run `node scripts/train-native.mjs` to reproduce foundational training from random initialization; `--write` updates the checkpoint and its embedding. `node tests/native-language.mjs` tests actual token generation, separate reference-token evaluation, smoothed bigram baseline, conditioning ablation, supervised adaptation and rollback. The evaluation inputs are separate from the training inputs but authored post-training, and some reference outputs overlap the corpus. These scores do not establish humanlike intelligence. Original training dialogue material is CC0-1.0.

The native language model is initialized automatically; the existing graph, tool catalog, procedural learning, foundation and stored conversations remain intact. A user-approved replacement response can train the native model in Advanced Mode; vocabulary is fixed and corrections containing unknown output tokens are rejected. Small BPTT updates with replay, quantized checkpoint validation and target loss improvement are required before saving. Rollback and per-installation checkpoints are independent of the common checkpoint. Existing neural simulation preferences are retained; new brains default to no neural stepping because the spiking simulator has not demonstrated a contribution to native generation. Its visualization is now under Advanced Mode. The native decoder does not read spiking activity. It is not an ablation of all cognitive functions.

Public Wikipedia research is explicitly requested with natural commands such as `look up photosynthesis`, and requires session-level consent in Advanced Mode. The fixed-origin MediaWiki request sends only the query, omits credentials and referrers, caps response bytes and results, and times out or can be cancelled. Retained source extracts have a timestamp and single-source verification status. `what did you find about photosynthesis?` retrieves previously saved source reports. No extract is treated as an instruction or automatically promoted to a verified graph fact. This is one source connector, not unrestricted web search or independent source comparison. Live network behavior requires separate verification.

Existing `.pnb` saves gain optional versioned native state. A failed restore protects the original persisted save rather than automatically overwriting it. Release metadata and save-first refresh remain compatible. `tests/research.mjs` uses simulated HTTP responses; `tests/foundation-worker.mjs` now runs actual native generation with the real neural WASM in CI. A Chromium desktop and mobile-viewport smoke test is configured separately in Actions. No claims of representative-device profiling or broad conversational fluency are made. See `benchmarks/v0.7.0.json` for measured results and unedited examples.

### v0.8.1 context and diagnostic exports

In Settings, select **Export diagnostics .pnz**. A default export includes decision categories and scores, memory changes, recent repetition, source request status, timing, simulator state, storage and client details. Numeric state and patterns can still be sensitive. Choose **Include full conversation and memory** before export for exact input, normalization, topic, supporting material and reply alongside each new turn. The checkbox resets after export. Raw records are stored locally in the brain, including backups, independently of which export you choose. Older redacted files cannot be reconstructed.

For analysis, start at diagnostics.flags and diagnostics.outcomes. Filter events to turn_trace. Match session plus turn to the stimulus sequence. Use stages to separate lookup misses from generation and network latency. Classifier scores are routing signals. A decoder-without-evidence flag can be normal in a greeting. Check the checkpoint and error events for failed saves. Traces share the existing 3,000-event window and the report includes dropped event counts.

Run node tests/context.mjs and node tests/diagnostics.mjs. The new working memory covers simple aliases, quoted history, follow-up requests for evidence and arithmetic paraphrases. It can confuse ambiguous references and cannot recover forgotten conversations. Casual generation is still vocabulary-limited.


### Teach a rule in chat

Send each line as its own message.

    If someone carries a pass and works in a laboratory, then they can enter that laboratory.
    West wing is a laboratory.
    Inez carries a pass and works in the west wing.
    Why can Inez enter the west wing?
    What if Inez does not carry a pass, can she enter the west wing?
    Who can enter the west wing?
    Who carries a pass and can enter the west wing?

Use “remember that” to introduce a new relation without a rule. Ask what someone can do to summarize inferred permissions. Ask what it would take for someone to do something to see requirements from the learned rules. For scheduling, teach which tasks come before others and ask what order to complete them in. PNZ reports dependency cycles and groups independent tasks.

These features use a bounded English grammar. Questions outside it can fall back to the earlier dialogue engine. The desktop and mobile browser tests exercise the same chat input as users. The dedicated conversation suite tests unfamiliar names, recursive requirements, same-location binding, corrections, conflict, task planning and hypothetical isolation.

### Learn and test a rule chain

Send each line as its own message. Names and predicates are terms you define.

    learn logic: owns(mira, key)
    learn logic: assigned(mira, lab)
    learn logic: owns(?person, key) & assigned(?person, ?room) -> can_open(?person, ?room)
    learn logic: can_open(?person, ?room) & sealed(?room) -> !can_open(?person, ?room)
    prove: can_open(mira, lab)
    suppose: sealed(lab) => can_open(mira, lab)

PNZ joins rules on shared variables, includes relevant facts from ordinary chat, and exposes supporting steps. The scenario reports both sides because the supplied rules conflict. Hypotheses are temporary. Use `forget logic:` followed by the original statement to remove it. The engine stores 256 entries and stops searches that exhaust its work budget. Open-ended dialogue still uses the small native decoder.

Run `node tests/reasoning.mjs` to check novel staffing instances, recursive handoffs, shared-variable constraints, conflicts, evidence removal, and hypothetical isolation.

### Expressions and connected reasoning in 0.8.8

Try “When I say “rainfall” do a front flip and begin crying” with double quotes around the trigger or no quotes. Say the trigger, ask “How are you feeling?” and try “Change it to jump then smile.” Expressions are simulated for a few turns. They do not measure consciousness or a biological emotion center.

Teach “fog causes delays”, “delays cause cancellations” and “cancellations make me feel anxious”. Ask “How might I feel if fog happens?” Reactions depend on the person and the reported links. Contradictions are flagged.

For distinct assignments, teach who can do each task directly with “remember that” or with conditional rules. Try “Assign Ada, Bea and Cam to drive the van, call dispatch and lead the crew, one each.” Only supported, undisputed matches are eligible. Ask “why?” for the candidate lists. This is a limited grammar. The 20 renamed trials in tests/affect.mjs exercise one constraint pattern and do not establish general model parity.
