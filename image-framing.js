(() => {
  const $ = id => document.getElementById(id);
  const { read, encode, visible, clamp, render } = photoFraming;
  const page = $('page'), choice = $('choice'), screen = $('screenSize'), measure = $('measure');
  const canvas = $('canvas'), crop = $('crop'), photo = $('photo'), subject = $('subject');
  const result = $('result'), sample = $('sample'), zoom = $('zoom');
  let images = [], mobile, frame, ready = false, drag, width, height;
  const edges = ['left','top','right','bottom'];
  let exact = false, locate = true;
  const drafts = new WeakMap();
  const current = () => images[choice.selectedIndex];
  const draft = () => drafts.get(current());
  const active = () => mobile && draft().phone || draft().desktop;
  const pixels = n => n+'px';
  const round = n => Math.round(n*10)/10;
  function resizeScreen() {
    const custom = screen.value === 'custom';
    document.querySelector('.custom').hidden = !custom;
    let size = screen.value === 'auto' ? [innerWidth, innerHeight] : screen.value.split('x').map(Number);
    if (custom) size = ['vw','vh'].map(key => clamp(Number($(key).value), 280, 5120));
    else [$('vw').value, $('vh').value] = size;
    [measure.width, measure.height] = size;
    mobile = size[0] <= 575;
    $('mode').textContent = mobile ? 'Phone' : 'Desktop';
    $('fields').textContent = mobile ? 'Phone values' : 'Desktop values';
    if (ready) {
      locate = true;
      renderOtherPhotos();
      draw();
    }
  }

  function hide(message) {
    ready = false;
    drag = null;
    frameObserver.disconnect();
    $('status').textContent = message;
    crop.hidden = photo.hidden = subject.hidden = $('window').hidden = $('inherit').hidden = true;
    $('reset').disabled = $('tools').disabled = $('copy').disabled = true;
    $('vertical').disabled = $('scrollPage').disabled = true;
    $('positionValue').value = '';
    $('viewport').style.visibility = 'hidden';
    for (const id of [...edges,'code','x','y','scale','zoomValue','hint','size','explanation']) $(id).textContent = '';
  }

  function loadPage() {
    hide('Loading published photos...');
    images = [];
    choice.replaceChildren();
    $('cms').href = 'https://app.pagescms.org/github/streamitmail22/USSmock/main/file/' + page.value;
    measure.src = page.selectedOptions[0].dataset.path + '.html?preview='+Date.now();
  }

  // Use a script-free copy of the page to measure real frame sizes, including responsive layout.
  measure.onload = () => {
    const doc = measure.contentDocument;
    const all = doc.querySelectorAll('img[data-frame]');
    doc.querySelector('.uss-header')?.classList.add('interactive');
    doc.documentElement.style.scrollBehavior = 'auto';
    const still = doc.createElement('style');
    still.textContent = '* { animation:none !important; transition:none !important; overflow-anchor:none }';
    doc.head.append(still);
    for (const img of all) {
      img.addEventListener('load', () => {
        if (img === current()) show();
        else {
          const s = drafts.get(img) || read(img);
          render(img,(mobile && s.phone) || s.desktop);
        }
      });
    }
    images = Array.from(all).filter(img =>
      img.dataset.frame !== 'Thumbnail' && (img.dataset.frame === 'Navigation logo') === (page.value === 'shared'));
    for (const [i, img] of images.entries()) {
      choice.add(new Option((i+1)+'. '+img.dataset.frame+' - '+img.getAttribute('src').split('/').pop(), i));
    }
    if (!images.length) return hide('No photos are published on this page.');
    selectPhoto();
  };

  function selectPhoto() {
    const img = current();
    if (!img) return;
    hide('Loading photo...');
    if (!drafts.has(img)) drafts.set(img, read(img));
    locate = true;
    img.loading = 'eager';
    const slide = img.closest('.u-carousel-item');
    if (slide) {
      slide.parentElement.querySelectorAll('.u-carousel-item').forEach(el => el.classList.toggle('u-active', el === slide));
      slide.closest('.u-carousel').querySelectorAll('.u-carousel-thumbnail').forEach((el,i) =>
        el.classList.toggle('u-active', i === choice.selectedIndex));
    }
    renderOtherPhotos();
    photo.alt = img.alt || img.dataset.frame;
    sample.src = photo.src = img.src;
    if (photo.complete && photo.naturalWidth) show();
  }

  function show() {
    const img = current();
    if (!img || photo.src !== img.src || !photo.complete || !photo.naturalWidth || !img.naturalWidth || ready) return;
    frame = img.clientHeight ? img : images.find(el => el.dataset.frame === img.dataset.frame && el.clientHeight) || img;
    frameObserver.observe(frame);
    $('status').textContent = '';
    photo.hidden = crop.hidden = subject.hidden = false;
    $('reset').disabled = $('tools').disabled = $('copy').disabled = false;
    ready = true;
    draw();
  }

  function place(el, left, top, w, h) {
    Object.assign(el.style, { left:pixels(left), top:pixels(top), width:pixels(w), height:pixels(h) });
  }

  function pagePreview() {
    const doc = measure.contentDocument;
    const W = Number(measure.width), H = Number(measure.height);
    const scale = Math.min(result.clientWidth/W, result.clientHeight/H);
    const view = $('viewport');
    place(view,(result.clientWidth-W*scale)/2,(result.clientHeight-H*scale)/2,W*scale,H*scale);
    measure.style.transform = 'scale('+scale+')';

    // Scroll the preview document only. Use the unscaled wrapper as the anchor.
    const header = doc.querySelector('.uss-header');
    const anchor = frame.parentElement;
    const strip = frame.closest('.u-layout-horizontal .u-gallery-inner');
    if (strip) {
      strip.scrollLeft += anchor.getBoundingClientRect().left - strip.getBoundingClientRect().left
        + (anchor.clientWidth-strip.clientWidth)/2;
    }
    if (locate) {
      const bounds = anchor.getBoundingClientRect();
      const offset = (header?.offsetHeight || 0);
      const top = bounds.top + doc.scrollingElement.scrollTop;
      doc.scrollingElement.scrollTop = frame.closest('.uss-header') || top <= offset+1
        ? 0 : top-offset-Math.max(0,(H-offset-bounds.height)/2);
      locate = false;
    }
    const scroll = $('scrollPage');
    scroll.max = Math.max(0, doc.scrollingElement.scrollHeight-doc.documentElement.clientHeight);
    scroll.value = doc.scrollingElement.scrollTop;
    scroll.disabled = Number(scroll.max) === 0;
    $('size').textContent = 'Browser '+W+' x '+H+' px   /   Photo '+frame.clientWidth+' x '+frame.clientHeight+' px';
    $('explanation').textContent = 'Scroll page changes only the preview. Use Vertical position to move the photo.';
  }

  function preview(s, ratio) {
    render(frame,s);
    const selected = { left:s.left, top:s.top, w:100-s.left-s.right, h:100-s.top-s.bottom };
    const area = visible(ratio,frame.clientWidth/frame.clientHeight || ratio,s);
    const travel = s.top+s.bottom;
    // Prefer translating the whole crop. With no vertical trim, pan within Fill or zoom.
    const pan = !travel && !exact && area.h < 99.9;
    const slider = $('vertical');
    slider.disabled = !travel && !pan;
    slider.value = travel ? 100*s.top/travel : pan ? 100*area.top/(100-area.h) : 0;
    $('positionValue').value = slider.disabled
      ? 'Trim top or bottom first' : (travel ? 'Crop' : 'Pan')+' '+Math.round(slider.value)+'%';

    $('viewport').style.visibility = exact ? 'hidden' : 'visible';
    $('window').hidden = !exact;
    $('scrollPage').hidden = $('scrollPage').previousElementSibling.hidden = exact;
    if (!exact) return pagePreview();

    const aspect = ratio*selected.w/selected.h;
    const h = Math.min(result.clientHeight,result.clientWidth/aspect), w = h*aspect;
    place($('window'),(result.clientWidth-w)/2,(result.clientHeight-h)/2,w,h);
    place(sample,-selected.left*w/selected.w,-selected.top*h/selected.h,100*w/selected.w,100*h/selected.h);
    $('size').textContent = 'Crop '+Math.round(photo.naturalWidth*selected.w/100)+' x '+Math.round(photo.naturalHeight*selected.h/100)+' px';
    $('explanation').textContent = 'The selected area of the original image, before Fill, zoom and page text.';
  }

  function renderOtherPhotos() {
    for (const img of images) {
      if (img === current()) continue;
      const settings = drafts.get(img) || read(img);
      render(img,(mobile && settings.phone) || settings.desktop);
    }
  }

  function draw() {
    if (!ready) return;
    const s = active(), ratio = photo.naturalWidth/photo.naturalHeight;
    height = Math.min(canvas.clientHeight-44,(canvas.clientWidth-44)/ratio);
    width = height*ratio;
    const ox = (canvas.clientWidth-width)/2, oy = (canvas.clientHeight-height)/2;
    const w = round(100-s.left-s.right), h = round(100-s.top-s.bottom);
    place(photo, ox, oy, width, height);
    place(crop, ox+width*s.left/100, oy+height*s.top/100, width*w/100, height*h/100);
    subject.style.left = pixels(ox+width*s.x/100);
    subject.style.top = pixels(oy+height*s.y/100);
    // If the subject sits on a handle, slide that grip along its own edge.
    const cx = (s.x-s.left-w/2)*width/100, cy = (s.y-s.top-h/2)*height/100;
    for (const bar of crop.querySelectorAll('.edge')) {
      const side = bar.dataset.edge;
      const vertical = side === 'left' || side === 'right';
      const distance = { left:s.x-s.left, right:100-s.right-s.x, top:s.y-s.top, bottom:100-s.bottom-s.y };
      const along = vertical ? cy : cx;
      const overlap = distance[side]*(vertical ? width : height)/100 < 24 && Math.abs(along) < 43;
      bar.style.setProperty('--grip', overlap ? (along >= 0 ? '23%' : '77%') : '50%');
    }
    preview(s,ratio);
    for (const edge of edges) $(edge).value = s[edge]+'%';
    $('width').value = w;
    $('height').value = h;
    zoom.value = s.zoom;
    $('zoomValue').value = s.zoom+'%';
    $('code').value = encode(draft());
    $('copy').textContent = 'Copy settings';
    $('x').value = s.x;
    $('y').value = s.y;
    $('scale').value = s.zoom;
    $('inherit').hidden = !mobile || !draft().phone;
    $('hint').textContent = draft().phone
      ? 'This code includes your desktop and phone edits.'
      : 'This code applies to all screens. You can add a phone override in the phone preview.';
  }

  function update(s) {
    // Keep the focal point in the crop. Moving a bar never changes another bar or zoom.
    s.x = clamp(Math.round(s.x), Math.ceil(s.left), Math.floor(100-s.right));
    s.y = clamp(Math.round(s.y), Math.ceil(s.top), Math.floor(100-s.bottom));
    draft()[mobile ? 'phone' : 'desktop'] = s;
    draw();
  }

  function move(start, target, dx, dy) {
    const s = {...start};
    if (target === 'subject') {
      s.x += dx;
      s.y += dy;
    } else if (target === 'box') {
      const x = clamp(dx,-s.left,s.right), y = clamp(dy,-s.top,s.bottom);
      s.left = round(start.left+x);
      s.right = round(start.left+start.right-s.left);
      s.top = round(start.top+y);
      s.bottom = round(start.top+start.bottom-s.top);
      s.x += Math.round(s.left)-Math.round(start.left);
      s.y += Math.round(s.top)-Math.round(start.top);
    } else {
      const opposite = {left:'right',right:'left',top:'bottom',bottom:'top'}[target];
      const delta = {left:dx,right:-dx,top:dy,bottom:-dy}[target];
      s[target] = round(clamp(s[target]+delta,0,95-s[opposite]));
    }
    update(s);
  }

  function target(el) {
    return el.dataset.edge || (el === subject ? 'subject' : 'box');
  }
  $('vertical').oninput = e => {
    const s = active(), fraction = Number(e.target.value)/100;
    if (s.top+s.bottom) {
      const top = round(fraction*(s.top+s.bottom));
      move(s,'box',0,top-s.top);
    } else {
      const area = visible(photo.naturalWidth/photo.naturalHeight,frame.clientWidth/frame.clientHeight,s);
      update({...s, y:area.h/2+fraction*(100-area.h)});
    }
  };
  $('scrollPage').oninput = e => {
    measure.contentDocument.scrollingElement.scrollTop = Number(e.target.value);
  };
  const panel = result.closest('section');
  function enlarge(on) {
    panel.classList.toggle('expanded',on);
    $('expand').textContent = on ? 'Close' : 'Enlarge';
    $('expand').setAttribute('aria-expanded',String(on));
  }
  $('expand').onclick = () => enlarge(!panel.classList.contains('expanded'));
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape') enlarge(false);
  });
  function setView(showCrop) {
    exact = showCrop;
    $('cropView').setAttribute('aria-pressed', String(exact));
    $('siteView').setAttribute('aria-pressed', String(!exact));
    draw();
  }
  $('cropView').onclick = () => setView(true);
  $('siteView').onclick = () => setView(false);
  function highlight(edge) {
    for (const side of edges) $(side).parentElement.classList.toggle('active', side === edge);
  }
  canvas.onpointerdown = e => {
    if (!ready || !e.isPrimary || e.button !== 0 || drag || e.target === canvas) return;
    e.preventDefault();
    highlight(e.target.dataset.edge);
    canvas.setPointerCapture(e.pointerId);
    drag = { id:e.pointerId, target:target(e.target), x:e.clientX, y:e.clientY, start:active() };
  };
  canvas.onpointermove = e => {
    if (e.pointerId !== drag?.id) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (!drag.moved && Math.hypot(dx,dy)<3) return;
    drag.moved = true;
    move(drag.start,drag.target,dx*100/width,dy*100/height);
  };
  canvas.onpointerup = e => {
    if (e.pointerId !== drag?.id || drag.moved || drag.target !== 'box') return;
    const rect = photo.getBoundingClientRect();
    update({...active(), x:(e.clientX-rect.left)*100/width, y:(e.clientY-rect.top)*100/height});
  };
  canvas.onlostpointercapture = () => { drag = null; highlight(null); };
  canvas.onkeydown = e => {
    highlight(e.target.dataset.edge);
    const step = e.shiftKey ? 5 : 1;
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    move(active(),target(e.target),dx,dy);
  };

  canvas.onfocusout = () => highlight(null);
  function dimension(input, low, high) {
    input.onchange = () => {
      const s = {...active()}, space = round(100-clamp(+input.value,5,100));
      s[low] = round(clamp((space+s[low]-s[high])/2,0,space));
      s[high] = round(space-s[low]);
      update(s);
    };
  }
  dimension($('width'),'left','right');
  dimension($('height'),'top','bottom');
  zoom.oninput = () => update({...active(),zoom:+zoom.value});
  $('reset').onclick = () => {
    const key = mobile ? 'phone' : 'desktop';
    draft()[key] = read(current())[key];
    draw();
  };
  $('inherit').onclick = () => { draft().phone = null; draw(); };
  $('copy').onclick = async () => {
    const code = $('code').value;
    try {
      await navigator.clipboard.writeText(code);
      if ($('code').value === code) $('copy').textContent = 'Settings copied';
    } catch {
      if ($('code').value !== code) return;
      const range = document.createRange();
      range.selectNodeContents($('code'));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      $('copy').textContent = 'Select & copy';
    }
  };
  photo.onload = show;
  photo.onerror = () => hide('This photo could not be loaded. Check the file in Pages CMS.');
  const frameObserver = new ResizeObserver(draw);
  const layout = new ResizeObserver(draw);
  layout.observe(canvas);
  layout.observe(result);
  window.onresize = resizeScreen;
  screen.onchange = resizeScreen;
  $('vw').onchange = $('vh').onchange = e => {
    e.target.value = clamp(Math.round(+e.target.value),280,5120);
    resizeScreen();
  };
  page.onchange = loadPage;
  choice.onchange = selectPhoto;
  if (Array.from(page.options).some(option => option.value === location.hash.slice(1))) page.value = location.hash.slice(1);
  resizeScreen();
  loadPage();
})();
