const API_BASE = (window.LOGO_API_BASE || "").replace(/\/$/, "");
const form = document.getElementById("searchForm");
const input = document.getElementById("searchInput");
const button = document.getElementById("searchButton");
const gallery = document.getElementById("gallery");
const statusBox = document.getElementById("status");
const loader = document.getElementById("loader");
const count = document.getElementById("resultCount");
const heading = document.getElementById("resultsHeading");
const favoritesToggle = document.getElementById("favoritesToggle");
const favoriteCount = document.getElementById("favoriteCount");
const modal = document.getElementById("previewModal");
const previewImage = document.getElementById("previewImage");
const previewTitle = document.getElementById("previewTitle");
const previewDownload = document.getElementById("previewDownload");

let currentResults = [];
let showingFavorites = false;
let favorites = new Set(JSON.parse(localStorage.getItem("logoStudioFavorites") || "[]"));
let history = JSON.parse(localStorage.getItem("logoStudioHistory") || "[]");

function updateFavoriteCount(){ favoriteCount.textContent = favorites.size; }
function saveFavorites(){ localStorage.setItem("logoStudioFavorites", JSON.stringify([...favorites])); updateFavoriteCount(); }
function showStatus(title, message, symbol="✳"){
  statusBox.hidden = false;
  statusBox.innerHTML = `<div class="status-symbol">${symbol}</div><h3>${escapeHtml(title)}</h3><p>${escapeHtml(message)}</p>`;
}
function escapeHtml(value){
  return String(value).replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
}
function setLoading(active){
  loader.hidden = !active;
  if(active){ statusBox.hidden = true; gallery.innerHTML = ""; }
  button.disabled = active;
  button.querySelector("span").textContent = active ? "جاري البحث..." : "ابحث عن شعارات";
}
function renderCards(items){
  gallery.innerHTML = "";
  statusBox.hidden = items.length > 0;
  if(!items.length){
    showStatus(showingFavorites ? "ما عندك تصاميم محفوظة" : "ما حصلنا نتائج", showingFavorites ? "اضغط على القلب بأي تصميم حتى تضيفه للمفضلة." : "جرّب اسم أو وصف مختلف.", "⌕");
    return;
  }
  for(const [index,item] of items.entries()){
    const card = document.createElement("article");
    card.className = "logo-card";
    const imgWrap = document.createElement("div");
    imgWrap.className = "logo-image";
    const img = document.createElement("img");
    img.src = item.imageUrl;
    img.alt = item.title || `Logo ${index+1}`;
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.onerror = () => { imgWrap.innerHTML = '<span style="color:#555;font-size:12px">تعذّر عرض الصورة</span>'; };
    imgWrap.appendChild(img);
    imgWrap.addEventListener("click", () => openPreview(item));
    const bottom = document.createElement("div");
    bottom.className = "card-bottom";
    const title = document.createElement("span");
    title.className = "card-title";
    title.textContent = item.title || `تصميم ${index+1}`;
    const actions = document.createElement("div");
    actions.className = "card-actions";
    const fav = document.createElement("button");
    fav.className = "icon-button" + (favorites.has(item.imageUrl) ? " active" : "");
    fav.type = "button";
    fav.title = "إضافة للمفضلة";
    fav.textContent = favorites.has(item.imageUrl) ? "♥" : "♡";
    fav.addEventListener("click", () => {
      if(favorites.has(item.imageUrl)) favorites.delete(item.imageUrl);
      else favorites.add(item.imageUrl);
      saveFavorites();
      fav.classList.toggle("active", favorites.has(item.imageUrl));
      fav.textContent = favorites.has(item.imageUrl) ? "♥" : "♡";
      if(showingFavorites) renderCards(getFavoriteItems());
    });
    const download = document.createElement("a");
    download.className = "icon-button";
    download.href = item.downloadUrl;
    download.title = "تحميل الصورة";
    download.textContent = "↓";
    actions.append(fav,download);
    bottom.append(title,actions);
    card.append(imgWrap,bottom);
    gallery.appendChild(card);
  }
}
function getFavoriteItems(){
  const all = [...currentResults, ...history.flatMap(x => x.results || [])];
  const unique = new Map(all.map(x => [x.imageUrl,x]));
  return [...favorites].map(url => unique.get(url) || ({imageUrl:url,title:"تصميم محفوظ",downloadUrl:`${API_BASE}/api/download?url=${encodeURIComponent(url)}`}));
}
function openPreview(item){
  previewImage.src = item.imageUrl;
  previewTitle.textContent = item.title || "تصميم";
  previewDownload.href = item.downloadUrl;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}
function closePreview(){ modal.hidden = true; document.body.style.overflow = ""; }
document.getElementById("modalClose").addEventListener("click",closePreview);
modal.addEventListener("click",e=>{if(e.target.dataset.close)closePreview();});
document.addEventListener("keydown",e=>{if(e.key==="Escape")closePreview();});

async function search(query){
  query = query.trim();
  if(!query){ showStatus("اكتب عبارة البحث", "أدخل اسم مشروع أو وصف للشعار حتى نبدأ."); input.focus(); return; }
  showingFavorites = false;
  favoritesToggle.classList.remove("active");
  heading.textContent = `نتائج البحث عن: ${query}`;
  setLoading(true);
  count.textContent = "جاري البحث";
  try{
    if (!API_BASE || API_BASE.includes("PASTE_YOUR_WISPBYTE")) {
      throw new Error("اربط الموقع بالباك إند أولاً: أضف رابط Wispbyte داخل config.js.");
    }
    const response = await fetch(`${API_BASE}/api/search?q=${encodeURIComponent(query)}`);
    const data = await response.json();
    if(!response.ok || !data.ok) throw new Error(data.error || "تعذّر إكمال البحث.");
    currentResults = (data.results || []).map(item => ({
      ...item,
      downloadUrl: `${API_BASE}${item.downloadUrl}`
    }));
    history.unshift({query,results:currentResults});
    history = history.slice(0,8);
    localStorage.setItem("logoStudioHistory",JSON.stringify(history));
    count.textContent = `${data.count} تصميم`;
    renderCards(currentResults);
    if(!currentResults.length) showStatus("ما حصلنا نتائج",data.message || "جرّب كلمات بحث ثانية.","⌕");
  }catch(error){
    count.textContent = "تعذّر البحث";
    showStatus("ما كدرنا نكمل البحث",error.message || "تحقق من الاتصال وحاول مرة ثانية.","!");
  }finally{ setLoading(false); }
}
form.addEventListener("submit",e=>{e.preventDefault();search(input.value);});
document.querySelectorAll("[data-query]").forEach(el=>el.addEventListener("click",()=>{input.value=el.dataset.query;search(input.value);}));
favoritesToggle.addEventListener("click",()=>{
  showingFavorites = !showingFavorites;
  favoritesToggle.classList.toggle("active",showingFavorites);
  if(showingFavorites){
    heading.textContent = "تصاميمك المفضلة";
    count.textContent = `${favorites.size} محفوظ`;
    renderCards(getFavoriteItems());
  }else{
    heading.textContent = "اكتشف التصاميم";
    if(currentResults.length){count.textContent=`${currentResults.length} تصميم`;renderCards(currentResults);}
    else {count.textContent="بانتظار بحثك";gallery.innerHTML="";showStatus("كل هوية تبدأ بفكرة","اكتب كلمة أو اسم بالأعلى حتى نعرض لك التصاميم المتاحة.");}
  }
});
updateFavoriteCount();


// Color Palette Generator — runs locally in the browser; no API key or backend required.
const paletteSwatches = document.getElementById("paletteSwatches");
const paletteHarmony = document.getElementById("paletteHarmony");
const paletteMessage = document.getElementById("paletteMessage");
const generatePaletteButton = document.getElementById("generatePalette");
const copyPaletteButton = document.getElementById("copyPalette");
const openCoolorsLink = document.getElementById("openCoolors");
let activePalette = [];

function randomInt(min, max){ return Math.floor(Math.random() * (max - min + 1)) + min; }
function normalizeHue(h){ return ((h % 360) + 360) % 360; }
function hslToHex(h, s, l){
  s /= 100; l /= 100;
  const k = n => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = n => {
    const color = l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return Math.round(255 * color).toString(16).padStart(2, "0");
  };
  return (f(0) + f(8) + f(4)).toUpperCase();
}
function hueName(h){
  const names = ["أحمر","أحمر برتقالي","برتقالي","ذهبي","أصفر","أصفر مخضر","أخضر","أخضر فيروزي","فيروزي","سماوي","أزرق","أزرق بنفسجي","بنفسجي","أرجواني","وردي","قرمزي"];
  return names[Math.floor(normalizeHue(h) / 22.5) % names.length];
}
function buildPalette(mode){
  const base = randomInt(0,359);
  const offsets = {
    analogous: [-40,-20,0,20,40],
    complementary: [-24,0,16,180,204],
    triadic: [0,120,240,16,136],
    split: [0,145,215,24,191],
    monochromatic: [0,0,0,0,0]
  }[mode] || [-40,-20,0,20,40];
  const lightness = mode === "monochromatic" ? [29,39,49,60,72] : [39,47,55,63,46];
  const saturation = mode === "monochromatic" ? 58 : randomInt(55,76);
  return offsets.map((offset,index)=>{
    const hue = normalizeHue(base + offset + (mode === "monochromatic" ? 0 : randomInt(-5,5)));
    const sat = Math.max(38,Math.min(82,saturation + randomInt(-7,7)));
    const light = Math.max(27,Math.min(76,lightness[index] + randomInt(-4,4)));
    return {hex:hslToHex(hue,sat,light),name:hueName(hue)};
  });
}
async function copyText(text){
  if(navigator.clipboard && window.isSecureContext){
    await navigator.clipboard.writeText(text);
    return;
  }
  const field = document.createElement("textarea");
  field.value = text;
  field.style.position = "fixed";
  field.style.opacity = "0";
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if(!copied) throw new Error("تعذّر النسخ من هذا المتصفح");
}
function updateCoolorsLink(){
  openCoolorsLink.href = activePalette.length
    ? `https://coolors.co/${activePalette.map(color=>color.hex.toLowerCase()).join("-")}`
    : "https://coolors.co/";
}
function renderPalette(){
  paletteSwatches.innerHTML = "";
  activePalette.forEach((color,index)=>{
    const card = document.createElement("article");
    card.className = "palette-swatch";
    const preview = document.createElement("button");
    preview.type = "button";
    preview.className = "palette-color";
    preview.style.backgroundColor = `#${color.hex}`;
    preview.setAttribute("aria-label",`نسخ اللون #${color.hex}`);
    const copyIcon = document.createElement("span");
    copyIcon.className = "palette-copy-icon";
    copyIcon.textContent = "▢";
    preview.appendChild(copyIcon);
    preview.addEventListener("click",()=>copyOneColor(color.hex));
    const info = document.createElement("div");
    info.className = "palette-swatch-info";
    const hex = document.createElement("b");
    hex.className = "palette-hex";
    hex.textContent = `#${color.hex}`;
    const name = document.createElement("span");
    name.className = "palette-color-name";
    name.textContent = `${color.name} · ${index+1}`;
    info.append(hex,name);
    card.append(preview,info);
    paletteSwatches.appendChild(card);
  });
  updateCoolorsLink();
}
async function copyOneColor(hex){
  try{ await copyText(`#${hex}`); paletteMessage.textContent = `تم نسخ #${hex}`; }
  catch(error){ paletteMessage.textContent = error.message || "تعذّر النسخ"; }
}
function generatePalette(){
  activePalette = buildPalette(paletteHarmony.value);
  renderPalette();
  paletteMessage.textContent = "اضغط على أي لون حتى تنسخ كوده.";
}
generatePaletteButton.addEventListener("click",generatePalette);
copyPaletteButton.addEventListener("click",async()=>{
  if(!activePalette.length) return;
  try{
    await copyText(activePalette.map(color=>`#${color.hex}`).join("\n"));
    paletteMessage.textContent = "تم نسخ أكواد الألوان الخمسة.";
  }catch(error){ paletteMessage.textContent = error.message || "تعذّر النسخ"; }
});
generatePalette();
