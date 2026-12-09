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

## Design (TAWQ V4.1)

- **Landing page** (`/` or `#home`): hero with the lifebuoy, *Report an emergency* (reporter app) and *Rescue team* (portal).
- **Colours**: light dashboard by default — foam surfaces, Deep Ocean navy sidebar, Rescue Orange for the one main action in each area, Marine Teal for links and selection (`css/tawq-light.css`). The moon button switches to the dark navy version (`css/tawq-theme.css` on top of `css/tawq-deck.css` / `css/tawq-pro.css`, generated from the light sheets by `tools/darkify.py`).
- **One language at a time**: English, or Arabic after pressing **ع**; no mixed labels.
- **Buttons** follow one system (`css/tawq-ui.css`): same size and radius everywhere, one filled action per area, secondary actions quiet, *Close case* as a red outline at the end of the row.
- **AI brief**: written by Gemini from the structured witness report, conditions, search plan, mission and the real model's results (`/api/brief`, needs `GEMINI_API_KEY` in the portal's `.env`). It replaces the separate recommendation lists.
- **3D drone view**: *Analyse a drone image* in the Real camera panel — the selected drone "takes" the frame, each detected object is pinned on the water through the drone's camera footprint, and the camera flies smoothly to the most important one (swimmers first). Click any detection to fly to it.

## Real drone-image analysis (YOLO26 + Gemini backend)

The **Drone image analysis** card under each selected case sends a real drone image to the TAWQ model backend
(YOLO26 marine model + COCO person model for detection, Gemini for reading the witness report and writing recommendations).
The **Live wind** button on the conditions card pulls the real wind forecast for the case position into the drift planner.

- The portal talks to the backend only through `server.py` (`/api/vision/...`), which adds the backend key on the server, so the key never reaches the browser.
- Results are saved on the case (`vision`), added to the case activity, and given to the ops assistant (`droneImage`).
- Settings (Render > Environment, or a local `.env` file next to `server.py`, see `.env.example`):
  - `TAWQ_VISION_URL`: the backend address, e.g. `http://127.0.0.1:8000` on the same PC or the ngrok address from Render
  - `TAWQ_VISION_KEY`: the backend's `TAWQ_API_KEY`
- Run both on one PC: start the backend (`START.bat` in the backend folder, port 8000), then `START_PORTAL.bat` here (port 8080).
- Without these settings the card shows "not configured" and the rest of the portal works as before.
- Detections and recommendations support the operator; they do not prove that someone is or is not there.
- **Real drone camera scan**: during a running drone mission, press **Start real scan** in the Drone image analysis card. The flight stays simulated, but every camera frame is a real image from the `frames` folder (next to `server.py`, or `TAWQ_FRAMES_DIR`) analysed by YOLO, tagged with the searching drone and its position. Swimmer detections (confidence 0.5 or more) appear on the map, raise the normal "Swimmer detected" alert (confirm or reject), and the first three get Arabic recommendations from Gemini. In real mode the simulated detections are switched off.
- The **3D drone view** shows the same scan: a **Real camera · YOLO** panel with the latest analysed frame and a Start/Stop button, real swimmer hits as green rings and labels at the drone's position, real boxes in the drone-camera views, and Auto-track follows the latest real hit.
- Gemini receives a **structured witness report** built from the case fields (incident, people, life jacket, description, place, last seen, reference objects) followed by the caller's words.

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

## Drone Operations Room (`#room`)
Live monitoring and control of connected drones, integrated with the search plan, YOLO detection and evidence review.

**Architecture** — `drones.py` (inside the portal server) is the single drone service:
- **Real drones: MAVLink** (ArduPilot or PX4) through `pymavlink`. Set `TAWQ_MAVLINK` in `.env` (one `NAME=connection` per drone, e.g. `UML-1=udpin:0.0.0.0:14550`) and `pip install pymavlink`. Works with a telemetry radio, a companion computer, or SITL.
- **Simulation fleet** — used when no real drone is configured. Every simulated drone is labelled *SIM* and the room shows **SIMULATION — no real drone connected**. The simulator validates commands like a flight controller (battery, geofence, altitude limits, link loss) and applies failsafes (auto return home at 20 %, landing at 8 %, return on link loss).
- API: `GET /api/fleet`, `GET /api/fleet/stream` (live telemetry, SSE), `POST /api/fleet/<id>/command` `{cmd, args}`, `POST /api/fleet/<id>/mission` `{waypoints:[[lat,lon,alt]], meta}`.

**Commands** — take off, land, return home, pause / resume, hold, autonomous ↔ operator mode, fly to a point (reposition), go to waypoint, altitude, speed, gimbal pitch/yaw, zoom, emergency stop (motors off, typed confirmation).
Each is sent as a MAVLink `COMMAND_LONG/INT` and is only reported successful on `COMMAND_ACK = ACCEPTED`; `DENIED`, `UNSUPPORTED`, `FAILED` and timeouts are shown as such. Missions use the MAVLink mission protocol (`MISSION_COUNT` → `MISSION_REQUEST_INT` → `MISSION_ITEM_INT` → `MISSION_ACK`).
Telemetry: `HEARTBEAT, GLOBAL_POSITION_INT, HOME_POSITION, VFR_HUD, SYS_STATUS, BATTERY_STATUS, GPS_RAW_INT, WIND / WIND_COV, RADIO_STATUS, MISSION_CURRENT, MOUNT_ORIENTATION, STATUSTEXT`. Anything not received shows **Unavailable**.

**Camera** — set `TAWQ_VIDEO` (an MJPEG/HTTP stream per drone) to see live video; frames from it are analysed by the YOLO backend. Without a stream the camera tab shows the 3D map from the drone's pose, labelled *SIMULATED VIEW*; a simulated drone analyses the test images in the `frames` folder, also labelled.

**Workflow** — 1 Deploy (checks: link, battery, GPS, geofence, wind, mission time vs battery, not busy; one strip of the approved area per drone, no overlap) → 2 search with live telemetry and tracks → 3 detections with evidence crop, map pin and link to the evidence review → 4 operator investigation (fly to the detection, camera down, zoom, manual control, back to the mission) → 5 operator-only *Found* confirmation and the drone's next action.

## Security
- **Operators sign in** with the operations passcode (`TAWQ_OPS_KEY` in `.env`; generated on first start if missing). The session is an `HttpOnly`, `SameSite=Strict` cookie (12 h, `Secure` over https). Sign-in is rate limited (8 tries / 10 min).
- **Operator-only:** all reports and the live stream, report changes, the drone service (telemetry, commands, missions), the YOLO/vision proxy, AI brief and Ops assistant. State-changing calls also need the `X-Tawq: 1` header, which another website cannot send (CSRF).
- **Reporters** can only create a report (never overwrite one; 8 per 10 min per address) and then read/update **their own** report with the secret token returned at creation (stored hashed on the server). They can add details, their phone number and chat messages — never change the status or operator fields.
- **AI:** report text is treated as untrusted data; the Ops assistant must get the operator's confirmation before launching drones or changing a case status.
- Headers: `X-Frame-Options: DENY`, CSP `frame-ancestors 'none'; object-src 'none'; base-uri 'self'`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS over https. `.env`, `.py` and `reports.json` are never served.

## Models and dataset

### Models used
| Model | File | Role in TAWQ |
|---|---|---|
| **YOLO26 – TAWQ marine detector** (trained by the team) | [`models/model02.pt`](models/model02.pt) | Main detector for drone images. Classes: `swimmer`, `boat`, `jetski`, `lifesaving_appliances`, `buoy`. Run at image size 800. |
| **YOLO26s – person detector** | [`models/yolo26s.pt`](models/yolo26s.pt) | Second check for people in the water, run at image size 1280 together with the marine detector (hybrid detection). |
| **Google Gemini** (`gemini-3.5-flash-lite`) | cloud API, no file | Reads the emergency report (Arabic, English or mixed) and turns it into structured data for the search engine. Needs `GEMINI_API_KEY` on the backend. |
| **ElevenLabs Conversational AI** | cloud API, no file | Arabic voice agent in the reporter app that takes the report by voice. |
| **Qwen** (fine-tuned, experimental) | not included | Fine-tuned on synthetic emergency reports as a report-to-JSON parser; Gemini is used in the final system. |

The backend checks each `.pt` file's SHA-256 before loading it:
- `model02.pt`: `a91c462466fc51a3f83fd439e964a43e127622e0854205bfec1e70336d982c56`
- `yolo26s.pt`: `646f8bc3fe0a656803d95c294f7852321748cb29d13466a1af8862e2db384a1b`

To use them with the backend, copy `model02.pt` to `models/final/` and `yolo26s.pt` to `models/auxiliary/` in the backend folder.

### Dataset
- **SeaDronesSee** (drone images of people and objects at sea), used to train the YOLO26 detector: https://seadronessee.cs.uni-tuebingen.de/ — please follow the dataset's own license and cite its authors if you use it.
- **Open-Meteo** (live wind for drift estimation): https://open-meteo.com/

## Data credits
- `data/land_fine.json` (land/sea check for search areas): © OpenStreetMap contributors, ODbL — via the geo-maps project (earth-lands-10m), clipped to the Saudi coasts.
- `lib/gsap.min.js`, `lib/ScrollTrigger.min.js`: GSAP 3.15.1 by GreenSock, used under the GreenSock standard no-charge license (https://gsap.com/standard-license). Motion lives in `js/tawq-motion.js` and switches off when the device asks for reduced motion.

## Editing the code
The page loads two files: `js/tawq.bundle.js` and `css/tawq.bundle.css` (one download each, which keeps the site reliable over ngrok).
After changing anything in `js/`, `lib/` or `css/`, rebuild them:
```
python tools/bundle.py
python tools/bundle_css.py
```
