// One incoming delivery against one Business Central purchase order line.
// Quantity conversion and audit history belong to this demo, not the BC API.
function validLine(line) {
  return typeof line?.id === 'string' && !!line.id.trim() &&
    line.lineType === 'Item' && line.unitOfMeasureCode === 'PCS' &&
    typeof line.lineObjectNumber === 'string' && !!line.lineObjectNumber.trim() &&
    Number.isSafeInteger(line.quantity) && line.quantity > 0 &&
    Number.isSafeInteger(line.receivedQuantity) &&
    line.receivedQuantity >= 0 && line.receivedQuantity <= line.quantity;
}

function review(line, delivery, history = []) {
  const hold = message => ({status: 'Blocked', message});
  if (!validLine(line)) return hold('Check the item line, PCS unit and order quantities.');
  const {quantity, receivedQuantity} = line;
  const ref = typeof delivery?.ref === 'string' ? delivery.ref.trim().toUpperCase() : '';
  if (!ref) return hold('Enter a delivery reference.');
  if (line.lineObjectNumber !== delivery.sku)
    return hold('The scanned item does not match the order line.');
  if (history.some(h => h.id === line.id && h.ref === ref))
    return hold('Duplicate delivery. Check the receiving log.');
  const open = quantity - receivedQuantity;
  if (!open) return hold('The line is fully received.');
  const factor = delivery.unit === 'PCS' ? 1 :
    delivery.unit === 'CTN' ? delivery.pack : null;
  if (!Number.isSafeInteger(factor) || factor < 1)
    return hold('Confirm the carton conversion with purchasing.');
  if (!Number.isSafeInteger(delivery.count) || delivery.count <= 0)
    return hold('Enter a positive whole count.');
  const units = delivery.count * factor;
  if (!Number.isSafeInteger(units)) return hold('Enter a valid positive whole count.');
  const gap = units - open;
  return {id:line.id, ref, units, open, gap,
    status: gap === 0 ? 'Matched' : 'Review',
    message: gap === 0 ? 'Ready for supervisor confirmation.' :
      gap < 0 ? 'Recount the goods. Confirm a split delivery only if purchasing expects the balance.' :
      'Hold the excess stock and contact purchasing.'};
}

// The imported snapshot stays unchanged. Only this session's balance moves.
function createSession(source) {
  if (!validLine(source)) throw new Error('Invalid purchase line');
  const snapshot = Object.freeze({...source});
  const entries = [];
  let received = snapshot.receivedQuantity;
  function check(delivery) {
    return review({...snapshot, receivedQuantity: received}, delivery, entries);
  }
  function record(delivery, partialApproved = false) {
    const result = check(delivery);
    const partial = result.gap < 0 && partialApproved === true;
    if (result.status !== 'Matched' && !partial) return null;
    received += result.units;
    const entry = Object.freeze({
      id: snapshot.id, ref: result.ref, units: result.units,
      count: delivery.count, unit: delivery.unit,
      piecesPerUnit: delivery.unit === 'CTN' ? delivery.pack : 1,
      decision: partial ? 'Partial' : 'Matched',
      before: result.open, after: snapshot.quantity - received
    });
    entries.push(entry);
    return entry;
  }
  return {
    snapshot, check, record,
    get outstanding() { return snapshot.quantity - received; },
    get received() { return received; },
    get entries() { return entries.slice(); }
  };
}

if (typeof module !== 'undefined') {
  module.exports = review;
  module.exports.createSession = createSession;
}
