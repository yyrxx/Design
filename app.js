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

function insertInlineAdsterraAd() {
  const slot = document.createElement("div");
  slot.className = "ad-section ad-inline";

  const label = document.createElement("div");
  label.className = "ad-label";
  label.textContent = "إعلان";

  const content = document.createElement("div");
  content.className = "adsterra-inline-content";

  slot.append(label, content);

  const optionsScript = document.createElement("script");
  optionsScript.textContent =
    "atOptions = {'key':'38f0f1734d65296432634540499369e4','format':'iframe','height':250,'width':300,'params':{}};";

  content.appendChild(optionsScript);

  const adScript = document.createElement("script");
  adScript.setAttribute("data-cfasync", "false");
  adScript.src =
    "https://bauval.org/22/38f0f1734d65296432634540499369e4";

  content.appendChild(adScript);

  return slot;
}


function renderCards(items){
  gallery.innerHTML = "";
  statusBox.hidden = items.length > 0;

  if(!items.length){
    showStatus(
      showingFavorites ? "ما عندك تصاميم محفوظة" : "ما حصلنا نتائج",
      showingFavorites ? "اضغط على القلب بأي تصميم حتى تضيفه للمفضلة." : "جرّب اسم أو وصف مختلف.",
      "⌕"
    );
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

    img.onerror = () => {
      imgWrap.innerHTML = '<span style="color:#555;font-size:12px">تعذّر عرض الصورة</span>';
    };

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

    // إعلان Adsterra بعد التصميم الرابع
    if(index === 3){
      gallery.appendChild(insertInlineAdsterraAd());
    }
  }
}

function getFavoriteItems(){
  const all = [...currentResults, ...history.flatMap(x => x.results || [])];
  const unique = new Map(all.map(x => [x.imageUrl,x]));

  return [...favorites].map(url =>
    unique.get(url) || ({
      imageUrl:url,
      title:"تصميم محفوظ",
      downloadUrl:`${API_BASE}/api/download?url=${encodeURIComponent(url)}`
    })
  );
}

function openPreview(item){
  previewImage.src = item.imageUrl;
  previewTitle.textContent = item.title || "تصميم";
  previewDownload.href = item.downloadUrl;
  modal.hidden = false;
  document.body.style.overflow = "hidden";
}

function closePreview(){
  modal.hidden = true;
  document.body.style.overflow = "";
}

document.getElementById("modalClose").addEventListener("click",closePreview);
modal.addEventListener("click",e=>{
  if(e.target.dataset.close) closePreview();
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape") closePreview();
});

async function search(query){
  query = query.trim();

  if(!query){
    showStatus("اكتب عبارة البحث", "أدخل اسم مشروع أو وصف للشعار حتى نبدأ.");
    input.focus();
    return;
  }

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

    if(!response.ok || !data.ok) {
      throw new Error(data.error || "تعذّر إكمال البحث.");
    }

    currentResults = (data.results || []).map(item => ({
      ...item,
      downloadUrl: `${API_BASE}${item.downloadUrl}`
    }));

    history.unshift({query,results:currentResults});
    history = history.slice(0,8);

    localStorage.setItem("logoStudioHistory",JSON.stringify(history));

    count.textContent = `${data.count} تصميم`;
    renderCards(currentResults);

    if(!currentResults.length) {
      showStatus("ما حصلنا نتائج",data.message || "جرّب كلمات بحث ثانية.","⌕");
    }

  }catch(error){
    count.textContent = "تعذّر البحث";
    showStatus("ما كدرنا نكمل البحث",error.message || "تحقق من الاتصال وحاول مرة ثانية.","!");

  }finally{
    setLoading(false);
  }
}

form.addEventListener("submit",e=>{
  e.preventDefault();
  search(input.value);
});

document.querySelectorAll("[data-query]").forEach(el=>
  el.addEventListener("click",()=>{
    input.value=el.dataset.query;
    search(input.value);
  })
);

favoritesToggle.addEventListener("click",()=>{
  showingFavorites = !showingFavorites;
  favoritesToggle.classList.toggle("active",showingFavorites);

  if(showingFavorites){
    heading.textContent = "تصاميمك المفضلة";
    count.textContent = `${favorites.size} محفوظ`;
    renderCards(getFavoriteItems());

  }else{
    heading.textContent = "اكتشف التصاميم";

    if(currentResults.length){
      count.textContent=`${currentResults.length} تصميم`;
      renderCards(currentResults);

    }else{
      count.textContent="بانتظار بحثك";
      gallery.innerHTML="";
      showStatus("كل هوية تبدأ بفكرة","اكتب كلمة أو اسم بالأعلى حتى نعرض لك التصاميم المتاحة.");
    }
  }
});

updateFavoriteCount();
