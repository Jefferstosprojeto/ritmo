# Ritmo

Timer de treino instalável no celular (PWA), sem conta, sem anúncio e sem servidor.

**Abrir:** https://jefferstosprojeto.github.io/ritmo/

**Manual de uso:** https://jefferstosprojeto.github.io/ritmo/manual.html (também em Ajustes → Manual de uso)

## Funções
- **Meus timers**, **Modelos** e **Ajustes**, como num app de timer de treino
- Timers ilimitados: preparar, séries com intervalos, rondas, ciclos, descanso entre ciclos e relaxar
- Cor e som próprios em cada intervalo; tempos escolhidos em roletas
- Botão + com Tabata, Rondas, Cronômetro e Personalizado
- 34 modelos em 8 categorias, com busca
- Player em tela cheia na cor do intervalo, com faixa "a seguir", rondas e ciclos restantes. Abre parado: editar timer, editar sons e ver intervalos antes de começar
- Cronômetro com preparo e sinal a cada volta
- 22 sons próprios com pré-escuta; volume geral, do som e da voz; voz em português com nome do intervalo, "faltam 10 segundos" e metade; contagem 3-2-1, tique-taque e vibração
- Tema Clássico (amarelo, verde e vermelho) ou Verde e branco (cores do Vitória de Setúbal)
- Formatos 00:00, 0:00.0 e 00:00.00; cores suaves; flash da tela; abrir o último timer
- Compartilhar timer por link (sem servidor) e importar
- Diário com meta semanal, retomada de treino interrompido, backup em arquivo e uso offline

## Atalho no celular
- **iPhone:** abra o link no Safari → Compartilhar → Adicionar à Tela de Início
- **Android:** abra no Chrome → menu → Instalar app

## Limites
Com a tela bloqueada, o tempo continua certo, mas o sistema pode pausar sons e voz. O app mantém a tela acesa durante o treino.

## Desenvolvimento
`npm test` roda os testes do motor. `python -m http.server` serve o app.
Ao mudar arquivos, troque `VERSION` em `sw.js`.

Código, visual, ícone e sons são próprios.
