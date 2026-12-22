// The preview panel shown by the local preview and the artifact preview. Never part of index.html.
// It switches the work hover (window.FOLIO_HOVER), replays the first-visit grid drawing, and opens a phone view.
// (the gradient band and its presets were removed from the site; this panel now only switches the work hover)
const HEAD = `<script>(function(){try{window.FOLIO_HOVER=localStorage.getItem('workHover2')||'lines';window.FOLIO_WORKS=localStorage.getItem('workLayout2')||'rows';window.FOLIO_HERO=localStorage.getItem('heroVar')||'ring'}catch(e){window.FOLIO_HERO='ring';window.FOLIO_HOVER='lines';window.FOLIO_WORKS='rows'}})();</script>`;
const UI = `
<style>
  #bp{position:fixed;left:12px;top:50%;transform:translateY(-50%);z-index:5000;font:11px/1.35 ui-monospace,Menlo,monospace;color:#eee;
    background:rgba(20,20,22,.93);border-radius:12px;padding:8px;width:236px;max-height:88vh;overflow:auto;overscroll-behavior:contain;box-shadow:0 8px 28px rgba(0,0,0,.25)}
  #bp.min{width:auto;overflow:visible} #bp.min .bpb{display:none}
  #bp header{display:flex;align-items:center;gap:6px;cursor:pointer;text-transform:uppercase;letter-spacing:.06em;padding:2px 4px 6px;position:sticky;top:-8px;background:rgb(22,22,24);z-index:1}
  #bp.min header{padding:2px 4px;position:static;background:none}
  #bp header b{font-weight:400;flex:1} #bp header i{font-style:normal;color:#F58E3F}
  #bp .modes{display:grid;grid-template-columns:1fr 1fr;gap:3px}
  #bp button{display:flex;gap:6px;width:100%;text-align:left;background:none;border:0;color:#cfcfcf;font:inherit;padding:6px 8px;border-radius:7px;cursor:pointer}
  #bp button:hover{background:#2a2a2e} #bp button[aria-pressed=true]{background:#F58E3F;color:#141414}
  #bp button span{opacity:.6}
  #bp p{margin:8px 4px 4px;color:#9a9a9f}
  #bp h4{margin:12px 4px 4px;font:inherit;font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:#8a8a8f}
  #bp .r{display:grid;grid-template-columns:86px 1fr 34px;align-items:center;gap:6px;padding:0 4px;min-height:24px}
  #bp .r label{color:#d2d2d2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #bp .r input{width:100%;accent-color:#F58E3F}
  #bp .r output{text-align:right;color:#8f8f94;font-variant-numeric:tabular-nums}
  #bp .row{display:flex;gap:4px;margin-top:8px} #bp .row button{justify-content:center;background:#2a2a2e;color:#eee}
  #bpPhone{position:fixed;inset:0;z-index:6000;background:rgba(20,20,22,.72);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;
    -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);--s:1}
  #bpPhone[hidden]{display:none}
  .bpp-dev{width:413px;height:872px;padding:10px;border-radius:52px;background:#111;box-shadow:0 30px 80px rgba(0,0,0,.45);transform:scale(var(--s));transform-origin:center;margin:calc((var(--s) - 1) * 436px) 0}
  .bpp-dev iframe{display:block;width:393px;height:852px;border:0;border-radius:42px;background:#fff}
  .bpp-bar{display:flex;align-items:center;gap:8px;font:11px/1 ui-monospace,Menlo,monospace;color:#eee;text-transform:uppercase;letter-spacing:.06em}
  .bpp-bar button{background:#2a2a2e;color:#eee;border:0;border-radius:6px;padding:8px 12px;font:inherit;cursor:pointer}
  #bp textarea{width:100%;height:70px;margin-top:6px;background:#0e0e10;color:#cfcfcf;border:1px solid #333;border-radius:6px;font:10px/1.4 ui-monospace,Menlo,monospace;padding:6px}
</style>
<div id="bp" role="group" aria-label="Preview controls (preview only)">
  <header id="bph"><b>Preview</b><i id="bpn"></i></header>
  <div class="bpb">
    <h4 style="margin-top:2px">Hero</h4>
    <div class="modes" id="bphv"><button type="button" data-hv="ring">Ring</button><button type="button" data-hv="arc">Arc</button><button type="button" data-hv="current">Current</button></div>
    <h4>Work layout</h4>
    <div class="modes" id="bpwl"><button type="button" data-wl="rows">Rows</button><button type="button" data-wl="masonry">Masonry</button><button type="button" data-wl="grid">Grid</button></div>
    <h4>Work hover</h4>
    <div class="modes" id="bpwh">${['lines','scrub','both','off'].map(v => `<button type="button" data-wh="${v}">${{lines:'Lines',scrub:'Scrub',both:'Both',off:'Off'}[v]}</button>`).join('')}</div>
    <div class="row"><button type="button" id="bpw">Replay the work drawing</button></div>
    <div class="row" id="bpmRow"><button type="button" id="bpm">Phone view</button></div>
    <p>Preview only. Choices are kept in this browser.</p>
</div>
</div>
<script>
(() => {
  const el = document.getElementById('bp');
  const setHover = v => { window.FOLIO_HOVER = v; window.FOLIO_HOVER_SET && window.FOLIO_HOVER_SET(v); try { localStorage.setItem('workHover2', v); } catch(e){}
    el.querySelectorAll('[data-wh]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.wh === v))); };
  el.querySelectorAll('[data-wh]').forEach(b => b.addEventListener('click', () => setHover(b.dataset.wh)));
  setHover(window.FOLIO_HOVER || 'lines');
  el.querySelectorAll('[data-hv]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.hv === (window.FOLIO_HERO || 'current')));
    b.addEventListener('click', () => { try { localStorage.setItem('heroVar', b.dataset.hv); } catch(e){} location.reload(); }); });
  el.querySelectorAll('[data-wl]').forEach(b => { b.setAttribute('aria-pressed', String(b.dataset.wl === (window.FOLIO_WORKS || 'rows')));
    b.addEventListener('click', () => { try { localStorage.setItem('workLayout2', b.dataset.wl); } catch(e){} location.reload(); }); });
  document.getElementById('bph').addEventListener('click', () => el.classList.toggle('min'));
  document.getElementById('bpw').addEventListener('click', () => { const w = document.getElementById('works');
    scrollTo({ top: w.offsetTop, behavior: 'instant' }); setTimeout(() => window.FOLIO_GRID_REPLAY && window.FOLIO_GRID_REPLAY(), 250); });
  // phone view: the same page in a 393×852 frame (phone.html), so the phone layout runs as it would on a phone
  // (the preview itself runs inside claude.ai's frame, so "am I framed" can't tell; the phone page marks itself)
  const inFrame = !!window.FOLIO_PHONE || /phone\\.html$/.test(location.pathname);
  if (inFrame){ el.style.display = 'none'; return; }                 // inside the phone view the main panel drives it
  document.getElementById('bpm').addEventListener('click', () => {
    let o = document.getElementById('bpPhone');
    if (!o){
      o = document.createElement('div'); o.id = 'bpPhone';
      o.innerHTML = '<div class="bpp-dev"><iframe title="Phone view" width="393" height="852"></iframe></div>' +
        '<div class="bpp-bar"><span>Phone · 393 × 852</span><button type="button" id="bppr">Reload</button><button type="button" id="bppx">Close</button></div>';
      document.body.appendChild(o);
      o.querySelector('#bppx').addEventListener('click', () => { o.hidden = true; document.documentElement.style.overflow = ''; });
      // the phone page is fetched and written into the frame (srcdoc): no separate page load for the host to block
      const load = () => { const f = o.querySelector('iframe');
        fetch('phone.html', { cache: 'no-store' }).then(r => { if (!r.ok) throw 0; return r.text(); })
          .then(t => { f.srcdoc = t.replace('<head>', '<head><script>window.FOLIO_PHONE=1<\\/script>'); })
          .catch(() => { f.src = 'phone.html'; }); };
      o.querySelector('#bppr').addEventListener('click', load); load();
      const fit = () => o.style.setProperty('--s', Math.min(1, (innerHeight - 110) / 872, (innerWidth - 32) / 413).toFixed(3));
      addEventListener('resize', fit); fit();
    }
    o.hidden = false; document.documentElement.style.overflow = 'hidden';
  });
  if (innerWidth < 700) el.classList.add('min');
})();
</script>`;
module.exports = { HEAD, UI };
