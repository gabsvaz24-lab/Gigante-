Alterações — FPS V0.1 (estabilização)
Base preservada: V0.1 atual (game.js original em /backup-original). Crie a tag v0.1-preservada no GitHub antes de aplicar.

game.js (21 linhas alteradas)
Sensibilidade configurável: controle deslizante na pausa, salvo no aparelho (localStorage).
Perda/recuperação de contexto WebGL: pausa o jogo, avisa o jogador e não renderiza enquanto perdido.
HUD: só atualiza o DOM quando vida, munição ou pontuação mudam.
Tela cheia e bloqueio de orientação em blocos separados (uma falha não impede a outra).
index.html
Controle de sensibilidade na tela de pausa (nada removido).
Novo: netlify.toml
Publicação estática, diretório ".", sem comando de build.
PENDENTE
style.css: no repositório está como style.css.zip, então o CSS não carrega. Extraia e envie style.css na raiz. Não recriei o arquivo para não alterar a identidade visual.
Nenhum teste em aparelho Android foi executado (só node --check no game.js).
