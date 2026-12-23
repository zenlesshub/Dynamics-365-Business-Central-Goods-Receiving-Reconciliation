# Goods receipt checks | Dynamics 365 Business Central

An independent business analysis case study for a fictional warehouse. Open **index.html** in a browser alongside receiving.js. No installation or sign-in required. This offline prototype uses synthetic data shaped like a Business Central v2.0 purchase order line. It has no connection to a tenant and cannot post receipts.

## Business question

A warehouse orders 144 pieces. It has already received 24. If the next delivery contains 10 cartons, should the supervisor accept it? Comparing 10 with 144 mixes units and ignores the earlier receipt. At 12 pieces per carton the delivery accounts for exactly the 120 remaining pieces.

**Assumed current process** — A receiver reads a delivery docket, converts cartons manually and passes the count to a supervisor. A short shipment can be mistaken for a counting error.

**Proposed process**

```mermaid
flowchart TD
    A[Receiver checks item and docket] --> B{Valid line, reference and units?}
    B -->|No| C[Block and verify source data]
    B -->|Yes| D[Convert cartons to pieces and compare with outstanding quantity]
    D --> E{Variance}
    E -->|Short| F[Recount and check backorder with purchasing]
    E -->|Over| G[Hold excess and contact purchasing]
    E -->|Zero| H[Supervisor confirms in local log]
```

## Receiver walkthrough and proposed UAT

Start with T48 and GR-101. Verify the SKU against the physical label and the pack size against an approved supplier record. Change the carton count to see the decision. Only exact matches enable confirmation. This is a proposed local control. A short delivery may be legitimate and needs a separate partial receipt decision.

| Case | Action from default unless specified | Expected result |
|---|---|---|
| U01 | Leave 9 cartons of 12 | Review, −12 PCS, no confirmation |
| U02 | Enter 11 cartons | Review, +12 PCS, hold excess |
| U03 | Clear the pack size | Blocked, verify conversion |
| U04 | Change SKU to T49 | Blocked, item mismatch |
| U05 | Switch to PCS and enter 120 | Matched, pack size ignored |
| U06 | Enter 10 cartons and confirm once | One log entry, zero outstanding, same reference blocked |
| U07 | After U06 change reference to GR-102 | Blocked, line fully received |

Run **node --test test.js** with Node.js 20+ for automated rule checks. The table is a manual acceptance plan. Business sign-off is pending.

## Interface mapping and limits

Use the JSON panel to load one synthetic line. The [Microsoft resource definition](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/resources/dynamics_purchaseorderline) and [GET example](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/api/dynamics_purchaseorderline_get) inform the mapping.

- id identifies the line. lineType must be Item. lineObjectNumber supplies the expected SKU. unitOfMeasureCode must be PCS.
- Outstanding = quantity − receivedQuantity. The separate receiveQuantity field is excluded because it does not represent prior receipts.
- Docket reference, physical count and pack size are local inputs. Variance = delivered pieces − outstanding pieces. Only positive whole counts are supported.
- Duplicate detection uses line ID and a trimmed, upper-case docket reference within one session. Reloading, resetting or importing clears history. The supervisor role is simulated.

Before a pilot, ask purchasing who owns pack conversions and tolerance rules. Ask warehouse supervisors how split deliveries are approved. Validate the mapping in an authorised sandbox, refresh quantities before confirmation and enforce permissions and duplicate checks server-side. Keep credentials and real order data out of this repository.
