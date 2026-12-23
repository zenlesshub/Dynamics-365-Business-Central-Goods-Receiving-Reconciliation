// One incoming delivery against one Business Central purchase order line.
// Quantity conversion and audit history belong to this demo, not the BC API.
function review(line, delivery, history = []) {
  const hold = message => ({status: 'Blocked', message});
  if (!line || !line.id || line.lineType !== 'Item' || line.unitOfMeasureCode !== 'PCS')
    return hold('Select an item line ordered in PCS.');
  const {quantity, receivedQuantity} = line;
  if (![quantity, receivedQuantity].every(Number.isSafeInteger) ||
      quantity <= 0 || receivedQuantity < 0 || receivedQuantity > quantity)
    return hold('Check the purchase order quantities.');
  const ref = String(delivery.ref ?? '').trim().toUpperCase();
  if (!ref) return hold('Enter a delivery reference.');
  if (!line.lineObjectNumber || line.lineObjectNumber !== delivery.sku)
    return hold('The scanned item does not match the order line.');
  if (history.some(h => h.id === line.id && h.ref === ref))
    return hold('Duplicate delivery. Check the receiving log.');
  const open = quantity - receivedQuantity;
  if (!open) return hold('The line is fully received.');
  const factor = delivery.unit === 'PCS' ? 1 :
    delivery.unit === 'CTN' ? delivery.pack : null;
  if (!Number.isSafeInteger(factor) || factor < 1)
    return hold('Confirm the carton conversion with purchasing.');
  const units = delivery.count * factor;
  if (!Number.isSafeInteger(delivery.count) || delivery.count <= 0 ||
      !Number.isSafeInteger(units)) return hold('Enter a valid positive whole count.');
  const gap = units - open;
  return {id:line.id, ref, units, open, gap,
    status: gap === 0 ? 'Matched' : 'Review',
    message: gap === 0 ? 'Ready for supervisor confirmation.' :
      gap < 0 ? 'Short delivery. Recount and confirm any backorder.' :
      'Over delivery. Hold excess stock and contact purchasing.'};
}
if (typeof module !== 'undefined') module.exports = review;
