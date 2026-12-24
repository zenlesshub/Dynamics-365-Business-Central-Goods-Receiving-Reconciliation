'use strict';
const el = id => document.getElementById(id);
const split = {
  id: '5d96a148-5292-4dca-b4d4-79c6e5020ba3', lineType: 'Item',
  lineObjectNumber: 'DEMO-01', unitOfMeasureCode: 'PCS',
  quantity: 100, receivedQuantity: 0, receiveQuantity: 100
};
const carton = {
  id: 'abde0000-0000-4000-8000-000000000042', lineType: 'Item',
  lineObjectNumber: 'T48', unitOfMeasureCode: 'PCS',
  quantity: 144, receivedQuantity: 24, receiveQuantity: 0
};
let session;
let lastDelivery;

function delivery() {
  return {
    ref: el('ref').value, sku: el('sku').value.trim(),
    count: el('count').valueAsNumber, unit: el('unit').value,
    pack: el('pack').valueAsNumber
  };
}

function render() {
  const d = delivery();
  const r = session.check(d);
  const source = session.snapshot;
  const added = session.received - source.receivedQuantity;
  el('balance').textContent = session.outstanding + ' PCS outstanding';
  el('progress').max = source.quantity;
  el('progress').value = session.received;
  el('baseline').textContent = 'Ordered ' + source.quantity + ' PCS   •   Previously received ' +
    source.receivedQuantity + '   •   Logged here ' + added + '   •   Total received ' + session.received;
  el('packRow').hidden = d.unit === 'PCS';
  el('approval').hidden = !(r.gap < 0) || !!lastDelivery;
  el('confirm').hidden = !!lastDelivery;
  el('next').hidden = !lastDelivery || session.outstanding === 0;
  el('save').hidden = added === 0;
  el('panel').className = lastDelivery || r.status === 'Matched' ? '' : 'warn';
  if (lastDelivery) {
    el('status').textContent = session.outstanding ? 'Partial receipt logged' : 'Line complete';
    el('gap').textContent = session.received + ' / ' + source.quantity + ' PCS';
    el('math').textContent = lastDelivery.ref + ' added ' + lastDelivery.units + ' PCS';
    el('message').textContent = session.outstanding ?
      'Keep the line open for the remaining ' + session.outstanding + ' pieces.' :
      'The two quantities balance. No further receipts are allowed.';
    el('next').textContent = 'Prepare balance of ' + session.outstanding + ' PCS';
    return;
  }
  el('status').textContent = r.gap < 0 ? 'Partial delivery' : r.gap > 0 ? 'Excess delivery' : r.status;
  el('gap').textContent = r.gap === undefined ? '' : r.gap === 0 ? 'Exact match' :
    Math.abs(r.gap) + (r.gap < 0 ? ' PCS short' : ' PCS over');
  el('math').textContent = r.units === undefined ? '' :
    r.units + ' PCS delivered against ' + r.open + ' outstanding';
  el('message').textContent = r.message;
  el('confirm').textContent = r.gap < 0 ? 'Log partial receipt' :
    r.gap === 0 ? 'Log matched receipt' : 'Receipt on hold';
  el('confirm').disabled = !(r.gap === 0 || (r.gap < 0 && el('approve').checked));
}

function clearDecision() {
  lastDelivery = null;
  el('approve').checked = false;
  render();
}

function start(data) {
  session = createSession(data);
  el('log').replaceChildren();
  el('item').textContent = 'Purchase line  /  ' + data.lineObjectNumber;
  el('ref').value = 'GR-101';
  el('sku').value = data.lineObjectNumber;
  el('unit').value = data === carton ? 'CTN' : 'PCS';
  el('count').value = data === carton ? 9 : data === split ? 60 : '';
  el('pack').value = data === carton ? 12 : '';
  el('json').value = JSON.stringify(data, null, 2);
  el('error').textContent = '';
  el('guide').textContent = data === split ?
    'Try two deliveries of 60 and 40 pieces. Use a different reference for each.' :
    data === carton ? 'Compare 9, 10 and 11 cartons of 12 pieces each.' :
    'Check the item and enter a physical count for the imported line.';
  clearDecision();
}

for (const id of ['ref', 'sku', 'count', 'unit', 'pack']) {
  el(id).addEventListener('input', clearDecision);
}
el('approve').addEventListener('change', render);
el('confirm').onclick = () => {
  if (lastDelivery) return;
  const entry = session.record(delivery(), el('approve').checked);
  if (!entry) return;
  lastDelivery = entry;
  el('approve').checked = false;
  const row = document.createElement('li');
  const ref = document.createElement('b');
  ref.textContent = entry.ref;
  row.append(ref, ' + ' + entry.units + ' PCS  ·  ' + entry.decision + '  ·  ' + entry.after + ' left');
  el('log').append(row);
  el('guide').textContent = entry.after ? 'Use the next delivery docket to check the balance.' :
    'Download the session log before starting a new example.';
  render();
};
el('next').onclick = () => {
  if (!lastDelivery || !session.outstanding) return;
  el('ref').value = session.snapshot.id === split.id && lastDelivery.ref === 'GR-101' ? 'GR-102' : '';
  el('count').value = session.outstanding;
  el('unit').value = 'PCS';
  el('guide').textContent = 'Verify the new reference and physical count before confirming.';
  clearDecision();
  el('ref').focus();
};
el('save').onclick = () => {
  const evidence = {
    simulation: true, item: session.snapshot.lineObjectNumber,
    ordered: session.snapshot.quantity, previouslyReceived: session.snapshot.receivedQuantity,
    deliveries: session.entries, outstanding: session.outstanding
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(evidence, null, 2)], {type: 'application/json'}));
  a.download = 'receipt-session.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
el('load').onclick = () => {
  try {
    start(JSON.parse(el('json').value));
    el('json').closest('details').open = false;
    el('count').focus();
  } catch {
    el('error').textContent = 'Invalid item line. Check the ID, SKU, PCS unit and quantities.';
  }
};
el('reset').onclick = () => start(split);
el('carton').onclick = () => start(carton);
start(split);
