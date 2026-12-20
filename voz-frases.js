/* Meus Pets · Frases da voz nos idiomas do app (hoje: Português do Brasil e Inglês)
   - wake: frase de ativação ("voz pet"), usada na Escuta ligada. A 1ª de cada idioma é a que aparece na tela.
   - save: frase para salvar sem tocar ("salvar dados"), dita no fim da frase. A 1ª é a que aparece na dica.
   As outras são variações de como o reconhecimento de voz costuma escrever a mesma coisa.
   O app aceita as frases de qualquer idioma (quem fala "voz pet" com o app em inglês também é atendido).

   REGRA: um idioma novo só entra no app com as duas frases aqui (wake e save).
   O teste `node ferramentas/testar-voz.js` falha se algum idioma de i18n.js ficar sem elas.
   A dica "Dica: termine a frase com “salvar dados”…" do dicionário i18n/<idioma>.js deve usar a 1ª frase de save. */
window.VZ_FRASES = {
  'pt-BR': { wake: ['voz pet', 'vós pet', 'vos pet', 'voz pé', 'voz pets', 'voz peti', 'boz pet', 'vou spet', 'voz bet', 'vozpet'], save: ['salvar dados', 'salva dados', 'salve dados', 'salvar os dados', 'salvar meus dados', 'pode salvar os dados', 'pode salvar dados', 'gravar dados', 'guardar dados'] },
  en: { wake: ['voice pet', 'voz pet', 'vos pet', 'boss pet', 'voice pat', 'voice pets', 'voicepet'], save: ['save data', 'save the data', 'save my data', 'safe data'] }
};
