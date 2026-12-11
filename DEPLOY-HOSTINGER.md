# Deploy na Hostinger (Node.js web app, hPanel)

## Gerar o pacote

```bash
npm run package:hostinger   # gera deploy/poker-planning.zip
```

Faça upload do zip no hPanel (ou conecte o repositório).

## Configuração no hPanel

| Campo | Valor |
|---|---|
| Framework preset | **Express** (ou **Other**) |
| Build command | `npm run build` |
| Start command | `npm start` |
| Versão do Node | **20** ou **22** |

O app escuta em `process.env.PORT`, definido pela Hostinger.

## Variáveis de ambiente

| Variável | Valor | Observação |
|---|---|---|
| `NODE_ENV` | `production` | Obrigatória. |
| `NEXT_PUBLIC_SOCKET_POLLING_ONLY` | `true` | **Recomendado na Hostinger** (WebSocket de entrada é bloqueado). Força o Socket.io a usar só HTTP long-polling, sem tentativas de upgrade que falham. **Exige rebuild** (valor embutido no build). |
| `NEXT_PUBLIC_HOST` | URL | Opcional. Só se o Socket.io estiver em outra origem; sem ela, conecta na mesma origem da página. **Exige rebuild.** |

## Avisos importantes

- **Use só um host.** Escolha `www.seudominio.com` **ou** `seudominio.com` e redirecione o outro (301). As salas ficam na memória de um único processo; misturar hosts quebra a sessão (cookies/origem diferentes, polling em outra origem).
- **Restart ou redeploy zera todas as salas.** Não há persistência: qualquer reinício do processo apaga as sessões em andamento.
- Requests são cortados em 120 s. O long-polling do Socket.io usa ciclos menores (~25 s por padrão), então não é afetado.
