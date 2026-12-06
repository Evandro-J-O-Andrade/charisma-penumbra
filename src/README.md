# Charisma · O Lobo da Penumbra

Abra **Charisma-Penumbra.html** no navegador. O jogo roda offline. Para reconstruir o HTML editável, execute `python build.py` dentro da pasta `src`.

## O homem no espelho

Charisma era humano. Um feitiço o prendeu ao corpo de um lobo da penumbra. As princesas Angel e Yasmin Lorena estão nas mãos dos inimigos e conhecem o caminho para desfazer a maldição. O diário mostra a próxima pista e o inventário acompanha as moedas e a arma equipada. Use **E** diante de portas, baús e personagens.

**Tela cheia** amplia o jogo. **Ativar som** habilita as vozes de ataque e o refrão cantado da magia coletiva. A música e as quatro vozes sintetizadas foram criadas para esta aventura de fã.

| Personagem | Afinidade | Uso em combate |
|---|---|---|
| Charisma | Penumbra | Guarda, uivo e magia de sombra |
| Hanni | Água | Cura solicitada ou socorro quando toda a equipe está em perigo |
| Minji | Fogo | Percussão de impacto e combate de perto |
| Haerin | Terra | Proteção, runas e abertura do arco |
| Hyein | Vento | Ataques a distância e eco cortante |

As áreas de impacto das magias inimigas aparecem no chão antes do golpe. Saia do círculo ou erga a guarda. **R** troca de líder, **T** escolhe o apoio e **V** pede a habilidade dele. Use **X** perto de um mestre ou de um inimigo de elite para conjurar o Coro dos Cinco. O grupo também tenta conjurá-lo sozinho quando o confronto se prolonga. Os cinco precisam estar perto do alvo, de pé e com energia.

## Capítulo I — A Luz de Freixo Baixo

Quando o altar da vila apaga, os moradores culpam o lobo que jurou protegê-los. A faroleira Nara viu alguém desviar os espelhos e confia ao Charisma a missão de recuperar três selos luminares. Na floresta, chacais e sussurros saídos da névoa guardam as trilhas. Nas ruínas, o Veado de Vidro guarda o altar. A luz que sai dele aponta para a capital.

O ferreiro Bento tem uma missão paralela com duas ervas. Lia recupera a sua vitalidade e sua energia na hospedaria. A vitória principal acontece ao voltar para Nara com o altar aceso. A capital é o destino sugerido para um capítulo futuro.

| Controle | Ação |
|---|---|
| WASD ou setas | Andar pelo mapa |
| E | Conversar ou passar para outra área |
| F | Ataque de perto na direção do líder |
| Espaço | Guarda de Obsidiana, bloqueio temporário |
| C | Projétil lunar ou ativação do altar |
| Q | Sabedoria, revela itens próximos e abre o arco com os três selos |
| H | Poção |

O jogo salva missões, XP e inventário no navegador quando permitido. Ao reabrir, a sessão começa na vila. Os botões da interface oferecem os mesmos poderes e direcionais em telas sensíveis ao toque.

## Arquivos

- `index.html` e `game.css` montam mapa, controles e diário.
- `game.js` contém mapas, missões, diálogos, inimigos e combate.
- `assets/` contém os sprites do Charisma, o ciclo vertical e as artes de personagens.


## Festival dos Ecos

Entre na praça sul de Freixo Baixo e fale com Hanni. Hanni, Minji, Haerin e Hyein vivem versões fictícias desta aventura musical. Use E para conversar e 1, 2 e 3 para repetir as sequências, ou escolha os botões na tela. O prêmio da primeira vitória é 25 XP.

Clique em **Ativar som** para ouvir a faixa instrumental original **Luzes de Freixo** e os efeitos de passos, guarda, garra, projétil, Sabedoria, impacto, coleta e vitória. O desafio mantém indicações visuais quando o áudio está desligado. Sons são sintetizados por `festival.js`, e os retratos ficam em `assets/`.

## Equipe dos Ecos

Na floresta e no santuário, **R** alterna a personagem que você controla. Clique em um nome para assumir diretamente. **T** escolhe um apoio e **V** pede sua habilidade pessoal. **G** usa a habilidade pessoal de quem você controla. Cada personagem mantém sua própria posição, vitalidade, energia e recarga. Quem chega a zero pode ser reanimado por Luz ou pelo canto de Hanni. A derrota da equipe leva todos à hospedaria.

| Tecla | Elemento | Efeito |
|---|---|---|
| 1 | Brasa | Explosão em área ao redor do inimigo mais próximo |
| 2 | Maré | Cura o aliado vivo mais ferido ao alcance |
| 3 | Vento | Afasta o inimigo e causa dano |
| 4 | Rocha | Protege o conjurador |
| 5 | Raio | Salta do primeiro alvo para um segundo |
| 6 | Gelo | Interrompe monstros comuns |
| 7 | Luz | Reanima um aliado caído ou cura |
| 8 | Sombra | Drena vida se o golpe penetrar a defesa |
| 9 ou G | Lua | Uivo de Charisma, canto de Hanni, quebra-guarda de Minji, acorde do arco de Haerin ou eco cortante de Hyein |

Hanni cura sob comando e age por conta própria quando todos correm risco de cair, Minji entra no corpo a corpo e quebra a guarda do mestre, Haerin ataca de média distância e Hyein mantém alcance maior. No arco, reúna os três selos e conjure a habilidade de Haerin. Cada magia custa uma unidade de energia. Ative o som para ouvir o timbre das personagens e o uivo de Charisma.

As regras e a inteligência dos companheiros ficam em `party.js`. O desenho das animações usa `band-art.js` e as folhas em `assets/band-*.webp`.
