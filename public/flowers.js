// Формы букетов и цветы для них. Номера записаны в ссылках, поэтому новое добавляй только в конец.
const FORMS=[['Кулёк','Külah','Cone'],['Корзина','Sepet','Basket'],['Круглый букет','Yuvarlak buket','Round bouquet'],['Коробка','Kutu','Box'],['Сердце','Kalp','Heart'],['Ваза','Vazo','Vase'],['Каскад','Şelale','Cascade'],['Сноп','Demet','Sheaf'],['Золотое кольцо','Altın halka','Golden ring'],['Деревце','Ağaççık','Little tree']];
// вид, краска (см. C_ в g/bouquets.js), название по-русски, по-турецки, по-английски
const FLOWERS=[
  ['rose','redRose','Красная роза','Kırmızı gül','Red rose'],['rose','whiteRose','Белая роза','Beyaz gül','White rose'],['rose','pinkRose','Розовая роза','Pembe gül','Pink rose'],['rose','peachRose','Персиковая роза','Şeftali rengi gül','Peach rose'],['rose','deepRose','Бордовая роза','Bordo gül','Burgundy rose'],
  ['tulip','redTulip','Красный тюльпан','Kırmızı lale','Red tulip'],['tulip','pinkTulip','Розовый тюльпан','Pembe lale','Pink tulip'],['tulip','whiteTulip','Белый тюльпан','Beyaz lale','White tulip'],['tulip','yellowTulip','Жёлтый тюльпан','Sarı lale','Yellow tulip'],['tulip','violetTulip','Фиолетовый тюльпан','Mor lale','Purple tulip'],
  ['peony','pinkPeony','Розовый пион','Pembe şakayık','Pink peony'],['peony','creamPeony','Кремовый пион','Krem şakayık','Cream peony'],['peony','hotPeony','Яркий пион','Canlı pembe şakayık','Bright peony'],
  ['lily','whiteLily','Белая лилия','Beyaz zambak','White lily'],['lily','pinkLily','Розовая лилия','Pembe zambak','Pink lily'],
  ['hydrangea','blueHydra','Голубая гортензия','Mavi ortanca','Blue hydrangea'],['hydrangea','lilacHydra','Сиреневая гортензия','Lila ortanca','Lilac hydrangea'],['hydrangea','whiteHydra','Белая гортензия','Beyaz ortanca','White hydrangea'],
  ['calla','whiteCalla','Белая калла','Beyaz kala','White calla'],['calla','peachCalla','Персиковая калла','Şeftali rengi kala','Peach calla'],['calla','wineCalla','Бордовая калла','Bordo kala','Burgundy calla'],
  ['gerbera','redGerb','Красная гербера','Kırmızı gerbera','Red gerbera'],['gerbera','pinkGerb','Розовая гербера','Pembe gerbera','Pink gerbera'],['gerbera','orangeGerb','Оранжевая гербера','Turuncu gerbera','Orange gerbera'],['gerbera','yellowGerb','Жёлтая гербера','Sarı gerbera','Yellow gerbera'],
  ['sunflower','sun','Подсолнух','Ayçiçeği','Sunflower'],['daisy','daisy','Ромашка','Papatya','Daisy'],['poppy','redPoppy','Мак','Gelincik','Poppy'],['mum','pinkMum','Розовая хризантема','Pembe kasımpatı','Pink chrysanthemum'],['mum','whiteMum','Белая хризантема','Beyaz kasımpatı','White chrysanthemum'],
];
