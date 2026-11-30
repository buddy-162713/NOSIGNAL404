# NO SIGNAL 404 | The Last Light

An atmospheric psychological horror 404 experience and **Fatal Frame II–inspired 3D survival horror game** (`Crimson Butterfly: House 404`), featuring real-time WebGL Three.js haunted manor exploration, a pure Web Audio API horror synthesizer (girl ghost laugh, binaural EVP whispers, power outages, Camera Obscura shutter, proximity radio static), and verified HTTP `404 Not Found` routing on missing URLs.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Three.js (`three`), Lucide Icons
- **3D Rendering & Procedural Audio:** Three.js WebGL manor (`RoomEnvironment`, shadow-casting flashlight, procedural canvas PBR textures, articulated 3D Rope-Bound Ghost, Broken-Neck Shrine Woman, Burlap-Masked Butcher, swaying ceiling dolls) + Web Audio API Synthesizer (convolution reverb, formant-filtered girl ghost laugh, proximity pocket radio static)
- **Server & HTTP 404 Routing:** Express (`server.ts`) serving valid routes (`/`, `/home`, `/crimson-house`, `/blood-terminal`, `/audio-lab`) with `200 OK` and all missing single/nested routes (e.g. `/this-does-not-exist`, `/a/b/c`) with real HTTP `404 Not Found` document status while rendering the interactive haunted 404 experience

## Local Setup & Run Steps

1. Install dependencies:
   ```bash
   npm install
   ```
2. Run in development mode (Express + Vite middleware on port 3000):
   ```bash
   npm run dev
   ```
3. Build and run in production mode:
   ```bash
   npm run build
   NODE_ENV=production npm start
   ```

## Verifying HTTP 404 Routing

- Visit `/` -> returns HTTP `200 OK`
- Visit `/this-does-not-exist` or `/sector/unknown/404` -> returns **HTTP `404 Not Found`** document status in browser DevTools Network tab while displaying the haunted **NO SIGNAL 404** experience.

## Project Story

Outpost 404 (`Minakami House`) is a decaying broadcast & shrine estate cut off in choking fog after an unexplained blackout at `03:14 AM`. Reaching a broken URL tunes the visitor directly into dead frequency `104.4 MHz`, where something laughs inside the receiver—forcing visitors to either retreat safely home or enter the cursed manor armed only with an antique Camera Obscura to exorcise the ghosts and unlock the North Crimson Seal Gate.

## AI Disclosure & Asset Credits

- **AI Tools Used:** Built with Google AI Studio coding assistance for React/TypeScript UI structure, Three.js 3D manor geometry & enemy behaviors, Express HTTP 404 server setup, and Web Audio API procedural sound synthesis.
- **Open-Source & Asset Credits:** React, Vite, Express, Three.js (`three`), Tailwind CSS, Lucide React (`lucide-react`), Google Fonts (`Cinzel`, `Plus Jakarta Sans`, `JetBrains Mono`). All textures, 3D character meshes, and horror sound effects are generated procedurally in-browser via HTML5 Canvas, Three.js, and Web Audio API with zero external copyrighted assets.
