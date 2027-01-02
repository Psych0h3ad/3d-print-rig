const tapRadius = 8; // CSS pixels from the initial contact

export function bindPadButton(button, action) {
  const doc = button.ownerDocument;
  let lastPointerWasTouch = false;

  // A tap after a fast pan can end without a click. Handle touch on release,
  // leaving native clicks for the keyboard, assistive technology, mouse and pen.
  button.addEventListener('click', event => {
    // Older MouseEvent clicks have no pointerType. A real mouse press updates
    // the source even if the previous touch never produced a click.
    const legacyTouch = !event.pointerType && lastPointerWasTouch;
    if (event.pointerType === 'touch' ||
        (event.detail > 0 && (event.sourceCapabilities?.firesTouchEvents ?? legacyTouch))) {
      event.preventDefault();
      return;
    }
    if (!button.disabled) action();
  });

  button.addEventListener('pointerdown', down => {
    lastPointerWasTouch = down.pointerType === 'touch';
    if (!lastPointerWasTouch || !down.isPrimary || down.button !== 0 || button.disabled) return;

    // Implicit touch capture can keep delivering events outside the button.
    function withinTap({clientX: x, clientY: y}) {
      const {left, top, right, bottom} = button.getBoundingClientRect();
      return x >= left && x < right && y >= top && y < bottom &&
        Math.hypot(x - down.clientX, y - down.clientY) <= tapRadius;
    }
    if (!withinTap(down)) return;

    const gesture = new AbortController();
    const {signal} = gesture;
    const cancel = () => gesture.abort();
    function track(type, handler) {
      button.addEventListener(type, event => {
        if (event.pointerId === down.pointerId) handler(event);
      }, {signal});
    }

    // A second finger can land anywhere, and an ancestor can scroll.
    doc.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' && event.pointerId !== down.pointerId) cancel();
    }, {capture: true, signal});
    doc.addEventListener('scroll', cancel, {capture: true, signal});
    for (const type of ['pointerout', 'pointerleave', 'pointercancel', 'lostpointercapture']) {
      track(type, cancel);
    }
    track('pointermove', event => {
      if (!withinTap(event) || event.getCoalescedEvents?.().some(point => !withinTap(point))) cancel();
    });
    track('pointerup', event => {
      cancel();
      if (event.pointerType === 'touch' && event.isPrimary && event.button === 0 &&
          !button.disabled && withinTap(event)) action();
    });
  });
}
