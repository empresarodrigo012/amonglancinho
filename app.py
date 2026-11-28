"""Servidor do LANCHINHO: Flask (páginas e API) + Flask-SocketIO (tempo real)."""
import os

from flask import Flask, jsonify, render_template, request
from flask_socketio import SocketIO, emit, join_room, leave_room

from rooms import CATALOG, RoomError, RoomManager, sanitize_profile

app = Flask(__name__)
app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev-lanchinho")
# Modo "threading": leve, sem eventlet/gevent, funciona local e no Render (gunicorn --threads).
socketio = SocketIO(app, async_mode="threading")
rooms = RoomManager()
GRACE_SECONDS = 8  # tempo para reconectar (ex.: troca de rede no celular) antes de sair da sala


def _client_id(data):
    cid = (data or {}).get("client_id")
    return cid if isinstance(cid, str) and 8 <= len(cid) <= 64 else None


# ---- páginas e API HTTP ------------------------------------------------
@app.get("/")
def index():
    return render_template("index.html", max_players=CATALOG["maxPlayers"])


@app.get("/sala/<code>")
def lobby(code):
    return render_template("lobby.html", code=code.upper()[:8])


@app.get("/partida/<code>")
def game(code):
    return render_template("game.html", code=code.upper()[:8])

@app.get("/health")
def health():
    return "ok"


@app.get("/api/rooms/<code>")
def room_info(code):
    return jsonify(rooms.info(code.upper()))


@app.post("/api/rooms")
def create_room():
    data = request.get_json(silent=True) or {}
    cid = _client_id(data)
    if not cid:
        return jsonify(erro="identificador inválido"), 400
    return jsonify(code=rooms.create(cid, public=bool(data.get("public"))))


@app.post("/api/quick")
def quick_room():
    cid = _client_id(request.get_json(silent=True))
    if not cid:
        return jsonify(erro="identificador inválido"), 400
    return jsonify(code=rooms.quick(cid))


# ---- eventos Socket.IO ---------------------------------------------------
@socketio.on("join")
def on_join(data):
    data = data if isinstance(data, dict) else {}
    cid, code = _client_id(data), str(data.get("code", "")).upper()
    if not cid:
        return emit("join_error", {"motivo": "identificador_invalido"})
    try:
        snap, pid = rooms.join(code, cid, request.sid, sanitize_profile(data))
    except RoomError as e:
        return emit("join_error", {"motivo": e.code})
    join_room(code)
    emit("joined", {"pid": pid, "code": code})  # só para quem entrou
    role = rooms.role_for(request.sid)
    if role:
        emit("your_role", {"role": role})
    emit("room_state", snap, to=code)           # para todos da sala


@socketio.on("update_profile")
def on_update_profile(data):
    try:
        snap = rooms.update_profile(request.sid, sanitize_profile(data))
    except RoomError as e:
        return emit("join_error", {"motivo": e.code})
    emit("room_state", snap, to=snap["code"])


@socketio.on("start_game")
def on_start_game():
    try:
        snap, roles = rooms.start_game(request.sid)
    except RoomError as e:
        emit("game_error", {"motivo": e.code})
        return
    emit("room_state", snap, to=snap["code"])
    for player_sid, role in roles.items():
        socketio.emit("your_role", {"role": role}, to=player_sid)
    socketio.emit("game_started", {"code": snap["code"]}, to=snap["code"])

@socketio.on("move")
def on_move(data):
    data = data if isinstance(data, dict) else {}
    try:
        snap = rooms.move(request.sid, data.get("x"), data.get("y"))
    except RoomError:
        return
    emit("game_state", snap, to=snap["code"])

@socketio.on("leave")
def on_leave():
    res = rooms.leave(request.sid)
    if res:
        code, snap = res
        leave_room(code)
        if snap:
            emit("room_state", snap, to=code)


def _grace_then_leave(code, cid):
    socketio.sleep(GRACE_SECONDS)
    res = rooms.expire(code, cid)
    if res and res[1]:
        socketio.emit("room_state", res[1], to=res[0])


@socketio.on("disconnect")
def on_disconnect(*_):
    res = rooms.disconnect(request.sid)
    if res:
        code, cid = res
        snap = rooms.snapshot(code)  # mostra o jogador como "reconectando"
        emit("room_state", snap, to=code)
        socketio.start_background_task(_grace_then_leave, code, cid)


if __name__ == "__main__":
    # Local: python app.py  ->  http://localhost:5000
    socketio.run(app, host="0.0.0.0", port=int(os.environ.get("PORT", 5000)),
                 debug=True, allow_unsafe_werkzeug=True)
