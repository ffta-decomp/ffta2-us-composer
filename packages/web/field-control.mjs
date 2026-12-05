import { numberStepper } from './number-stepper.mjs';
import { entityPicker } from './entity-picker.mjs';
import { entityRef } from '../sdk/src/index.mjs';

export function fieldControl({field, record, locale, labels, choices, changed, failed, title, linkEntity, editable, showHelp = true}) {
  const wrapper = document.createElement('div');
  const label = document.createElement('label');
  const help = document.createElement('small');
  const translation = field.locales[locale];
  wrapper.className = 'config-field';
  wrapper.dataset.kind = field.kind;
  wrapper.dataset.configField = field.id;
  label.textContent = title ?? translation.name;
  const isEntity = field.kind === 'entity';
  const input = document.createElement(isEntity ? 'select' : 'input');
  let current;
  try { current = record.read(field.id); }
  catch (error) {
    if (error.code !== 'entity.unresolvedStorageValue') throw error;
    help.textContent = labels.unresolved + ' · ' + error.details.value;
  }
  const entities = choices.get(field.entitySpace);
  const allowedEntities = isEntity ? entities.filter(entity =>
    (entity.value === 0 || !(entity.value < field.minimumNonzero)) && !(entity.value > field.maximum)) : null;
  if (isEntity) {
    for (const entity of allowedEntities) {
      const option = new Option(entity.locales[locale].name, entity.id);
      option.disabled = !entity.verified;
      input.add(option);
    }
    if (!current) input.add(new Option(labels.unresolved, ''));
  } else if (field.kind === 'boolean') {
    input.type = 'checkbox';
  } else {
    input.type = 'number';
    input.required = true;
    input.step = '1';
    const width = field.bitLength ?? field.width * 8;
    input.min = field.minimum ?? (field.signed ? -(2 ** (width-1)) : 0);
    input.max = field.maximum ?? (2 ** (width - Number(Boolean(field.signed))) - 1);
  }
  let picker;
  function sync() {
    if (isEntity) {
      input.value = current?.id ?? '';
      if (current) {
        const selected = entities.find(e => e.id === current.id);
        help.textContent = selected.verified ? selected.locales[locale].description : labels.changedCode;
      }
    } else {
      if (field.kind === 'boolean') input.checked = current;
      else input.value = current;
      help.textContent = translation.description;
    }
    if (field.implementation !== 'verified') help.textContent = labels.changedCode;
    help.hidden = !showHelp && current !== undefined && field.implementation === 'verified' &&
      (!isEntity || entities.some(entity => entity.id === current.id && entity.verified));
    picker?.sync();
  }
  input.disabled = !editable || current === undefined || field.readOnly || field.implementation !== 'verified';
  input.dataset.field = field.id;
  input.onchange = () => {
    if (input.disabled) { sync(); return; }
    try {
      let value;
      if (isEntity) value = entityRef(input.value);
      else if (field.kind === 'boolean') value = input.checked;
      else value = input.valueAsNumber;
      record.set(field.id, value);
      current = record.read(field.id);
      sync();
      changed();
    } catch (error) { sync(); failed(error); }
  };
  if (isEntity) {
    picker = entityPicker({input, options:allowedEntities, locale, labels, title:label.textContent, linkEntity});
    wrapper.append(label,picker.element,help);
  } else if (field.kind === 'boolean') {
    label.append(input);
    wrapper.append(label,help);
  } else {
    input.id = 'number-'+field.id;
    label.htmlFor = input.id;
    sync();
    wrapper.append(label,numberStepper(input,labels,label.textContent),help);
  }
  sync();
  return wrapper;
}
