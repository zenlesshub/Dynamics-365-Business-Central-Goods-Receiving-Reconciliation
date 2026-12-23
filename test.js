const assert = require('node:assert/strict');
const review = require('./receiving');
const po = {id:'a',lineType:'Item',lineObjectNumber:'T48',unitOfMeasureCode:'PCS',
  quantity:144,receivedQuantity:24,receiveQuantity:0};
const d = {sku:'T48',ref:' GR-1 ',count:10,unit:'CTN',pack:12};
const run = (change={},line={},log=[]) => review({...po,...line},{...d,...change},log);
assert.equal(run().status,'Matched');
assert.equal(run({count:9}).gap,-12);
assert.equal(run({count:11}).gap,12);
assert.equal(run({unit:'PCS',count:120,pack:null}).gap,0);
assert.equal(run({ref:'gr-1'},{},[run()]).status,'Blocked');
assert.equal(run({},{id:'b'},[run()]).status,'Matched');
for (const edit of [{ref:' '},{count:0},{count:-1},{count:2.5},{pack:null},
  {unit:'BOX'},{sku:'wrong'},{count:Number.MAX_SAFE_INTEGER}])
  assert.equal(run(edit).status,'Blocked');
for (const edit of [{receivedQuantity:144},{receivedQuantity:145},{receivedQuantity:null},
  {lineType:'Comment'},{unitOfMeasureCode:'KG'}])
  assert.equal(run({},edit).status,'Blocked');
console.log('19 checks passed');
