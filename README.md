# Ritmo

Timer de treino instalável no celular (PWA), sem conta, sem anúncio e sem servidor.

**Abrir:** https://jefferstosprojeto.github.io/ritmo/

## Funções
- Treinos ilimitados com preparo, rounds, intervalos com nome e tempo próprios, repetições, ciclos, descanso entre ciclos e volta à calma
- Modelos: Tabata, HIIT, circuito, boxe, EMOM e pirâmide
- Player com tempo gigante, próximo intervalo, repetições e ciclos restantes, pausa, avançar e voltar, retrato e paisagem
- Sons, contagem 3-2-1, tique, voz em português, aviso de metade, flash e vibração
- Retoma um treino interrompido
- Cronômetro com voltas
- Diário com meta semanal
- Backup em arquivo
- Funciona offline

## Atalho no celular
- **iPhone:** abra o link no Safari → Compartilhar → Adicionar à Tela de Início
- **Android:** abra no Chrome → menu → Instalar app

## Limites
Com a tela bloqueada, o tempo continua certo, mas o sistema pode pausar sons e voz. O app mantém a tela acesa durante o treino.

## Desenvolvimento
`npm test` roda os testes do motor. `python -m http.server` serve o app.
Ao mudar arquivos, troque `VERSION` em `sw.js`.

Código, visual, ícone e sons são próprios.
