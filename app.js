(function () {
  var $ = function (i) { return document.getElementById(i); }, API = window.SMILVER_API || '';
  var CONTACT = '請來電 03-531-6873，或寄信至 service@smilver.com。';
  function post(d) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 90000);
    return fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(d), signal: c.signal })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(function () { clearTimeout(t); });
  }
  function say(el, m) { el.textContent = m || ''; el.hidden = !m; }

  var form = $('request-form');
  if (form) {
    var names = { service: '服務類型', custcode: '客戶代碼', company: '公司名稱', person: '聯絡人', phone: '電話', email: 'Email', address: '地址', name: '儀器名稱', brand: '廠牌', model: '型號', serial: '序號', qty: '數量', points: '校正點或範圍', tol: '允收標準', rule: '判定規則', note: '需求說明', items: '校正項目', files: '附件', agree: '個人資料蒐集告知事項' };
    var err = $('form-error'), btn = $('send'), judge = function () {
      var on = form.elements.judge.value === 'yes'; $('v-judge').hidden = !on; $('tol').required = $('rule').required = on && !$('v-cal').hidden;
    };
    // 儀器資料：2 必填、1 選填、0 不填（要和 Google 程式的 SERVICES 一致）
    var SV = { '送件校正': [2, ''], '到府校正': [2, ''], '儀器維修': [2, '請說明故障情形。'], '報告補發': [1, '請填寫原報告編號與補發原因。'], '教育研習': [0, '請說明想了解的主題、人數與希望日期。'], '其他需求': [1, '請說明您的需求。'] };
    var service = function () {
      var n = form.elements.service.value, inst = SV[n][0], cal = /校正$/.test(n);
      $('v-inst').hidden = $('v-inst').disabled = !inst; $('inst-opt').hidden = inst !== 1; $('v-cal').hidden = !cal; $('v-ship').hidden = n !== '送件校正';
      ['name', 'brand', 'model', 'serial', 'qty'].forEach(function (k) { $(k).required = inst === 2; });
      $('note').required = !cal; $('note-opt').hidden = !cal; $('note-label').textContent = cal ? '備註' : '需求說明';
      say($('note-help'), SV[n][1]); $('v-needItem').hidden = true; judge();
    };
    form.addEventListener('change', function (e) { if (e.target.name === 'judge') judge(); if (e.target.name === 'service') service(); if (e.target.name === 'items') $('v-needItem').hidden = true; });
    service();
    var readFile = function (f) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok({ name: f.name, data: String(r.result).split(',')[1] || '' }); }; r.onerror = no; r.readAsDataURL(f); }); };
    form.addEventListener('submit', function (e) {
      e.preventDefault(); say(err);
      if (!API) return say(err, '線上預約尚未開通。' + CONTACT);
      var cal = !$('v-cal').hidden, items = [].slice.call(form.querySelectorAll('[name=items]:checked')).map(function (x) { return x.value; });
      $('v-needItem').hidden = !cal || items.length > 0;
      if (cal && !items.length) { form.querySelector('[name=items]').focus(); return; }
      var fs = [].slice.call($('file').files);
      if (fs.length > 3) return say(err, '附件最多 3 個。');
      if (fs.some(function (f) { return !/\.(pdf|jpe?g|png|docx?|xlsx?)$/i.test(f.name); })) return say(err, '附件只接受 PDF、JPG、PNG、Word、Excel。');
      if (fs.some(function (f) { return f.size > 5242880 || !f.size; })) return say(err, '每個附件不可超過 5 MB，也不可以是空檔案。');
      btn.disabled = true; btn.textContent = '傳送中…';
      Promise.all(fs.map(readFile)).then(function (files) {
        var d = { action: 'book', items: items, files: files, agree: $('agree').checked, website: form.elements.website.value };
        ['custcode', 'company', 'person', 'phone', 'email', 'address', 'name', 'brand', 'model', 'serial', 'qty', 'points', 'note', 'tol', 'rule'].forEach(function (k) { d[k] = $(k).value; });
        ['service', 'judge', 'recal', 'ship'].forEach(function (k) { d[k] = form.elements[k].value; });
        return post(d);
      }).then(function (r) {
        if (r.ok) {
          $('number').textContent = r.number;
          $('mail-note').textContent = r.mailed ? '確認信已寄到您的 Email，信中有查詢進度需要的客戶代碼。' : '確認信沒有寄出。我們會主動與您聯絡，並提供客戶代碼。';
          $('v-editing').hidden = true; $('v-sent').hidden = false; form.reset(); service(); $('sent-title').focus(); return;
        }
        say(err, r.error === 'INVALID' ? '「' + (names[r.field] || '資料') + '」的內容不正確，請修改後再送出。' : r.error === 'BUSY' ? '目前送出人數較多，請稍後再試。' : '系統暫時無法處理。' + CONTACT);
        if (r.field && $(r.field)) $(r.field).focus();
      }).catch(function () { say(err, '無法確認是否送出成功。請先查看 Email 是否收到確認信，再決定是否重送；也可以' + CONTACT.slice(1)); })
        .finally(function () { btn.disabled = false; btn.textContent = '送出需求'; });
    });
    $('again').addEventListener('click', function () { $('v-sent').hidden = true; $('v-editing').hidden = false; $('company').focus(); });
  }

  var tf = $('track-form');
  if (tf) {
    var msg = $('track-msg'), box = $('track-result'), tb = $('find');
    tf.addEventListener('submit', function (e) {
      e.preventDefault(); say(msg); box.hidden = true;
      if (!API) return say(msg, '線上查詢尚未開通。' + CONTACT);
      tb.disabled = true; tb.textContent = '查詢中…';
      post({ action: 'track', code: $('cust').value, number: $('order').value }).then(function (r) {
        if (!r.ok) return say(msg, r.error === 'NOT_FOUND' ? '找不到這筆委託。請確認客戶代碼與編號，或與我們聯絡。' : r.error === 'BUSY' ? '查詢次數過多，請 15 分鐘後再試。' : '系統暫時無法查詢。' + CONTACT);
        $('track-title').textContent = r.cancelled ? '這筆委託已取消' : '目前進度：' + r.stages[r.stage];
        $('track-meta').textContent = r.number + '，更新日期 ' + r.updated;
        var ol = $('stages'); ol.replaceChildren(); ol.hidden = r.cancelled;
        r.stages.forEach(function (n, i) {
          var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('span'), c = document.createElement('span');
          var last = r.stage === r.stages.length - 1, done = i < r.stage || (last && i === r.stage), now = i === r.stage && !last;
          li.className = done ? 'done' : now ? 'now' : ''; if (now) li.setAttribute('aria-current', 'step');
          a.className = 'dot'; a.setAttribute('aria-hidden', 'true'); b.className = 'nm'; b.textContent = n; c.className = 'nt'; c.textContent = done ? '完成' : now ? '進行中' : '';
          li.append(a, b, c); ol.append(li);
        });
        box.hidden = false;
      }).catch(function () { say(msg, '連線失敗，請檢查網路後再試一次。'); })
        .finally(function () { tb.disabled = false; tb.textContent = '查詢'; });
    });
    var pre = sessionStorage.getItem('sv-track');
    if (pre) { sessionStorage.removeItem('sv-track'); pre = JSON.parse(pre); $('cust').value = pre[0]; $('order').value = pre[1]; if (pre[0] && pre[1]) tf.requestSubmit(); }
  }
  var home = $('home-track');
  if (home) home.addEventListener('submit', function (e) { e.preventDefault(); sessionStorage.setItem('sv-track', JSON.stringify([$('cust').value, $('order').value])); location.href = home.getAttribute('action'); });
})();
