// Представление учебного расписания и тарифов на основе опубликованных материалов.
const days=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
const standardPrograms=['Подготовка к школе','Английский язык','Робототехника','Творческая мастерская','Математика и логика','Общий вопрос'];
const rub=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(n)+' ₽';
function lesson(a){
 const [day,...name]=a.title.split(':');
 const time=a.body.match(/(\d{2}:\d{2})\s*[–—-]\s*(\d{2}:\d{2})/);
 const age=a.body.match(/Возраст\s+(\d+)\s*[–—-]\s*(\d+)\s*лет/i);
 const group=a.body.match(/Группа\s+([^\.\n]+)/i);
 const raw=name.join(':').trim();
 const program=standardPrograms.find(p=>p.toLowerCase()===raw.toLowerCase());
 if(!days.includes(day)||!time||!age||!group||!program||time[1]>=time[2]||![time[1],time[2]].every(t=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(t))||Number(age[1])>Number(age[2]))return null;
 return {...a,day,program:program||raw[0].toUpperCase()+raw.slice(1),start:time[1],end:time[2],min:Number(age[1]),max:Number(age[2]),group:group[1].trim()};
}
function tariff(a){
 const title=a.title.match(/^(.*?)\s*[–—-]\s*([\d\s\u00a0\u202f]+)\s*₽/);
 if(!title)return null;
 const amount=Number(title[2].replace(/\s/g,''));
 const name=title[1].trim();
 const first=a.body.split('\n\n')[0];
 const words={одно:1,одну:1,два:2,две:2,три:3,четыре:4,пять:5,шесть:6,семь:7,восемь:8,девять:9,десять:10};
 const match=(name+' '+first).match(/(\d+|одно|одну|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять)\s+(?:заняти[еяй]|встреч[ауи])/i);
 const count=/пробное|индивидуальн/i.test(name)?1:match?(words[match[1].toLowerCase()]||Number(match[1])):0;
 if(!amount||!count)return null;
 const duration=a.body.match(/(\d+)\s*минут/i)?.[1]||(/пробное/i.test(name)?'По программе':'Уточнить');
 return {...a,name,amount,count,duration,each:amount/count};
}
module.exports={days,standardPrograms,rub,lesson,tariff};
