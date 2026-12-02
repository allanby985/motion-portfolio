// The phone shelf uses photographs of the same 3D set and its animated sleeves.
// Choosing the renderer before importing Three keeps the model off that path.
function plateRenderer() {
  let shelf;
  const ready = Promise.resolve(false);
  return {
    mode: 'plates', failed: true, loaded: false, ready,
    init(root) { shelf = root.querySelector('.flat-shelf'); return this; },
    render() { return false; },
    stats() { return {modelReady:false, mode:'plates', displayBounds:null}; },
    galleryOrigins() { return []; },
    captureFilmCase() { return null; },
    hitSelectedFilm(x,y) {
      if (!shelf || shelf.parentElement.hidden || shelf.parentElement.dataset.phase !== 'rack') return false;
      // The two calibrated shelf plates have the same projected crest. The
      // neighbouring sleeve covers everything below the narrow printed strip.
      const bounds = shelf.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return false;
      const u = (x-bounds.left)/bounds.width, v = (y-bounds.top)/bounds.height;
      if (u < .330 || u > .522) return false;
      if (u < .343) return v >= .327 && v <= .548;
      const top = .324 - (u-.343)*.99;
      return v >= top && v <= top+.061;
    }
  };
}

function expose(renderer) {
  window.ArchiveStage = renderer;
  window.dispatchEvent(new Event('archive-stage-ready'));
}

if (window.PortfolioMobileLite) {
  expose(plateRenderer());
} else {
  const source = document.querySelector('script[data-stage-src]')?.dataset.stageSrc;
  import(new URL(source || 'stage.js', import.meta.url).href).then(({default: renderer}) => {
    const init = renderer.init;
    renderer.init = root => {
      init(root);
      function usePlates() {
        const plates = plateRenderer().init(root);
        renderer.mode = plates.mode;
        renderer.hitSelectedFilm = plates.hitSelectedFilm;
        root.querySelector(':scope > canvas')?.remove();
      }
      if (renderer.failed) usePlates();
      else renderer.ready.then(ok => { if (!ok) usePlates(); });
      return renderer;
    };
    expose(renderer);
  }).catch(() => expose(plateRenderer()));
}
