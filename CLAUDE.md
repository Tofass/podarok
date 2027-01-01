# Podarok: заметки для следующей сессии

Сайт-подарок: парень (или девушка) собирает коробку с надписью, вопросами и букетами и отправляет ссылку. За каждый верный ответ вылетает букет, в конце загораются лента и сердце. Живёт на https://podarok.to-ffaass.workers.dev. Что в каком файле, написано в `README.md`.

## Как работать с владельцем

- Отвечать по-русски, простыми словами, на «ты».
- Крупные изменения сначала показать снимками (компьютер и телефон), выкладывать после «выкладывай». Мелкие правки, о которых владелец попросил сам, можно выкладывать сразу.
- Не писать «всё работает», если конкретную кнопку не нажимали. Кнопка просмотра была сломана с первой версии именно потому, что её никто не проверил.
- Репозиторий публичный: никаких имён, почты, личных фото и чужих ответов. В проверках только выдуманные имена.
- На том же аккаунте Cloudflare есть другие проекты владельца. Трогать можно только Worker `podarok` и базу `podarok-db`.

## Что владелец решил

- Две разные ссылки: меню для того, кто дарит, и отдельная для того, кому дарят. После теста кнопка ведёт в меню, чтобы собрать свой подарок.
- Пиксельный стиль, как в его исходном подарке: заголовки из плиток, ступенчатые рамки. Press Start 2P только для крупного, Fusion Pixel для мелкого. Pixelify Sans не брать: в нём «К» похожа на «Ќ», а «в» и «б» путаются. Надпись на коробке рукописная (Pacifico).
- 10 вопросов, по одному букету на каждый. Форму букета и цветы выбирает тот, кто дарит.
- Неправильные ответы правдоподобные, не шуточные.
- Три языка: русский, турецкий, английский. На каком собрали, на таком и открывается.
- Надпись на коробке любая. В поле сразу стоит «Для », по-английски «For », по-турецки пусто. Примеров имён в поле нет.
- «Сделать свой подарок» в правом нижнем углу: заметна, но букеты не закрывает.
- Ссылка короткая. Старые ссылки с GitHub Pages поддерживать не нужно.
- Кнопка просмотра называется «Проверить самому».
- Выбор «Кому даришь?» пока убран: парню букеты не очень подходят, владелец вернётся к этому позже (была идея пиксельных предметов вместо букетов). Чтение таких подарков (`to:'him'` в `card.js` и `heart.js`) не удалять: отправленные должны открываться.

## Что легко сломать

- `public/short.js` не менять совсем, а в `questions.js` и `flowers.js` добавлять только в конец: иначе отправленные подарки откроются неправильно. Это ловит `tests/card.js`; образцы `SENT` в нём не обновлять.
- Скрипты общие на страницу, без модулей: функция с именем `open`, `name`, `stop`, `close` и подобным подменит браузерную. Так и сломалась кнопка просмотра.
- Копирование: Safari разрешает его только сразу после нажатия, поэтому в буфер отдаётся обещание, а не готовый текст.
- Номер подарка в базе (`gifts.id`) выдаёт `worker.js`. Если база недоступна, меню отдаёт длинную ссылку `/g/#…`, она работает без базы.
- Поменял файл из `public/` — подними его `?v=` в обоих `index.html` и в `worker.js` (страница 404).

## Проверка

`bash tests/run.sh` — всё сразу, около минуты. По отдельности:

- `node tests/card.js` — запись подарка в строку и чтение;
- `node tests/menu.js ru 390 780` — меню;
- `node tests/gift.js ru 390 780 - <папка>` — весь путь, со снимками в папку.

После выкладки то же на живом сайте: `node tests/gift.js ru 390 780 https://podarok.to-ffaass.workers.dev`. Эта проверка кладёт в базу настоящий подарок: возьми номер из ссылки и удали его из `podarok-db` (`DELETE FROM gifts WHERE id='…'`). Чужие записи не читать и не удалять.

На настоящем телефоне сайт ещё не проверяли.

## Выкладка

Пуш в `main` сам обновляет сайт: репозиторий связан с Cloudflare (Workers Builds, команда `npx wrangler deploy`, отдельный ключ `podarok-deploy`). Другие ветки сайт не трогают. Поэтому в `main` только проверенное: сначала `bash tests/run.sh`. Ход сборки виден в кабинете (`podarok` → Builds) или через коннектор: `GET /accounts/<account>/builds/workers/<tag>/builds`. Если сборка не прошла, на сайте остаётся прежняя версия.

### Запасной способ, вручную через коннектор

Нужен, только если сборки сломались: следующий пуш в `main` всё равно заменит залитое вручную. В настройках сети среды должны быть разрешены `api.cloudflare.com` и `podarok.to-ffaass.workers.dev`.

**Сначала проверь аккаунт.** У владельца их несколько, и коннектор однажды уже оказался переключён на другой. Нужен тот, где адрес `to-ffaass` и есть Worker `podarok`. Код ниже сам остановится на чужом аккаунте; тогда попроси владельца переподключить коннектор Cloudflare и ничего там не создавай.

1. `node tools/assets.js list` печатает список файлов.
2. Через инструмент Cloudflare `execute` создать сессию загрузки, вставив список вместо `СПИСОК`:

   ```js
   async()=>{if((await cloudflare.request({method:'GET',path:`/accounts/${accountId}/workers/subdomain`})).result.subdomain!=='to-ffaass')return 'НЕ ТОТ АККАУНТ';
   const T=СПИСОК,m={};const hex=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,32);
   for(const d in T)for(const e of T[d].split(' ')){const [n,size]=e.split(':');m['/'+d+n]={hash:await hex(d+e),size:+size}}
   const r=(await cloudflare.request({method:'POST',path:`/accounts/${accountId}/workers/scripts/podarok/assets-upload-session`,body:{manifest:m}})).result;return {account:accountId,jwt:r.jwt,left:r.buckets.flat().length}}
   ```

   `left: 0` значит, что файлы уже на месте: шаг 3 пропустить, этот же `jwt` сразу идёт в шаг 4.
3. `CF_ACCOUNT=<account> node tools/assets.js send <jwt> all`. Скрипт напечатает `ГОТОВО` и второй ключ.
4. Опубликовать с этим ключом. Код Worker'а берётся тот, что уже стоит; если менялся `worker.js`, вместо `code` подставить его новый текст:

   ```js
   async()=>{if((await cloudflare.request({method:'GET',path:`/accounts/${accountId}/workers/subdomain`})).result.subdomain!=='to-ffaass')return 'НЕ ТОТ АККАУНТ';
   const P=`/accounts/${accountId}/workers/scripts/podarok`,raw=await cloudflare.request({method:'GET',path:P}),t=typeof raw==='string'?raw:new TextDecoder().decode(raw);
   const code=t.slice(t.indexOf('// Короткие ссылки'),t.lastIndexOf('\n};')+4);if(!code.includes('export default'))return 'код не найден';
   const metadata={main_module:'worker.js',compatibility_date:'2026-12-01',bindings:[{type:'d1',name:'DB',id:'5a361721-0105-42f8-8243-142db9ad089f'},{type:'assets',name:'ASSETS'},{type:'ratelimit',name:'LIMIT',namespace_id:'74101',simple:{limit:20,period:60}}],observability:{enabled:true},assets:{jwt:'ВТОРОЙ КЛЮЧ',config:{}}};
   const f=new FormData();f.append('metadata',new Blob([JSON.stringify(metadata)],{type:'application/json'}));f.append('worker.js',new Blob([code],{type:'application/javascript+module'}),'worker.js');
   return (await cloudflare.request({method:'PUT',path:P,body:f})).success}
   ```

5. Новая версия расходится по серверам до минуты. Потом проверка на живом сайте.

Скрипт `tools/assets.js` повторяет то, как выкладывали раньше, но сам для выкладки ещё не использовался.
