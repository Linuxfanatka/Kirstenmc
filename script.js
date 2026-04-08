const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const revealElements = document.querySelectorAll('[data-reveal]');
if (revealElements.length) {
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

  revealElements.forEach((element) => revealObserver.observe(element));
}

const counters = document.querySelectorAll('[data-counter]');
if (counters.length) {
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const element = entry.target;
      const target = Number(element.dataset.counter || '0');
      const duration = 1300;
      const start = performance.now();

      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = Math.round(target * eased);
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          element.textContent = String(target);
        }
      };

      requestAnimationFrame(tick);
      counterObserver.unobserve(element);
    });
  }, { threshold: 0.6 });

  counters.forEach((counter) => counterObserver.observe(counter));
}

const spotlight = document.getElementById('spotlight');
window.addEventListener('pointermove', (event) => {
  if (!spotlight || window.innerWidth < 780) return;
  spotlight.style.opacity = '1';
  spotlight.style.left = `${event.clientX}px`;
  spotlight.style.top = `${event.clientY}px`;
});
window.addEventListener('pointerleave', () => {
  if (spotlight) spotlight.style.opacity = '0';
});

const tiltCards = document.querySelectorAll('.tilt-card');
tiltCards.forEach((card) => {
  card.addEventListener('pointermove', (event) => {
    if (prefersReducedMotion || window.innerWidth < 980) return;
    const rect = card.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 8;
    const rotateX = (0.5 - y) * 8;
    card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
  });
  card.addEventListener('pointerleave', () => {
    card.style.transform = '';
  });
});

const embersCanvas = document.getElementById('embers');
const ctx = embersCanvas?.getContext('2d');
let embers = [];
let canvasWidth = 0;
let canvasHeight = 0;
let animationFrameId = null;

function createEmber() {
  return {
    x: Math.random() * canvasWidth,
    y: Math.random() * canvasHeight,
    radius: Math.random() * 1.8 + 0.5,
    speedY: Math.random() * 0.35 + 0.12,
    speedX: (Math.random() - 0.5) * 0.24,
    alpha: Math.random() * 0.35 + 0.08,
    pulse: Math.random() * Math.PI * 2,
  };
}

function resizeCanvas() {
  if (!embersCanvas || !ctx) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvasWidth = window.innerWidth;
  canvasHeight = window.innerHeight;
  embersCanvas.width = canvasWidth * ratio;
  embersCanvas.height = canvasHeight * ratio;
  embersCanvas.style.width = `${canvasWidth}px`;
  embersCanvas.style.height = `${canvasHeight}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  embers = Array.from({ length: Math.max(28, Math.floor(canvasWidth / 38)) }, createEmber);
}

function drawEmbers() {
  if (!ctx || prefersReducedMotion) return;
  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  embers.forEach((ember) => {
    ember.y -= ember.speedY;
    ember.x += ember.speedX;
    ember.pulse += 0.03;

    if (ember.y < -12 || ember.x < -24 || ember.x > canvasWidth + 24) {
      ember.x = Math.random() * canvasWidth;
      ember.y = canvasHeight + Math.random() * 40;
    }

    const alpha = ember.alpha + Math.sin(ember.pulse) * 0.04;
    const gradient = ctx.createRadialGradient(ember.x, ember.y, 0, ember.x, ember.y, ember.radius * 9);
    gradient.addColorStop(0, `rgba(255, 208, 137, ${Math.max(alpha, 0.06)})`);
    gradient.addColorStop(0.42, `rgba(255, 154, 64, ${Math.max(alpha * 0.55, 0.03)})`);
    gradient.addColorStop(1, 'rgba(255, 120, 48, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(ember.x, ember.y, ember.radius * 9, 0, Math.PI * 2);
    ctx.fill();
  });

  animationFrameId = requestAnimationFrame(drawEmbers);
}

if (embersCanvas && ctx && !prefersReducedMotion) {
  resizeCanvas();
  drawEmbers();
  window.addEventListener('resize', () => {
    cancelAnimationFrame(animationFrameId);
    resizeCanvas();
    drawEmbers();
  });
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function avatarMarkup(person, large = false) {
  if (person.avatar) {
    return `<img class="avatar-image" src="${escapeHtml(person.avatar)}" alt="Аватар ${escapeHtml(person.nickname)}" loading="lazy">`;
  }

  const fallbackText = large ? '■' : '■';
  return `<div class="avatar-fallback" aria-label="Аватар отсутствует">${fallbackText}</div>`;
}

function renderLeader(leader) {
  const container = document.getElementById('leaderCard');
  if (!container || !leader) return;

  container.innerHTML = `
    <article class="leader-card">
      <div class="leader-card__avatar">${avatarMarkup(leader, true)}</div>
      <div class="leader-card__meta">
        <h3>${escapeHtml(leader.nickname)}</h3>
        <div class="leader-card__chips">
          <span class="role-chip">${escapeHtml(leader.role || 'Глава сервера')}</span>
        </div>
        <p>${escapeHtml(leader.description || 'Описание ещё не добавлено.')}</p>
      </div>
    </article>
  `;
}

function renderResidents(residents) {
  const container = document.getElementById('residentsGrid');
  if (!container) return;
  if (!Array.isArray(residents) || residents.length === 0) {
    container.innerHTML = '<div class="loader-card">Список жителей пока пуст.</div>';
    return;
  }

  container.innerHTML = residents.map((resident) => `
    <article class="resident-card">
      <div class="resident-card__avatar">${avatarMarkup(resident)}</div>
      <div>
        <h3>${escapeHtml(resident.nickname)}</h3>
        <div class="resident-card__chips">
          <span class="role-chip">Житель</span>
        </div>
        <p>${escapeHtml(resident.description || 'Описание ещё не добавлено.')}</p>
      </div>
    </article>
  `).join('');
}

async function loadResidents() {
  if (document.body.dataset.page !== 'players') return;
  try {
    const response = await fetch('residents.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    renderLeader(data.leader);
    renderResidents(data.residents);
  } catch (error) {
    const leaderCard = document.getElementById('leaderCard');
    const residentsGrid = document.getElementById('residentsGrid');
    const message = 'Не удалось загрузить residents.json. Откройте сайт через локальный сервер или хостинг, а не прямым файлом.';
    if (leaderCard) leaderCard.innerHTML = `<div class="loader-card">${escapeHtml(message)}</div>`;
    if (residentsGrid) residentsGrid.innerHTML = `<div class="loader-card">${escapeHtml(message)}</div>`;
    console.error(error);
  }
}

loadResidents();
