# Meus Pets 🐾

App gratuito para monitorar, registrar e cuidar dos pets. Funciona no celular e no computador, pode ser instalado na tela inicial e funciona offline.

- Pets: foto, nome, raça, sexo, nascimento e idade
- Peso com histórico e gráfico
- Vacinas, medicamentos, alimentação, saúde e cuidados (banho, antipulgas, vermífugo…)
- Agenda com lembretes (e envio para o calendário do celular)
- Gastos por categoria e por pet, com exportação para planilha
- Documentos (carteirinha, receitas, exames, fotos)
- Registro por voz: fale "Malfoy tomou o vermífugo hoje" e o formulário abre preenchido para conferir; termine com "salvar dados" para salvar sem tocar; com a Escuta ligada (Ajustes), diga "voz pet"; atalho "Voz Pet" no ícone. Frases por idioma (pt-BR e en) em voz-frases.js (voz.js; teste com `node ferramentas/testar-voz.js`)

Os dados ficam salvos só no aparelho (sem conta, sem servidor). Use **Ajustes → Exportar backup** para guardar uma cópia ou passar de um aparelho para outro.

Site estático puro (HTML, CSS e JavaScript), sem etapa de build.
