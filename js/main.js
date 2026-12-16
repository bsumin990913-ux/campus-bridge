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
})();
