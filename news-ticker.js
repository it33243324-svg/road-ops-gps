(() => {
  const toolbar = document.querySelector('.kpmap-toolbar-secondary');
  if (!toolbar) return;
  const notices = [
    ['更新', '通常地図と航空写真を切り替えられます'],
    ['規制補助', '地図とKPスライダーで規制の地点を確認できます'],
    ['検索', '施設名・TN・橋から地図上の地点を探せます']
  ];
  const board = document.createElement('section');
  board.className = 'kp-news';
  board.setAttribute('aria-label', 'KPMAPのお知らせ');
  board.innerHTML = '<span class="kp-news-badge">NEWS</span><div class="kp-news-window" aria-hidden="true"><div class="kp-news-track"></div></div><button type="button" class="kp-news-pause" aria-label="お知らせのスクロールを一時停止" aria-pressed="false"><span aria-hidden="true">Ⅱ</span></button><button type="button" class="kp-news-list" aria-haspopup="dialog" aria-label="お知らせ一覧を開く">一覧</button>';
  const items = document.createElement('div');
  items.className = 'kp-news-items';
  const dialog = document.createElement('dialog');
  dialog.className = 'kp-news-dialog';
  dialog.id = 'kp-news-dialog';
  dialog.setAttribute('aria-labelledby', 'kp-news-title');
  dialog.innerHTML = '<header><h2 id="kp-news-title">KPMAPのお知らせ</h2><form method="dialog"><button type="submit" autofocus>閉じる</button></form></header><ul></ul>';
  for (const [kind, title] of notices) {
    const entry = document.createElement('span');
    entry.className = 'kp-news-entry';
    const tag = document.createElement('small');
    tag.textContent = kind;
    entry.append(tag, title);
    items.append(entry);
    const row = document.createElement('li');
    const label = document.createElement('strong');
    label.textContent = kind;
    row.append(label, title);
    dialog.querySelector('ul').append(row);
  }
  board.querySelector('.kp-news-track').append(items, items.cloneNode(true));
  const list = board.querySelector('.kp-news-list');
  list.setAttribute('aria-controls', dialog.id);
  list.addEventListener('click', () => {
    dialog.showModal();
    board.classList.add('kp-news-list-open');
  });
  dialog.addEventListener('close', () => {
    board.classList.remove('kp-news-list-open');
    list.focus({preventScroll:true});
  });
  const pause = board.querySelector('.kp-news-pause');
  pause.addEventListener('click', () => {
    const paused = board.classList.toggle('kp-news-paused');
    pause.setAttribute('aria-pressed', String(paused));
    pause.firstElementChild.textContent = paused ? '▶' : 'Ⅱ';
  });
  toolbar.append(board);
  document.body.append(dialog);
  if (window.IntersectionObserver) {
    const observer = new IntersectionObserver(([entry]) => {
      board.classList.toggle('kp-news-offscreen', !entry.isIntersecting);
    });
    observer.observe(board);
  }
  requestAnimationFrame(() => window.KPMAPKpRuler?.fitViewport?.());
})();
