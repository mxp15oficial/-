# Vértice Online City

Protótipo jogável de mundo aberto no navegador, com cidade procedural, veículos, cidadãos, rebeldes, polícia e reputação.

## Rodar

```bash
npm install
npm run dev
```

Abra `http://localhost:5173/`.

## Controles

- `Setas`: mover no computador
- `Mouse`: clicar no mapa para caminhar até o destino
- `E`: entrar ou sair de um veículo próximo
- `Space`: ação; dentro do carro aumenta o nível de procurado
- `R`: voltar ao ponto seguro

No celular, arraste o analógico virtual no canto inferior esquerdo.

## Atividades

No painel dentro do mapa, o jogador pode comprar roupas e comida, trabalhar na área rural, visitar uma gangue ou tentar um roubo ao banco. Roubar veículos com `E` e usar `Space` gera dinheiro, mas aumenta o alerta policial e reduz a reputação. A cidade tem regiões originais inspiradas em cidades urbanas e rurais; não reproduz o mapa de GTA San Andreas.

O HUD simula a sala online e o fluxo de punição por detenção. A próxima etapa para multiplayer real é conectar o estado dos jogadores a um servidor WebSocket ou backend de salas.
# -