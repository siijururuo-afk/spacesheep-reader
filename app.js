/* Spacesheep-style archive reader. Buildless, no external scripts or analytics. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const oldRoom = 'wAbN1ARBm8npJ5qIETukH', newRoom = 'jq7iRGxRfAkdr7Lhsm3JO';
  const rooms = { [oldRoom]: window.ARCHIVE, ...window.SHEEP_ROOMS };
  const requestedRoom = new URL(location.href).searchParams.get('room');
  const roomId = rooms[requestedRoom] ? requestedRoom : (location.hash ? oldRoom : (rooms[newRoom] ? newRoom : oldRoom));
  const data = rooms[roomId];
  if (!data) { $('#messages').textContent = '记录文件加载失败，请确认 data.js 与本页面位于同一目录。'; return; }
  const days = [...new Set(data.messages.map(m => m.date))];
  const names = ['日', '一', '二', '三', '四', '五', '六'];
  const roomLabel = id => (rooms[id].title || id) + ' · ' + rooms[id].messages.at(-1).date;
  for (const sel of [$('#room-select'), $('#room-select-mobile')]) {
    if (!sel) continue;
    for (const id of Object.keys(rooms)) sel.append(new Option(roomLabel(id), id));
    sel.value = roomId;
    sel.onchange = e => {
      const url = new URL(location.href);
      url.searchParams.set('room', e.target.value);
      url.hash = '';
      location.href = url;
    };
  }
  $('#room-meta').textContent = roomLabel(roomId) + ' · ' + data.messages.length.toLocaleString() + ' 条';
  $('#info-count').textContent = data.messages.length.toLocaleString() + ' 条消息 · ' + days.length + ' 个聊天日';
  $('#info-stats').textContent = days[0].replaceAll('-', '.') + ' — ' + days.at(-1).replaceAll('-', '.') + ' · 共 ' + data.messages.length.toLocaleString() + ' 条';
  $('#download-link').href = roomId === newRoom ? '新房间_中韩对照.md' : '聊天记录_中韩对照.md';
  $('#original-link').href = 'https://www.spacesheep.co.kr/askbox/' + roomId;
  $('#join-link').href = 'https://www.spacesheep.co.kr/askbox/' + roomId;
  $('#footer-note').textContent = '当前房间共 ' + data.messages.length.toLocaleString() + ' 条公开消息。时间为韩国时间（UTC+9）。译文由 AI 逐条整理，可展开韩文核对。';

  const positionKey = roomId === oldRoom ? 'spacesheep-position' : 'spacesheep-position-' + roomId;
  let mode = 'zh', size = 15, query = '', mediaOnly = false, selectedDay = '';
  const skin = new URL(location.href).searchParams.get('skin') === 'kkt';
  if (skin) document.body.classList.add('kkt');
  if (roomId === newRoom && !location.hash && !skin) selectedDay = days.at(-1);
  const readStore = (k, f) => { try { return localStorage.getItem(k) || f; } catch { return f; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  mode = readStore('spacesheep-mode', 'zh');
  if (!['zh', 'ko', 'both'].includes(mode)) mode = 'zh';
  size = Number(readStore('spacesheep-size-v3', '15'));
  if (!Number.isFinite(size)) size = 15;
  size = Math.max(13, Math.min(19, size));

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const safeUrl = s => { try { const u = new URL(s); return ['http:', 'https:'].includes(u.protocol) ? u : null; } catch { return null; } };
  const urls = s => [...new Set((s || '').match(/https?:\/\/[^\s<>"“”]+/g) || [])]
    .map(s => s.replace(/[),.，。]+$/, '')).filter(s => safeUrl(s));
  function text(n, s) {
    const rx = /https?:\/\/[^\s<>"“”]+/g;
    let pos = 0, match;
    while ((match = rx.exec(s || ''))) {
      n.append(document.createTextNode(s.slice(pos, match.index)));
      const a = el('a', '', match[0]);
      a.href = match[0]; a.target = '_blank'; a.rel = 'noopener noreferrer';
      n.append(a);
      pos = rx.lastIndex;
    }
    n.append(document.createTextNode((s || '').slice(pos)));
  }
  function quote(s) {
    const q = el('blockquote', 'quote');
    if (skin) {
      q.append(el('div', 'kkt-reply-label', '메시지에 답장'));
      const t = el('div', 'kkt-reply-text'); text(t, s); q.append(t);
    } else text(q, s);
    return q;
  }
  function body(s) { const b = el('p', 'body'); text(b, s); return b; }
  function original(m) {
    const d = el('details', 'original');
    const summary = el('summary', '', '查看韩文原文');
    const content = el('div', 'original-content');
    d.append(summary, content);
    if (m.quote) content.append(quote(m.quote));
    if (m.text) content.append(body(m.text));
    d.open = mode === 'both';
    return d;
  }
  function media(m, container) {
    if (m.images && m.images.length) {
      const grid = el('div', 'media-grid');
      for (const img of m.images) {
        const b = el('button', 'image-button'), i = el('img');
        i.src = img.local || img.url;
        i.alt = '第 ' + m.seq + ' 条消息的图片';
        i.loading = 'lazy'; i.decoding = 'async';
        i.addEventListener('error', () => {
          i.hidden = true;
          b.append(el('span', 'image-fallback', '图片暂时无法显示，点击打开原图 ↗'));
        }, { once: true });
        b.append(i);
        b.addEventListener('click', () => {
          const box = $('#lightbox'), full = box.querySelector('img'), a = box.querySelector('a');
          full.src = i.src; full.alt = i.alt; a.href = img.url;
          box.showModal();
        });
        grid.append(b);
      }
      container.append(grid);
    }
    for (const u of urls([m.text, m.quote].join('\n'))) {
      const parsed = safeUrl(u);
      if (!parsed) continue;
      const a = el('a', 'link-card');
      a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer';
      const info = el('div');
      info.append(el('strong', '', parsed.hostname.replace(/^www\./, '')), el('small', '', u));
      a.append(el('span', 'link-icon', '↗'), info);
      container.append(a);
      let yt;
      if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(parsed.hostname)) yt = parsed.searchParams.get('v');
      if (parsed.hostname === 'youtu.be') yt = parsed.pathname.slice(1);
      if (yt && /^[\w-]{11}$/.test(yt)) {
        const frame = el('iframe', 'video');
        frame.src = 'https://www.youtube-nocookie.com/embed/' + yt;
        frame.title = '聊天消息中的 YouTube 视频';
        frame.loading = 'lazy';
        frame.allowFullscreen = true;
        container.append(frame);
      }
      if (/\.(png|jpe?g|webp|gif)(?:$|\?)/i.test(parsed.pathname)) {
        const i = el('img');
        i.src = u; i.alt = '链接中的图片'; i.loading = 'lazy';
        container.append(i);
      }
    }
  }
  function stampText(m) {
    const h = Number(m.time.slice(0, 2)), min = m.time.slice(3, 5);
    const period = skin ? (h < 12 ? '오전' : '오후') : (h < 12 ? '上午' : '下午');
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return period + ' ' + h12 + ':' + min;
  }
  function message(m, showStamp, grouped) {
    const a = el('article', 'message' + (m.isOwner ? ' owner-msg' : ''));
    a.id = 'm' + m.seq;
    a.dataset.seq = m.seq;
    const stamp = el('div', 'stamp');
    if (skin && m.isOwner) stamp.append(el('span', 'kkt-unread', '1'));
    if (showStamp) {
      const t = el('time', '', stampText(m));
      t.dateTime = m.iso;
      stamp.append(t);
    }
    if (!skin) {
      const id = el('a', '', '#' + m.seq);
      id.href = '#m' + m.seq;
      id.title = '这条消息的永久链接';
      stamp.append(id);
    }
    if (skin) {
      const av = el('div', 'kkt-avatar' + (grouped ? ' kkt-avatar-hidden' : ''), m.isOwner ? '슝' : '');
      a.append(av);
    }
    const bubble = el('div', 'bubble');
    if (skin) {
      // name goes outside/above the bubble, added to the column below
    } else if (m.speaker && m.speaker !== '匿名访客') {
      bubble.append(el('div', 'speaker-tag' + (m.isOwner ? ' owner' : ''), m.speaker + (m.isOwner ? ' · 房主' : '')));
    }
    if (mode === 'ko') {
      if (m.quote) bubble.append(quote(m.quote));
      if (m.text) bubble.append(body(m.text));
    } else {
      if (m.quote) bubble.append(quote(m.quoteZh || m.quote));
      if (m.text) bubble.append(body(m.zh || m.text));
      if (!skin && (m.text || m.quote)) bubble.append(original(m));
    }
    media(m, bubble);
    if (skin && !m.isOwner) {
      const col = el('div', 'msg-col');
      if (!grouped) col.append(el('div', 'kkt-name', m.speaker || '匿名访客'));
      col.append(bubble);
      a.append(col);
    } else {
      a.append(bubble);
    }
    a.append(stamp);
    return a;
  }
  function matches(m) {
    return (!selectedDay || m.date === selectedDay)
      && (!mediaOnly || (m.images && m.images.length) || urls((m.text || '') + ' ' + (m.quote || '')).length)
      && (!query || [m.text, m.zh, m.quote, m.quoteZh, m.speaker, m.date].join('\n').toLocaleLowerCase().includes(query));
  }
  function render() {
    const root = $('#messages');
    const filtered = data.messages.filter(matches);
    const frag = document.createDocumentFragment();
    let section, date;
    filtered.forEach((m, idx) => {
      if (date !== m.date) {
        date = m.date;
        section = el('section', 'day-section');
        section.dataset.day = date;
        const head = el('div', 'day-heading', skin
          ? date.slice(0,4) + '년 ' + Number(date.slice(5,7)) + '월 ' + Number(date.slice(8)) + '일 ' + '일월화수목금토'[new Date(date + 'T12:00:00').getDay()] + '요일'
          : date.replaceAll('-', '.') + ' 星期' + names[new Date(date + 'T12:00:00').getDay()]);
        head.id = 'day-' + date;
        section.append(head);
        frag.append(section);
      }
      const next = filtered[idx + 1];
      const prev = filtered[idx - 1];
      const showStamp = !next || next.date !== m.date || next.time.slice(0, 5) !== m.time.slice(0, 5) || next.speaker !== m.speaker;
      const grouped = !!(prev && prev.date === m.date && prev.speaker === m.speaker && prev.isOwner === m.isOwner);
      section.append(message(m, showStamp, grouped));
    });
    root.replaceChildren(frag);
    $('#empty').hidden = !!filtered.length;
    $('#result').textContent = (query || mediaOnly || selectedDay)
      ? '找到 ' + filtered.length.toLocaleString() + ' 条消息 · 时间正序'
      : '全部 ' + data.messages.length.toLocaleString() + ' 条消息 · 从旧到新';
    document.querySelectorAll('[data-mode]').forEach(b =>
      b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
    updateActive();
  }
  function updateActive() {
    const reading = $('#reading');
    const sections = [...document.querySelectorAll('.day-section')];
    let day = sections[0] && sections[0].dataset.day;
    for (const s of sections) {
      if (s.getBoundingClientRect().top <= reading.getBoundingClientRect().top + 90) day = s.dataset.day;
      else break;
    }
    document.querySelectorAll('.day-link').forEach(a => a.classList.toggle('active', a.dataset.day === day));
  }

  let month;
  for (const date of days) {
    if (month !== date.slice(0, 7)) {
      month = date.slice(0, 7);
      $('#dates').append(el('p', 'nav-month', Number(date.slice(5, 7)) + ' 月 / ' + date.slice(0, 4)));
    }
    const a = el('a', 'day-link');
    a.href = '#day-' + date;
    a.dataset.day = date;
    a.append(
      el('span', '', date.slice(5, 7) + '.' + date.slice(8)),
      el('span', 'weekday', '周' + names[new Date(date + 'T12:00:00').getDay()]),
      el('span', 'count', String(data.messages.filter(m => m.date === date).length))
    );
    a.addEventListener('click', e => { e.preventDefault(); selectDate(date); });
    $('#dates').append(a);
  }
  function updateDayOptions() {
    $('#day-select').replaceChildren(
      new Option('全部日期', ''),
      ...[...days].reverse().map(day =>
        new Option(day + ' · ' + data.messages.filter(m => m.date === day).length + '条', day))
    );
    $('#day-select').value = selectedDay;
  }
  function selectDate(day) {
    selectedDay = day;
    query = ''; mediaOnly = false;
    $('#search').value = ''; $('#media-only').checked = false;
    updateDayOptions(); render();
    $('#reading').scrollTo({ top: 0 });
  }
  let debounce;
  $('#search').addEventListener('input', e => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { query = e.target.value.trim().toLocaleLowerCase(); render(); }, 180);
  });
  $('#day-select').onchange = e => { selectedDay = e.target.value; render(); $('#reading').scrollTo({ top: 0 }); };
  $('#latest-messages').onclick = () => {
    selectDate(days.at(-1));
    requestAnimationFrame(() => {
      const r = $('#reading');
      r.scrollTo({ top: r.scrollHeight });
    });
  };
  $('#all-dates').onclick = () => { selectedDay = ''; updateDayOptions(); render(); $('#reading').scrollTo({ top: 0 }); };
  updateDayOptions();
  $('#media-only').addEventListener('change', e => { mediaOnly = e.target.checked; render(); });
  document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode;
    save('spacesheep-mode', mode);
    render();
  }));
  const applySize = () => {
    document.documentElement.style.setProperty('--body-size', size + 'px');
    $('#smaller').disabled = size <= 13;
    $('#larger').disabled = size >= 19;
    save('spacesheep-size-v3', String(size));
  };
  $('#smaller').onclick = () => { size = Math.max(13, size - 1); applySize(); };
  $('#larger').onclick = () => { size = Math.min(19, size + 1); applySize(); };
  document.addEventListener('keydown', e => {
    if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
      e.preventDefault();
      $('#search').focus();
    }
  });
  const kktMenu=document.querySelector('.kkt-top-icons'); if(kktMenu){kktMenu.style.cursor='pointer';kktMenu.title='房间/日期';kktMenu.onclick=()=>document.body.classList.toggle('kkt-nav');}
  const skinBtn = $('#skin-toggle');
  if (skinBtn) skinBtn.onclick = () => {
    const url = new URL(location.href);
    if (skin) url.searchParams.delete('skin'); else url.searchParams.set('skin', 'kkt');
    location.href = url;
  };
  $('#close-lightbox').onclick = () => $('#lightbox').close();
  $('#lightbox').addEventListener('click', e => { if (e.target === $('#lightbox')) $('#lightbox').close(); });

  const previous = readStore(positionKey, '');
  applySize();
  render();
  if (/^m\d+$/.test(previous) && document.getElementById(previous)) {
    $('#resume').hidden = false;
    $('#resume').href = '#' + previous;
    $('#resume').addEventListener('click', e => {
      e.preventDefault();
      document.getElementById(previous).scrollIntoView({ block: 'center' });
    });
  }
  let scrollTimer;
  $('#reading').addEventListener('scroll', () => {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      updateActive();
      const top = $('#reading').getBoundingClientRect().top;
      const current = [...document.querySelectorAll('.message')]
        .find(m => m.getBoundingClientRect().bottom > top + 60);
      if (current) save(positionKey, current.id);
    }, 150);
  }, { passive: true });
  if (location.hash) {
    requestAnimationFrame(() => {
      const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (target) target.scrollIntoView({ block: 'center' });
    });
  }
})();
