'use strict';

const data = window.invitation;
const $ = selector => document.querySelector(selector);
const asset = name => 'assets/' + name;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const portrait = matchMedia('(orientation: portrait)');

const make = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text != null) element.textContent = text;
  return element;
};
function picture(file, alt = '', lazy = true, resolve = asset) {
  const img = make('img');
  img.alt = alt;
  if (lazy) img.loading = 'lazy';
  img.src = resolve(file);
  return img;
}
document.querySelectorAll('[data-art]').forEach(img => {
  img.src = asset(data.artwork[img.dataset.art]);
});

const hero = $('.hero');
const scene = $('.scene');
const title = $('h1');

function updateScene() {
  scene.src = asset(portrait.matches ? data.portraitArt.hero : data.artwork.hero);
}
updateScene();
portrait.addEventListener('change', updateScene);

const flock = $('.flock');
const birdShape = flock.firstElementChild;
const flightFormation = [
  [0, 4, 15], [.13, -7, 10], [.19, 13, 12], [.31, 2, 11],
  [.36, -12, 9], [.44, 18, 13], [.55, 8, 11], [.6, -4, 10],
  [.69, -10, 9], [.74, 14, 11], [.85, 3, 12], [.96, 8, 9]
];
flightFormation.forEach(([delay, height, size], index) => {
  const bird = index ? birdShape.cloneNode(true) : birdShape;
  bird.style.setProperty('--flight-delay', delay + 's');
  bird.style.setProperty('--flight-offset', height + 'px');
  bird.style.setProperty('--bird-size', size + 'px');
  bird.style.setProperty('--wing-offset', -((index * .19) % .7) + 's');
  bird.style.setProperty('--wing-speed', (.53 + (index % 4) * .063) + 's');
  if (index) flock.append(bird);
});
$('#invocation').textContent = data.invocation;
$('#welcome').textContent = data.welcome;
document.title = data.names.join(' & ') + ' · Wedding Invitation';
data.names.forEach((name, index) => {
  if (index) title.append(make('small', '', ' & '));
  const span = make('span', '', name);
  span.style.transitionDelay = index * .22 + 's';
  title.append(span);
});

const musicButton = $('#music');
const musicIndicator = $('.music-indicator');
const music = new Audio();
music.preload = 'none';
music.src = data.music;
music.loop = true;
music.volume = .38;
let musicMuted = false;

function updateMusicButton() {
  const playing = !music.paused;
  musicButton.setAttribute('aria-pressed', String(playing));
  musicButton.setAttribute('aria-label', playing ? 'Mute music' : 'Play music');
  musicIndicator.setAttribute('d', playing ? 'M15 8q4 4 0 8m3-11q7 7 0 14' : 'm16 9 6 6m0-6-6 6');
}
music.addEventListener('play', updateMusicButton);
music.addEventListener('pause', updateMusicButton);
musicButton.onclick = () => {
  musicMuted = !music.paused;
  if (musicMuted) music.pause();
  else music.play().catch(updateMusicButton);
};

const gate = $('#gate');
const invitation = $('main');
const openButton = $('#open');
openButton.onclick = async () => {
  openButton.disabled = true;
  document.body.classList.add('opening');
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (!musicMuted) music.play().catch(updateMusicButton);
  if (!reduce.matches) {
    const movingPanels = gate.getAnimations({ subtree: true });
    await Promise.allSettled(movingPanels.map(animation => animation.finished));
  }
  gate.hidden = true;
  document.body.classList.remove('sealed', 'opening');
  document.body.classList.add('entered');
  invitation.inert = false;
  title.focus({ preventScroll: true });
};

const sceneMotion = $('.scene-motion');
hero.addEventListener('click', event => {
  if (reduce.matches || event.target !== scene || !scene.naturalWidth) return;
  const bounds = scene.getBoundingClientRect();
  const scale = Math.max(bounds.width / scene.naturalWidth, bounds.height / scene.naturalHeight);
  const width = scene.naturalWidth * scale;
  const height = scene.naturalHeight * scale;
  const left = event.clientX - bounds.left;
  const top = event.clientY - bounds.top;
  // Translate the tap through the crop applied by object-fit: cover.
  const imageX = (left + (width - bounds.width) / 2) / width;
  const imageY = (top + (height - bounds.height) * (portrait.matches ? .5 : 1)) / height;
  const pondHalfWidth = .1 + (imageY - .65) * .65;
  const onWater = portrait.matches
    ? imageY >= .65 && imageY <= .96 && Math.abs(imageX - .5) < pondHalfWidth
    : imageY >= .93;
  if (!onWater) return;
  const ripple = make('div', 'water-drop touch-ripple');
  ripple.style.left = left + 'px';
  ripple.style.top = top + 'px';
  ripple.append(make('i'), make('i'), make('i'));
  sceneMotion.append(ripple);
  setTimeout(() => ripple.remove(), 2300);
});
function scrollCard(entry, isFamily = false) {
  const card = make('article', 'scroll');
  const sheet = make('div', 'sheet');
  sheet.append(make('h2', '', entry.name));
  entry.lines.forEach(line => sheet.append(make('p', '', line)));
  if (entry.venue) sheet.append(make('p', '', data.venues[entry.venue].address));
  if (entry.phones) {
    const contacts = make('p', 'contacts');
    entry.phones.forEach(phone => {
      const contact = make('a', '', phone);
      contact.href = 'tel:+91' + phone;
      contacts.append(contact);
    });
    sheet.append(contacts);
  }
  sheet.append(picture(data.artwork.flourish));
  const pendant = picture(isFamily ? 'patra-floral.png' : data.artwork.pendant);
  pendant.className = 'pendant';
  const winding = make('div', 'winding');
  winding.append(make('div', 'roller'), sheet, make('div', 'roller lower'));
  if (isFamily) {
    const bouquet = make('div', 'patra-flowers');
    bouquet.setAttribute('aria-hidden', 'true');
    bouquet.append(pendant, pendant.cloneNode(true));
    card.append(bouquet, winding);
  } else {
    card.append(winding, pendant);
  }
  return card;
}
$('#families').append(...data.families.map(entry => scrollCard(entry, true)));
$('#notes').append(...data.notes.map(entry => scrollCard(entry)));
const asDate = date => new Date(date + 'T12:00:00Z');
const dateLabel = (date, withWeekday = false) => asDate(date).toLocaleDateString('en-GB', {
  weekday: withWeekday ? 'short' : undefined,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC'
});
const timeLabel = time => new Date('2000-01-01T' + time + ':00Z').toLocaleTimeString('en-US', {
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'UTC'
});
const monthFormat = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone: 'UTC' });
const dateParts = [
  data.weddingDate.slice(8),
  monthFormat.format(asDate(data.weddingDate)).toUpperCase(),
  data.weddingDate.slice(0, 4)
];
const windows = $('.windows');
const dateAction = $('.date-action');
const revealDate = $('#reveal');
const saveDate = $('#save-date');
const reels = ['DATE', 'MONTH', 'YEAR'].map(label => {
  const tile = make('div', 'window');
  const reel = make('div', 'date-reel');
  tile.append(make('b', '', label), reel);
  windows.append(tile);
  return reel;
});
['left', 'right'].forEach(side => {
  const img = picture(data.artwork.elephant);
  img.className = 'elephant ' + side;
  windows.append(img);
});

revealDate.onclick = async () => {
  revealDate.disabled = true;
  const year = Number(dateParts[2]);
  const month = Number(data.weddingDate.slice(5, 7));
  const weddingDay = Number(dateParts[0]);
  const preceding = (value, cycle, steps) => (value - steps - 1 + cycle) % cycle + 1;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const candidates = [
    Array.from({ length: 6 }, (_, index) => String(preceding(weddingDay, daysInMonth, 6 - index)).padStart(2, '0')),
    Array.from({ length: 6 }, (_, index) => {
      const earlier = new Date(Date.UTC(year, preceding(month, 12, 6 - index) - 1, 1));
      return monthFormat.format(earlier).toUpperCase();
    }),
    Array.from({ length: 6 }, (_, index) => String(year - 6 + index))
  ];
  await Promise.all(reels.map(async (reel, index) => {
    if (!reduce.matches) {
      const strip = make('div', 'date-strip');
      strip.setAttribute('aria-hidden', 'true');
      const values = ['', ...candidates[index], dateParts[index]];
      strip.append(...values.map(value => make('strong', '', value)));
      reel.append(strip);
      const distance = 100 * (values.length - 1) / values.length;
      const animation = strip.animate(
        [{ transform: 'translateY(0)' }, { transform: `translateY(-${distance}%)` }],
        { duration: 1050 + index * 280, delay: index * 90, easing: 'cubic-bezier(.19,.75,.27,1)', fill: 'forwards' }
      );
      // The date still needs to appear if the animation is interrupted.
      await animation.finished.catch(() => {});
    }
    reel.replaceChildren(make('strong', '', dateParts[index]));
  }));
  revealDate.hidden = true;
  saveDate.setAttribute('aria-label', 'Save the date, ' + dateLabel(data.weddingDate));
  saveDate.textContent = 'Save the Date';
  if (!reduce.matches) {
    for (let index = 0; index < 24; index++) {
      const petal = picture(`confetti${index % 3 + 1}.svg`, '', false);
      petal.className = 'petal';
      petal.style.setProperty('--dx', Math.cos(index * 2.4) * (8 + index % 8) + 'vw');
      petal.style.setProperty('--dy', (-40 - (index * 13) % 100) + 'px');
      petal.style.setProperty('--spin', index * 29 + 'deg');
      petal.addEventListener('animationend', () => petal.remove(), { once: true });
      dateAction.append(petal);
    }
  }
};

const gallery = $('.gallery');
const track = $('.track');
const mobileGallery = matchMedia('(max-width: 760px)');
const originals = data.story.map(item => {
  const frame = make('figure', item.wide ? 'frame wide' : 'frame');
  frame.append(picture(item.photo, item.alt, true, path => path));
  return frame;
});
track.append(...originals);

const frameCenter = frame => frame.offsetLeft + frame.offsetWidth / 2;
const trackCenter = () => track.scrollLeft + track.clientWidth / 2;
function centerFrame(frame, behavior = 'instant') {
  track.scrollTo({ left: frameCenter(frame) - track.clientWidth / 2, behavior });
}
function closestFrame() {
  const center = trackCenter();
  return [...track.children].reduce((closest, frame) => (
    !closest || Math.abs(frameCenter(frame) - center) < Math.abs(frameCenter(closest) - center)
      ? frame
      : closest
  ), null);
}
function slide(direction) {
  normalizeMobileLoop();
  pullFrames(-direction * 65);
  const frames = [...track.children];
  const behavior = reduce.matches ? 'instant' : 'smooth';
  if (mobileGallery.matches) {
    const current = frames.indexOf(closestFrame());
    const target = frames[current + direction];
    if (target) centerFrame(target, behavior);
    return;
  }
  const center = trackCenter();
  const reachable = frames.filter(frame => direction * (frameCenter(frame) - center) > 4);
  const target = direction > 0 ? reachable[0] : reachable.at(-1);
  if (target) centerFrame(target, behavior);
  else track.scrollTo({ left: direction > 0 ? track.scrollWidth : 0, behavior });
}
$('#prev').onclick = () => slide(-1);
$('#next').onclick = () => slide(1);

let drag = null;
track.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0) return;
  normalizeMobileLoop();
  drag = { x: event.clientX, offset: track.scrollLeft };
  track.setPointerCapture(event.pointerId);
  track.classList.add('dragging');
});
track.addEventListener('pointermove', event => {
  if (!drag) return;
  pullFrames(event.clientX - (drag.previousX ?? drag.x));
  drag.previousX = event.clientX;
  track.scrollLeft = drag.offset + drag.x - event.clientX;
});
track.addEventListener('lostpointercapture', () => {
  drag = null;
  track.classList.remove('dragging');
  scheduleLoopCheck();
});

let leadingCopy;
let trailingCopy;
let copies = [];
let cycle = 0;
let pendulums = [];
function cloneFrame(frame) {
  const copy = frame.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  return copy;
}
function rebuildGalleryLoop(selected = originals[0]) {
  copies.forEach(copy => copy.remove());
  originals.forEach(frame => frame.style.removeProperty('rotate'));
  leadingCopy = trailingCopy = undefined;
  copies = [];
  if (originals.length > 1) {
    if (mobileGallery.matches) {
      leadingCopy = cloneFrame(originals.at(-1));
      trailingCopy = cloneFrame(originals[0]);
      copies = [leadingCopy, trailingCopy];
      track.prepend(leadingCopy);
      track.append(trailingCopy);
    } else {
      copies = originals.map(cloneFrame);
      track.append(...copies);
    }
  }
  // The displacement of each frame lags behind motion at its suspension point.
  pendulums = [...track.children].map((frame, index) => ({
    frame, angle: 0, speed: 0, stiffness: 44 + (index % originals.length) * 3
  }));
  measureGallery();
  if (selected) centerFrame(selected);
}
function pullFrames(dx) {
  if (!dx || reduce.matches || paused) return;
  for (const p of pendulums) {
    p.speed = Math.max(-145, Math.min(145, p.speed + dx * (p.stiffness / 33)));
  }
}

let lastTouch;
let loopTimer;
function normalizeMobileLoop() {
  if (!leadingCopy || drag || lastTouch) return;
  const center = trackCenter();
  const tolerance = track.clientWidth * .1;
  // Swaying frames can snap slightly off their untransformed center.
  // At the edge the copy matches the real photo, so resetting causes no visible jump.
  if (Math.abs(frameCenter(leadingCopy) - center) < tolerance) centerFrame(originals.at(-1));
  else if (Math.abs(frameCenter(trailingCopy) - center) < tolerance) centerFrame(originals[0]);
}
function scheduleLoopCheck() {
  if (!mobileGallery.matches) return;
  clearTimeout(loopTimer);
  loopTimer = setTimeout(normalizeMobileLoop, 150);
}
track.addEventListener('scrollend', normalizeMobileLoop);
track.addEventListener('scroll', scheduleLoopCheck, { passive: true });
track.addEventListener('touchstart', event => {
  normalizeMobileLoop();
  lastTouch = event.touches[0];
}, { passive: true });
track.addEventListener('touchmove', event => {
  const touch = event.touches[0];
  if (touch && lastTouch) {
    const dx = touch.clientX - lastTouch.clientX;
    const dy = touch.clientY - lastTouch.clientY;
    if (Math.abs(dx) > Math.abs(dy)) pullFrames(dx);
  }
  lastTouch = touch;
}, { passive: true });
for (const type of ['touchend', 'touchcancel']) {
  track.addEventListener(type, event => {
    lastTouch = event.touches[0];
    if (!lastTouch) scheduleLoopCheck();
  }, { passive: true });
}
track.addEventListener('wheel', event => {
  pullFrames(-(event.deltaX || (event.shiftKey ? event.deltaY : 0)));
}, { passive: true });
track.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  slide(event.key === 'ArrowLeft' ? -1 : 1);
});

function settleFrames(dt) {
  const maxAngle = mobileGallery.matches ? 4 : 18;
  for (const p of pendulums) {
    if (!p.speed && !p.angle) continue;
    p.speed += (-p.stiffness * p.angle - 4.6 * p.speed) * dt;
    p.angle = Math.max(-maxAngle, Math.min(maxAngle, p.angle + p.speed * dt));
    if (reduce.matches || (Math.abs(p.angle) < .04 && Math.abs(p.speed) < .12)) {
      p.angle = p.speed = 0;
    }
    p.frame.style.rotate = p.angle.toFixed(3) + 'deg';
  }
}
function measureGallery() {
  cycle = !mobileGallery.matches && copies.length
    ? frameCenter(copies[0]) - frameCenter(originals[0])
    : 0;
}
track.addEventListener('error', event => {
  if (!(event.target instanceof HTMLImageElement)) return;
  const source = event.target.getAttribute('src');
  const index = originals.findIndex(frame => frame.firstElementChild.getAttribute('src') === source);
  if (index < 0) return;
  const selectedSource = closestFrame()?.firstElementChild.getAttribute('src');
  const [frame] = originals.splice(index, 1);
  frame.remove();
  const selected = originals.find(item => item.firstElementChild.getAttribute('src') === selectedSource);
  rebuildGalleryLoop(selected || originals[Math.min(index, originals.length - 1)]);
  if (!originals.length) gallery.hidden = true;
}, true);
rebuildGalleryLoop();
new ResizeObserver(measureGallery).observe(track);
mobileGallery.addEventListener('change', () => {
  const source = closestFrame()?.firstElementChild.getAttribute('src');
  const selected = originals.find(frame => frame.firstElementChild.getAttribute('src') === source);
  rebuildGalleryLoop(selected);
});
let paused = reduce.matches;
let visible = false;
let animation = 0;
let last = 0;
let carry = 0;
let holdUntil = 0;
const motion = $('#gallery-motion');
function updateMotion() {
  motion.textContent = paused ? 'Play' : 'Pause';
  motion.setAttribute('aria-label', motion.textContent + ' gallery movement');
  track.classList.toggle('paused', paused);
  if (paused) {
    for (const pendulum of pendulums) {
      pendulum.angle = pendulum.speed = 0;
      pendulum.frame.style.removeProperty('rotate');
    }
  }
}
motion.onclick = () => {
  paused = !paused;
  updateMotion();
};
reduce.addEventListener('change', () => {
  paused = reduce.matches;
  updateMotion();
});
updateMotion();
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  cancelAnimationFrame(animation);
  if (visible) {
    last = 0;
    animation = requestAnimationFrame(advance);
  }
}).observe(track);
function delayMovement() {
  holdUntil = performance.now() + 2200;
}
for (const event of ['wheel', 'pointerdown', 'touchmove', 'keydown']) {
  track.addEventListener(event, delayMovement, { passive: true });
}
$('.swipe').addEventListener('click', delayMovement);
function advance(now) {
  if (!visible) return;
  if (cycle && !paused && !drag && now > holdUntil) {
    carry += Math.min(now - (last || now), 60) * .028;
    const step = Math.floor(carry);
    if (step) {
      track.scrollLeft = (track.scrollLeft + step) % cycle;
      carry -= step;
    }
  }
  settleFrames(Math.min((now - (last || now)) / 1000, .034));
  last = now;
  animation = requestAnimationFrame(advance);
}

const events = $('#events');
data.events.forEach((event, index) => {
  const location = data.venues[event.venue];
  const address = location.address.includes(location.name)
    ? location.address
    : `${location.name}, ${location.address}`;
  const venueName = location.label || location.name;
  const venueAddress = location.label ? `${location.label}, ${address}` : address;
  const card = make('article', 'event fade');
  const details = make('div', 'event-details');
  const venue = make('div', 'venue');
  const pin = make('a', 'directions');
  const when = make('div', 'when');
  const timing = [event.time && timeLabel(event.time), event.timeNote].filter(Boolean).join(' ');

  pin.href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(address);
  pin.target = '_blank';
  pin.rel = 'noopener noreferrer';
  pin.setAttribute('aria-label', `Open ${venueName} in Google Maps for ${event.name}`);
  pin.title = 'Open in Google Maps';
  pin.append(picture('location.svg'));
  venue.append(make('p', '', venueAddress), pin);

  const date = make('time', '', dateLabel(event.date, true));
  date.dateTime = event.date;
  when.append(date);
  if (timing) when.append(make('span', '', timing));
  details.append(venue, when);
  card.append(picture(event.art), make('h3', '', event.name), details);

  if (index) {
    const divider = picture(data.artwork.ceremonyDivider);
    divider.className = 'event-divider';
    events.append(divider);
  }
  events.append(card);
});
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('shown');
    observer.unobserve(entry.target);
  }
}, { threshold: .15 });
document.querySelectorAll('.scroll, .fade').forEach(section => observer.observe(section));
