(() => {
  'use strict';

  const root = document.getElementById('stage-preview');
  const frame = document.createElement('div');
  const aperture = document.createElement('div');
  const photo = new Image();
  frame.className = 'preview-sleeve';
  aperture.className = 'preview-aperture';
  photo.alt = '';
  photo.decoding = 'async';
  frame.append(aperture);
  root.append(frame);

  let selectedPhoto = -1, selectedFilm = -1, cachedSlots = null, poseKey = '';
  const clamp = value => Math.max(0, Math.min(1, value));
  function hide() {
    if (root.hidden) return;
    root.hidden = true;
    delete root.dataset.previewPhase;
    cachedSlots = null;
    poseKey = '';
  }

  function render(state) {
    if (state.phase === 'hero') {
      hide();
      return;
    }
    const photos = state.phase === 'gallery' && state.collectionProgress >= .5;
    const mode = photos ? 'gallery' : state.phase === 'film' ? 'film' : 'rack';
    const opening = clamp(photos ? state.fanProgress || 0 : mode === 'film' ? state.progress || 0 : 0);
    const position = photos ? state.galleryPosition || 0 : state.selection ?? state.index;
    const index = Math.round(position);
    let media = state.poster;
    if (photos) {
      const still = window.PortfolioStills[index];
      if (still && selectedPhoto !== index) {
        photo.src = still.src;
        selectedPhoto = index;
      }
      media = photo;
    } else if (mode === 'film' && state.media?.tagName === 'VIDEO' && state.media.readyState >= 2) {
      media = state.media;
    }
    if (media && aperture.firstChild !== media) aperture.replaceChildren(media);
    if (!media && aperture.firstChild) aperture.replaceChildren();
    selectedFilm = photos ? -1 : state.index;
    const key = [mode, index, position.toFixed(3), opening.toFixed(3)].join('/');
    if (key === poseKey) return;
    poseKey = key;
    cachedSlots = null;
    root.hidden = false;
    root.dataset.previewPhase = mode;
    const closed = 1 - opening;
    const sway = position - index;
    frame.style.setProperty('--sleeve-yaw', ((-16 + sway * 10) * closed).toFixed(2) + 'deg');
    frame.style.setProperty('--sleeve-roll', ((-5 + sway * 5) * closed).toFixed(2) + 'deg');
    frame.style.setProperty('--sleeve-shift', ((6 + sway * 10) * closed).toFixed(2) + '%');
    frame.style.setProperty('--sleeve-scale', (1 - .14 * closed).toFixed(3));
  }

  function galleryOrigins() {
    if (root.hidden || root.dataset.previewPhase !== 'gallery' || selectedPhoto < 0) return [];
    if (cachedSlots) return cachedSlots;
    const stage = root.getBoundingClientRect();
    const bounds = frame.getBoundingClientRect();
    if (!stage.width || !stage.height) return [];
    const x = (bounds.left - stage.left) / stage.width, y = (bounds.top - stage.top) / stage.height;
    const w = bounds.width / stage.width, h = bounds.height / stage.height;
    cachedSlots = [];
    cachedSlots[selectedPhoto] = {quad: [{x,y}, {x:x+w,y}, {x:x+w,y:y+h}, {x,y:y+h}]};
    return cachedSlots;
  }

  function hitSelectedFilm(x, y, index) {
    if (root.hidden || root.dataset.previewPhase !== 'rack' || selectedFilm !== index) return false;
    const b = frame.getBoundingClientRect();
    return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom;
  }

  window.addEventListener('resize', () => { cachedSlots = null; });
  hide();
  window.PosterStage = {render, hide, galleryOrigins, hitSelectedFilm};
})();
