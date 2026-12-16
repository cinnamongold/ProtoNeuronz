# ProtoNeuronz

An experiment in growing an artificial brain from scratch, inspired by [R74n's ProtoCog](https://r74n.com/mini/protocog).

ProtoNeuronz starts without a vocabulary, pretrained knowledge or a predefined personality. It learns through interaction with a simulated network of neurons that fire, adapt and reorganize over time. The interesting part is seeing what happens when two brains develop under completely different circumstances.

## Current version: v0.1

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

Language is learned through an adaptive readout of neural activity and previous interactions. Expect repetition, nonsense and unpredictable responses, particularly during early development.

## Running it

Once the application files are uploaded, open `index.html` in a modern browser or serve the project over HTTPS. The standalone build embeds the WASM engine.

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
