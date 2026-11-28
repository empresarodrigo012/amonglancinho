# LANCHINHO – Mistérios no espaço (Etapa 1: fundação jogável)

Jogo multiplayer de dedução social para navegador (PC e celular). Esta etapa entrega: menu, oito protagonistas,
guarda-roupa com pré-visualização, criação de salas por código e lobby com até 10 jogadores em tempo real.

## Arquitetura
- **Servidor oficial**: `rooms.py` guarda e valida o estado das salas; `app.py` (Flask + Flask-SocketIO) só expõe páginas, API e eventos.
  Os navegadores pedem mudanças e recebem o estado resultante (`room_state`); nenhum cliente decide nada sozinho.
- **Catálogo único** em `static/data/catalog.json`: o servidor valida a aparência com a mesma lista que a interface usa.
- **Personagens em SVG** (`static/js/avatar.js`): sem imagens, leves e nítidos em qualquer tela. Uniformes de futebol usam só combinações de cores.
- **Sem frameworks pesados**: JavaScript puro no navegador; Socket.IO em modo `threading` (sem eventlet/gevent).
- **Reconexão**: cada aparelho tem um identificador anônimo; se a conexão cair, a vaga é mantida por 8 segundos.

## Estrutura
```
lanchinho/
├── app.py              servidor Flask + eventos Socket.IO
├── rooms.py            estado e regras das salas (sem Flask, testável)
├── requirements.txt
├── render.yaml         publicação no Render
├── templates/          base.html, index.html (menu), lobby.html, _studio.html (personalização)
├── static/css/style.css
├── static/js/          avatar.js, common.js, studio.js, menu.js, lobby.js
├── static/data/catalog.json
└── tests/test_rooms.py
```
As pastas `characters/`, `outfits/`, `maps/`, `sounds/`, `icons/` e `database/` serão criadas quando houver conteúdo para elas
(mapas na Etapa 2, sons na Etapa 4). O SQLite não é necessário nesta etapa: o perfil fica no aparelho e as salas vivem na memória.

## Rodar no VS Code
Requer Python 3.10 ou superior. No terminal integrado, dentro da pasta `lanchinho`:
```
python -m venv .venv
.venv\Scripts\activate            # Windows   (Mac/Linux: source .venv/bin/activate)
pip install -r requirements.txt
python app.py
```
Abra http://localhost:5000. Para testar com amigos na mesma rede Wi-Fi, abra `http://IP-DO-SEU-PC:5000` no celular
(descubra o IP com `ipconfig` ou `ifconfig`; libere a porta 5000 no firewall se pedir).
O cliente Socket.IO é carregado de uma CDN, então é preciso internet.

## Publicar no Render
1. Envie a pasta para um repositório no GitHub.
2. No Render: New > Blueprint e escolha o repositório (usa o `render.yaml`), ou crie um Web Service manual com
   build `pip install -r requirements.txt` e start `gunicorn --workers 1 --threads 100 app:app`.
3. Mantenha **1 worker**: as salas ficam na memória do processo. No plano gratuito o serviço dorme após inatividade e as salas são perdidas.

## Testes
```
python -m unittest discover -s tests
```

## Partida jogável — Estação Nebulosa

A versão inclui um primeiro mapa multiplayer com movimentação sincronizada:
- Crie uma sala e convide pelo código ou link.
- Entre com pelo menos 2 jogadores.
- O anfitrião inicia a partida pelo lobby.
- O servidor sorteia um impostor e informa o papel individualmente.
- WASD/setas no computador e direcional na tela em dispositivos móveis.
- O mapa inicial é a Estação Nebulosa — Setor 07, com setores, corredores e tubulações.

### Executar localmente
```bash
pip install -r requirements.txt
python app.py
```
Abra `http://localhost:5000`. Para jogar com amigos na mesma rede, use o IP local do computador servidor e permita a porta 5000 no firewall.

### Testes
```bash
python -m unittest discover -s tests
```

Esta é a primeira versão jogável: reuniões, denúncias, tarefas, sabotagens, colisões detalhadas e uso funcional dos dutos ainda são etapas futuras.
