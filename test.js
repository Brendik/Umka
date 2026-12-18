const {test,before,after}=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const db=fs.mkdtempSync(path.join(os.tmpdir(),'umka-test-'));
const base='http://127.0.0.1:39091';
let child;
before(async()=>{child=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:'39091',DB_DIR:db,DEMO_MODE:'1',NODE_ENV:'test'},stdio:'ignore'});for(let i=0;i<60;i++){try{if((await fetch(base+'/health')).ok)return}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('Сервер не запустился');});
after(()=>{child?.kill();fs.rmSync(db,{recursive:true,force:true});});
function client(){let cookies={};return async function request(url,method='GET',data){let r=await fetch(base+url,{method,redirect:'manual',headers:{cookie:Object.entries(cookies).map(x=>x.join('=')).join('; '),...(data?{'Content-Type':'application/x-www-form-urlencoded'}:{})},...(data?{body:new URLSearchParams({...data,csrf:cookies.csrf})}:{})});for(const c of r.headers.getSetCookie()){let pair=c.split(';')[0],i=pair.indexOf('=');cookies[pair.slice(0,i)]=pair.slice(i+1);}return [r,await r.text()];}}
test('8 основных страниц, 6 разделов по 5 материалов и карта сайта',async()=>{let c=client();for(const route of ['/','/about','/programs','/teachers','/schedule','/prices','/news','/contact','/sitemap']){const [r,s]=await c(route);assert.equal(r.status,200,route);if(!['/','/contact','/sitemap'].includes(route))assert.equal((s.match(/class="more"/g)||[]).length,5,route);}});
test('Поиск по-русски, статья, 404',async()=>{const c=client();let [r,s]=await c('/search?q='+encodeURIComponent('РОБОТОТЕХНИКА'));assert.equal(r.status,200);assert.match(s,/Робототехника/);assert.equal((await c('/article/7'))[0].status,200);assert.equal((await c('/missing'))[0].status,404);});
test('Родитель: вход, отправка заявки, просмотр и запрет панели',async()=>{const c=client();await c('/login');assert.equal((await c('/login','POST',{email:'parent@umka.example',password:'UmkaParent2026!'}))[0].status,303);assert.equal((await c('/admin'))[0].status,403);assert.equal((await c('/contact','POST',{name:'Тест',email:'parent@umka.example',program:'Робототехника',body:'Тестовое обращение',consent:'yes'}))[0].status,200);assert.match((await c('/account'))[1],/Тестовое обращение/);});
test('Администратор: просмотр обращения, ответ, редактирование контента, создание пользователя',async()=>{const c=client();await c('/login');assert.equal((await c('/login','POST',{email:'admin@umka.example',password:'UmkaAdmin2026!'}))[0].status,303);assert.match((await c('/admin'))[1],/Тестовое обращение/);assert.equal((await c('/admin/message','POST',{id:'1',status:'В работе',reply:'Тестовый ответ'}))[0].status,303);assert.equal((await c('/admin/article','POST',{id:'1',section:'about',title:'Проверка материала',body:'Проверка текста'}))[0].status,303);assert.match((await c('/about'))[1],/Проверка материала/);assert.equal((await c('/admin/users','POST',{name:'Новый',email:'new@umka.example',password:'TestNew12345'}))[0].status,303);const d=client();await d('/login');assert.equal((await d('/login','POST',{email:'new@umka.example',password:'TestNew12345'}))[0].status,303);});
test('Самостоятельная регистрация и запрет POST без CSRF',async()=>{const c=client();await c('/register');assert.equal((await c('/register','POST',{name:'Тест',email:'self@umka.example',password:'TestSelf12345'}))[0].status,303);assert.match((await c('/account'))[1],/Здравствуйте, Тест/);const r=await fetch(base+'/contact',{method:'POST',body:'name=Test'});assert.equal(r.status,400);});
test('Расписание: семантическая таблица, пять строк, фильтры и пустой результат',async()=>{
 const c=client();let [r,s]=await c('/schedule');assert.equal(r.status,200);assert.match(s,/<table class="comparison timetable">/);assert.equal((s.match(/aria-label="Записаться:/g)||[]).length,5);
 [r,s]=await c('/schedule?age=12');assert.match(s,/Занятий: 1 из 5/);assert.match(s,/16:30–17:30/);assert.doesNotMatch(s,/16:00–16:45/);
 [r,s]=await c('/schedule?day='+encodeURIComponent('Понедельник')+'&age=12');assert.match(s,/Подходящих занятий нет/);
});
test('Тарифы: пять строк, 650, 700 и 900 рублей за посещение, детализация',async()=>{
 const c=client();const [r,s]=await c('/prices');assert.equal(r.status,200);assert.match(s,/<table class="comparison prices">/);assert.equal((s.match(/aria-label="Выбрать тариф /g)||[]).length,5);assert.match(s,/650 ₽/);assert.match(s,/700 ₽/);assert.match(s,/900 ₽/);assert.match(s,/50 ₽ меньше за занятие/);
 for(let i=21;i<=25;i++)assert.equal((await c('/article/'+i))[0].status,200);
});
test('Выбор занятия и тарифа: предзаполнение, проверка соответствия, сохранение и ответ',async()=>{
 const c=client();let [r,s]=await c('/contact?program='+encodeURIComponent('Робототехника')+'&slot=18&tariff=24');assert.match(s,/value="18" selected/);assert.match(s,/value="24" selected/);assert.match(s,/value="Робототехника" selected/);
 await c('/login');await c('/login','POST',{email:'parent@umka.example',password:'UmkaParent2026!'});
 const form={name:'Проверка',email:'parent@umka.example',program:'Робототехника',slot:'18',tariff:'24',body:'Заявка с выбором',consent:'yes'};
 assert.equal((await c('/contact','POST',{...form,program:'Английский язык'}))[0].status,400);assert.equal((await c('/contact','POST',{...form,slot:'999'}))[0].status,400);
 assert.equal((await c('/contact','POST',form))[0].status,200);s=(await c('/account'))[1];assert.match(s,/Заявка с выбором/);assert.match(s,/Среда, 16:30–17:30/);assert.match(s,/Робототехника — 3[\s\u00a0]600 ₽/);
 const admin=client();await admin('/login');await admin('/login','POST',{email:'admin@umka.example',password:'UmkaAdmin2026!'});s=(await admin('/admin'))[1];assert.match(s,/Заявка с выбором/);assert.match(s,/Среда, 16:30–17:30/);
});
test('Все 30 материалов, управление доступностью, robots.txt',async()=>{
 const c=client();for(let i=1;i<=30;i++)assert.equal((await c('/article/'+i))[0].status,200);
 const s=(await c('/'))[1];assert.match(s,/id="font-plus"/);assert.match(s,/id="vision-controls"/);
 const js=(await c('/assets/app.js'))[1];assert.match(js,/localStorage/);assert.match(js,/font-reset/);assert.match((await c('/robots.txt'))[1],/Disallow: \/admin/);
});
