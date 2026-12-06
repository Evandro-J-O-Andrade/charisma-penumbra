# Vigília a dois

Arena lateral cooperativa para dois navegadores. Cada jogador controla seu personagem e os dois precisam derrotar quinze feras. Os outros modos rodam offline.

## No computador e no Wi-Fi

Com Node 20 ou superior, rode estes comandos na raiz do projeto:

```sh
python3 src/build.py
node server/server.mjs
```

Abra `http://localhost:3000` no computador. No celular conectado ao mesmo Wi-Fi, abra `http://IP-DO-COMPUTADOR:3000`. O firewall precisa permitir acesso à porta usada. Cada pessoa escolhe seu personagem e abre **Vigília a dois** na seleção de expedições. A primeira cria a sala e passa o código de seis caracteres à outra. Durante uma interrupção breve de conexão, a partida pausa enquanto os clientes reconectam. Fechar a aba e abrir outra inicia uma nova sessão.

Setas ou A/D movem, ↑ ou W salta, e Espaço atira. Os botões aceitam toques simultâneos. A recompilação é dispensável se o HTML distribuído estiver na raiz. O processo respeita a variável de ambiente `PORT`.

## Na Internet pelo plano gratuito

O arquivo `render.yaml` descreve um Web Service Node de **uma instância**, com servidor e jogo no mesmo endereço. Importe este repositório como Blueprint no painel da Render, confira que o plano selecionado é **Free** e conclua a implantação na sua conta. Compartilhe o endereço HTTPS fornecido. A hospedagem gratuita pode adormecer por inatividade e tem cotas. Consulte a documentação da [Render](https://render.com/docs/free).

O servidor mantém as salas em memória e calcula movimentos, vida, ataques e pontuação para os dois aparelhos. Cada jogador envia comandos por HTTP; as posições do grupo chegam por uma conexão contínua de eventos (SSE). Reiniciar o serviço encerra as salas. Banco de dados passa a ser útil para contas, rankings ou progresso compartilhado que precise sobreviver ao reinício.

## Verificação

```sh
node server/test.mjs
```

O teste abre duas conexões de jogador, transmite comandos distintos e confere nas duas telas o estado da mesma arena, além da pausa e retomada ao perder conexão.
