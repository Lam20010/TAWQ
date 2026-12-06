# طَوْق · TAWQ

Maritime search and rescue for Saudi Arabia's Red Sea and Gulf coasts. Capstone project (Lama Aldhalaan).

- **Reporter app** (`/#app`): report a person in the water in under a minute, or just talk to **Tawq**, the ElevenLabs voice agent. Tawq listens the whole time the app is open, calms the caller in Saudi dialect (or English, Urdu, Hindi, Filipino, Bengali, French), fills the report while they speak, moves between screens and sends it.
- **Rescue portal** (`/#ops`): 3D map of Saudi Arabia, priority queue, IAMSAR-style drift and search planning (wind, current, leeway, sea state, light, camera footprint, POD/POS), and a live simulation of the drones flying the search with YOLO26s detections.
- Both sides share one live list of reports through the small server in `server.py` (Python standard library only, Server-Sent Events).

- **3D drone view** (`/#fly`): the selected case's drone search in Google's photorealistic 3D (CesiumJS), synced with the dashboard's simulation. Overview, free camera, 3rd person and 1st person with a live HUD and YOLO-style detection boxes. Open it from the sidebar or the planner's **View in 3D** button.

- **Ops assistant** (button at the bottom right of every portal page): reads the whole dashboard for rescuers (every report, its status and priority, and what each drone is doing), posts updates by itself (new reports, status changes, drones launched, scanning, returning, low battery, person detected, search complete), reads them aloud in Arabic or English, and answers typed or spoken questions.

## Ops assistant (Claude API key)

The assistant answers with Claude through the server, so the key never reaches the browser:
- locally: `set ANTHROPIC_API_KEY=your-key` (Windows) or `export ANTHROPIC_API_KEY=your-key`, then `python server.py`
- on Render: Environment → `ANTHROPIC_API_KEY`
- optional: `TAWQ_AGENT_MODEL` (default `claude-haiku-5-5`)
Without a key it still gives updates and answers the common questions (briefing, drones, urgent cases, detections, any case ID) from built-in rules. Each visitor is limited to 40 questions per 10 minutes.

## Google 3D (Cesium ion token)

The 3D drone view needs a free Cesium ion token (ion.cesium.com → Access Tokens). Keep it out of the repo:
- locally: `set TAWQ_ION_TOKEN=your-token` (Windows) or `export TAWQ_ION_TOKEN=your-token`, then `python server.py`
- on Render: Environment → `TAWQ_ION_TOKEN`
- or paste it once on the 3D page (stored in that browser only).
Without a token the page uses a basic 3D terrain map.

## Run locally

```
python server.py        # http://localhost:8000  (portal)  ·  http://localhost:8000/#app  (reporter app)
```

## Deploy (Render, free)

Render → **New +** → **Blueprint** → pick this repo. It reads `render.yaml` and starts `python server.py`.
The voice agent needs the page on HTTPS (Render gives you that) so the browser can use the microphone.

Note: on Render's free plan the disk is temporary, so reports reset to the demo cases when the service restarts.

## Voice agent

ElevenLabs agent `agent_9601m93pzfx4ed4sgrchv1c2ysyp` ("طَوْق – مساعد البلاغات البحرية"), voice Mona. The app passes it client tools:
`set_location`, `use_my_location`, `set_incident`, `set_details`, `submit_report`, `add_info`, `get_report_status`, `go_to_screen`, and sends it a short context update whenever the person changes screen or the form by hand.
