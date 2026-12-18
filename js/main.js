(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 모바일 메뉴 */
  const toggle = $('.gn-toggle'), nav = $('.gn-nav');
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  nav.addEventListener('click', e => e.target.closest('a') && setMenu(false));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });

  /* 첫 화면: 대학, 기업, 학생 순서로 서명이 끝나면 표와 집계도 함께 바뀐다 */
  const sign = $('[data-sign]');
  const setStep = n => {
    sign.dataset.step = n;
    $$('li', sign).forEach((li, i) => li.classList.toggle('done', i < n));
    const done = n === 3;
    $('[data-sign-label]').textContent = done ? '협약 완료' : `${n} / 3 서명`;
    $('[data-sign-count]').textContent = done ? 46 : 45;
    $('[data-sign-left]').textContent = done ? 2 : 3;
    const st = $('[data-sign-state]');
    st.textContent = done ? '완료' : '서명 중';
    st.classList.toggle('st-wait', !done);
  };
  if (still) setStep(3);
  else {
    setStep(0);
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      [1, 2, 3].forEach(n => setTimeout(setStep, 700 + n * 900, n));
    }, { threshold: .3 });
    io.observe(sign);
  }

  /* 소속 탭: 하나를 고르면 나머지를 끄고, 고른 소속을 문의 폼에 전달한다 */
  const tabs = $$('.sv-tab');
  const selectOrg = (org, { focus = false, animate = true } = {}) => {
    tabs.forEach(t => {
      const on = t.dataset.org === org, pane = $('#' + t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      pane.hidden = !on;
      pane.classList.toggle('is-enter', on && animate);
      if (on && focus) t.focus({ preventScroll: true });
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => t.getAttribute('aria-selected') === 'true' || selectOrg(t.dataset.org));
    t.addEventListener('keydown', e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      selectOrg(tabs[(to + tabs.length) % tabs.length].dataset.org, { focus: true });
    });
  });
  selectOrg('univ', { animate: false });

  $$('[data-org-link]').forEach(a => a.addEventListener('click', () => {
    const field = $('#contact [name="org"]');
    if (field) field.value = a.dataset.orgLink;
  }));

  /* 첫 화면 버튼: 문의 내용 첫 줄을 채운다 */
  const msg = $('#ct-msg');
  $$('[data-ask]').forEach(a => a.addEventListener('click', () => {
    if (msg && !msg.value.trim()) msg.value = a.dataset.ask === '소개서 요청' ? '소개서를 받고 싶습니다.\n' : '';
  }));

  /* 한 번 화면에 들어오면 클래스를 붙인다 */
  const onceIn = (els, opt = {}) => {
    if (still || !('IntersectionObserver' in window)) return els.forEach(el => el.classList.add('is-in'));
    const io = new IntersectionObserver(list => list.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), opt);
    els.forEach(el => io.observe(el));
  };

  /* 고민 카드: 색 면이 펼쳐지고, 누르면 해당 소속 탭을 연다 */
  onceIn($$('.pb'), { threshold: .25 });
  $$('[data-org-tab]').forEach(a => a.addEventListener('click', () => selectOrg(a.dataset.orgTab)));

  /* 운영사 숫자: 왼쪽에서 오른쪽으로 드러남 (smarthr 은 0px 0px -10% 0px) */
  onceIn($$('.tr-fig'), { rootMargin: '0px 0px -10% 0px' });

  /* 스크롤 연동: 기능 면 겹침, 도입 길 그리기 */
  const panels = $$('.ft-panel');
  const clamp01 = v => Math.min(1, Math.max(0, v));
  /* 도입 길: mindmarket ProcessCallout 의 타임라인 순서와 길이를 그대로 쓴다
     main-path-1 .4 → overlap-path .4 → main-path-2 .4 → overlap-end .2, 그림자는 끝나기 .25 전부터 .15 */
  const road = $('.pc-road'), cards = $('.pc-cards'), pic = $('.pc-pic');
  const steps = [['1', 0, .4], ['2', .4, .4], ['3', .8, .4], ['4', 1.2, .2]]
    .map(([k, at, len]) => [$('.pc-path[data-path="' + k + '"]'), at, len]);
  const drawRoad = t => {
    steps.forEach(([el, at, len]) => {
      const d = clamp01((t - at) / len);
      el.style.setProperty('--d', d.toFixed(4));
      el.classList.toggle('is-on', d > .001);
    });
    road.style.setProperty('--shade', clamp01((t - 1.15) / .15).toFixed(3));
  };
  const narrow = matchMedia('(max-width: 768px)');
  const fitSticky = () => panels.forEach(p => { p.style.top = Math.min(0, innerHeight - p.offsetHeight) + 'px'; });
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const vh = innerHeight;
    if (!still) panels.forEach((p, i) => {
      if (!i) return;
      const top = p.getBoundingClientRect().top;
      /* doosan: 다음 면이 yPercent 45 에서 0 으로 올라옴 */
      const k = 1 - clamp01((vh - top) / vh);
      p.firstElementChild.style.transform = k ? `translate3d(0,${(k * 45).toFixed(2)}%,0)` : '';
    });
    if (road && !still) {
      const r = road.getBoundingClientRect();
      /* 원본 data-scroll-offset="10%,70%": 길 윗변이 화면 아래 10% 지점에 오면 그리기 시작 */
      drawRoad(1.4 * clamp01((vh * .9 - r.top) / (vh * .6 + r.height * .5)));
      /* 원본 data-scroll-speed="0.2", 768px 이하는 움직이지 않음 */
      pic.style.setProperty('--py', narrow.matches ? '0px' : ((r.top + r.height / 2 - vh / 2) * .2).toFixed(1) + 'px');
      const c = cards.getBoundingClientRect();
      cards.style.setProperty('--progress', clamp01((vh - c.top) / (vh + c.height)).toFixed(3));
    }
    $('.up').classList.toggle('is-on', scrollY > vh);
  };
  const ask = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  if (road && still) drawRoad(1.4);
  fitSticky();
  onScroll();
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { fitSticky(); ask(); });

  /* 자주 묻는 질문: 높이를 0fr 에서 1fr 로 */
  $$('.fq-q').forEach(b => b.addEventListener('click', () => {
    const open = b.getAttribute('aria-expanded') !== 'true';
    b.setAttribute('aria-expanded', String(open));
    b.closest('.fq-item').classList.toggle('is-open', open);
  }));

  /* 문의 폼: 접수 주소가 정해지기 전이라 보내지 않고 안내만 한다 */
  const form = $('.ct-form'), status = $('.ct-status');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = $$('[required]', form).filter(f => f.type === 'checkbox' ? !f.checked : !f.value.trim());
    $$('[required]', form).forEach(f => f.setAttribute('aria-invalid', String(bad.includes(f))));
    status.classList.toggle('is-error', bad.length > 0);
    if (bad.length) { status.textContent = '표시(*)한 항목을 입력해 주세요.'; bad[0].focus(); return; }
    status.textContent = '시안 화면이라 아직 접수되지 않습니다. 접수 주소가 정해지면 연결합니다.';
  });
  $$('[required]', form).forEach(f => f.addEventListener('input', () => f.removeAttribute('aria-invalid')));
})();
