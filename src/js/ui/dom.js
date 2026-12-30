// Small DOM helpers.
export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (name.startsWith('on')) node.addEventListener(name.slice(2), value);
    else if (value !== false && value != null) node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children.filter((child) => child != null && child !== false));
  return node;
}

export const button = (label, onclick, className = '', disabled = false) =>
  el('button', { type: 'button', class: `btn ${className}`, onclick, disabled }, label);

export function select(id, label, options, value, onChange) {
  const control = el(
    'select',
    { id, onchange: (event) => onChange(event.target.value) },
    ...options.map(([v, text]) =>
      el('option', { value: v, selected: String(v) === String(value) }, text),
    ),
  );
  return el('label', { class: 'field', for: id }, el('span', {}, label), control);
}

export function checkbox(id, label, checked, onChange) {
  const input = el('input', {
    type: 'checkbox',
    id,
    checked,
    onchange: (event) => onChange(event.target.checked),
  });
  return el('label', { class: 'tick', for: id }, input, label);
}
