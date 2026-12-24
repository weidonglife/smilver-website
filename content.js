// 讀取後台核准發布的內容；讀不到時保留網頁內建的文字
(function () {
  var API = window.SMILVER_API, en = document.documentElement.lang === 'en', KEY = 'sv-content', list = document.getElementById('news-list'), home = document.getElementById('home-news'), msg = document.getElementById('news-msg');
  function el(t, x, css) { var e = document.createElement(t); if (x) e.textContent = x; if (css) e.style.cssText = css; return e; }
  function item(n, open) {
    var a = el('article', '', 'border-top:1px solid #E5CDC8;padding:28px 0;display:flex;flex-wrap:wrap;gap:8px 40px'), d = el('time', n.date.replace(/-/g, '/'), 'flex:0 0 120px;color:#6E4B50'), b = el('div', '', 'flex:1 1 420px;min-width:0');
    d.dateTime = n.date; a.id = n.id;
    b.append(el('h2', n.title, 'margin:0;font-size:22px;line-height:1.5;font-weight:700;overflow-wrap:anywhere'));
    if (open) b.append(el('p', n.body, 'margin:8px 0 0;white-space:pre-line;overflow-wrap:anywhere;max-width:44em'));
    else { var h = b.firstChild, k = el('a', n.title); k.href = 'news.html#' + n.id; h.replaceChildren(k); }
    a.append(d, b); return a;
  }
  function draw(c) {
    var old = document.getElementById('sv-notice'); if (old) old.remove();
    var ns = (c.notices || []).filter(function (n) { return !en || n.en; });
    if (ns.length) {
      var bar = el('div', '', 'background:#FAB20B;color:#2B1418;font-family:"Noto Sans TC",sans-serif;font-size:17px;line-height:1.7'); bar.id = 'sv-notice'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', en ? 'Notice' : '公告');
      ns.forEach(function (n) { var p = el('p', '', 'margin:0 auto;max-width:1240px;box-sizing:border-box;padding:12px 24px;white-space:pre-line;overflow-wrap:anywhere'); if (en) p.textContent = n.en; else p.append(el('strong', n.title + '　'), n.body); bar.append(p); });
      document.body.prepend(bar);
    }
    if (c.hours) document.querySelectorAll('[data-cms=hours]').forEach(function (e) { e.style.whiteSpace = 'pre-line'; e.textContent = en ? c.hours.en : c.hours.zh; });
    if (list) { list.replaceChildren.apply(list, c.news.map(function (n) { return item(n, true); })); msg.hidden = c.news.length > 0; msg.textContent = '目前沒有最新消息。'; if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); } }
    if (home) { home.hidden = !c.news.length; document.getElementById('home-news-list').replaceChildren.apply(document.getElementById('home-news-list'), c.news.slice(0, 3).map(function (n) { return item(n, false); })); }
  }
  var saved = null; try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!API) { if (msg) msg.textContent = '目前沒有最新消息。'; return; }
  fetch(API + '?action=content', { credentials: 'omit' }).then(function (r) { return r.json(); }).then(function (c) {
    if (!c.ok || !Array.isArray(c.news)) throw 0;
    draw(c); try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
  }).catch(function () {
    if (saved && Array.isArray(saved.news)) { saved.notices = []; draw(saved); }   // 公告有時效，不用舊資料
    else if (msg) msg.textContent = '暫時無法讀取最新消息，請稍後再試。';
  });
})();
