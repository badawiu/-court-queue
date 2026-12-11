import {firebaseConfig} from './firebase-config.js';
const names={civil:'المحكمة المدنية',criminal:'المحكمة الجنائية',family:'محكمة الأسرة'};
const KEY='courtQueueDemo_v1', ADMIN_PIN='1234';
const empty=()=>({queues:Object.fromEntries(Object.keys(names).map(k=>[k,{next:1,current:null,waiting:[]}]))});
let state;try{state=JSON.parse(localStorage.getItem(KEY))||empty()}catch{state=empty()}
let db,dbRef,dbSet,dbOnValue,shared=false;
const q=id=>state.queues[id]||(state.queues[id]={next:1,current:null,waiting:[]});
const fmt=n=>String(n).padStart(3,'0');
const $=s=>document.querySelector(s);
function notify(s){$('#toast').textContent=s;$('#toast').classList.add('show');setTimeout(()=>$('#toast').classList.remove('show'),2300)}
function draw(){ $('#cards').innerHTML=Object.entries(names).map(([id,name])=>{let x=q(id);return `<article class="card"><h3>${name}</h3><div class="nums"><div class="num"><small>الرقم الجاري</small><b>${x.current?fmt(x.current.number):'---'}</b></div><div class="num"><small>في الانتظار</small><b>${x.waiting.length}</b></div></div></article>`}).join('');let id=$('#department').value,x=q(id);$('#hero-current').textContent=x.current?fmt(x.current.number):'---';$('#hero-dept').textContent=names[id];drawAdmin()}
function drawAdmin(){if($('#controls').classList.contains('hidden'))return;let x=q($('#admin-dept').value);$('#stats').innerHTML=`الرقم الجاري: <b>${x.current?fmt(x.current.number):'لا يوجد'}</b><br>عدد المنتظرين: <b>${x.waiting.length}</b><br>التالي: <b>${x.waiting[0]?fmt(x.waiting[0].number):'لا يوجد'}</b>`}
function save(){if(shared){dbSet(dbRef(db,'courtQueue'),state).catch(()=>notify('تعذر الحفظ في قاعدة البيانات'))}else{localStorage.setItem(KEY,JSON.stringify(state));draw()}}
$('#ticket-form').addEventListener('submit',e=>{e.preventDefault();let id=$('#department').value,x=q(id),t={number:x.next++,createdAt:new Date().toISOString()};x.waiting.push(t);$('#ticket-result').classList.remove('hidden');$('#ticket-result').innerHTML=`تم إصدار تذكرتك في ${names[id]}<br>رقم انتظارك: <b>${fmt(t.number)}</b><br>تابع حالة الطابور من هذه الصفحة.`;save();notify('تم إصدار التذكرة')});
$('#department').addEventListener('change',draw);$('#open-admin').onclick=()=>$('#admin').classList.remove('hidden');$('#close-admin').onclick=()=>$('#admin').classList.add('hidden');
$('#login-btn').onclick=()=>{if($('#pin').value===ADMIN_PIN){$('#login').classList.add('hidden');$('#controls').classList.remove('hidden');drawAdmin()}else $('#error').textContent='رمز الدخول غير صحيح'};
$('#admin-dept').onchange=drawAdmin;$('#next').onclick=()=>{let x=q($('#admin-dept').value);if(!x.waiting.length)return notify('لا يوجد منتظرون');x.current=x.waiting.shift();save();notify('تم استدعاء '+fmt(x.current.number))};
$('#finish').onclick=()=>{let x=q($('#admin-dept').value);if(!x.current)return notify('لا يوجد رقم حالي');x.current=null;save();notify('انتهت الخدمة')};
$('#reset').onclick=()=>{if(confirm('تأكيد تصفير طابور هذا القسم؟')){state.queues[$('#admin-dept').value]={next:1,current:null,waiting:[]};save();notify('تم تصفير الطابور')}};
draw();
async function connect(){if(!firebaseConfig.apiKey||firebaseConfig.apiKey.startsWith('PASTE_'))return;try{let a=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js'),d=await import('https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js');let app=a.initializeApp(firebaseConfig);db=d.getDatabase(app);dbRef=d.ref;dbSet=d.set;dbOnValue=d.onValue;shared=true;dbOnValue(dbRef(db,'courtQueue'),s=>{let v=s.val();state=v&&v.queues?v:empty();draw()})}catch(e){console.error(e);notify('فشل الاتصال بـ Firebase')}}connect();