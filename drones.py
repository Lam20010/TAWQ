"""
TAWQ drone service — one API for real drones (MAVLink: ArduPilot / PX4) and a clearly
labelled SIMULATION fleet used when no drone is connected.

Rules this module keeps:
- A command is only reported as successful after the drone (or the simulator standing in
  for it) acknowledges it. Rejections and timeouts are returned as such.
- Telemetry that has not been received is None ("Unavailable" in the UI), never invented.
- Simulated drones always carry source="sim" so the UI can label them.

Configuration (environment / .env):
  TAWQ_MAVLINK   real drones, e.g.  "UML-1=udpin:0.0.0.0:14550;UML-2=tcp:192.168.1.20:5760"
  TAWQ_VIDEO     live video per drone, e.g. "UML-1=http://192.168.1.20:8080/stream.mjpg"
  TAWQ_DRONE_SIM 1 = show the simulation fleet (default: on when no real drone is configured)
  TAWQ_GEOFENCE_KM  max distance from home (default 8)   TAWQ_MAX_ALT_M  max altitude (default 120)
"""
import json
import math
import os
import random
import threading
import time

MAX_RANGE_M = float(os.environ.get("TAWQ_GEOFENCE_KM", "8")) * 1000
MAX_ALT_M = float(os.environ.get("TAWQ_MAX_ALT_M", "120"))
LOW_BATT = 30          # warning
RTH_BATT = 20          # automatic return home
LAND_BATT = 8          # automatic landing where it is

BASES = [
    ("Haql", 29.29, 34.95), ("Duba", 27.35, 35.7), ("Al Wajh", 26.23, 36.47), ("Umluj", 25.05, 37.27), ("Yanbu", 24.08, 38.07),
    ("Rabigh", 22.8, 39.04), ("Jeddah", 21.48, 39.16), ("Al Lith", 20.15, 40.27), ("Al Qunfudhah", 19.12, 41.08), ("Jazan", 16.88, 42.55),
    ("Farasan", 16.7, 42.12), ("Al Khafji", 28.42, 48.5), ("Jubail", 27.01, 49.66), ("Ras Tanura", 26.64, 50.16), ("Dammam", 26.43, 50.11),
    ("Al Uqair", 25.65, 50.21),
]


def dist_m(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371000 * math.asin(min(1, math.sqrt(h)))


def bearing(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    y = math.sin(lo2 - lo1) * math.cos(la2)
    x = math.cos(la1) * math.sin(la2) - math.sin(la1) * math.cos(la2) * math.cos(lo2 - lo1)
    return (math.degrees(math.atan2(y, x)) + 360) % 360


def move(p, hdg, d):
    la = p[0] + d * math.cos(math.radians(hdg)) / 111320
    lo = p[1] + d * math.sin(math.radians(hdg)) / (111320 * math.cos(math.radians(p[0])))
    return (la, lo)


def result(ok, status, detail=""):
    return {"ok": ok, "status": status, "detail": detail, "at": time.time()}


AIRBORNE = ("takeoff", "mission", "hold", "guided", "rth", "landing")


class SimDrone:
    """A quadcopter simulator that behaves like a flight controller: it validates commands,
    acknowledges or rejects them, flies missions, and applies battery / link / geofence failsafes."""
    source = "sim"

    def __init__(self, did, base, lat, lon, k):
        self.id, self.base = did, base
        rnd = random.Random(did)
        self.home = (lat + (k - 2) * 0.00025, lon + 0.0003)
        self.pos, self.alt, self.hdg, self.speed = self.home, 0.0, 0.0, 0.0
        self.state, self.armed = "landed", False
        self.battery = 100.0 - rnd.random() * (40 if k == 3 else 8)   # the third drone of each base is partly drained
        self.cruise, self.cruise_alt = 12.0, 40.0
        self.mission, self.wp, self.mission_meta = [], 0, None
        self.target, self.hold_reason = None, ""
        self.gimbal_pitch, self.gimbal_yaw, self.zoom = -30.0, 0.0, 1.0
        self.connected, self.link_lost_at = True, None
        self.events = []          # [(t, level, text)]
        self.wind = (round(4 + rnd.random() * 10, 1), int(rnd.random() * 360))   # kt, from-direction (simulated)
        self.lock = threading.Lock()

    # ----- helpers -----
    def event(self, level, text):
        self.events.append((time.time(), level, text))
        self.events = self.events[-30:]

    def airborne(self):
        return self.state in AIRBORNE

    def signal(self):
        d = dist_m(self.pos, self.home)
        return max(0, min(100, round(100 - d / 100)))   # 0 % at 10 km

    # ----- physics -----
    def tick(self, dt):
        with self.lock:
            if self.state == "terminated":
                if self.alt > 0:
                    self.alt = max(0.0, self.alt - 9 * dt)
                return
            if self.airborne():
                rate = 100 / (25 * 60) * (0.8 + 0.4 * self.speed / 12)   # ~25 min endurance
                self.battery = max(0.0, self.battery - rate * dt)
            self._failsafes()
            st = self.state
            if st == "takeoff":
                self._climb(self.cruise_alt, dt)
                if abs(self.alt - self.cruise_alt) < 0.5:
                    if self.mission and self.mission_meta and self.mission_meta.get("start"):
                        self.state = "mission"; self.mission_meta["start"] = False
                    else:
                        self.state = "hold"
            elif st == "mission":
                if self.wp >= len(self.mission):
                    self.event("info", "Mission complete — returning home")
                    self.state = "rth"
                else:
                    la, lo, alt = self.mission[self.wp]
                    if self._fly((la, lo), alt, self.cruise, dt):
                        self.wp += 1
            elif st == "guided" and self.target:
                if self._fly(self.target[:2], self.target[2], self.cruise, dt):
                    self.state, self.hold_reason = "hold", "Arrived at the selected point"
                    self.speed = 0
            elif st == "rth":
                if self._fly(self.home, max(self.alt, 30), self.cruise * 1.2, dt):
                    self.state = "landing"
            elif st == "landing":
                self.speed = 0
                self.alt = max(0.0, self.alt - 2.5 * dt)
                if self.alt <= 0:
                    self.state, self.armed = "landed", False
                    if dist_m(self.pos, self.home) < 30:
                        self.battery = self.battery   # (charging is a ground-crew action, not simulated)
            elif st == "hold":
                self.speed = 0
            # link
            sig = self.signal()
            if self.connected and sig <= 0:
                self.connected, self.link_lost_at = False, time.time()
                self.event("danger", "Communication lost — drone failsafe: return home")
                if self.airborne() and self.state not in ("rth", "landing"):
                    self.state = "rth"
            elif not self.connected and sig > 5:
                self.connected = True
                self.event("info", "Communication restored")

    def _failsafes(self):
        if not self.airborne() or self.state in ("landing",):
            return
        if self.battery <= LAND_BATT:
            self.state = "landing"
            self.event("danger", f"Battery {self.battery:.0f}% — emergency landing where it is")
        elif self.battery <= RTH_BATT and self.state != "rth":
            self.state = "rth"
            self.event("warn", f"Battery {self.battery:.0f}% — automatic return home")

    def _climb(self, alt, dt):
        d = alt - self.alt
        self.alt += max(-3 * dt, min(3 * dt, d))

    def _fly(self, dest, alt, spd, dt):
        self._climb(alt, dt)
        d = dist_m(self.pos, dest)
        if d < 2.5:
            self.pos = dest
            return abs(self.alt - alt) < 1
        self.hdg = bearing(self.pos, dest)
        step = min(d, spd * dt)
        self.pos = move(self.pos, self.hdg, step)
        self.speed = spd
        return False

    # ----- commands (validated like a flight controller) -----
    def command(self, cmd, a):
        time.sleep(0.25 + random.random() * 0.4)   # link + autopilot latency
        with self.lock:
            if not self.connected:
                return result(False, "TIMEOUT", "No answer from the drone — communication lost")
            if self.state == "terminated":
                return result(False, "REJECTED", "Flight terminated — the drone is down")
            air = self.airborne()
            if cmd == "takeoff":
                if air:
                    return result(False, "REJECTED", "Already flying")
                if self.battery < 35:
                    return result(False, "REJECTED", f"Battery {self.battery:.0f}% is below the 35% needed to take off")
                alt = float(a.get("alt") or self.cruise_alt)
                if not 5 <= alt <= MAX_ALT_M:
                    return result(False, "REJECTED", f"Altitude must be 5–{MAX_ALT_M:.0f} m")
                self.cruise_alt, self.armed, self.state = alt, True, "takeoff"
                return result(True, "ACCEPTED", f"Armed, climbing to {alt:.0f} m")
            if cmd == "start_mission":
                if not self.mission:
                    return result(False, "REJECTED", "No mission on the drone — deploy a search first")
                if air:
                    self.state = "mission"
                    return result(True, "ACCEPTED", f"Flying the mission from waypoint {self.wp + 1}")
                if self.battery < 35:
                    return result(False, "REJECTED", f"Battery {self.battery:.0f}% is below the 35% needed to take off")
                self.armed, self.state = True, "takeoff"
                self.mission_meta["start"] = True
                return result(True, "ACCEPTED", "Armed, taking off into the mission")
            if not air:
                return result(False, "REJECTED", "The drone is on the ground — take off first")
            if cmd == "land":
                self.state = "landing"
                return result(True, "ACCEPTED", "Landing where it is")
            if cmd == "rth":
                self.state = "rth"
                return result(True, "ACCEPTED", "Returning home")
            if cmd in ("pause", "hold"):
                if self.state in ("hold",):
                    return result(False, "REJECTED", "Already holding position")
                self.hold_reason = "Paused by the operator"
                self.state = "hold"
                return result(True, "ACCEPTED", "Holding position")
            if cmd == "resume":
                if not self.mission or self.wp >= len(self.mission):
                    return result(False, "REJECTED", "No mission left to resume")
                self.state = "mission"
                return result(True, "ACCEPTED", f"Mission resumed at waypoint {self.wp + 1}")
            if cmd == "goto":
                la, lo = float(a["lat"]), float(a["lon"])
                alt = float(a.get("alt") or self.alt or self.cruise_alt)
                if dist_m((la, lo), self.home) > MAX_RANGE_M:
                    return result(False, "REJECTED", f"Outside the geofence ({MAX_RANGE_M / 1000:.0f} km from home)")
                if not 5 <= alt <= MAX_ALT_M:
                    return result(False, "REJECTED", f"Altitude must be 5–{MAX_ALT_M:.0f} m")
                self.target, self.state = (la, lo, alt), "guided"
                return result(True, "ACCEPTED", f"Flying to {la:.5f}, {lo:.5f} at {alt:.0f} m (operator control)")
            if cmd == "set_alt":
                alt = float(a["alt"])
                if not 5 <= alt <= MAX_ALT_M:
                    return result(False, "REJECTED", f"Altitude must be 5–{MAX_ALT_M:.0f} m")
                self.cruise_alt = alt
                self.mission = [(la, lo, alt) for la, lo, _ in self.mission]
                if self.state in ("hold", "guided"):
                    self.target, self.state = (self.pos[0], self.pos[1], alt), "guided"
                return result(True, "ACCEPTED", f"Altitude set to {alt:.0f} m")
            if cmd == "set_speed":
                v = float(a["speed"])
                if not 2 <= v <= 20:
                    return result(False, "REJECTED", "Speed must be 2–20 m/s")
                self.cruise = v
                return result(True, "ACCEPTED", f"Speed set to {v:.0f} m/s")
            if cmd == "set_mode":
                m = a.get("mode")
                if m == "manual":
                    self.hold_reason, self.state = "Operator control", "hold"
                    return result(True, "ACCEPTED", "Operator control — holding position, waiting for commands")
                if m == "auto":
                    if not self.mission or self.wp >= len(self.mission):
                        return result(False, "REJECTED", "No mission to fly in autonomous mode")
                    self.state = "mission"
                    return result(True, "ACCEPTED", "Autonomous mission resumed")
                return result(False, "REJECTED", "Unknown mode")
            if cmd == "waypoint":
                i = int(a["index"])
                if not 0 <= i < len(self.mission):
                    return result(False, "REJECTED", "No such waypoint")
                self.wp = i
                if self.state in ("hold", "guided"):
                    self.state = "mission"
                return result(True, "ACCEPTED", f"Next waypoint: {i + 1}")
            if cmd == "gimbal":
                p, y = float(a.get("pitch", self.gimbal_pitch)), float(a.get("yaw", self.gimbal_yaw))
                if not -90 <= p <= 30 or not -180 <= y <= 180:
                    return result(False, "REJECTED", "Gimbal limits: pitch −90…30°, yaw −180…180°")
                self.gimbal_pitch, self.gimbal_yaw = p, y
                return result(True, "ACCEPTED", f"Gimbal pitch {p:.0f}°, yaw {y:.0f}°")
            if cmd == "zoom":
                z = float(a["level"])
                if not 1 <= z <= 10:
                    return result(False, "REJECTED", "Zoom range is 1×–10×")
                self.zoom = z
                return result(True, "ACCEPTED", f"Zoom {z:.1f}×")
            if cmd == "emergency_stop":
                self.state, self.armed, self.speed = "terminated", False, 0
                self.event("danger", "EMERGENCY STOP — motors off")
                return result(True, "ACCEPTED", "Motors stopped (flight terminated)")
            return result(False, "UNSUPPORTED", f"'{cmd}' is not supported by this drone")

    def upload_mission(self, waypoints, meta):
        time.sleep(0.4)
        with self.lock:
            if not self.connected:
                return result(False, "TIMEOUT", "No answer from the drone — communication lost")
            if self.state == "terminated":
                return result(False, "REJECTED", "Flight terminated")
            if self.state in ("mission",) and self.mission_meta and self.mission_meta.get("caseId") != meta.get("caseId"):
                return result(False, "REJECTED", f"Busy with another mission ({self.mission_meta.get('caseId')}) — return it home or finish first")
            if not waypoints:
                return result(False, "REJECTED", "Empty mission")
            for i, (la, lo, alt) in enumerate(waypoints):
                if dist_m((la, lo), self.home) > MAX_RANGE_M:
                    return result(False, "REJECTED", f"Waypoint {i + 1} is outside the geofence ({MAX_RANGE_M / 1000:.0f} km from home)")
                if not 5 <= alt <= MAX_ALT_M:
                    return result(False, "REJECTED", f"Waypoint {i + 1} altitude outside 5–{MAX_ALT_M:.0f} m")
            self.mission, self.wp = [tuple(map(float, w)) for w in waypoints], 0
            self.mission_meta = {**meta, "start": False}
            self.cruise_alt = waypoints[0][2]
            return result(True, "ACCEPTED", f"Mission with {len(waypoints)} waypoints stored on the drone")

    def snapshot(self):
        with self.lock:
            sig = self.signal()
            rate = 100 / (25 * 60) * (0.8 + 0.4 * (self.speed or 6) / 12)
            warn = []
            if self.battery <= LOW_BATT:
                warn.append(f"Low battery {self.battery:.0f}%")
            if not self.connected:
                warn.append("Communication lost")
            elif sig < 25:
                warn.append(f"Weak signal {sig}%")
            m = self.mission_meta or {}
            return {
                "id": self.id, "name": self.id, "base": self.base, "source": self.source,
                "connected": self.connected, "lastSeen": time.time() if self.connected else self.link_lost_at,
                "armed": self.armed, "state": self.state, "mode": {"landed": "On ground", "takeoff": "Takeoff", "mission": "Auto · mission",
                         "hold": "Hold", "guided": "Guided · operator", "rth": "Return home", "landing": "Landing", "terminated": "Terminated"}[self.state],
                "holdReason": self.hold_reason if self.state == "hold" else "",
                "battery": round(self.battery, 1), "timeLeftS": int(max(0, self.battery - RTH_BATT) / rate) if self.battery > RTH_BATT else 0,
                "alt": round(self.alt, 1), "speed": round(self.speed, 1), "lat": round(self.pos[0], 6), "lon": round(self.pos[1], 6),
                "hdg": round(self.hdg), "wind": {"kt": self.wind[0], "dir": self.wind[1]}, "signal": sig if self.connected else 0,
                "gps": {"fix": "3D", "sats": 14}, "home": [round(self.home[0], 6), round(self.home[1], 6)],
                "mission": ({"caseId": m.get("caseId"), "label": m.get("label"), "wp": self.wp, "count": len(self.mission),
                             "progress": round(self.wp / max(1, len(self.mission)), 3), "area": m.get("area"),
                             "waypoints": [[round(a, 6), round(b, 6)] for a, b, _ in self.mission]} if self.mission else None),
                "camera": {"status": "Simulated — no camera", "pitch": self.gimbal_pitch, "yaw": self.gimbal_yaw, "zoom": self.zoom, "video": None,
                           "hfov": 73.7},
                "warnings": warn, "events": [{"t": t, "level": l, "text": x} for t, l, x in self.events[-6:]],
                "limits": {"geofenceM": MAX_RANGE_M, "maxAlt": MAX_ALT_M},
            }


class MavDrone:
    """A real drone over MAVLink (ArduPilot or PX4), through pymavlink.
    Commands are COMMAND_LONG and succeed only on COMMAND_ACK = ACCEPTED."""
    source = "mavlink"
    RESULTS = {0: "ACCEPTED", 1: "TEMPORARILY_REJECTED", 2: "DENIED", 3: "UNSUPPORTED", 4: "FAILED", 5: "IN_PROGRESS", 6: "CANCELLED"}

    def __init__(self, did, url, video=None):
        from pymavlink import mavutil   # only needed when real drones are configured
        self.mu = mavutil
        self.id, self.url, self.video = did, url, video
        self.base = "Live link"
        self.t = {}                       # latest telemetry, only what was received
        self.last_hb, self.events, self.acks = 0.0, [], {}
        self.mission_meta, self.mission_wps = None, []
        self.mission_req = None
        self.lock = threading.Lock()
        self.ack_cv = threading.Condition()
        self.conn = None
        threading.Thread(target=self._run, daemon=True).start()

    def event(self, level, text):
        self.events.append((time.time(), level, text))
        self.events = self.events[-30:]

    def _run(self):
        while True:
            try:
                self.conn = self.mu.mavlink_connection(self.url, source_system=255, source_component=190, autoreconnect=True)
                while True:
                    m = self.conn.recv_match(blocking=True, timeout=1)
                    if m is None:
                        continue
                    self._on(m)
            except Exception as e:   # link errors: keep trying
                self.event("danger", f"Link error: {e}")
                time.sleep(2)

    def _on(self, m):
        ty = m.get_type()
        t = self.t
        with self.lock:
            if ty == "HEARTBEAT" and m.get_srcComponent() in (1, 0) and m.type not in (6, 18):   # ignore GCS / onboard computers
                self.last_hb = time.time()
                self.sysid = m.get_srcSystem()
                t["armed"] = bool(m.base_mode & 128)
                try:
                    t["mode"] = self.mu.mode_string_v10(m)
                except Exception:
                    t["mode"] = str(m.custom_mode)
                t["autopilot"] = "PX4" if m.autopilot == 12 else "ArduPilot" if m.autopilot == 3 else str(m.autopilot)
            elif ty == "GLOBAL_POSITION_INT":
                t["lat"], t["lon"] = m.lat / 1e7, m.lon / 1e7
                t["alt"] = round(m.relative_alt / 1000, 1)
                if m.hdg != 65535:
                    t["hdg"] = round(m.hdg / 100)
                if "home" not in t and not t.get("armed"):
                    t["home"] = [t["lat"], t["lon"]]
            elif ty == "HOME_POSITION":
                t["home"] = [m.latitude / 1e7, m.longitude / 1e7]
            elif ty == "VFR_HUD":
                t["speed"] = round(m.groundspeed, 1)
                t.setdefault("hdg", m.heading)
            elif ty == "SYS_STATUS" and m.battery_remaining >= 0:
                t["battery"] = m.battery_remaining
            elif ty == "BATTERY_STATUS":
                if m.battery_remaining >= 0:
                    t["battery"] = m.battery_remaining
                if getattr(m, "time_remaining", 0):
                    t["timeLeftS"] = m.time_remaining
            elif ty == "GPS_RAW_INT":
                t["gps"] = {"fix": {0: "No GPS", 1: "No fix", 2: "2D", 3: "3D", 4: "DGPS", 5: "RTK float", 6: "RTK fixed"}.get(m.fix_type, str(m.fix_type)),
                            "sats": m.satellites_visible if m.satellites_visible != 255 else None}
            elif ty == "WIND":      # ArduPilot
                t["wind"] = {"kt": round(m.speed * 1.944, 1), "dir": round(m.direction)}
            elif ty == "WIND_COV":  # PX4
                sp = math.hypot(m.wind_x, m.wind_y)
                t["wind"] = {"kt": round(sp * 1.944, 1), "dir": round((math.degrees(math.atan2(-m.wind_y, -m.wind_x)) + 360) % 360)}
            elif ty == "RADIO_STATUS":
                t["signal"] = round(m.rssi / 2.54) if m.rssi != 255 else None
            elif ty == "MISSION_CURRENT":
                t["wp"] = m.seq
            elif ty == "MOUNT_ORIENTATION" or ty == "GIMBAL_DEVICE_ATTITUDE_STATUS":
                if ty == "MOUNT_ORIENTATION":
                    t["pitch"], t["yaw"] = round(m.pitch), round(m.yaw)
            elif ty == "CAMERA_INFORMATION":
                t["camera"] = "Connected"
            elif ty == "STATUSTEXT":
                self.event("warn" if m.severity <= 4 else "info", m.text)
            elif ty == "COMMAND_ACK":
                with self.ack_cv:
                    self.acks[m.command] = m.result
                    self.ack_cv.notify_all()
            elif ty in ("MISSION_REQUEST_INT", "MISSION_REQUEST", "MISSION_ACK"):
                with self.ack_cv:
                    self.mission_req = m
                    self.ack_cv.notify_all()

    def connected(self):
        return time.time() - self.last_hb < 3.5

    def _cmd(self, command, p=(0, 0, 0, 0, 0, 0, 0), timeout=5):
        if not self.connected():
            return result(False, "TIMEOUT", "No heartbeat from the drone — not connected")
        with self.ack_cv:
            self.acks.pop(command, None)
            self.conn.mav.command_long_send(self.sysid, 1, command, 0, *p)
            end = time.time() + timeout
            while command not in self.acks or self.acks[command] == 5:      # 5 = IN_PROGRESS, keep waiting
                left = end - time.time()
                if left <= 0:
                    return result(False, "TIMEOUT", "The drone did not acknowledge the command")
                self.ack_cv.wait(left)
            r = self.acks.pop(command)
        name = self.RESULTS.get(r, str(r))
        return result(r == 0, name, "" if r == 0 else f"Flight controller answered {name}")

    def _set_mode(self, name):
        mapping = self.conn.mode_mapping() or {}
        key = next((k for k in mapping if k.upper() == name.upper()), None)
        if key is None:
            return result(False, "UNSUPPORTED", f"Flight mode {name} not available on this autopilot")
        v = mapping[key]
        if isinstance(v, tuple):     # PX4: (base, main, sub)
            return self._cmd(176, (v[0] if v[0] else 1, v[1], v[2], 0, 0, 0, 0))
        return self._cmd(176, (1, v, 0, 0, 0, 0, 0))

    def command(self, cmd, a):
        mc = self.mu.mavlink
        px4 = self.t.get("autopilot") == "PX4"
        if cmd == "takeoff":
            alt = float(a.get("alt") or 40)
            if not 5 <= alt <= MAX_ALT_M:
                return result(False, "REJECTED", f"Altitude must be 5–{MAX_ALT_M:.0f} m")
            if not px4:
                r = self._set_mode("GUIDED")
                if not r["ok"]:
                    return r
            r = self._cmd(mc.MAV_CMD_COMPONENT_ARM_DISARM, (1, 0, 0, 0, 0, 0, 0))
            if not r["ok"]:
                return r
            p = (0, 0, 0, float("nan"), float("nan"), float("nan"), alt) if px4 else (0, 0, 0, 0, 0, 0, alt)
            return self._cmd(mc.MAV_CMD_NAV_TAKEOFF, p)
        if cmd == "start_mission":
            if not px4:
                r = self._set_mode("AUTO")
                if not r["ok"]:
                    return r
            if not self.t.get("armed"):
                r = self._cmd(mc.MAV_CMD_COMPONENT_ARM_DISARM, (1, 0, 0, 0, 0, 0, 0))
                if not r["ok"]:
                    return r
            return self._cmd(mc.MAV_CMD_MISSION_START, (0, 0, 0, 0, 0, 0, 0))
        if cmd == "land":
            return self._cmd(mc.MAV_CMD_NAV_LAND, (0, 0, 0, float("nan"), float("nan"), float("nan"), float("nan")))
        if cmd == "rth":
            return self._cmd(mc.MAV_CMD_NAV_RETURN_TO_LAUNCH)
        if cmd in ("pause", "hold"):
            return self._cmd(mc.MAV_CMD_DO_PAUSE_CONTINUE, (0, 0, 0, 0, 0, 0, 0))
        if cmd == "resume":
            return self._cmd(mc.MAV_CMD_DO_PAUSE_CONTINUE, (1, 0, 0, 0, 0, 0, 0))
        if cmd == "goto":
            la, lo = float(a["lat"]), float(a["lon"])
            alt = float(a.get("alt") or self.t.get("alt") or 40)
            home = self.t.get("home")
            if home and dist_m((la, lo), home) > MAX_RANGE_M:
                return result(False, "REJECTED", f"Outside the TAWQ geofence ({MAX_RANGE_M / 1000:.0f} km from home)")
            if not 5 <= alt <= MAX_ALT_M:
                return result(False, "REJECTED", f"Altitude must be 5–{MAX_ALT_M:.0f} m")
            if not self.connected():
                return result(False, "TIMEOUT", "Not connected")
            with self.ack_cv:
                self.acks.pop(mc.MAV_CMD_DO_REPOSITION, None)
                self.conn.mav.command_int_send(self.sysid, 1, mc.MAV_FRAME_GLOBAL_RELATIVE_ALT_INT, mc.MAV_CMD_DO_REPOSITION, 0, 0,
                                               -1, 1, 0, float("nan"), int(la * 1e7), int(lo * 1e7), alt)
                end = time.time() + 5
                while mc.MAV_CMD_DO_REPOSITION not in self.acks:
                    left = end - time.time()
                    if left <= 0:
                        return result(False, "TIMEOUT", "The drone did not acknowledge the command")
                    self.ack_cv.wait(left)
                r = self.acks.pop(mc.MAV_CMD_DO_REPOSITION)
            return result(r == 0, self.RESULTS.get(r, str(r)), "" if r == 0 else "Reposition refused by the flight controller")
        if cmd == "set_speed":
            v = float(a["speed"])
            if not 2 <= v <= 20:
                return result(False, "REJECTED", "Speed must be 2–20 m/s")
            return self._cmd(mc.MAV_CMD_DO_CHANGE_SPEED, (1, v, -1, 0, 0, 0, 0))
        if cmd == "set_alt":
            la, lo = self.t.get("lat"), self.t.get("lon")
            if la is None:
                return result(False, "REJECTED", "Position unavailable")
            return self.command("goto", {"lat": la, "lon": lo, "alt": a["alt"]})
        if cmd == "set_mode":
            want = a.get("mode")
            if want == "manual":   # operator control: the drone holds and takes position commands (ArduPilot GUIDED / PX4 HOLD)
                return self._cmd(mc.MAV_CMD_DO_PAUSE_CONTINUE, (0, 0, 0, 0, 0, 0, 0)) if px4 else self._set_mode("GUIDED")
            if want == "auto":
                return self._set_mode("MISSION" if px4 else "AUTO")
            return result(False, "REJECTED", "Unknown mode")
        if cmd == "waypoint":
            return self._cmd(mc.MAV_CMD_DO_SET_MISSION_CURRENT, (int(a["index"]) + 1, 0, 0, 0, 0, 0, 0))   # +1: item 0 is the takeoff
        if cmd == "gimbal":
            p, y = float(a.get("pitch", 0)), float(a.get("yaw", 0))
            if not -90 <= p <= 30 or not -180 <= y <= 180:
                return result(False, "REJECTED", "Gimbal limits: pitch −90…30°, yaw −180…180°")
            r = self._cmd(mc.MAV_CMD_DO_GIMBAL_MANAGER_PITCHYAW, (p, y, float("nan"), float("nan"), 0, 0, 0))
            if r["ok"]:
                self.t["pitch"], self.t["yaw"] = p, y
            return r
        if cmd == "zoom":
            z = float(a["level"])
            if not 1 <= z <= 10:
                return result(False, "REJECTED", "Zoom range is 1×–10×")
            r = self._cmd(mc.MAV_CMD_SET_CAMERA_ZOOM, (2, (z - 1) / 9 * 100, 0, 0, 0, 0, 0))
            if r["ok"]:
                self.t["zoom"] = z
            return r
        if cmd == "emergency_stop":
            return self._cmd(mc.MAV_CMD_DO_FLIGHTTERMINATION, (1, 0, 0, 0, 0, 0, 0))
        return result(False, "UNSUPPORTED", f"'{cmd}' is not supported")

    def upload_mission(self, waypoints, meta):
        """MAVLink mission protocol: takeoff item + waypoints, answered item by item, finished by MISSION_ACK."""
        if not self.connected():
            return result(False, "TIMEOUT", "Not connected")
        home = self.t.get("home")
        for i, (la, lo, alt) in enumerate(waypoints):
            if home and dist_m((la, lo), home) > MAX_RANGE_M:
                return result(False, "REJECTED", f"Waypoint {i + 1} is outside the TAWQ geofence")
        mc = self.mu.mavlink
        items = [(mc.MAV_CMD_NAV_TAKEOFF, waypoints[0][0], waypoints[0][1], waypoints[0][2])] + [(mc.MAV_CMD_NAV_WAYPOINT, la, lo, alt) for la, lo, alt in waypoints]
        with self.ack_cv:
            self.mission_req = None
            self.conn.mav.mission_count_send(self.sysid, 1, len(items), 0)
            sent = set()
            end = time.time() + 15
            while True:
                left = end - time.time()
                if left <= 0:
                    return result(False, "TIMEOUT", f"Mission upload stopped after {len(sent)} of {len(items)} items")
                self.ack_cv.wait(min(left, 1))
                m, self.mission_req = self.mission_req, None
                if m is None:
                    continue
                if m.get_type() == "MISSION_ACK":
                    if m.type == 0:
                        self.mission_meta, self.mission_wps = meta, waypoints
                        return result(True, "ACCEPTED", f"Mission with {len(waypoints)} waypoints stored on the drone")
                    return result(False, "REJECTED", f"Mission refused by the flight controller (code {m.type})")
                seq = m.seq
                if 0 <= seq < len(items):
                    c, la, lo, alt = items[seq]
                    self.conn.mav.mission_item_int_send(self.sysid, 1, seq, mc.MAV_FRAME_GLOBAL_RELATIVE_ALT_INT, c, 0, 1,
                                                        0, 2, 0, float("nan"), int(la * 1e7), int(lo * 1e7), alt, 0)
                    sent.add(seq)
                    end = time.time() + 15

    @staticmethod
    def _state(t):
        m = (t.get("mode") or "").upper()
        if t.get("armed") is False:
            return "landed"
        if t.get("armed") is None:
            return None
        for keys, st in ((("RTL", "RETURN"), "rth"), (("LAND",), "landing"), (("TAKEOFF",), "takeoff"), (("AUTO", "MISSION"), "mission"),
                         (("GUIDED", "OFFBOARD"), "guided"), (("LOITER", "HOLD", "BRAKE", "POSHOLD", "POSCTL"), "hold")):
            if any(k in m for k in keys):
                return st
        return "hold"

    def snapshot(self):
        with self.lock:
            t = dict(self.t)
        con = self.connected()
        warn = []
        if t.get("battery") is not None and t["battery"] <= LOW_BATT:
            warn.append(f"Low battery {t['battery']}%")
        if not con:
            warn.append("Communication lost" if self.last_hb else "Waiting for heartbeat")
        m = self.mission_meta or {}
        return {
            "id": self.id, "name": self.id, "base": self.base, "source": self.source, "connected": con, "lastSeen": self.last_hb or None,
            "armed": t.get("armed"), "state": self._state(t), "mode": t.get("mode"), "autopilot": t.get("autopilot"), "holdReason": "",
            "battery": t.get("battery"), "timeLeftS": t.get("timeLeftS"), "alt": t.get("alt"), "speed": t.get("speed"),
            "lat": t.get("lat"), "lon": t.get("lon"), "hdg": t.get("hdg"), "wind": t.get("wind"), "signal": t.get("signal"),
            "gps": t.get("gps"), "home": t.get("home"),
            "mission": ({"caseId": m.get("caseId"), "label": m.get("label"), "wp": max(0, (t.get("wp") or 1) - 1), "count": len(self.mission_wps),
                         "progress": round(max(0, (t.get("wp") or 1) - 1) / max(1, len(self.mission_wps)), 3), "area": m.get("area"),
                         "waypoints": [[a, b] for a, b, _ in self.mission_wps]} if self.mission_wps else None),
            "camera": {"status": t.get("camera") or ("Video stream" if self.video else None), "pitch": t.get("pitch"), "yaw": t.get("yaw"),
                       "zoom": t.get("zoom"), "video": self.video, "hfov": None},
            "warnings": warn, "events": [{"t": a, "level": b, "text": c} for a, b, c in self.events[-6:]],
            "limits": {"geofenceM": MAX_RANGE_M, "maxAlt": MAX_ALT_M},
        }


def _pairs(s):
    out = {}
    for part in (s or "").replace(",", ";").split(";"):
        if "=" in part:
            k, v = part.split("=", 1)
            out[k.strip()] = v.strip()
    return out


class Fleet:
    def __init__(self):
        self.drones = {}
        self.listeners = set()
        self.lock = threading.Lock()
        self.cmdlog = []
        real = _pairs(os.environ.get("TAWQ_MAVLINK"))
        video = _pairs(os.environ.get("TAWQ_VIDEO"))
        self.real_error = None
        for did, url in real.items():
            try:
                self.drones[did] = MavDrone(did, url, video.get(did))
            except ImportError:
                self.real_error = "pymavlink is not installed (pip install pymavlink) — real drones are disabled"
            except Exception as e:
                self.real_error = f"{did}: {e}"
        sim_on = os.environ.get("TAWQ_DRONE_SIM", "1" if not real else "0") == "1"
        if sim_on:
            for name, la, lo in BASES:
                code = "".join(c for c in name if c.isalpha())[:3].upper()
                for k in (1, 2, 3):
                    did = f"{code}-{k}"
                    if did not in self.drones:
                        self.drones[did] = SimDrone(did, name, la, lo, k)
        self.sim_on = sim_on
        threading.Thread(target=self._loop, daemon=True).start()

    def info(self):
        srcs = {d.source for d in self.drones.values()}
        return {"mode": "mixed" if len(srcs) > 1 else (next(iter(srcs)) if srcs else "none"), "sim": self.sim_on, "realError": self.real_error,
                "geofenceM": MAX_RANGE_M, "maxAlt": MAX_ALT_M}

    def all(self):
        return [d.snapshot() for d in self.drones.values()]

    def command(self, did, cmd, args):
        d = self.drones.get(did)
        if not d:
            return 404, result(False, "REJECTED", "Unknown drone")
        r = d.command(cmd, args or {})
        r.update({"drone": did, "cmd": cmd})
        self._log(r)
        return 200, r

    def mission(self, did, wps, meta):
        d = self.drones.get(did)
        if not d:
            return 404, result(False, "REJECTED", "Unknown drone")
        try:
            wps = [(float(a), float(b), float(c)) for a, b, c in wps]
        except (TypeError, ValueError):
            return 400, result(False, "REJECTED", "Waypoints must be [lat, lon, alt]")
        r = d.upload_mission(wps, meta or {})
        r.update({"drone": did, "cmd": "upload_mission"})
        self._log(r)
        return 200, r

    def _log(self, r):
        with self.lock:
            self.cmdlog.append(r)
            self.cmdlog = self.cmdlog[-100:]
        self._push({"type": "cmd", "result": r})

    def _push(self, obj):
        msg = json.dumps(obj, ensure_ascii=False)
        for q in list(self.listeners):
            try:
                q.put_nowait(msg)
            except Exception:
                pass

    def _loop(self):
        last, sent, full_at = time.time(), {}, 0
        while True:
            time.sleep(0.2)
            now = time.time()
            dt, last = now - last, now
            for d in self.drones.values():
                if isinstance(d, SimDrone):
                    d.tick(dt)
            if not self.listeners or now - getattr(self, "_pushed", 0) < 0.5:
                continue
            self._pushed = now
            full = now - full_at > 10
            if full:
                full_at = now
            out = []
            for d in self.drones.values():
                s = d.snapshot()
                key = json.dumps({k: v for k, v in s.items() if k != "lastSeen"}, sort_keys=True)
                if full or sent.get(d.id) != key:
                    sent[d.id] = key
                    out.append(s)
            if out:
                self._push({"type": "telemetry", "drones": out, "t": now})


FLEET = None


def fleet():
    global FLEET
    if FLEET is None:
        FLEET = Fleet()
    return FLEET
