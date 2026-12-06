import './style.css';

const demo = [
  ['Ночной город','NEON KID','AFTER HOURS','violet'],
  ['Без лишних слов','MIRA','Тихий шум','orange'],
  ['На повторе','SLOWMODE','LOOP','blue'],
  ['Пульс','KOSMO','Частоты','pink'],
  ['До рассвета','LATE NIGHT','02:17 AM','green']
].map((x,i)=>({id:i+1,title:x[0],artist:x[1],album:x[2],tone:x[3],duration:['2:48','3:12','2:56','3:41','3:06'][i]}));

let library = [];
let catalogTracks = [];
let favs = JSON.parse(localStorage.getItem('wave-favs') || '[]').map(String);
let current = demo[0], view = 'home', query = '', scUrl = '', playing = false;
let catalogQuery = '', catalogBusy = false, catalogError = '', catalogDone = false, catalogRequestId = 0;
let catalogSource = 'all';
const JAMENDO_TEST_CLIENT_ID = '709fa152';
const audio = new Audio();
const files = {};
const app = document.querySelector('#app');
const all = () => demo.concat(library, catalogTracks);
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const duration = n => {
  const v = Number(n);
  return Number.isFinite(v) && v > 0 ? Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0') : '—';
};
const jamendoClientId = () => localStorage.getItem('wave-jamendo-client-id') || JAMENDO_TEST_CLIENT_ID;

function art(t) {
  return '<div class="art '+esc(t.tone || 'local')+'"><b>'+esc((t.title || '?')[0])+'</b></div>';
}
function row(t,i) {
  return '<div class="row"><small>'+(i+1)+'</small>'+art(t)+'<div class="meta"><b>'+esc(t.title)+'</b><span>'+esc(t.artist)+(t.source?' · '+esc(t.source):'')+'</span></div><span class="album">'+esc(t.album || 'Моя музыка')+'</span><button data-fav="'+esc(t.id)+'" class="heart '+(favs.includes(String(t.id))?'on':'')+'">♥</button><button data-play="'+esc(t.id)+'" class="play">▶</button></div>';
}
function home() {
  return '<div class="eyebrow">ВОЙДИ В СВОЙ РИТМ</div><h1>Твой звук.<br><i>Твои правила.</i></h1><p class="muted">Музыка, которую хочется оставить на повторе.</p><div class="hero"><div><label>WAVE MIX №01</label><h2>Вечер<br>начинается здесь.</h2><p>Подборка для долгих прогулок и своих мыслей.</p><button class="primary" data-play="1">▶ Слушать микс</button></div><div class="vinyl">WAVE<br>AFTER DARK</div></div><div class="section"><h2>Выбирай волну</h2><div class="moods"><button data-mood="1">🌙<b>Ночной вайб</b><small>Медленно и глубоко</small></button><button data-mood="4">⚡<b>На энергии</b><small>Поймать ритм</small></button><button data-mood="2">☁<b>Спокойствие</b><small>Выдохнуть и плыть</small></button></div></div><div class="section"><h2>В ротации</h2><div class="list">'+demo.slice(0,4).map(row).join('')+'</div></div><div class="connect"><b>♫ Живой музыкальный каталог</b><p>Ищи музыку сразу во всех подключённых каталогах.</p><button class="outline" data-view="catalog">Открыть каталог ↗</button></div><div class="connect"><b>☁ SoundCloud внутри WAVE</b><p>Вставь ссылку на публичный трек или плейлист.</p><button class="outline" data-view="soundcloud">Подключить ↗</button></div>';
}
function libraryPage(items) {
  let arr = view === 'favorites' ? items.filter(t=>favs.includes(String(t.id))) : items;
  return '<div class="eyebrow">ТВОЯ МУЗЫКАЛЬНАЯ СРЕДА</div><h1>'+({library:'Моя музыка',favorites:'Избранное',search:'Поиск'}[view]||'Музыка')+'</h1><label class="upload">＋ Добавить аудиофайлы<input id="upload" type="file" accept="audio/*" multiple hidden></label><p class="muted">Свои MP3, WAV, M4A и другие файлы</p><div class="list">'+(arr.length?arr.map(row).join(''):'<p class="empty">Пока пусто. Добавь музыку или отметь треки сердечком.</p>')+'</div>';
}
function catalogPage() {
  const shown = catalogTracks;
  return '<div class="eyebrow">ЕДИНЫЙ ПОИСК ПО МУЗЫКАЛЬНЫМ КАТАЛОГАМ</div><h1>Вся музыка<span class="orange">.</span></h1><p class="muted">Введи название или исполнителя в единственную строку поиска сверху. WAVE проверит все источники одновременно и соберёт результаты здесь.</p>'+(catalogQuery?'<div class="catalog-count">Запрос: <b>'+esc(catalogQuery)+'</b></div>':'<div class="empty">Например: OG Buda — Порш</div>')+(catalogBusy?'<div class="empty">Ищем сразу во всех подключённых каталогах…</div>':'')+(catalogError?'<p class="catalog-error">'+esc(catalogError)+'</p>':'')+(catalogDone&&!catalogBusy&&!shown.length?'<div class="empty">Ничего не найдено. Попробуй другое написание или исполнителя.</div>':'')+(shown.length?'<div class="catalog-count">Найдено воспроизводимых вариантов: '+shown.length+'</div><div class="list">'+shown.map(row).join('')+'</div>':'')+'<p class="catalog-footnote">В списке показываются только результаты с доступным аудио или превью. Условия использования определяются каждым источником.</p>';
}
function soundcloud() {
  let embed = scUrl?'<iframe title="SoundCloud player" width="100%" height="166" scrolling="no" frameborder="0" allow="autoplay" src="https://w.soundcloud.com/player/?url='+encodeURIComponent(scUrl)+'&color=%23a78bfa&visual=true"></iframe>':'<div class="empty">♫<br>Твой SoundCloud появится здесь</div>';
  return '<div class="eyebrow">ВНЕШНИЙ КАТАЛОГ</div><h1>SoundCloud<span class="orange">.</span></h1><p class="muted">Официальный встроенный плеер для публичных ссылок.</p><div class="scbox"><div class="cloud">☁</div><h2>Добавь ссылку на звук</h2><p>Вставь адрес публичного трека или плейлиста SoundCloud.</p><div class="url"><input id="scinput" placeholder="https://soundcloud.com/artist/track" value="'+esc(scUrl)+'"><button id="load">Открыть</button></div><div class="url"><input id="scclient" placeholder="SoundCloud API Client ID (если есть)" value="'+esc(localStorage.getItem('wave-soundcloud-client-id')||'')+'"><button id="savesc">Сохранить</button></div><small>Client ID нужен для поиска SoundCloud в общей выдаче. Его получают при регистрации приложения SoundCloud for Developers.</small></div><div class="embed">'+embed+'</div>';
}
function render() {
  let items = all().filter(t=>(t.title+' '+t.artist+' '+(t.album||'')).toLowerCase().includes(query.toLowerCase()));
  app.innerHTML = '<div class="layout"><aside><div class="logo"><strong>w.</strong><span>WAVE<small>YOUR SOUND SPACE</small></span></div><label>МЕНЮ</label><button data-view="home">⌂　Главная</button><button data-view="search">⌕　Поиск</button><button data-view="catalog">♫　Каталог</button><button data-view="library">▤　Моя музыка</button><button data-view="soundcloud">◉　SoundCloud</button><label class="collection">КОЛЛЕКЦИЯ</label><button data-view="favorites">♡　Избранное</button><div class="aside-note">♫<b>Музыка — это место</b><small>Собирай своё звучание.</small></div></aside><main><header><div class="mobilelogo">w. <b>WAVE</b></div><div class="search">⌕ <input id="search" placeholder="Искать трек или исполнителя во всех каталогах..." value="'+esc(catalogQuery||query)+'"><button id="searchButton" aria-label="Искать">⌕</button></div><div class="avatar">W</div></header><section>'+(view==='home'?home():view==='soundcloud'?soundcloud():(view==='catalog'||view==='search')?catalogPage():libraryPage(items))+'</section></main></div><footer><div class="now">'+art(current)+'<div><b>'+esc(current.title)+'</b><small>'+esc(current.artist)+'</small></div></div><div class="controls"><div><button id="prev">◀</button><button id="toggle" class="big">'+(playing?'Ⅱ':'▶')+'</button><button id="next">▶</button></div><div class="seek"><span id="elapsed">0:00</span><input id="range" type="range" min="0" max="100" value="0"><span>'+(current.duration||'—')+'</span></div></div><div class="volume">♫ <input id="vol" type="range" min="0" max="1" step=".01" value=".8"></div></footer><nav class="mobile-nav"><button data-view="home">⌂<small>Главная</small></button><button data-view="search">⌕<small>Поиск</small></button><button data-view="catalog">♫<small>Каталог</small></button><button data-view="library">▤<small>Моё</small></button></nav>';

  app.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;query='';render();});
  app.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>play(b.dataset.play));
  app.querySelectorAll('[data-fav]').forEach(b=>b.onclick=()=>{let id=b.dataset.fav;favs=favs.includes(id)?favs.filter(x=>x!==id):favs.concat(id);localStorage.setItem('wave-favs',JSON.stringify(favs));render();});
  app.querySelectorAll('[data-mood]').forEach(b=>b.onclick=()=>play(b.dataset.mood));
  const s=app.querySelector('#search');
  s.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();submitSearch();}};
  s.oninput=e=>{query=e.target.value;};
  const searchButton=app.querySelector('#searchButton');if(searchButton)searchButton.onclick=submitSearch;
  const u=app.querySelector('#upload');
  if(u)u.onchange=e=>{Array.from(e.target.files).forEach(f=>{let id='local-'+Date.now()+'-'+Math.random().toString(16).slice(2);files[id]=URL.createObjectURL(f);library.push({id,title:f.name.replace(/\.[^.]+$/,''),artist:'Локальный файл',album:'Моя музыка',tone:'local',url:files[id]});});render();};
  const l=app.querySelector('#load');
  if(l)l.onclick=()=>{let v=app.querySelector('#scinput').value.trim();if(!/^https?:\/\/(www\.)?soundcloud\.com\//i.test(v))return alert('Вставь корректную ссылку SoundCloud.');scUrl=v;render();};
  const saveSc=app.querySelector('#savesc');if(saveSc)saveSc.onclick=()=>{localStorage.setItem('wave-soundcloud-client-id',app.querySelector('#scclient').value.trim());alert('SoundCloud Client ID сохранён.');};

  document.querySelector('#toggle').onclick=()=>{if(!audio.src)return;if(playing)audio.pause();else audio.play().catch(()=>{});playing=!playing;document.querySelector('#toggle').textContent=playing?'Ⅱ':'▶';};
  document.querySelector('#prev').onclick=()=>step(-1);
  document.querySelector('#next').onclick=()=>step(1);
  document.querySelector('#vol').oninput=e=>audio.volume=+e.target.value;
  document.querySelector('#range').oninput=e=>{if(audio.duration)audio.currentTime=audio.duration*e.target.value/100;};
}
function submitSearch(){const input=app.querySelector('#search');const value=(input?input.value:catalogQuery).trim();if(!value)return;catalogQuery=value;query='';view='catalog';searchCatalog();}
function play(id) {
  let t=all().find(x=>String(x.id)===String(id));
  if(!t)return;
  if(t.soundcloudUrl){scUrl=t.soundcloudUrl;view='soundcloud';render();return;}
  current=t;
  if(t.url){audio.src=t.url;audio.play().then(()=>{playing=true;updateToggle();}).catch(()=>{playing=false;updateToggle();});playing=true;}
  else {audio.pause();audio.removeAttribute('src');playing=false;}
  render();
}
function updateToggle(){const b=document.querySelector('#toggle');if(b)b.textContent=playing?'Ⅱ':'▶';}
function step(d) {let a=all(),i=a.findIndex(t=>String(t.id)===String(current.id));play(a[(i+d+a.length)%a.length].id);}
function time(s){return Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');}

function hasFreeLicense(value) {
  const s=String(value||'').toLowerCase();
  return s.includes('creativecommons.org/licenses/') || s.includes('creativecommons.org/publicdomain/') || s.includes('creativecommons.org/publicdomain/zero/');
}
async function jamendoSearch(q) {
  const id=jamendoClientId();
  const base='https://api.jamendo.com/v3.0/tracks/';
  const common={client_id:id,format:'json',limit:'25',audioformat:'mp32',type:'single albumtrack',include:'licenses'};
  const requests=['namesearch','artist_name'].map(field=>{
    const p=new URLSearchParams(common);p.set(field,q);
    return fetch(base+'?'+p.toString()).then(r=>{if(!r.ok)throw new Error('Jamendo: HTTP '+r.status);return r.json();});
  });
  const payloads=await Promise.all(requests);
  const map=new Map();
  payloads.forEach(data=>(data.results||[]).forEach(t=>{
    if(!t.audio || !hasFreeLicense(t.license_ccurl))return;
    map.set(String(t.id),{id:'jamendo-'+t.id,title:t.name,artist:t.artist_name,album:t.album_name||'Jamendo',tone:'violet',duration:duration(t.duration),url:t.audio,image:t.album_image||t.image,source:'Jamendo',license:t.license_ccurl});
  }));
  return Array.from(map.values());
}
async function audiusSearch(q) {
  const p=new URLSearchParams({query:q,app_name:'WAVE'});
  const r=await fetch('https://api.audius.co/v1/tracks/search?'+p.toString());
  if(!r.ok)throw new Error('Audius: HTTP '+r.status);
  const data=await r.json();
  return (data.data||[]).filter(t=>t.id && t.title).slice(0,20).map(t=>({
    id:'audius-'+t.id,title:t.title,artist:t.user&&t.user.name||'Audius artist',
    album:'Audius',tone:'pink',duration:duration(t.duration),url:'https://api.audius.co/v1/tracks/'+encodeURIComponent(t.id)+'/stream?app_name=WAVE',
    source:'Audius',license:'Права определяются автором загрузки'
  }));
}
async function deezerSearch(q) {
  const target='https://api.deezer.com/search?'+new URLSearchParams({q,limit:'20'}).toString();
  let r;
  try { r=await fetch(target); if(!r.ok)throw new Error('Deezer direct HTTP '+r.status); }
  catch(e) { r=await fetch('https://proxy.cors.dev/'+target); }
  if(!r.ok)throw new Error('Deezer: HTTP '+r.status);
  const data=await r.json();
  return (data.data||[]).filter(t=>t.preview && t.title).map(t=>({
    id:'deezer-'+t.id,title:t.title,artist:t.artist&&t.artist.name||'Deezer',
    album:t.album&&t.album.title||'Deezer',tone:'orange',duration:duration(t.duration),
    url:t.preview,image:t.album&&t.album.cover_medium,source:'Deezer · превью 30 сек',
    externalUrl:t.link
  }));
}
async function itunesMetadata(q) {
  const p=new URLSearchParams({term:q,entity:'song',limit:'25'});
  const r=await fetch('https://itunes.apple.com/search?'+p.toString());
  if(!r.ok)throw new Error('Apple Search: HTTP '+r.status);
  const data=await r.json();
  return (data.results||[]).map(t=>({title:t.trackName,artist:t.artistName,album:t.collectionName,artwork:t.artworkUrl100,storeUrl:t.trackViewUrl}));
}
async function musicBrainzMetadata(q) {
  const p=new URLSearchParams({query:q,fmt:'json',limit:'20'});
  const r=await fetch('https://musicbrainz.org/ws/2/recording/?'+p.toString(),{headers:{'Accept':'application/json'}});
  if(!r.ok)throw new Error('MusicBrainz: HTTP '+r.status);
  const data=await r.json();
  return (data.recordings||[]).map(t=>({title:t.title,artist:(t['artist-credit']||[]).map(a=>a.name||a.artist&&a.artist.name).filter(Boolean).join(' '),album:t.releases&&t.releases[0]&&t.releases[0].title}));
}
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9а-яё]+/gi,' ').trim();}
function isJunkResult(t){const title=String(t.title||'').toLowerCase().replace(/[-_]+/g,' ').replace(/\s+/g,' ').trim();return title.includes('type beat') || (title.startsWith('free ') && title.includes(' beat')) || title.includes('instrumental type beat') || title.startsWith('prod by ');}
async function soundcloudSearch(q){const clientId=localStorage.getItem('wave-soundcloud-client-id');if(!clientId)return [];const p=new URLSearchParams({q,client_id:clientId,limit:'20'});const r=await fetch('https://api-v2.soundcloud.com/search/tracks?'+p.toString());if(!r.ok)throw new Error('SoundCloud: HTTP '+r.status);const data=await r.json();return (data.collection||[]).map(x=>x.track||x).filter(t=>t.id&&t.title&&t.permalink_url).map(t=>({id:'soundcloud-'+t.id,title:t.title,artist:t.user&&t.user.username||'SoundCloud',album:'SoundCloud',tone:'orange',duration:duration((t.duration||0)/1000),source:'SoundCloud · встроенный плеер',soundcloudUrl:t.permalink_url,image:t.artwork_url}));}
function enrichFromMetadata(tracks, metadata) {
  const pool=metadata.flat();
  return tracks.map(t=>{
    const title=norm(t.title), artist=norm(t.artist);
    const match=pool.find(m=>norm(m.title)===title && (!artist || !norm(m.artist) || norm(m.artist).includes(artist) || artist.includes(norm(m.artist))));
    if(!match)return t;
    return {...t,album:t.album==='Jamendo'||t.album==='Audius'?match.album||t.album:t.album,image:t.image||match.artwork};
  });
}
async function archiveSearch(q) {
  const p=new URLSearchParams({q:'mediatype:audio AND ('+JSON.stringify(q)+' OR title:'+JSON.stringify(q)+' OR creator:'+JSON.stringify(q)+')',fl:'identifier,title,creator,year',rows:'12',output:'json'});
  const response=await fetch('https://archive.org/advancedsearch.php?'+p.toString());
  if(!response.ok)throw new Error('Internet Archive: HTTP '+response.status);
  const data=await response.json();
  const docs=(data.response&&data.response.docs)||[];
  const items=await Promise.all(docs.slice(0,10).map(async item=>{
    try {
      const mr=await fetch('https://archive.org/metadata/'+encodeURIComponent(item.identifier));
      if(!mr.ok)return null;
      const meta=await mr.json();
      const license=meta.metadata&& (meta.metadata.licenseurl||meta.metadata.license);
      if(!hasFreeLicense(license))return null;
      const filesList=meta.files||[];
      const file=filesList.find(f=>/\.(mp3|m4a|ogg|flac|wav)$/i.test(f.name||'') && !String(f.source||'').includes('derivative'));
      if(!file)return null;
      return {id:'archive-'+item.identifier,title:item.title||item.identifier,artist:item.creator||'Internet Archive',album:'Internet Archive',tone:'blue',duration:'—',url:'https://archive.org/download/'+encodeURIComponent(item.identifier)+'/'+file.name.split('/').map(encodeURIComponent).join('/'),source:'Internet Archive',license:license};
    } catch(e){return null;}
  }));
  return items.filter(Boolean);
}
async function searchCatalog() {
  if(!catalogQuery)return;const requestId=++catalogRequestId;
  catalogBusy=true;catalogDone=false;catalogError='';catalogTracks=[];view='catalog';render();const q=catalogQuery;
  const providers=[['Jamendo',()=>jamendoSearch(q),true],['Internet Archive',()=>archiveSearch(q),true],['Audius',()=>audiusSearch(q),true],['Deezer',()=>deezerSearch(q),true],['SoundCloud',()=>soundcloudSearch(q),true],['Apple metadata',()=>itunesMetadata(q),false],['MusicBrainz metadata',()=>musicBrainzMetadata(q),false]];
  const errors=[],metadata=[];let completed=0;
  await Promise.all(providers.map(async ([name,fn,isPlayable])=>{
    try{const data=await fn();if(requestId!==catalogRequestId)return;
      if(isPlayable){const merged=enrichFromMetadata(data,metadata);const map=new Map(catalogTracks.map(t=>[norm(t.title)+'|'+norm(t.artist),t]));merged.filter(t=>!isJunkResult(t)).forEach(t=>{const key=norm(t.title)+'|'+norm(t.artist);if(!map.has(key))map.set(key,t);});catalogTracks=Array.from(map.values());}
      else{metadata.push(data);catalogTracks=enrichFromMetadata(catalogTracks,[data]);}
    }catch(e){if(requestId===catalogRequestId)errors.push(name+': '+((e&&e.message)||'ошибка запроса'));}
    finally{if(requestId===catalogRequestId){completed++;catalogBusy=completed<providers.length;catalogDone=!catalogBusy;catalogError=errors.length?'Некоторые источники недоступны: '+errors.join(' '):'';if(catalogDone&&!catalogTracks.length)catalogError='Воспроизводимых результатов нет. '+errors.join(' ');render();}}
  }));
}
audio.ontimeupdate=()=>{let r=document.querySelector('#range');if(r&&audio.duration){r.value=audio.currentTime/audio.duration*100;let e=document.querySelector('#elapsed');if(e)e.textContent=time(audio.currentTime);}};
audio.onended=()=>step(1);
audio.volume=.8;
render();
