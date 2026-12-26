# P.A.N.D.A

A mobile-first AI chat companion built with React and Vite.

## Run locally

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and fill in the service settings.
3. Start the app and its local API server with `npm run dev`.
4. Validate changes with `npm run build` and `npm run lint`.
5. For production, build with `npm run build` and run the Express server with `npm start`.

## Deploy to Render

1. Push this `panda-app` folder to a private GitHub repository.
2. In Render, create a Blueprint from that repository and select `render.yaml`.
3. Enter the five environment values requested by the Blueprint. Use the `ELEVENLABS_*` server-only names for ElevenLabs; `VITE_*` values are inserted into the browser build.
4. Deploy and wait for the service health check to pass. The free plan may sleep while idle, so the first visit can take longer to load.

## Environment and privacy

- Automatic chat/memory saving is off by default. It can be enabled from the memories panel; saved memories are stored in the configured Supabase project.
- Chat text is sent to Gemini when a reply is requested. Existing saved memories are included as context.
- ElevenLabs calls are proxied through the Express API. Store its credentials in `.env` as `ELEVENLABS_API_KEY` and `ELEVENLABS_VOICE_ID` (without the `VITE_` prefix); the server also accepts the prior `VITE_ELEVENLABS_*` names temporarily for local migration.
- `VITE_` variables are compiled into the browser bundle and are **not secrets**. Gemini is still called directly from the browser, so its API key is exposed to app users. Do not deploy private provider keys as `VITE_` variables, and rotate any key that may already have been exposed.
- The Supabase anon key is designed for browser use only when Row Level Security and restrictive policies protect the database. Verify those policies for `panda_memories` before deployment.
- `public/rosa.jpg` is publicly served by Vite. Keep a personal photo there only if it is intended to be publicly accessible and the subject has consented.
- Public album photos must be listed by filename in `public/album.json`; they appear in the frame album and can be selected as the displayed frame photo. Add new public image filenames to that manifest when adding files. Files added through the album picker remain private to that browser and are stored locally.
