// The public site and crop tool share source coordinates (percent of the original image).
const photoFraming = (() => {
  const phone = window.matchMedia('(max-width: 575px)');
  const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

  // Each group holds left, top, right, bottom, subject X, subject Y and zoom.
  // A missing second group means phone framing follows desktop edits.
  const pack = s => [s.left,s.top,s.right,s.bottom,s.x,s.y,s.zoom].join(',');
  function encode({ desktop, phone }) {
    return phone ? pack(desktop)+' | '+pack(phone) : pack(desktop);
  }

  function unpack(group) {
    const parts = group.split(',').map(v => v.trim());
    if (parts.length !== 7 || !parts.every(v => /^\d{1,3}(\.\d+)?$/.test(v))) return null;
    const [left,top,right,bottom,x,y,zoom] = parts.map(Number);
    if (left+right > 95.00001 || top+bottom > 95.00001 ||
        x > 100 || y > 100 || zoom < 100 || zoom > 300) return null;
    return { left,top,right,bottom,x,y,zoom };
  }

  function read(img) {
    const parts = (img.dataset.framing || '').split('|');
    const fallback = key => parseFloat(img.style.getPropertyValue(key) || '50');
    const desktop = parts.length <= 2 && unpack(parts[0]);
    if (!desktop) return {
      desktop:{left:0,top:0,right:0,bottom:0,x:fallback('--x'),y:fallback('--y'),zoom:100},
      phone:null
    };
    return { desktop, phone:parts.length === 2 ? unpack(parts[1]) : null };
  }

  // Find the largest rectangle inside the crop with the actual frame's proportions.
  // Keep the subject centred until an edge would expose space outside the crop.
  function visible(sourceRatio, frameRatio, s) {
    const ratio = frameRatio / sourceRatio;
    const width = 100-s.left-s.right, height = 100-s.top-s.bottom;
    const h = Math.min(height, width/ratio)*100/s.zoom;
    const w = h*ratio;
    return {
      w, h,
      left:clamp(s.x-w/2, s.left, 100-s.right-w),
      top:clamp(s.y-h/2, s.top, 100-s.bottom-h),
      scale:100/Math.max(w,h)
    };
  }

  // A free-height photo changes shape when trimmed. Fixed website slots still fill.
  function sizeFrame(img, sourceRatio, s) {
    if (!img.matches('.apply-full > .uss-frame > img, .uss-natural > img')) return;
    const aspect = sourceRatio*(100-s.left-s.right)/(100-s.top-s.bottom);
    img.style.aspectRatio = String(aspect);
  }

  function apply(img) {
    const settings = read(img);
    render(img, (phone.matches && settings.phone) || settings.desktop);
  }

  // Use the same layout and transform for the published site and unsaved previews.
  function render(img,s) {
    if (!img.naturalWidth || !img.clientWidth) return;
    const ratio = img.naturalWidth/img.naturalHeight;
    sizeFrame(img,ratio,s);
    if (!img.clientHeight) return;
    const area = visible(ratio,img.clientWidth/img.clientHeight,s);
    // CSS cover crops first. Scaling around the same point preserves the requested offset.
    const position = (start, size) => (size >= 99.99999 ? 50 : clamp(100*start/(100-size),0,100)) + '%';
    img.style.setProperty('--focus', position(area.left, area.w)+' '+position(area.top, area.h));
    img.style.scale = area.scale;
  }

  const images = document.querySelectorAll('img[data-frame]');
  const observer = new ResizeObserver(entries => entries.forEach(entry => apply(entry.target)));
  images.forEach(img => {
    img.addEventListener('load', () => apply(img));
    observer.observe(img);
    apply(img);
  });
  phone.addEventListener('change', () => images.forEach(apply));
  return { read, encode, visible, clamp, render };
})();
