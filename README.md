# Arena Zero — protótipo 0.1

Primeira base do FPS multiplayer: salas privadas por código, limite de 4 jogadores e sincronização básica de posição/rotação.

## Rodar no computador
1. Instale Node.js 18 ou superior.
2. No terminal, dentro desta pasta, execute: `npm install`
3. Execute: `npm start`
4. Abra `http://localhost:3000` em dois navegadores/dispositivos na mesma rede para testar localmente.

## Publicar online
O servidor Node precisa ficar hospedado para amigos em redes diferentes entrarem. Publique esta pasta em um serviço que aceite Node.js (por exemplo, Render), usando:
- Build command: `npm install`
- Start command: `npm start`

Depois, compartilhe o endereço público. Um jogador cria a sala e envia o código ao amigo.

## Controles
- PC: WASD ou setas para mover; clique na tela e mouse para olhar.
- Celular: controle de toque básico na tela.

## Limitações desta versão
Este é o primeiro protótipo: ainda não há disparos, dano, vida, respawn, áudio ou sistema de partidas completo. A sincronização atual cobre movimento e presença na sala. O próximo passo é testar a conexão hospedada e então implementar as mecânicas restantes.
