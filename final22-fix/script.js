const toTop = document.querySelector('.to-top');
function updateTopLink() {
  document.querySelector('header').classList.toggle('scrolled', scrollY > 12);
  const x = window.innerWidth - 32;
  const y = window.innerHeight - 34;
  const overlaps = document.elementsFromPoint(x, y).some(el =>
    el !== toTop && el.closest('button, input, select, textarea, summary, footer, #team p, #request form, .services a, .primary, .line'));
  const services = document.querySelector('.services').getBoundingClientRect();
  const overServices = innerWidth <= 960 && services.top < innerHeight && services.bottom > innerHeight - 70;
  const portrait = innerWidth <= 800 && document.querySelector('.owner-photo').getBoundingClientRect();
  const overPortrait = portrait && portrait.top < innerHeight && portrait.bottom > innerHeight - 60;
  const brief = document.querySelector('.brief');
  const reading = window.innerWidth <= 880 &&
    brief.querySelector('h3').getBoundingClientRect().top < y + 36 &&
    brief.querySelector('.primary').getBoundingClientRect().bottom > y - 36;
  toTop.hidden = window.scrollY < 280 || overlaps || overServices || overPortrait || reading;
}
window.addEventListener('scroll', updateTopLink, {passive:true});
window.addEventListener('pageshow', updateTopLink);
window.addEventListener('resize', updateTopLink);
updateTopLink();

const imagePath = '01-photos/images/';
for (const link of document.querySelectorAll('.direct')) {
  link.href = 'tel:' + settings.phone.replace(/[^+0-9]/g,'');
  link.textContent = settings.phone;
  link.hidden = false;
}
const viewer = document.querySelector('.gallery-view');
const prevCase = viewer.querySelector('.prev-case');
const nextCase = viewer.querySelector('.next-case');
const photo = document.querySelector('.photo');
const companion = document.querySelector('.companion');
const thumbs = document.querySelector('.thumbs');
const title = document.querySelector('.brief h3');
let project = 0;
let viewed = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Keep the previous frame visible until the next image can be painted.
function changeImage(img, src, alt, duration) {
  const parent = img.parentElement;
  parent.querySelector('.old-frame')?.remove();
  let layer;
  if (duration && !reducedMotion.matches && img.complete && img.naturalWidth && img.src !== new URL(src, document.baseURI).href) {
    layer = document.createElement('i');
    layer.className = 'old-frame';
    layer.setAttribute('aria-hidden', 'true');
    layer.style.backgroundImage = 'url("' + img.src + '")';
    if (parent === viewer) layer.style.height = img.offsetHeight + 'px';
    img.after(layer);
  }
  img.alt = alt;
  img.src = src;
  if (!layer) return;
  img.decode().then(() => {
    if (!layer.isConnected || reducedMotion.matches) return;
    return layer.animate([{opacity:1},{opacity:0}], {duration,easing:'ease-in-out'}).finished;
  }).catch(() => {}).finally(() => layer.remove());
}

const track = photo.querySelector('.photo-track');
let carousel;
function mountAlbum(item) {
  carousel?.destroy();
  carousel = null;
  const slides = item.photos.map(([file,label],i) => {
    const img = new Image();
    img.draggable = false;
    img.loading = 'lazy';
    img.alt = item.type + ', ' + label;
    img.src = imagePath + 'projects/' + file + '.webp';
    return img;
  });
  track.replaceChildren(...slides);
  if (window.EmblaCarousel) {
    carousel = EmblaCarousel(photo,{container:track,loop:true,duration:22,watchSlides:false});
    carousel.on('select',api => {
      if (api.selectedScrollSnap() !== viewed) showPhoto(api.selectedScrollSnap());
    });
  } else {
    track.replaceChildren(slides[0]);
  }
}
function showPhoto(index, duration = 240) {
  const {type: name, photos} = projects[project];
  viewed = (index + photos.length) % photos.length;
  const [file, label] = photos[viewed];
  const img = track.children[carousel ? viewed : 0];
  if (carousel) {
    if (carousel.selectedScrollSnap() !== viewed) carousel.scrollTo(viewed, viewer.open || Boolean(lightbox) || reducedMotion.matches);
  } else {
    img.src = imagePath + 'projects/' + file + '.webp';
    img.alt = name + ', ' + label;
  }
  if (projects[project].portrait) {
    const [nextFile, nextLabel] = photos[(viewed + 1) % photos.length];
    const second = companion.querySelector('img');
    second.src = imagePath + 'projects/' + nextFile + '.webp';
    second.alt = name + ', ' + nextLabel;
    companion.setAttribute('aria-label', 'Увеличить фото · ' + nextLabel);
  }
  const text = label + ' · ' + String(viewed + 1).padStart(2,'0') + ' / ' + String(photos.length).padStart(2,'0');
  photo.querySelector('.photo-count').textContent = text;
  [...thumbs.children].forEach((button, i) => button.setAttribute('aria-pressed', i === viewed));
  photo.setAttribute('aria-label', 'Увеличить фото · ' + text);
  const active = thumbs.children[viewed];
  thumbs.scrollLeft = active.offsetLeft - (thumbs.clientWidth - active.offsetWidth) / 2;
  if (viewer.open) {
    changeImage(viewer.querySelector('img'), img.src, img.alt, duration);
    viewer.querySelector('strong').textContent = name + ' · ' + text;
  }
}
const storyToggle = document.querySelector('.case-toggle');
storyToggle.onclick = () => {
  storyToggle.setAttribute('aria-expanded', storyToggle.getAttribute('aria-expanded') !== 'true');
  updateTopLink();
};
const monthNumber = n => n.toLocaleString('ru-RU');
function monthUnit(n) {
  if (!Number.isInteger(n)) return 'месяца';
  return n === 1 ? 'месяц' : n < 5 ? 'месяца' : 'месяцев';
}
function projectDuration(days) {
  // Средний месяц при пятидневке, округление до полумесяца.
  const months = Math.round(days / (52 * 5 / 12) * 2) / 2;
  return '≈ ' + monthNumber(months) + ' ' + monthUnit(months);
}
const projectCount = document.querySelector('.project-nav span');
function adjacent(delta) {
  return (project + delta + projects.length) % projects.length;
}
function showProject(index) {
  const switching = !!title.textContent;
  storyToggle.setAttribute('aria-expanded', 'false');
  project = (index + projects.length) % projects.length;
  const item = projects[project];
  title.textContent = item.type;
  projectCount.dataset.short = (project + 1) + ' / ' + projects.length;
  projectCount.textContent = 'Проект ' + (project + 1) + ' из ' + projects.length;
  document.querySelector('.flat').textContent = 'Краснодар · Ремонт «' + item.tier + '»';
  prevCase.querySelector('span').textContent = projects[adjacent(-1)].type;
  nextCase.querySelector('span').textContent = projects[adjacent(1)].type;
  photo.closest('.album').classList.toggle('portrait', !!item.portrait);
  document.querySelector('.brief dl').hidden = !item.area;

  document.querySelectorAll('.brief dd').forEach((dd,i) => {
    const value = [item.area,projectDuration(item.workDays),item.price][i];
    dd.parentElement.hidden = !value;
    dd.textContent = value ?? '';
  });
  document.querySelector('.task').textContent = item.task;
  document.querySelector('.solution').textContent = item.solution;
  thumbs.style.setProperty('--count',item.photos.length);
  thumbs.replaceChildren(...item.photos.map(([file,label],i) => {
    const button = document.createElement('button');
    const img = new Image();
    img.loading = 'lazy';
    img.alt = label;
    button.setAttribute('aria-label', label + ', фото ' + (i+1));
    img.onerror = () => {
      img.onerror = null;
      img.src = imagePath + 'projects/' + file + '.webp';
    };
    img.src = 'images/thumbs/' + file + '.webp';
    button.append(img);
    button.onclick = () => showPhoto(i);
    return button;
  }));
  mountAlbum(item);
  showPhoto(0, switching ? 360 : 0);
  if (switching && !viewer.open && !reducedMotion.matches) {
    for (const el of document.querySelectorAll('.brief h3,.brief dl,.flat,.case-story,.thumbs')) {
      el.getAnimations().forEach(animation => animation.cancel());
      el.animate([{opacity:0},{opacity:1}], {duration:340,easing:'ease-out'});
    }
  }
}
document.querySelector('.slide.prev').onclick = () => showPhoto(viewed - 1);
document.querySelector('.slide.next').onclick = () => showPhoto(viewed + 1);
const projectSizes = {"01-01-bedroom-clean-natural-98":[1086,1448],"01-02-bath-natural-98":[1086,1448],"01-03-hall-clean-natural-98":[1086,1448],"01-04-living-natural-98":[1086,1448],"01-05-dining-natural-98":[1086,1448],"01-06-kitchen-natural-98":[1086,1448],"02-01-kitchen-clean-natural-98":[1448,1086],"02-02-bedroom-clean-natural-98":[1448,1086],"02-03-entrance-natural-98":[1086,1448],"02-04-bath-natural-98":[1448,1086],"02-05-kitchen-detail-natural-98":[1086,1448],"02-06-bedroom-side-clean-natural-98":[1448,1086],"02-07-wc-natural-98":[1086,1448],"02-08-hall-natural-98":[1086,1448],"04-01-kitchen-natural-98":[1086,1448],"04-02-kitchen-window-natural-98":[1086,1448],"04-03-hall-natural-98":[1086,1448],"04-04-room-natural-98":[1086,1448],"04-05-wardrobe-natural-98":[1086,1448],"04-06-bath-natural-98":[1086,1448],"04-07-wc-natural-98":[1086,1448],"05-01-kitchen-clean-natural-98":[941,1672],"05-02-entrance-natural-98":[941,1672],"05-03-bedroom-clean-natural-98":[941,1672],"05-04-bath-clean-natural-98":[941,1672],"05-05-bedroom-2-clean-natural-98":[941,1672],"05-06-dining-clean-natural-98":[941,1672],"05-07-hall-natural-98":[941,1672],"05-08-balcony-natural-98":[941,1672],"06-01-living-clean-natural-98":[1086,1448],"06-02-kitchen-natural-98":[1086,1448],"06-03-entrance-natural-98":[1086,1448],"06-04-hall-natural-98":[1086,1448],"06-05-bath-natural-98":[1086,1448],"06-06-wc-natural-98":[1086,1448],"06-07-room-clean-natural-98":[1086,1448],"06-08-bedroom-clean-natural-98":[1086,1448],"07-01-living-clean-natural-98":[1448,1086],"07-02-kitchen-natural-98":[1448,1086],"07-03-dining-natural-98":[1448,1086],"07-04-bedroom-clean-natural-98":[1448,1086],"07-05-bath-natural-98":[1086,1448],"07-06-hall-natural-98":[1448,1086],"07-07-room-clean-natural-98":[1448,1086],"07-08-balcony-clean-natural-98":[1086,1448],"corner-glass-01-clean-natural-97":[1536,1024],"corner-glass-02-clean-natural-97":[1536,1024],"corner-glass-03-clean-natural-97":[1536,1024],"corner-glass-04-clean-natural-97":[1536,1024],"corner-glass-05-clean-natural-97":[1536,1024],"corner-glass-06-clean-natural-97":[1536,1024],"corner-glass-07-clean-natural-97":[1536,1024],"corner-glass-08-clean-natural-97":[1536,1024],"tihaya-alleya-01-light-98":[1536,1024],"tihaya-alleya-02-light-98":[1536,1024],"tihaya-alleya-03-light-98":[1536,1024],"tihaya-alleya-04-light-98":[1536,1024],"tihaya-alleya-05-light-98":[1536,1024],"tihaya-alleya-06-light-98":[1536,1024],"yuzhny-kvartal-01-light-98":[1536,1024],"yuzhny-kvartal-02-light-98":[1536,1024],"yuzhny-kvartal-03-light-98":[1536,1024],"yuzhny-kvartal-04-light-98":[1536,1024],"yuzhny-kvartal-05-light-98":[1536,1024]};
let lightbox;
const controls = viewer.querySelector('.viewer-controls');
function openGallery() {
  const item = projects[project];
  const api = new PhotoSwipe({
    dataSource: item.photos.map(([file,label]) => {
      const [width,height] = projectSizes[file];
      return {src:imagePath+'projects/'+file+'.webp',width,height,alt:item.type+', '+label};
    }),
    index:viewed, bgOpacity:1, counter:false, arrowPrev:false, arrowNext:false,
    closeTitle:'Закрыть', zoomTitle:'Изменить масштаб', errorMsg:'Не удалось загрузить фото',
    showHideAnimationType:'none', zoomAnimationDuration:reducedMotion.matches ? 0 : 220,
    returnFocus:false, paddingFn:() => ({top:50,bottom:controls.offsetHeight || (innerWidth<=840?144:80),left:0,right:0})
  });
  lightbox = api;
  api.on('afterInit', () => {
    api.element.append(controls);
    api.updateSize(true);
  });
  api.on('change', () => {
    showPhoto(api.currIndex);
    controls.querySelector('strong').textContent = item.type + ' · ' + photo.querySelector('.photo-count').textContent;
  });
  api.on('destroy', () => {
    viewer.append(controls);
    lightbox = null;
    photo.focus({preventScroll:true});
  });
  api.init();
}
function switchAlbum(delta) {
  const next = adjacent(delta);
  if (!lightbox) return showProject(next);
  if (lightbox.isDestroying) return;
  lightbox.on('destroy', () => queueMicrotask(() => {
    showProject(next);
    openGallery();
  }));
  lightbox.destroy();
}

prevCase.onclick = () => switchAlbum(-1);
nextCase.onclick = () => switchAlbum(1);
document.querySelector('.project-nav button:first-child').onclick = () => switchAlbum(-1);
document.querySelector('.project-nav button:last-child').onclick = () => switchAlbum(1);
showProject(0);
// Load both resources in parallel once, including on file:// previews.
let galleryAssets;
function loadGallery() {
  if (galleryAssets) return galleryAssets;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'vendor/photoswipe-5.4.4.css';
  const js = document.createElement('script');
  js.src = 'vendor/photoswipe-5.4.4.js';
  galleryAssets = Promise.all([css,js].map(node => new Promise((resolve,reject) => {
    node.onload = resolve;
    node.onerror = reject;
    document.head.insertBefore(node,document.querySelector('link[href^="style.css"]'));
  }))).then(() => Boolean(window.PhotoSwipe)).catch(() => {
    css.remove();
    js.remove();
    galleryAssets = null;
    return false;
  });
  return galleryAssets;
}
photo.onclick = async () => {
  if (photo.hasAttribute('aria-busy') || lightbox || viewer.open) return;
  if (projects[project].photos.every(([key])=>projectSizes[key])) {
    const album = project;
    photo.setAttribute('aria-busy','true');
    const ready = await loadGallery();
    photo.removeAttribute('aria-busy');
    if (album !== project || document.querySelector('dialog[open]')) return;
    if (ready) return openGallery();
  }
  const original = track.children[carousel ? viewed : 0];
  const full = new Image();
  full.src = original.src;
  full.alt = original.alt;
  viewer.prepend(full);
  viewer.querySelector('strong').textContent = projects[project].type + ' · ' + photo.querySelector('.photo-count').textContent;
  viewer.showModal();
};
companion.onclick = () => {
  showPhoto(viewed + 1);
  photo.click();
};
for (const el of [viewer, photo, companion]) {
  el.onkeydown = event => {
    if (event.key === 'ArrowLeft') showPhoto(viewed - 1);
    if (event.key === 'ArrowRight') showPhoto(viewed + 1);
  };
  if (el === photo && carousel) continue;
  let origin;
  el.ontouchstart = e => { origin = e.touches[0]; };
  el.ontouchend = e => {
    if (!origin) return;
    const dx = e.changedTouches[0].clientX - origin.clientX;
    const dy = e.changedTouches[0].clientY - origin.clientY;
    if (Math.abs(dx) > Math.max(45, Math.abs(dy)*1.5)) showPhoto(viewed - Math.sign(dx));
    origin = null;
  };
}
viewer.querySelector('.close').onclick = () => viewer.close();
viewer.onclick = event => { if (event.target === viewer) viewer.close(); };
viewer.querySelector('.viewer-bar button:first-child').onclick = () => lightbox ? lightbox.prev() : showPhoto(viewed - 1);
viewer.querySelector('.viewer-bar button:last-child').onclick = () => lightbox ? lightbox.next() : showPhoto(viewed + 1);
viewer.onclose = () => {
  viewer.querySelector('.old-frame')?.remove();
  viewer.querySelector('img')?.remove();
};

const form = document.forms.remont;
const output = form.querySelector('output');
const copyButton = document.querySelector('#copy');
const submit = document.querySelector('#submit');
const contacts = document.querySelector('#contacts');

const phone = form.elements.phone;
const designPrice = "от 2 000 ₽/м²";
document.querySelector('#design-note').textContent = 'Дизайн-проект отдельно — ' + designPrice;
const measurementIntro = document.querySelector('.quiz-intro p').textContent;
const callbackTiming = document.querySelector('#quiz-time').textContent;
const preview = location.hostname.endsWith('.github.io') || location.protocol !== 'https:' || ['localhost','127.0.0.1','[::1]'].includes(location.hostname);
const error = document.querySelector('#phone-error');


function clearResult() {
  output.textContent = '';
  copyButton.hidden = true;
  copyButton.textContent = 'Скопировать заявку';
}

if (preview) {
  submit.textContent = 'Создать черновик';
  document.querySelector('#mode').textContent = 'Предпросмотр. Заявку можно скопировать, отправка отключена.';
}
const steps = [...form.querySelectorAll('fieldset')];
const back = form.querySelector('#back');
const actions = form.querySelector('.quiz-actions');
let advanceTimer;
const meter = form.querySelector('progress');
const recap = document.querySelector('#recap');
let step = 0;
let quick = false;
let flow = 'standard';
const timing = form.elements.preferredStart;
for (const radio of form.elements.start) timing.add(new Option(radio.value, radio.value));
function refreshAnswers() {
  const answers = [
    ['Объект', [form.elements.kind.value, form.elements.area.value && form.elements.area.value + ' м²'].filter(Boolean).join(', ')],
    ['Работы', form.elements.scope.value],
    ['Тип ремонта', form.elements.repairType.value],
    ['Ориентир', form.elements.estimate.value],
    ['Срок ремонта', form.elements.duration.value],
    ['Начало', flow === 'estimate' ? timing.value : form.elements.start.value]
  ];
  recap.replaceChildren();
  if (quick) return;
  for (const [key, value] of answers) {
    if (!value) continue;
    const term = document.createElement('dt');
    const info = document.createElement('dd');
    term.textContent = key;
    info.textContent = value;
    recap.append(term,info);
  }
}
let leavingStep;
function switchQuestion(index) {
  if (leavingStep) return;
  if (reducedMotion.matches) return renderStep(index);
  const direction = index > step ? 1 : -1;
  leavingStep = steps[step].animate(
    [{opacity:1},{opacity:0,transform:'translateX(' + (-8 * direction) + 'px)'}],
    {duration:130,easing:'ease-in',fill:'forwards'}
  );
  leavingStep.onfinish = () => {
    renderStep(index);
    steps[index].animate([{opacity:0,transform:'translateX(' + (10 * direction) + 'px)'},{opacity:1,transform:'none'}],
      {duration:240,easing:'ease-out'});
  };
}
function renderStep(index, focus = true) {
  clearTimeout(advanceTimer);
  if (leavingStep) {
    leavingStep.onfinish = null;
    leavingStep.cancel();
    leavingStep = null;
  }
  step = index;
  clearResult();
  steps.forEach((panel,i) => {
    panel.hidden = i !== step;
    panel.disabled = quick && panel !== contacts;
  });
  const last = step === steps.length - 1;
  const standard = flow === 'standard';
  form.classList.toggle('standard', standard);
  recap.classList.toggle('standard',standard);
  const calculated = flow === 'estimate';
  const isBooking = standard || calculated;
  const designRequest = flow === 'design';
  steps[2].disabled = quick || calculated;
  timing.disabled = !calculated;
  timing.parentElement.hidden = !calculated;
  meter.hidden = quick || calculated;
  meter.max = steps.length;
  meter.value = step + 1;
  form.querySelector('.meter strong').textContent = designRequest ? 'Дизайн-проект' : quick ? 'Обратная связь' : 'Шаг ' + (step+1) + ' из ' + steps.length;
  document.querySelector('.quiz-intro h2').textContent = designRequest ? 'Обсудить дизайн-проект' : quick ? 'Связаться с Вячеславом' : 'Запишитесь на бесплатный замер';
  document.querySelector('.quiz-intro p').textContent = designRequest ? 'Стоимость дизайн-проекта — ' + designPrice + '. Вячеслав свяжется с вами, чтобы обсудить планировку и сроки.' : quick ? 'Оставьте имя и телефон. Мы свяжемся с вами.' : measurementIntro;
  if (calculated) {
    form.querySelector('.meter strong').textContent = 'Расчёт готов';
    document.querySelector('.quiz-intro h2').textContent = 'Запишитесь на бесплатный замер';
    document.querySelector('.quiz-intro p').textContent = 'Расчёт предварительный. ' + measurementIntro;
  }
  back.hidden = step === 0;
  back.textContent = quick ? 'К вопросам' : '← Назад';
  if (calculated) back.textContent = 'Изменить расчёт';
  (standard ? form.querySelector('.meter') : actions).prepend(back);
  actions.hidden = !last;
  contacts.querySelector('legend').textContent = calculated ? 'Согласуем время замера' : standard ? 'Заявка на бесплатный замер' : 'Как с вами связаться?';
  document.querySelector('#contact-note').hidden = !standard;
  contacts.querySelector('.gift-hint').hidden = !isBooking;
  document.querySelector('#quiz-time').hidden = !(last && isBooking);
  submit.hidden = !last;
  form.querySelector('.data-consent').hidden = !last;
  form.elements.consent.disabled = !last;
  document.querySelector('#mode').hidden = !preview;
  submit.textContent = isBooking ? 'Оставить заявку на замер' : preview ? 'Создать черновик' : flow === 'call' ? 'Заказать звонок' : 'Отправить заявку';
  refreshAnswers();
  updateTopLink();
  if (focus) {
    steps[step].querySelector('legend').focus({preventScroll:true});
    const top = form.getBoundingClientRect().top;
    if (top < document.querySelector('header').getBoundingClientRect().bottom - 2)
      form.scrollIntoView({block:'start',behavior:'instant'});
  }
}
function resetFlow(mode = 'standard') {
  form.reset();
  form.elements.area.value = '';
  for (const name of ['interior','repairType','estimate','duration']) form.elements[name].value = '';
  phone.setCustomValidity('');
  phone.removeAttribute('aria-invalid');
  error.textContent = '';
  document.querySelector('#choice').textContent = '';
  flow = mode;
  quick = ['call','design'].includes(mode);
  form.elements.interior.disabled = quick;
  document.querySelector('#choice').hidden = quick;
  renderStep(mode === 'standard' ? 0 : steps.length - 1, false);
}
// Click also fires when the same answer is selected after going back.
form.addEventListener('click', event => {
  const radio = event.target.closest('.answers input[type=radio]');
  if (!radio || flow !== 'standard' || !steps[step].contains(radio)) return;
  if (leavingStep) { event.preventDefault(); return; }
  clearTimeout(advanceTimer);
  advanceTimer = setTimeout(() => switchQuestion(step + 1), 230);
});
back.onclick = () => {
  clearTimeout(advanceTimer);
  if (flow === 'estimate') { openCalculator(); return; }
  const index = quick ? 0 : step - 1;
  if (quick) { resetFlow(); return; }
  switchQuestion(index);
};
form.onkeydown = event => {
  if (!event.target.matches('.answers input[type=radio]')) return;
  if (event.key === 'Enter') {
    event.preventDefault();
    event.target.click();
  } else if (event.key.startsWith('Arrow')) {
    event.preventDefault();
    clearTimeout(advanceTimer);
    const items = [...steps[step].querySelectorAll('input[type=radio]')];
    const delta = ['ArrowLeft','ArrowUp'].includes(event.key) ? -1 : 1;
    items[(items.indexOf(event.target)+delta+items.length)%items.length].focus({preventScroll:true});
  }
};
renderStep(0,false);
function checkPhone(show) {
  const valid = validPhone(phone.value);
  const message = valid ? '' : 'Проверьте номер. Например, +7 928 123-45-67.';
  phone.setCustomValidity(message);
  if (show || valid) {
    error.textContent = message;
    phone.setAttribute('aria-invalid', String(!valid));
  }
  return valid;
}
phone.oninput = () => checkPhone(false);
phone.onblur = () => checkPhone(true);
phone.oninvalid = () => checkPhone(true);
form.oninput = () => {
  if (form.elements.scope.value !== 'Ремонт под ключ') form.elements.repairType.value = '';
  clearResult();
  refreshAnswers();
};
function draft(data) {
  return [
    data.scope === 'Обратный звонок' ? 'Вячеслав, здравствуйте! Прошу перезвонить мне.' : data.scope === 'Дизайн-проект' ? 'Вячеслав, здравствуйте! Хочу обсудить дизайн-проект.' : 'Вячеслав, здравствуйте! Хочу обсудить ремонт.',
    data.kind && data.kind + (data.area ? ', ' + data.area + ' м².' : '.'),
    data.scope === 'Бесплатный замер' ? 'Хочу записаться на бесплатный замер.' : data.kind && data.scope,
    data.estimate && 'Ориентир за работы без материалов — ' + data.estimate,
    data.duration && 'Ориентировочный срок — ' + data.duration,
    data.repairType && 'Тип ремонта — ' + data.repairType,
    data.start && 'Начало работ — ' + data.start,
    data.interior && 'Примеры отделки — ' + data.interior,
    data.note.trim(),
    data.client.trim() + ', ' + data.phone
  ].filter(Boolean).join('\n');
}
copyButton.onclick = async () => {
  try {
    await navigator.clipboard.writeText(output.textContent);
    copyButton.textContent = 'Скопировано';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(output);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = 'Выберите «Копировать»';
  }
};
function confirmRequest(target, message) {
  dismissMeasureNotice();
  const icon = document.querySelector('.stage-check').cloneNode(true);
  icon.setAttribute('class','sent-check');
  target.replaceChildren(icon, message);
}
async function sendRequest(data) {
    const response = await fetch('/.netlify/functions/request', {
      method:'POST', body:new URLSearchParams(data), signal:AbortSignal.timeout(14000)
    });
    const result = await response.json();
    if (!response.ok || result.accepted !== true) throw new Error('Request failed');
    return result;
}

form.onsubmit = async event => {
  event.preventDefault();
  if (submit.disabled || submit.hidden) return;
  if (!checkPhone(true) || !form.reportValidity()) return;
  const data = new FormData(form);
  const quizBooking = flow === 'standard' || flow === 'estimate';
  if (quizBooking) data.set('action','measure-quiz');
  if (flow === 'design') data.set('scope', 'Дизайн-проект');
  if (flow === 'estimate' && timing.value) data.set('start', timing.value);
  data.delete('preferredStart');
  if (preview) {
    output.textContent = draft(Object.fromEntries(data));
    copyButton.hidden = false;
    if (quizBooking && !measurement.open) { measurement.showModal(); showBookingResult({requestId:'preview'},true); }
    return;
  }
  submit.disabled = true;
  back.disabled = true;
  output.textContent = 'Отправляем заявку…';
  let receipt;
  try {
    receipt = await sendRequest(data);
    contacts.hidden = true;
    document.querySelector('#quiz-time').hidden = true;
    submit.hidden = back.hidden = true;
    form.querySelector('.data-consent').hidden = true;
    form.elements.consent.disabled = true;
    recap.replaceChildren();
    document.querySelector("#choice").textContent = "";
    confirmRequest(output, quizBooking ? 'Спасибо! Заявка принята. ' + callbackTiming : 'Спасибо! Заявка отправлена. Вячеслав свяжется с вами по указанному номеру.');
    form.reset();
    flow = 'standard';
    for (const name of ['interior','repairType','estimate','duration']) form.elements[name].value = '';
    document.querySelector('.meter strong').textContent = 'Готово';
    meter.hidden = true;
    output.tabIndex = -1;
    output.focus();
    phone.setCustomValidity('');
  } catch {
    output.textContent = 'Не удалось подтвердить отправку. Ответы сохранены в форме. Повторите попытку или позвоните Вячеславу.';
  } finally {
    submit.disabled = false;
    back.disabled = false;
  }
  if (quizBooking && !measurement.open && receipt?.requestId) {
    measurement.showModal();
    showBookingResult(receipt,true);
  }
};

document.querySelectorAll('.services a').forEach(link => {
  link.addEventListener('click', () => {
    if (link.hasAttribute('data-design')) return resetFlow('design');
    resetFlow();
    const kind = link.dataset.kind;
    if (kind !== 'Квартира') form.elements.kind.value = kind === 'Коммерция' ? 'Коммерческое помещение' : kind;
    refreshAnswers();
  });
});
const measurement = document.querySelector('#measurement');
const bookingForm = measurement.querySelector('#booking');
const bookingResult = measurement.querySelector('output');
const bookingButton = bookingForm.querySelector('[type=submit]');
const giftForm = measurement.querySelector('#measure-form');
const giftResult = giftForm.querySelector('output');
const bookingTitle = measurement.querySelector('h2');
const closeBooking = measurement.querySelector('.close');
let pendingBooking = false;
const later = giftForm.querySelector('#gift-later');
later.onclick = () => measurement.close();
function showBookingResult(receipt, measure) {
    measurement.querySelector('.eyebrow').textContent = measure ? 'Бесплатный замер' : 'Обратный звонок';
    measurement.querySelector('.booking-preview').hidden = !preview;
    giftForm.hidden = true;
    later.hidden = false;
    bookingForm.hidden = true;
    bookingTitle.textContent = preview ? 'Предпросмотр подтверждения' : 'Спасибо! Заявка принята.';
    const message = callbackTiming + (measure ? ' Согласуем время бесплатного замера.' : '');
    if (preview) bookingResult.textContent = message;
    else confirmRequest(bookingResult,message);
    if (measure && receipt.requestId) {
      giftForm.reset();
      giftForm.elements.requestId.value = receipt.requestId;
      giftForm.querySelector('fieldset').disabled = false;
      giftForm.querySelector('[type=submit]').hidden = false;
      giftResult.textContent = '';
      giftForm.hidden = false;
    }
    if (!measurement.open) return;
    measurement.scrollTop = 0;
    closeBooking.focus({preventScroll:true});

}

document.querySelectorAll('[data-measure], [data-callback]').forEach(button => button.addEventListener('click', event => {
  event.preventDefault();
  if (!pendingBooking) {
    const callback = button.hasAttribute('data-callback');
    const scope = callback ? 'Обратный звонок' : 'Бесплатный замер';
    if (bookingForm.elements.scope.value !== scope) bookingForm.reset();
    bookingForm.elements.scope.value = scope;
    bookingForm.elements.phone.setCustomValidity('');
    bookingForm.hidden = false;
    giftForm.hidden = true;
    bookingResult.textContent = '';
    measurement.querySelector('.eyebrow').textContent = scope;
    bookingTitle.textContent = callback ? 'Обсудим ваш ремонт' : 'Согласуем время замера';
    bookingForm.querySelector('.gift-hint').hidden = callback;
    bookingForm.querySelector('.booking-intro').hidden = !callback;
    bookingButton.textContent = callback ? 'Перезвоните мне' : 'Оставить заявку на замер';
    bookingForm.querySelector('.booking-time').textContent = callbackTiming + (callback ? '' : ' Смету подготовим после замера.');
    measurement.querySelector('.booking-preview').hidden = !preview;
  }
  measurement.showModal();
  measurement.scrollTop = 0;
}));
closeBooking.onclick = () => measurement.close();
measurement.addEventListener('click', event => {
  if (event.target !== measurement) return;
  const box = measurement.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) measurement.close();
});
bookingForm.oninput = () => {
  bookingForm.elements.phone.setCustomValidity('');
  bookingResult.textContent = '';
};
bookingForm.onsubmit = async event => {
  event.preventDefault();
  if (pendingBooking || bookingForm.hidden) return;
  const number = bookingForm.elements.phone;
  if (!validPhone(number.value)) {
    number.setCustomValidity('Проверьте номер. Например, +7 928 123-45-67.');
    number.reportValidity();
    return;
  }
  const data = new FormData(bookingForm);
  const measure = data.get('scope') === 'Бесплатный замер';
  pendingBooking = bookingButton.disabled = true;
  bookingResult.textContent = 'Отправляем заявку…';
  try {
    const receipt = preview ? {requestId:'preview'} : await sendRequest(data);
    bookingForm.reset();
    showBookingResult(receipt,measure);
  } catch {
    bookingResult.textContent = 'Не удалось подтвердить отправку. Повторите попытку или позвоните по номеру ' + settings.phone + '.';
    bookingResult.scrollIntoView({block:'nearest'});
  } finally {
    pendingBooking = bookingButton.disabled = false;
  }
};
giftForm.onsubmit = async event => {
  event.preventDefault();
  const button = giftForm.querySelector('[type=submit]');
  if (pendingBooking || giftForm.hidden || button.hidden) return;
  const data = new FormData(giftForm);
  data.set('action','gift');
  const options = giftForm.querySelector('fieldset');
  pendingBooking = options.disabled = button.disabled = later.disabled = true;
  giftResult.textContent = 'Сохраняем выбор…';
  try {
    if (!preview) await sendRequest(data);
    button.hidden = true;
    later.hidden = true;
    giftResult.textContent = (preview ? 'Предпросмотр выбора — ' : 'Ваш подарок к договору — ') + data.get('gift') + '.';
  } catch {
    options.disabled = false;
    giftResult.textContent = 'Заявка уже принята. Подарок не удалось сохранить. Повторите выбор или сообщите о нём при звонке.';
  } finally {
    pendingBooking = button.disabled = later.disabled = false;
    if (measurement.open) giftResult.scrollIntoView({block:'nearest'});
  }
};
const calc = document.querySelector('#calculator');
const metres = calc.querySelector('#metres');
const slider = document.querySelector('#area-slider');
slider.oninput = () => {
  metres.value = slider.value;
  calculate();
};
const money = n => Math.round(n).toLocaleString('ru-RU') + ' ₽';
const kindSelect = calc.querySelector('#calc-kind');
for (const input of form.elements.kind) kindSelect.add(new Option(input.value, input.value));
const repairTypes = calc.querySelector('#repair-types');
const selectedRepair = () => settings.repairs[repairTypes.querySelector('input:checked').value];
function showScope(container, repair) {
  const works = repair.works || [];
  container.querySelector('ul').replaceChildren(...works.map(workItem));
}
function workItem(work) {
  const li = document.createElement('li');
  li.textContent = work;
  return li;
}
const infoPanel = calc.querySelector('#package-info');
let anchor;
let stopPositioning;
function hideWorks(restoreFocus = false) {
  stopPositioning?.();
  stopPositioning = null;
  infoPanel.hidden = true;
  anchor?.setAttribute('aria-expanded', 'false');
  if (restoreFocus) anchor?.focus({preventScroll:true});
  anchor = null;
}
function toggleWorks(button, repair) {
  if (anchor === button) return hideWorks(true);
  hideWorks();
  anchor = button;
  button.setAttribute('aria-expanded', 'true');
  infoPanel.querySelector('strong').textContent = 'Пакет «' + repair.name + '»';
  showScope(infoPanel, repair);
  infoPanel.hidden = false;
  const {autoUpdate,computePosition,offset,flip,shift,size,hide} = FloatingUIDOM;
  const bounds = {padding:10, boundary:calc};
  const update = async () => {
    const pos = await computePosition(button,infoPanel,{
      strategy:'fixed',placement:'bottom-end',
      middleware:[offset(6),flip(bounds),shift(bounds),size({...bounds,apply({availableHeight}){
        infoPanel.style.maxHeight = Math.max(110,Math.floor(availableHeight)) + 'px';
      }}),hide({boundary:calc})]
    });
    if (anchor !== button) return;
    if (pos.middlewareData.hide?.referenceHidden) return hideWorks();
    Object.assign(infoPanel.style,{left:pos.x+'px',top:pos.y+'px'});
  };
  stopPositioning = autoUpdate(button,infoPanel,update);
  infoPanel.scrollTop = 0;
  infoPanel.querySelector('button').focus({preventScroll:true});
}
infoPanel.querySelector('button').onclick = () => hideWorks(true);
calc.addEventListener('pointerdown',event=>{
  if (anchor && !infoPanel.contains(event.target) && !event.target.closest('.work-info')) hideWorks();
});
calc.addEventListener('focusin',event=>{
  if (anchor && !infoPanel.contains(event.target) && !event.target.closest('.work-info')) hideWorks();
});
calc.addEventListener('cancel',event=>{
  if (anchor) {event.preventDefault();hideWorks(true)}
});
calc.addEventListener('close',()=>hideWorks());
const defaultPackage = 'Комфорт';
settings.repairs.forEach((repair, index) => {
  const label = document.createElement('label');
  const radio = document.createElement('input');
  radio.type = 'radio';
  radio.name = 'repair';
  radio.value = index;
  radio.checked = repair.name === defaultPackage;
  const title = document.createElement('strong');
  title.textContent = repair.name;
  const description = document.createElement('small');
  description.textContent = repair.description;
  const rate = document.createElement('span');
  rate.textContent = repair.min.toLocaleString('ru-RU') + '–' + repair.max.toLocaleString('ru-RU') + ' ₽/м²';
  label.append(radio, title, rate, description);
  if (!window.FloatingUIDOM) return repairTypes.append(label);
  const row = document.createElement('div');
  row.className = 'repair-option';
  const info = document.createElement('button');
  info.type = 'button';
  info.className = 'work-info';
  info.setAttribute('aria-label','Состав работ — ' + repair.name);
  info.setAttribute('aria-controls','package-info');
  info.setAttribute('aria-expanded','false');
  info.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.4"/></svg>';
  info.onclick = () => toggleWorks(info,repair);
  row.append(label,info);
  repairTypes.append(row);
});
repairTypes.onchange = calculate;
kindSelect.onchange = calculate;
function priceRange(rate, area = 1) {
  const low = money(area * rate.min);
  return rate.max == null ? 'от ' + low : low + ' – ' + money(area * rate.max);
}
function durationRange(repair, area) {
  const band = settings.areaLimits.findIndex(limit => area <= limit);
  if (!repair.months || band === -1) return 'После замера';
  const from = repair.months[band];
  const to = from + (area > 80 ? 1 : 0.5);
  return monthNumber(from) + '–' + monthNumber(to) + ' ' + monthUnit(to);
}
const hasFlow = Boolean(customElements.get('number-flow'));
const factsDuration = 1650;
function counter() {
  const node = document.createElement('number-flow');
  node.locales = 'ru-RU';
  node.transformTiming = {duration:340,easing:'ease-out'};
  node.spinTiming = node.transformTiming;
  node.setAttribute('aria-hidden','true');
  return node;
}
const totalText = calc.querySelector('#total');
const animatedTotal = document.createElement('div');
animatedTotal.setAttribute('aria-hidden','true');
animatedTotal.className='flow-total';
totalText.after(animatedTotal);
function renderTotal(rate,area,valid) {
  const text = valid ? priceRange(rate,area) : 'Введите площадь от ' + metres.min + ' до 10 000 м²';
  if (totalText.textContent !== text) totalText.textContent = text;
  const animate = valid && hasFlow && !reducedMotion.matches && text.length<=25;
  animatedTotal.hidden = !animate;
  totalText.classList.toggle('only-reader',animate);
  if (!animate) return;
  const values = rate.max == null ? [rate.min] : [rate.min,rate.max];
  if (animatedTotal.childElementCount!==values.length) {
    animatedTotal.replaceChildren();
    if (values.length===1) animatedTotal.append('от ');
    for(const [i] of values.entries()){
      if (i) animatedTotal.append(' – ');
      const part = document.createElement('span');
      part.append(counter(),' ₽');
      animatedTotal.append(part);
    }
  }
  animatedTotal.querySelectorAll('number-flow').forEach((el,i)=>{
    const n = Math.round(values[i]*area);
    if (el.value!==n) el.update(n);
  });
}

let draggingArea = false;
const rail = document.createElement('div');
if (window.noUiSlider) {
  rail.id = 'area-rail';
  slider.after(rail);
  noUiSlider.create(rail,{
    start:60,connect:'lower',range:{min:Number(slider.min),max:300},step:1,animate:false,
    handleAttributes:[{'aria-label':'Площадь объекта в квадратных метрах'}],
    tooltips:{to:n=>Math.round(n)+' м²'}
  });
  slider.hidden=true;
  // noUiSlider uses the initial range for Home and End after updateOptions.
  rail.addEventListener('keydown', event => {
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    event.stopPropagation();
    metres.value = event.key === 'Home' ? slider.min : slider.max;
    calculate();
  }, true);
  rail.noUiSlider.on('slide',(_,handle,values)=>{
    draggingArea = true;
    metres.value = Math.round(values[0]);
    calculate();
    draggingArea = false;
  });
}

function calculate() {
  const kind = kindSelect.value;
  const min = kind === 'Новостройка' || kind === 'Вторичное жильё' ? 35 : 1;
  if (+metres.min !== min) {
    metres.min = slider.min = String(min);
    document.querySelector('#area-min').textContent = min + ' м²';
    rail.noUiSlider?.updateOptions({range:{min,max:Number(slider.max)}},false);
  }
  const area = metres.valueAsNumber;
  const valid = metres.validity.valid && area >= min;
  if (valid) {
    if (!draggingArea && document.activeElement !== slider) {
      const limit = Math.max(300, Math.ceil(area/100)*100);
      if (+slider.max!==limit) {
        slider.max = limit;
        rail.noUiSlider?.updateOptions({range:{min,max:limit}},false);
      }
      rail.noUiSlider?.set(area,false);
    }
    slider.value = area;
    document.querySelector('#area-limit').textContent = slider.max + ' м²';
  }
  calc.querySelector('#use-area').disabled = !valid;
  const objectRate = settings.objectRates[kind];
  repairTypes.hidden = Boolean(objectRate);
  const repair = objectRate || selectedRepair();
  const duration = calc.querySelector('#duration');
  duration.parentElement.hidden = !valid;
  duration.textContent = valid ? durationRange(repair, area) : '';
  renderTotal(repair,area,valid);
  calc.querySelector('#price-note').textContent = objectRate ? priceRange(repair) + ' за м²' : '';
  hideWorks();
}
metres.oninput = calculate;
function openCalculator(event) {
  const fromProject = event?.currentTarget?.closest('.brief');
  calc.dataset.interior = fromProject ? projects[project].type : event ? '' : form.elements.interior.value;
  metres.value = form.elements.area.value || '60';
  kindSelect.value = fromProject ? 'Новостройка' : form.elements.kind.value || 'Новостройка';
  const name = fromProject ? projects[project].tier : (!event && form.elements.repairType.value) || defaultPackage;
  repairTypes.querySelectorAll('input').forEach(input => input.checked = settings.repairs[input.value].name === name);
  calculate();
  calc.showModal();
  calc.scrollTop = 0;
}
document.querySelectorAll('[data-calc]').forEach(button => button.onclick = openCalculator);
calc.querySelector('.close').onclick = () => calc.close();
calc.querySelector('#use-area').onclick = () => {
  calc.close();
  if (flow !== 'estimate') resetFlow('estimate');
  form.elements.interior.value = calc.dataset.interior;
  form.elements.area.value = metres.value;
  form.elements.kind.value = kindSelect.value;
  form.elements.scope.value = 'Ремонт под ключ';
  if (settings.objectRates[kindSelect.value]) {
    form.elements.repairType.value = '';
    if (kindSelect.value === 'Коммерческое помещение') form.elements.scope.value = 'Нужна консультация';
  } else {
    form.elements.repairType.value = selectedRepair().name;
  }
  form.elements.estimate.value = calc.querySelector('#total').textContent;
  form.elements.duration.value = calc.querySelector('#duration').textContent;
  renderStep(steps.length - 1, false);
  document.querySelector('#request').scrollIntoView();
  contacts.querySelector('legend').focus({preventScroll:true});
};

const report = document.querySelector('#report');
document.querySelector('#show-report').onclick = () => report.showModal();
report.querySelector('.close').onclick = () => report.close();

// Mirror the open guarantee on the illustrative contract.
const promises = [...document.querySelectorAll('.promises details')];
const clauses = document.querySelector('.clauses');
function highlightClause() {
  const active = promises.findIndex(item => item.open);
  clauses.classList.toggle('highlighted', active >= 0);
  if (active >= 0) clauses.style.setProperty('--row', active);
}
promises.forEach(item => item.addEventListener('toggle', highlightClause));
highlightClause();

// Проигрываем цепочку этапов один раз, когда начало списка попадает в кадр.
(() => {
  const stages = document.querySelector('.process ol');
  if (!stages || !('IntersectionObserver' in window) ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const section = stages.closest('.process');
  [...stages.children].forEach((stage, index) => stage.style.setProperty('--step', index));
  section.classList.add('is-waiting');
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    section.classList.replace('is-waiting', 'is-playing');
  }, { threshold: 0.25 });
  observer.observe(stages);
})();

// Only animate an entrance once the section is actually in view.
(() => {
  if (!('IntersectionObserver' in window) || reducedMotion.matches) return;
  const facts = document.querySelector('.facts');
  const contract = document.querySelector('.contract-art');
  contract.classList.add('waiting');
  const hints = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .75) continue;
      hints.unobserve(entry.target);
      entry.target.parentElement.classList.add('hint');
    }
  },{threshold:.75});
  for (const item of promises) {
    const summary = item.querySelector('summary');
    hints.observe(summary);
    summary.addEventListener('click', () => {
      hints.unobserve(summary);
      item.classList.remove('hint');
    },{once:true});
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .35) continue;
      observer.unobserve(entry.target);
      if (entry.target === contract) contract.classList.remove('waiting');
      if (reducedMotion.matches) continue;
      if (entry.target === contract) {
        contract.classList.add('signing');
        continue;
      }
      const counters = [...facts.querySelectorAll('strong')].map(el => {
        const text = el.textContent;
        el.setAttribute('aria-label',text);
        el.style.minWidth = el.offsetWidth + 'px';
        return {el,text,limit:parseInt(text,10)};
      }).filter(item => Number.isFinite(item.limit));
      const start = performance.now();
      function tick(now) {
        const t = reducedMotion.matches ? 1 : Math.min(1, Math.max(0,(now-start)/factsDuration));
        for (const {el,text,limit} of counters) {
          const n = Math.floor(limit * (1 - (1-t)**2));
          const nextText = text.endsWith(' лет')
            ? n + (n === 1 ? ' год' : n >= 2 && n <= 4 ? ' года' : ' лет')
            : text.replace(/[0-9]+/,n);
          if (el.textContent !== nextText) el.textContent = nextText;
          if (t === 1) el.style.minWidth = '';
        }
        if (t < 1) requestAnimationFrame(tick);
      }
      tick(start);
    }
  }, {threshold:.35});
  observer.observe(facts);
  observer.observe(contract);
})();

document.querySelectorAll('.legal-text').forEach(doc => {
  doc.addEventListener('click', event => {
    if (event.target !== doc) return;
    const box = doc.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) doc.close();
  });
});
document.querySelectorAll('.legal-links button, .cookie-notice [aria-controls], .data-consent [aria-controls]').forEach(button => {
  const doc = document.getElementById(button.getAttribute('aria-controls'));
  button.addEventListener('click', () => {
    doc.showModal();
    doc.scrollTop = 0;
  });
});

(() => {
  const notice = document.querySelector('.cookie-notice');
  const key = 'etalon_cookie_accepted';
  function accepted() {
    try { if (localStorage.getItem(key) === '1') return true; } catch {}
    try { return document.cookie.split(';').some(item => item.trim() === key + '=1'); }
    catch { return false; }
  }
  notice.hidden = accepted();
  document.querySelector('#accept-cookies').addEventListener('click', () => {
    notice.hidden = true;
    try { localStorage.setItem(key, '1'); } catch {}
    if (!accepted()) {
      try { document.cookie = key + '=1; Path=/; Max-Age=31536000; SameSite=Lax' +
        (location.protocol === 'https:' ? '; Secure' : ''); } catch {}
    }
    updateTopLink();
  });
  window.addEventListener('storage', event => {
    if (event.key === key && event.newValue === '1') notice.hidden = true;
  });
  window.addEventListener('pageshow', () => {
    if (accepted()) notice.hidden = true;
  });
})();

function setupMeasureNotice() {
  const card = document.querySelector('.measure-note');
  const key = 'etalon_measure_note';
  const rooms = document.querySelector('#rooms');
  const guarantees = document.querySelector('#faq');
  const cookies = document.querySelector('.cookie-notice');
  let state = '';
  try { state = sessionStorage.getItem(key); } catch {}
  function remember(value) {
    state = value;
    try { sessionStorage.setItem(key,value); } catch {}
  }
  function shrink() {
    if (state === 'closed') return;
    remember('small');
    card.classList.add('compact');
  }
  function dismiss() {
    remember('closed');
    card.hidden = true;
    clearTimeout(timer);
    updateTopLink();
  }
  let timer;
  if (state === 'small') shrink();
  card.querySelector('.dismiss-note').onclick = dismiss;
  card.querySelector('#gift-book').addEventListener('click',shrink);
  const projectCTA = rooms.querySelector('.brief .primary');
  const nextPhoto = rooms.querySelector('.slide.next');
  function refresh() {
    if (state === 'closed') return;
    const blocked = document.hidden || document.querySelector('dialog[open],.pswp') ||
      (!cookies.hidden && cookies.getBoundingClientRect().bottom > 0);
    const cta = projectCTA.getBoundingClientRect();
    const nearAction = cta.top < innerHeight && cta.bottom > innerHeight - (state ? 80 : 180);
    const arrow = nextPhoto.getBoundingClientRect();
    card.classList.toggle('narrow', innerWidth <= 800 && arrow.top < innerHeight && arrow.bottom > innerHeight - 144);
    const visible = !blocked && !nearAction && rooms.getBoundingClientRect().top < innerHeight * .65 &&
      guarantees.getBoundingClientRect().top > innerHeight;
    if (visible === !card.hidden) return;
    card.hidden = !visible;
    clearTimeout(timer);
    if (visible && !state) timer = setTimeout(shrink,10000);
    updateTopLink();
  }
  const observer = new MutationObserver(refresh);
  observer.observe(document.body,{childList:true});
  observer.observe(cookies,{attributes:true,attributeFilter:['hidden']});
  document.querySelectorAll('dialog').forEach(d=>observer.observe(d,{attributes:true,attributeFilter:['open']}));
  window.addEventListener('scroll',refresh,{passive:true});
  window.addEventListener('resize',refresh);
  window.addEventListener('pageshow',refresh);
  document.addEventListener('visibilitychange',refresh);
  refresh();
  return dismiss;
}
const dismissMeasureNotice = setupMeasureNotice();

function setupReviews(){
  const list=document.querySelector('.review-list');
  if(!list) return;
  const controls=document.querySelector('.review-controls');
  const [prev,next]=controls.querySelectorAll('button');
  const update=()=>{
    const end=list.scrollWidth-list.clientWidth;
    controls.hidden=end<=1;
    prev.disabled=list.scrollLeft<=1;
    next.disabled=list.scrollLeft>=end-1;
  };
  function move(direction){
    const [first,second]=list.children;
    const step=second.offsetLeft-first.offsetLeft;
    list.scrollTo({left:(Math.round(list.scrollLeft/step)+direction)*step,
      behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  prev.addEventListener('click',()=>move(-1));
  next.addEventListener('click',()=>move(1));
  list.addEventListener('scroll',update,{passive:true});
  window.addEventListener('resize',update);
  update();
}
setupReviews();

// Анимация действует только на телефонах и учитывает системные настройки.
function setupMobileMotion(){
  const media = matchMedia('(max-width:800px) and (prefers-reduced-motion:no-preference)');
  const targets = document.querySelectorAll('main section h2:not(.quiz-intro h2), .review-rating, .owner-pledge');
  let observer;
  function configure(){
    observer?.disconnect();
    targets.forEach(el=>el.classList.remove('mobile-arrival'));
    if (!media.matches || !('IntersectionObserver' in window)) return;
    observer = new IntersectionObserver(entries=>{
      for (const entry of entries) {
        const el = entry.target;
        if(entry.isIntersecting){
          observer.unobserve(el);
          el.classList.add('mobile-arrival');
        }
      }
    });
    targets.forEach(el=>observer.observe(el));
  }
  media.addEventListener('change',configure);
  configure();
}
setupMobileMotion();

// Observe each card separately so the lower row can enter later on short screens.
if ('IntersectionObserver' in window) {
  const serviceObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      serviceObserver.unobserve(entry.target);
      if (!reducedMotion.matches) entry.target.classList.add('service-arrival');
    }
  });
  document.querySelectorAll('.services a').forEach(card => serviceObserver.observe(card));
}
