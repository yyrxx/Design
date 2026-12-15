// إن منع المتصفح الاتصال المباشر بـ design.com (CORS) ضع هنا وسيطًا، مثال: 'https://corsproxy.io/?url='
const PROXY = '';
const API = 'https://www.design.com/api/logo/more/1';

const $ = id => document.getElementById(id);
const form = $('form'), inp = $('name'), grid = $('grid'), st = $('status'), go = $('go');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let items = [];

async function fromDesign(name) {
  const q = new URLSearchParams({text: name, searchText: '', prompt: name, searchOrigin: 'AiGenerator', isFromDesignsSearch: 'true'});
  const u = API + '?' + q;
  const r = await fetch(PROXY ? PROXY + encodeURIComponent(u) : u);
  if (!r.ok) throw new Error('http ' + r.status);
  const d = await r.json();
  return (d.assets || []).map(a => a.imageUrl).filter(x => /^https?:\/\//.test(x || ''));
}

// تصاميم بديلة تُرسم في المتصفح عند تعذّر الجلب
const fs = (t, max, w) => Math.max(16, Math.min(max, w / (Array.from(t).length * 0.62)));
const T = (x, y, s, f, fill, t) => '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-size="' + s + '" font-family="' + f + '" font-weight="700" fill="' + fill + '">' + esc(t) + '</text>';
const wrap = b => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">' + b + '</svg>';
const styles = [
  (t, c) => wrap('<circle cx="160" cy="130" r="56" fill="#2F4BFF"/>' + T(160, 130, 64, 'Lalezar', '#fff', c) + T(160, 230, fs(t, 34, 280), 'Tajawal', '#14213D', t)),
  (t, c) => wrap('<rect x="20" y="110" width="280" height="100" rx="22" fill="#0B7A75"/>' + T(160, 160, fs(t, 46, 240), 'Reem Kufi', '#fff', t)),
  (t, c) => wrap(T(160, 150, fs(t, 54, 280), 'Lalezar', '#2B2D42', t) + '<rect x="110" y="190" width="100" height="9" rx="4.5" fill="#C2185B"/>'),
  (t, c) => wrap('<rect x="20" y="90" width="280" height="140" rx="18" fill="#1D3557"/>' + T(160, 150, fs(t, 44, 230), 'Lalezar', '#fff', t) + '<circle cx="160" cy="204" r="7" fill="#F4A300"/>')
];

function render() {
  grid.innerHTML = items.map((it, i) =>
    '<div class="card"><div class="stage">' +
    (it.img ? '<img src="' + esc(it.v) + '" alt="شعار ' + (i + 1) + '" loading="lazy" referrerpolicy="no-referrer">' : it.v) +
    '</div><div class="row">' +
    (it.img ? '<a class="btn" href="' + esc(it.v) + '" target="_blank" rel="noopener">فتح</a>' : '') +
    '<button class="btn" type="button" data-i="' + i + '">' + (it.img ? 'نسخ الرابط' : 'نسخ SVG') + '</button></div></div>'
  ).join('');
}

form.addEventListener('submit', async e => {
  e.preventDefault();
  const name = inp.value.trim();
  if (!name) { st.textContent = 'اكتب اسمًا أولًا.'; return; }
  st.textContent = 'جارٍ جلب الشعارات…'; grid.innerHTML = ''; go.disabled = true;
  try {
    const urls = await fromDesign(name);
    if (!urls.length) throw new Error('empty');
    items = urls.map(v => ({img: true, v}));
    st.textContent = 'تم جلب ' + urls.length + ' شعارًا من design.com.';
  } catch (err) {
    const c = Array.from(name)[0].toUpperCase();
    items = styles.map(f => ({img: false, v: f(name, c)}));
    st.textContent = 'تعذّر جلب شعارات من design.com (غالبًا بسبب منع المتصفح للطلب)، فعرضنا تصاميم بديلة.';
  }
  render(); go.disabled = false;
});

grid.addEventListener('click', async e => {
  const b = e.target.closest('button[data-i]'); if (!b) return;
  const old = b.textContent;
  try { await navigator.clipboard.writeText(items[b.dataset.i].v); b.textContent = 'تم النسخ'; }
  catch (err) { b.textContent = 'تعذّر النسخ'; }
  setTimeout(() => { b.textContent = old; }, 1500);
});
