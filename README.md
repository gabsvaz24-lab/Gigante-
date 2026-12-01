# FPS V0.1 — Protótipo 3D para Android

Jogo de tiro em primeira pessoa no navegador (HTML5 + CSS3 + JavaScript + Three.js r128). Sem build, sem servidor.

## Arquivos
- `index.html` — estrutura, HUD, telas e carregamento do Three.js (CDN).
- `style.css` — layout responsivo e controles de toque.
- `game.js` — todo o jogo, dividido em classes: `CFG`, `Input`, `World`, `Player`, `Weapon`, `Target`, `UI`, `Game`.

## Controles
- Esquerda da tela: joystick (arraste). Empurre até o limite para correr.
- Direita da tela: arraste para olhar. Também dá para mirar arrastando sobre o botão FOGO.
- FOGO (segure para automático), R recarrega, ▲▲ corre (segure), ⏸ pausa, ⟲ reinicia.
- Teclado (teste no PC): WASD, Shift, Espaço, R; mouse arrastando para olhar.

## Como jogar
Cidade fictícia 3×3 quadras. Alvos amarelos (parados), azuis (patrulham) e vermelhos (patrulham e **atiram** em você). Cabeça = 50 de dano, corpo = 25. Cada abate dá munição e um pouco de vida.

## Publicar no GitHub Pages (pelo celular)
1. No GitHub (navegador ou app), crie um repositório público, ex.: `fps-v01`.
2. **Add file → Upload files**, envie `index.html`, `style.css`, `game.js`, `README.md` e confirme (Commit).
3. **Settings → Pages → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. Aguarde 1–2 min e abra `https://SEU-USUARIO.github.io/fps-v01/`.

Uso offline/sem CDN: baixe `three.min.js` (r128), envie ao repositório e troque a tag `<script>` do CDN em `index.html` por `<script src="three.min.js"></script>`.

## Lista de testes no Android
- [ ] Página abre e o menu aparece com a cidade girando ao fundo.
- [ ] INICIAR entra em tela cheia/horizontal (se o navegador permitir).
- [ ] Joystick move frente/trás/lados; empurrar ao máximo corre.
- [ ] Arrastar à direita gira a câmera sem rolar a página.
- [ ] Mover e olhar ao mesmo tempo (multitoque) funciona.
- [ ] FOGO atira, gasta munição e dá hitmarker ao acertar alvo.
- [ ] Munição zera → recarrega sozinha; R recarrega manualmente.
- [ ] Prédios e caixotes bloqueiam o jogador e os tiros.
- [ ] Alvos vermelhos causam dano; barra de vida cai; vida 0 → FIM DE JOGO.
- [ ] Pausa, continuar, reiniciar e voltar ao menu funcionam.
- [ ] Bloquear a tela/trocar de app pausa o jogo.
- [ ] FPS estável (anote o modelo do aparelho se travar).

## Limitações conhecidas (V0.1)
- Não foi testado em navegador/aparelho real por quem gerou o código; apenas verificação de sintaxe. Espere pequenos ajustes (sensibilidade, tamanho de botões).
- Precisa de internet na 1ª carga (Three.js via CDN).
- Sem sombras, texturas, mapa simplificado, equipes, territórios, IA avançada, som elaborado (só bipes) nem VR.
- IA dos alvos é básica: sem desvio dinâmico de obstáculos além das ruas pré-definidas.
- Orientação horizontal bloqueada só onde o navegador permitir.

## Próximos passos
1. Ajustar controles/desempenho após testes no Android.
2. V0.2: mapa simplificado, equipes A/B com limite de integrantes, zonas de captura e pontuação territorial.
3. IA com estados (patrulha/alerta/combate) e cobertura; módulo `AI` separado.
4. Veículos, múltiplas armas, texturas leves.
5. Multiplayer (servidor/WebRTC) e WebXR para VR.
