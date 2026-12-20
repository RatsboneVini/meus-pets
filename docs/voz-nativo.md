# Registro por voz: o que muda no app nativo

Hoje (PWA, v78) a voz funciona assim:

| Situação | PWA (agora) | App nativo (futuro) |
|---|---|---|
| App aberto, tela ligada | "Escuta ligada" em Ajustes: o microfone espera "voz pet" e abre o registro por voz | Igual, sem o bip do Android a cada reinício |
| App fechado | Atalho no ícone (segurar o ícone → "Voz Pet") abre direto no microfone | Atalho do ícone + Assistente/Siri ("Ok Google, voz pet"; "E aí Siri, voz pet") |
| Tela bloqueada | Não funciona (o navegador para o microfone) | Android: serviço em primeiro plano com palavra de ativação no aparelho. iPhone: só por Siri/Atalhos (a Apple não deixa app escutar sempre) |

## Para o nativo
- Palavra de ativação no próprio aparelho (sem mandar áudio para fora): Porcupine (Picovoice) ou openWakeWord, treinando "voz pet" e as frases de `voz-frases.js` de cada idioma.
- Android: Foreground Service com notificação fixa "Escutando voz pet" (exigência do Android 14+ para microfone em segundo plano).
- iPhone: App Intents / Atalhos da Siri com a frase "Voz Pet" e "salvar dados".
- O entendimento das frases (`vozEntender` em voz.js) pode ser reaproveitado igual.
- Regra que continua: todo idioma do app tem "voz pet" e "salvar dados" em `voz-frases.js` (o teste `node ferramentas/testar-voz.js` confere).
