# Vector

Vector is a VS Code extension that reframes community mobilization as useful epidemiology: participants are cases, recruitment links are transmission paths, and outreach channels are exposure vectors.

## Features

- **R0 tracker**: calculates the mobilization reproduction number from recruiter → recruit edges.
- **Attack/conversion rates**: compares exposures, signups, and show-ups by channel.
- **Super-spreader detection**: ranks participants by direct recruits and downstream reach.
- **Transmission-chain tracing**: renders recruitment trees and dead ends.
- **No-show leakage**: identifies leaky initiatives and recommends interventions.

Data is stored with VS Code's `ExtensionContext.globalState` Memento API. No database or external service is required.

## Commands

Open the Command Palette and run:

- `Vector: Open Mobilization Dashboard`
- `Vector: Import Mobilization Data`
- `Vector: Add Sample Data`
- `Vector: Generate Mobilization Report`
- `Vector: Clear Stored Data`

## Dataset format

Import a JSON file with this shape:

```json
{
  "participants": [
    { "id": "ana", "name": "Ana", "stage": "recruited", "committedAt": "2026-04-01", "showedAt": "2026-04-05" }
  ],
  "recruitments": [
    { "recruiterId": "ana", "recruitId": "bo", "recruitedAt": "2026-04-02" }
  ],
  "channels": [
    { "channel": "personal ask", "exposures": 40, "signups": 18, "showups": 14 }
  ],
  "initiatives": [
    { "id": "cleanup", "name": "Park cleanup", "committed": 42, "showups": 31, "urgency": "medium" }
  ]
}
```

Use `Vector: Add Sample Data` to load a complete built-in sample dataset.

## Development

Install dependencies:

```sh
npm install
```

Compile TypeScript:

```sh
npm run compile
```

Run checks:

```sh
npm run lint
```

Run the VS Code extension test suite:

```sh
npm test
```

In headless Linux environments, run:

```sh
xvfb-run --auto-servernum --server-args='-screen 0 1024x768x24' npm test
```

## Implementation notes

The VS Code wiring lives in `src/extension.ts`; core domain logic lives in `src/analytics.ts`, data contracts in `src/model.ts`, Memento storage helpers in `src/storage.ts`, and dashboard rendering in `src/webview.ts`.
