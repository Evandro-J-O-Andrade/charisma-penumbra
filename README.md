# Charisma — O Lobo da Penumbra

RPG de navegador em português. Um feitiço prendeu Charisma no corpo do lobo. Angel e Yasmin Lorena guardam seu nome humano, e a gravação de Hyein é a primeira pista para encontrar Danielle.

## Jogar

Abra `Charisma-Penumbra.html` no navegador. História, Grupo e Sobrevivência lateral funcionam offline. Toque em **Ativar som** para ouvir os ataques e o Coro dos Cinco. Na tela de entrada, escolha uma modalidade e uma origem. Após libertar Danielle no Bastião, sua origem no Teatro da Aurora fica disponível.

| Modalidade | Como funciona |
| --- | --- |
| História | Jornada solo. Cada personagem começa em um mapa próprio, com uma pista pessoal e um espaço de salvamento. |
| Grupo | Uma pessoa controla o líder e dá ordens às companheiras. R troca de líder, T seleciona apoio, V pede a habilidade. |
| Sobrevivência | Câmera lateral, terreno percorrível, ondas de inimigos e magia pessoal. Setas movem, para cima pula, F dispara e X usa magia. |
| Sobrevivência online | Duas pessoas entram por um código e enfrentam a mesma arena. Inicie o servidor Node para habilitar as salas. |

Na campanha, **E** conversa e abre portas e baús. Ilara vende armas e procura um meteorito. Celso precisa que uma carta chegue a Maia. **1–9** conjuram elementos. No mobile, deite o aparelho e ajuste a câmera no diário. O joystick e os botões de ação aceitam toques simultâneos.

## Executar e reconstruir

O servidor entrega o jogo e sincroniza as salas. Com Node instalado, execute `node server/server.mjs` na raiz do repositório. Abra o endereço e a porta informados pelo servidor. Para dois aparelhos na mesma rede, use no segundo o IP local do computador na mesma porta. Na internet, ambos precisam abrir o mesmo endereço público do servidor.

Para reconstruir o HTML depois de editar `src/`, execute `python3 src/build.py`. Os sprites, mapas, diálogos, controles e a composição vocal estão nos fontes. O protótipo Godot está em `godot/`; os roteiros e a folha de sprites ficam em `docs/`.

## Histórico

As tags `prototipo-godot`, `aventura`, `web`, `festival`, `equipe`, `palco-lunar` e `penumbra` preservam as edições anteriores. Na versão atual, o arquivo jogável e o servidor ficam na raiz e em `server/`, respectivamente.
