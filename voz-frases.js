/* Meus Pets · Frases da voz em TODOS os idiomas do app
   - wake: frase de ativação ("voz pet"), usada na Escuta ligada. A 1ª de cada idioma é a que aparece na tela.
   - save: frase para salvar sem tocar ("salvar dados"), dita no fim da frase. A 1ª é a que aparece na dica.
   As outras são variações de como o reconhecimento de voz costuma escrever a mesma coisa.
   O app aceita as frases de qualquer idioma (quem fala "voz pet" com o app em inglês também é atendido).

   REGRA: um idioma novo só entra no app com as duas frases aqui (wake e save).
   O teste `node ferramentas/testar-voz.js` falha se algum idioma de i18n.js ficar sem elas.
   A dica "Dica: termine a frase com “salvar dados”…" do dicionário i18n/<idioma>.js deve usar a 1ª frase de save. */
window.VZ_FRASES = {
  'pt-BR': { wake: ['voz pet', 'vós pet', 'vos pet', 'voz pé', 'voz pets', 'voz peti', 'boz pet', 'vou spet', 'voz bet', 'vozpet'], save: ['salvar dados', 'salva dados', 'salve dados', 'salvar os dados', 'salvar meus dados', 'pode salvar os dados', 'pode salvar dados', 'gravar dados', 'guardar dados'] },
  'pt-PT': { wake: ['voz pet', 'vós pet', 'vos pet', 'voz pé', 'voz pets'], save: ['salvar dados', 'guardar dados', 'gravar dados', 'salva dados', 'salvar os dados', 'guardar os dados'] },
  en: { wake: ['voice pet', 'voz pet', 'vos pet', 'boss pet', 'voice pat', 'voice pets', 'voicepet'], save: ['save data', 'save the data', 'save my data', 'safe data'] },
  es: { wake: ['voz pet', 'vos pet', 'boz pet', 'voz pe', 'voz pets', 'voz bet'], save: ['guardar datos', 'guarda datos', 'guarda los datos', 'guardar los datos', 'guardar mis datos'] },
  id: { wake: ['suara pet', 'voz pet', 'suarapet'], save: ['simpan data', 'simpan datanya'] },
  ms: { wake: ['suara pet', 'voz pet'], save: ['simpan data', 'simpan datanya'] },
  jv: { wake: ['swara pet', 'suara pet', 'voz pet'], save: ['simpen data', 'simpan data'] },
  su: { wake: ['sora pet', 'suara pet', 'voz pet'], save: ['simpen data', 'simpan data'] },
  de: { wake: ['Stimme Pet', 'voz pet', 'Stimmepet', 'Stimme Pätt'], save: ['Daten speichern', 'speichere Daten', 'die Daten speichern', 'Daten speichern bitte'] },
  fil: { wake: ['boses pet', 'voz pet', 'boses pets'], save: ['i-save ang data', 'isave ang data', 'i save ang data', 'save ang data'] },
  fr: { wake: ['voix pet', 'voz pet', 'voix pète', 'voix pette', 'voie pet'], save: ['enregistrer les données', 'enregistre les données', 'enregistrer les donnees', 'sauvegarder les données'] },
  it: { wake: ['voce pet', 'voz pet', 'voce petto', 'voce pets'], save: ['salva dati', 'salva i dati', 'salvare i dati', 'salvo dati'] },
  sw: { wake: ['sauti pet', 'voz pet'], save: ['hifadhi data', 'hifadhi taarifa'] },
  nl: { wake: ['stem pet', 'voz pet', 'stem pets'], save: ['gegevens opslaan', 'sla gegevens op', 'gegevens op slaan'] },
  pl: { wake: ['głos pet', 'glos pet', 'voz pet', 'głos pety'], save: ['zapisz dane', 'zapisać dane'] },
  vi: { wake: ['giọng pet', 'voz pet', 'giọng nói pet', 'giọng pét'], save: ['lưu dữ liệu', 'luu du lieu'] },
  tr: { wake: ['ses pet', 'voz pet', 'ses pert'], save: ['verileri kaydet', 'veriyi kaydet', 'verileri kayıt et'] },
  ru: { wake: ['голос пет', 'голос пэт', 'воз пет', 'голос петь'], save: ['сохранить данные', 'сохрани данные', 'сохраните данные'] },
  uk: { wake: ['голос пет', 'голос пэт', 'воз пет'], save: ['зберегти дані', 'збережи дані', 'збережіть дані'] },
  he: { wake: ['קול פט', 'ווז פט', 'קול פֶט'], save: ['שמור נתונים', 'לשמור נתונים', 'שמרי נתונים'] },
  ur: { wake: ['آواز پیٹ', 'آواز پیٹ', 'ووز پیٹ', 'آواز پٹ'], save: ['ڈیٹا محفوظ کریں', 'ڈیٹا محفوظ کرو', 'ڈیٹا سیو کریں'] },
  ar: { wake: ['صوت بت', 'صوت بيت', 'فوز بت', 'صوت بيت'], save: ['احفظ البيانات', 'إحفظ البيانات', 'حفظ البيانات'] },
  ps: { wake: ['غږ پیټ', 'ووز پیټ', 'غږ پېټ'], save: ['معلومات خوندي کړه', 'معلومات خوندي کړئ', 'ډېټا خوندي کړه'] },
  fa: { wake: ['صدای پت', 'صدا پت', 'ووز پت'], save: ['ذخیره داده‌ها', 'ذخیره داده ها', 'ذخیره دادهها', 'داده‌ها را ذخیره کن'] },
  am: { wake: ['ድምፅ ፔት', 'ድምጽ ፔት', 'ቮዝ ፔት'], save: ['ውሂብ አስቀምጥ', 'ዳታ አስቀምጥ'] },
  ne: { wake: ['आवाज पेट', 'आवाज़ पेट', 'भ्वाइस पेट', 'वोज पेट'], save: ['डाटा सेभ गर', 'डेटा सेभ गर', 'डाटा सेव गर'] },
  mr: { wake: ['आवाज पेट', 'व्हॉइस पेट', 'वोज पेट'], save: ['डेटा सेव्ह करा', 'डेटा सेव करा', 'डाटा सेव्ह करा'] },
  hi: { wake: ['आवाज़ पेट', 'आवाज पेट', 'वॉयस पेट', 'वोज़ पेट', 'वॉइस पेट'], save: ['डेटा सेव करो', 'डेटा सेव करें', 'डेटा सहेजें', 'डाटा सेव करो'] },
  bn: { wake: ['আওয়াজ পেট', 'ভয়েস পেট', 'ভয়েস পেট', 'ভোজ পেট'], save: ['ডেটা সেভ করো', 'ডেটা সেভ করুন', 'ডাটা সেভ করো'] },
  pa: { wake: ['ਆਵਾਜ਼ ਪੈੱਟ', 'ਆਵਾਜ ਪੈਟ', 'ਵੌਇਸ ਪੈੱਟ'], save: ['ਡਾਟਾ ਸੇਵ ਕਰੋ', 'ਡੇਟਾ ਸੇਵ ਕਰੋ'] },
  gu: { wake: ['અવાજ પેટ', 'વૉઇસ પેટ', 'વોઇસ પેટ'], save: ['ડેટા સેવ કરો', 'ડેટા સાચવો'] },
  ta: { wake: ['குரல் பெட்', 'வாய்ஸ் பெட்', 'வோஸ் பெட்'], save: ['தரவைச் சேமி', 'தரவை சேமி', 'டேட்டா சேவ் பண்ணு'] },
  te: { wake: ['వాయిస్ పెట్', 'గొంతు పెట్', 'వోజ్ పెట్'], save: ['డేటా సేవ్ చేయి', 'డేటా సేవ్ చెయ్యి', 'డేటా సేవ్ చేయండి'] },
  kn: { wake: ['ಧ್ವನಿ ಪೆಟ್', 'ವಾಯ್ಸ್ ಪೆಟ್', 'ವೋಜ್ ಪೆಟ್'], save: ['ಡೇಟಾ ಉಳಿಸು', 'ಡೇಟಾ ಸೇವ್ ಮಾಡು'] },
  ml: { wake: ['ശബ്ദം പെറ്റ്', 'വോയ്സ് പെറ്റ്', 'വോസ് പെറ്റ്'], save: ['ഡാറ്റ സേവ് ചെയ്യുക', 'ഡാറ്റ സേവ് ചെയ്യൂ'] },
  si: { wake: ['හඬ පෙට්', 'වොයිස් පෙට්', 'වොස් පෙට්'], save: ['දත්ත සුරකින්න', 'ඩේටා සේව් කරන්න'] },
  th: { wake: ['เสียง เพ็ท', 'เสียงเพ็ท', 'วอยซ์ เพ็ท', 'วอยซ์เพ็ท', 'โวซ เพ็ท'], save: ['บันทึกข้อมูล', 'เซฟข้อมูล'] },
  lo: { wake: ['ສຽງ ເພັດ', 'ສຽງເພັດ', 'ວອຍ ເພັດ'], save: ['ບັນທຶກຂໍ້ມູນ', 'ບັນທຶກ ຂໍ້ມູນ'] },
  my: { wake: ['အသံ ပက်', 'အသံပက်', 'ဗွိုက်စ် ပက်'], save: ['ဒေတာ သိမ်းပါ', 'ဒေတာသိမ်းပါ', 'ဒေတာ သိမ်း'] },
  km: { wake: ['សំឡេង ផេត', 'សំឡេងផេត', 'វ៉ូស ផេត'], save: ['រក្សាទុកទិន្នន័យ', 'រក្សាទុក ទិន្នន័យ'] },
  ko: { wake: ['보이스 펫', '보이스펫', '음성 펫', '보즈 펫'], save: ['데이터 저장', '데이터 저장해', '데이터 저장해 줘'] },
  ja: { wake: ['ボイスペット', 'ボイス ペット', '声ペット', 'ボズペット', 'ボイスペッド'], save: ['データを保存', 'データ保存', 'データを保存して'] },
  'zh-Hans': { wake: ['语音宠物', '声音宠物', '沃兹佩特', '语音 宠物'], save: ['保存数据', '保存資料', '存储数据'] },
  'zh-Hant': { wake: ['語音寵物', '聲音寵物', '語音 寵物', '语音宠物'], save: ['儲存資料', '保存數據', '保存資料', '儲存數據'] },
};
