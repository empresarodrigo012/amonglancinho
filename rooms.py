"""Estado oficial das salas do LANCHINHO.

Este módulo não conhece Flask nem Socket.IO: só guarda e valida o estado.
O servidor (app.py) é a única fonte de verdade; os navegadores apenas pedem
mudanças e recebem o estado resultante.
"""
import json
import re
import secrets
import threading
import time
from pathlib import Path

# O catálogo (personagens, cabelos, roupas...) é compartilhado com o navegador,
# assim a validação do servidor e a interface usam exatamente a mesma lista.
CATALOG = json.loads(
    (Path(__file__).parent / "static" / "data" / "catalog.json").read_text("utf-8")
)
MAX_PLAYERS = CATALOG["maxPlayers"]
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # sem 0/O, 1/I para evitar confusão
CODE_LEN = 5
EMPTY_ROOM_TTL = 600  # segundos até apagar uma sala criada e nunca usada
HEX_COLOR = re.compile(r"^#[0-9a-fA-F]{6}$")
COLOR_KEYS = ("skin", "hairColor", "c1", "c2", "accColor")
_IDS = {g: {i["id"] for i in CATALOG[g]} for g in ("hairs", "outfits", "accessories")}


class RoomError(Exception):
    """Erro de regra de negócio; `code` é enviado ao navegador."""

    def __init__(self, code):
        super().__init__(code)
        self.code = code


def sanitize_profile(data):
    """Aceita apenas valores válidos do catálogo; o resto vira o padrão do personagem."""
    data = data if isinstance(data, dict) else {}
    name = "".join(ch for ch in str(data.get("name", "")) if ch.isprintable())
    name = " ".join(name.split())[:14] or "Tripulante"
    try:
        char = int(data.get("char", 0))
    except (TypeError, ValueError):
        char = 0
    if not 0 <= char < len(CATALOG["characters"]):
        char = 0
    app = dict(CATALOG["characters"][char]["app"])
    raw = data.get("app") if isinstance(data.get("app"), dict) else {}
    for key in COLOR_KEYS:
        v = raw.get(key)
        if isinstance(v, str) and HEX_COLOR.match(v):
            app[key] = v.lower()
    for key, group in (("hair", "hairs"), ("outfit", "outfits"), ("acc", "accessories")):
        v = raw.get(key)
        if isinstance(v, str) and v in _IDS[group]:
            app[key] = v
    return {"name": name, "char": char, "app": app}


class RoomManager:
    def __init__(self):
        self._rooms = {}
        self._sids = {}  # sid -> (código, client_id)
        self._lock = threading.RLock()

    # ---- criação -------------------------------------------------------
    def _purge(self):
        now = time.time()
        for code in [c for c, r in self._rooms.items()
                     if not r["players"] and now - r["created"] > EMPTY_ROOM_TTL]:
            del self._rooms[code]

    def create(self, client_id, public=False):
        with self._lock:
            self._purge()
            while True:
                code = "".join(secrets.choice(ALPHABET) for _ in range(CODE_LEN))
                if code not in self._rooms:
                    break
            self._rooms[code] = {"code": code, "host_id": client_id, "public": bool(public),
                                 "players": {}, "created": time.time(), "started": False, "impostor": None}
            return code

    def quick(self, client_id):
        """Partida rápida: primeira sala pública com vaga, ou cria uma nova."""
        with self._lock:
            for r in self._rooms.values():
                if r["public"] and len(r["players"]) < MAX_PLAYERS:
                    return r["code"]
            return self.create(client_id, public=True)

    def info(self, code):
        with self._lock:
            r = self._rooms.get(code)
            if not r:
                return {"exists": False}
            return {"exists": True, "players": len(r["players"]), "max": MAX_PLAYERS}

    # ---- entrada e saída -----------------------------------------------
    def join(self, code, client_id, sid, profile):
        with self._lock:
            room = self._rooms.get(code)
            if not room:
                raise RoomError("nao_encontrada")
            p = room["players"].get(client_id)
            if p is None:
                if len(room["players"]) >= MAX_PLAYERS:
                    raise RoomError("cheia")
                # pid é o identificador público; client_id nunca sai do servidor.
                spawn = [(16, 22), (50, 18), (84, 22), (16, 78), (50, 80),
                         (84, 78), (42, 48), (58, 48), (35, 62), (65, 62)]
                sx, sy = spawn[min(len(room["players"]), len(spawn)-1)]
                p = {"pid": secrets.token_hex(3), "client_id": client_id, "x": sx, "y": sy}
                room["players"][client_id] = p
            elif p.get("sid"):
                self._sids.pop(p["sid"], None)  # reconexão: descarta a conexão antiga
            p.update(name=profile["name"], char=profile["char"], app=profile["app"], sid=sid,
                     x=p.get("x", 50.0), y=p.get("y", 50.0))
            self._sids[sid] = (code, client_id)
            return self.snapshot(code), p["pid"]

    def update_profile(self, sid, profile):
        with self._lock:
            ref = self._sids.get(sid)
            if not ref:
                raise RoomError("fora_da_sala")
            code, cid = ref
            self._rooms[code]["players"][cid].update(
                name=profile["name"], char=profile["char"], app=profile["app"])
            return self.snapshot(code)

    def disconnect(self, sid):
        """Conexão caiu: o jogador fica 'reconectando' até a tolerância acabar."""
        with self._lock:
            ref = self._sids.pop(sid, None)
            if not ref:
                return None
            code, cid = ref
            room = self._rooms.get(code)
            p = room and room["players"].get(cid)
            if p and p.get("sid") == sid:
                p["sid"] = None
                return code, cid
            return None

    def leave(self, sid):
        """Saída voluntária: remove na hora. Retorna (código, snapshot ou None)."""
        with self._lock:
            ref = self._sids.pop(sid, None)
            return self._remove(*ref) if ref else None

    def expire(self, code, client_id):
        """Fim da tolerância: remove o jogador só se ele continua desconectado."""
        with self._lock:
            room = self._rooms.get(code)
            p = room and room["players"].get(client_id)
            if p and p.get("sid") is None:
                return self._remove(code, client_id)
            return None

    def _remove(self, code, client_id):
        room = self._rooms.get(code)
        if not room or client_id not in room["players"]:
            return None
        del room["players"][client_id]
        if not room["players"]:
            del self._rooms[code]
            return code, None
        if room["host_id"] == client_id:  # anfitrião saiu: o mais antigo assume
            room["host_id"] = next(iter(room["players"]))
        return code, self.snapshot(code)

    # ---- visão pública -------------------------------------------------
    def snapshot(self, code):
        room = self._rooms[code]
        host = room["host_id"] if room["host_id"] in room["players"] else next(iter(room["players"]), None)
        return {
            "code": code,
            "max": MAX_PLAYERS,
            "players": [
                {"pid": p["pid"], "name": p["name"], "char": p["char"], "app": p["app"],
                 "host": cid == host, "online": p["sid"] is not None,
                 "x": p.get("x", 50.0), "y": p.get("y", 50.0)}
                for cid, p in room["players"].items()
            ],
            "started": room.get("started", False),
        }

    def start_game(self, sid):
        with self._lock:
            ref = self._sids.get(sid)
            if not ref:
                raise RoomError("fora_da_sala")
            code, cid = ref
            room = self._rooms[code]
            if room["host_id"] != cid:
                raise RoomError("somente_anfitriao")
            if len(room["players"]) < 2:
                raise RoomError("jogadores_insuficientes")
            if room.get("started"):
                return self.snapshot(code), {}
            room["started"] = True
            impostor = secrets.choice(list(room["players"].keys()))
            room["impostor"] = impostor
            roles = {p["sid"]: ("impostor" if pid == impostor else "tripulante")
                     for pid, p in room["players"].items() if p.get("sid")}
            return self.snapshot(code), roles

    def role_for(self, sid):
        with self._lock:
            ref = self._sids.get(sid)
            if not ref:
                return None
            code, cid = ref
            room = self._rooms.get(code)
            if not room or not room.get("started"):
                return None
            return "impostor" if room.get("impostor") == cid else "tripulante"

    def move(self, sid, x, y):
        with self._lock:
            ref = self._sids.get(sid)
            if not ref:
                raise RoomError("fora_da_sala")
            code, cid = ref
            room = self._rooms[code]
            if not room.get("started"):
                raise RoomError("partida_nao_iniciada")
            p = room["players"][cid]
            try:
                x, y = float(x), float(y)
            except (TypeError, ValueError):
                return self.snapshot(code)
            # Clamp server-side: clients cannot move outside the playable field.
            p["x"] = max(4.0, min(96.0, x))
            p["y"] = max(8.0, min(92.0, y))
            return self.snapshot(code)
