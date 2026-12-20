# Idiomas guardados

Dicionários prontos que **não estão no app** (decisão de 20/12/2026: por enquanto só português e inglês).
Ficam aqui para reativar no futuro, sem precisar traduzir de novo. O app não carrega nem guarda estes arquivos.

- `es.js`: espanhol, revisado com cuidado (sem revisão de nativo).
- Os outros: tradução automática, sem revisão de nativo. Não têm os textos novos do v75 em diante
  (cartão do pet, retrospectiva, guia de sintomas, aniversário, voz). Rode `node ferramentas/idiomas-faltando.js`
  depois de reativar para ver o que falta.

## Para reativar um idioma
1. Mova o arquivo para `i18n/` (ex.: `git mv i18n-guardados/fr.js i18n/`).
2. Coloque a linha do idioma em `LANGS` no `i18n.js` (lista abaixo).
3. Traduza o que faltar (`node ferramentas/idiomas-faltando.js fr`) e suba a versão do `sw.js`.

## Linhas de LANGS (código, nome no idioma, formato de data)
```
    ['pt-BR', 'Português (Brasil)', 'pt-BR'],
    ['en', 'English', 'en-US'],
    ['es', 'Español', 'es-ES'],
    ['id', 'Bahasa Indonesia', 'id-ID'],
    ['ms', 'Bahasa Melayu', 'ms-MY'],
    ['jv', 'Basa Jawa', 'jv-ID'],
    ['su', 'Basa Sunda', 'su-ID'],
    ['de', 'Deutsch', 'de-DE'],
    ['fil', 'Filipino', 'fil-PH'],
    ['fr', 'Français', 'fr-FR'],
    ['it', 'Italiano', 'it-IT'],
    ['sw', 'Kiswahili', 'sw-KE'],
    ['nl', 'Nederlands', 'nl-NL'],
    ['pl', 'Polski', 'pl-PL'],
    ['pt-PT', 'Português (Portugal)', 'pt-PT'],
    ['vi', 'Tiếng Việt', 'vi-VN'],
    ['tr', 'Türkçe', 'tr-TR'],
    ['ru', 'Русский', 'ru-RU'],
    ['uk', 'Українська', 'uk-UA'],
    ['he', 'עברית', 'he-IL'],
    ['ur', 'اردو', 'ur-PK'],
    ['ar', 'العربية', 'ar-EG'],
    ['ps', 'پښتو', 'ps-AF'],
    ['fa', 'فارسی', 'fa-IR'],
    ['am', 'አማርኛ', 'am-ET'],
    ['ne', 'नेपाली', 'ne-NP'],
    ['mr', 'मराठी', 'mr-IN'],
    ['hi', 'हिन्दी', 'hi-IN'],
    ['bn', 'বাংলা', 'bn-BD'],
    ['pa', 'ਪੰਜਾਬੀ', 'pa-IN'],
    ['gu', 'ગુજરાતી', 'gu-IN'],
    ['ta', 'தமிழ்', 'ta-IN'],
    ['te', 'తెలుగు', 'te-IN'],
    ['kn', 'ಕನ್ನಡ', 'kn-IN'],
    ['ml', 'മലയാളം', 'ml-IN'],
    ['si', 'සිංහල', 'si-LK'],
    ['th', 'ไทย', 'th-TH'],
    ['lo', 'ລາວ', 'lo-LA'],
    ['my', 'မြန်မာ', 'my-MM'],
    ['km', 'ខ្មែរ', 'km-KH'],
    ['ko', '한국어', 'ko-KR'],
    ['ja', '日本語', 'ja-JP'],
    ['zh-Hans', '简体中文', 'zh-CN'],
    ['zh-Hant', '繁體中文', 'zh-TW'],
```
