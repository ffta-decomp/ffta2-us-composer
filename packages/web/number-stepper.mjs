export function numberStepper(input, labels, title) {
  const wrapper = document.createElement('div');
  wrapper.className = 'number-stepper';
  wrapper.append(input);
  const buttons = [-1,1].map(delta => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = delta < 0 ? '−' : '+';
    button.setAttribute('aria-label', (delta < 0 ? labels.decrease : labels.increase)+' · '+title);
    button.dataset.step = String(delta);
    button.onpointerdown = event => {
      // Keep pending typed input in place until the button commits the combined edit.
      if (document.activeElement === input) event.preventDefault();
    };
    button.onclick = () => {
      const before = input.value;
      if (delta < 0) input.stepDown();
      else input.stepUp();
      if (input.value !== before) input.dispatchEvent(new Event('change',{bubbles:true}));
      if (!button.isConnected && input.dataset.field) {
        const next = document.querySelector('[data-field="'+CSS.escape(input.dataset.field)+'"]');
        (next?.parentElement.querySelector('[data-step="'+delta+'"]:not(:disabled)') ?? next)?.focus({preventScroll:true});
      }
      sync();
    };
    wrapper.append(button);
    return button;
  });
  function sync() {
    const value = input.valueAsNumber;
    buttons[0].disabled = input.disabled || (input.min !== '' && value <= Number(input.min));
    buttons[1].disabled = input.disabled || (input.max !== '' && value >= Number(input.max));
  }
  input.addEventListener('input',sync);
  input.addEventListener('change',sync);
  sync();
  return wrapper;
}
