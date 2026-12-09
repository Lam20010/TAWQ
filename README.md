# طَوْق · TAWQ

**AI-assisted maritime search and rescue for Saudi Arabia's coasts.**

When someone goes missing at sea, every minute counts. TAWQ connects the people on the shore with the rescue team:
a witness reports the emergency from their phone (by voice or a short form), the system estimates where the person
has drifted, plans a drone search, and uses AI to spot the person in the drone images. The rescue team always makes
the final decision.

## How it works

1. **Report:** a witness opens the reporter app and talks to the Arabic voice agent, or fills a 4-step form (place, what happened, details, review).
2. **Understand:** Gemini turns the report (Arabic, English or mixed) into structured data: location, number of people, life jacket, time.
3. **Plan:** live wind from Open-Meteo is used to estimate the person's drift, which sets the search area and the drone routes.
4. **Detect:** drone images are analysed by our trained YOLO26 model to find swimmers, boats, jet skis, buoys and life-saving equipment.
5. **Decide:** the rescue team sees everything live on the dashboard and confirms or rejects each detection before acting.

## Main parts

| Part | Link | What it does |
|---|---|---|
| Website | `/` | Overview of TAWQ with a real-map rescue story and the drone coverage map |
| Reporter app | `/app` | Emergency report by voice or form, and case tracking |
| Rescue team dashboard | `/team` | Live cases by priority, operations map, 3D drone view, Drone Ops Room and statistics (passcode required) |

Available in Arabic and English, with light and dark mode.

## Architecture

```
Phone / browser  ──►  server.py (portal, port 8080)  ──►  api.py (FastAPI backend, port 8000)
                       website, reports, live updates,       YOLO26 detection, Gemini report
                       login, security                       parsing, live wind (Open-Meteo)
```

- `server.py` serves the website, stores the reports, pushes live updates to the dashboard and forwards AI requests to the backend.
- The backend runs the models. All API keys stay on the server in `.env` and never reach the browser.

## Models and dataset

| Model | File | Role |
|---|---|---|
| YOLO26 marine detector (trained by the team) | [`models/model02.pt`](models/model02.pt) | Main detector: `swimmer`, `boat`, `jetski`, `lifesaving_appliances`, `buoy` |
| YOLO26s person detector | [`models/yolo26s.pt`](models/yolo26s.pt) | Second check for people in the water |
| Google Gemini (`gemini-3.5-flash-lite`) | cloud API | Reads the emergency report and turns it into structured data |
| ElevenLabs Conversational AI | cloud API | Arabic voice agent in the reporter app |
| Qwen (fine-tuned, experimental) | not included | Report-to-JSON parser trained on synthetic data; Gemini is used in the final system |

**Dataset:** [SeaDronesSee](https://seadronessee.cs.uni-tuebingen.de/), drone images of people and objects at sea, used to train the YOLO26 detector. Please follow its license and cite its authors.
**Weather:** [Open-Meteo](https://open-meteo.com/) for live wind.

## Run locally

1. Copy `.env.example` to `.env` and fill in the keys (`TAWQ_VISION_KEY`, `GEMINI_API_KEY`). Never commit `.env`.
2. Start the backend (`START.bat` in the backend folder, port 8000).
3. Start the portal: `START_PORTAL.bat`, or `python server.py`.
4. Open `http://localhost:8080`.

To share it publicly, expose port 8080 with ngrok, or deploy to Render with `render.yaml` (New → Blueprint → this repo).

## Security

- Passcode login for the rescue team; each reporter can only see their own report.
- CSRF protection, rate limits, upload size limits and security headers.
- API keys only in `.env` on the server.
- AI results are recommendations only. A detection does not prove that someone is or is not there.

## Credits

Map data © OpenStreetMap contributors (ODbL), Natural Earth and GeoNames; terrain NOAA ETOPO; satellite imagery © Esri, Maxar, Earthstar Geographics; GSAP animations by GreenSock (standard no-charge license).
