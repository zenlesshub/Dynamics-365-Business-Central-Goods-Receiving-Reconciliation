# Receiving a split delivery

## Decision to support

A fictional warehouse wants to keep valid backorders open without accepting duplicate or excess deliveries. The receiver checks the goods and the docket. Purchasing confirms whether a short delivery is expected. The supervisor reviews exceptions and the session log. These are proposed responsibilities for a case study.

**Current process assumption.** A receiver compares a docket to the printed order total and records exceptions manually. After the first delivery, the printed total is a poor reference for the next count. A repeat docket can look like a fresh delivery.

**Proposed process.** Use the balance immediately before each delivery. If the receiver cannot confirm a split, the receipt remains on hold.

```mermaid
flowchart TD
  A[Check order line, SKU and docket] --> B{Valid and unique?}
  B -->|No| C[Hold without changing the balance]
  B -->|Yes| D[Convert physical count to pieces]
  D --> E{Compare to open quantity}
  E -->|Excess| F[Hold and contact purchasing]
  E -->|Short| G{Split confirmed?}
  G -->|No| C
  G -->|Yes| H[Log partial receipt and carry the balance forward]
  H --> A
  E -->|Exact| I[Log final receipt and close the simulated line]
```

## Requirements and acceptance criteria

| ID | Requirement | Observable condition | Tests |
|---|---|---|---|
| R1 | Use the correct baseline | Open = ordered − previously received − accepted in this session. Planned quantity has no effect. | U01, U06 |
| R2 | Require a decision for each short delivery | Confirmation starts unchecked and clears when the delivery changes. Unconfirmed deliveries leave no log entry. | U01, U02, U08 |
| R3 | Prevent repeat entries | A trimmed, upper-case reference is unique within a line and session, even if the count changes. | U03 |
| R4 | Protect the balance | Excess, invalid counts, unknown conversion factors, SKU mismatches and closed lines cannot be received. | U04–U07 |
| R5 | Make the decision traceable | Each accepted entry contains the docket, conversion, before and after balances and receipt type. | U02, U05, U06 |

## Acceptance test pack

Use **Reset demo** before U01. Continue through U05 without resetting. This is a proposed UAT pack with developer verification. Business users have not signed off.

| Case | Action | Expected result |
|---|---|---|
| U01 | Start with 100 ordered and 60 delivered. Check the box, then edit 60 to 59. | No receipt yet. The box clears and the balance stays 100. |
| U02 | Restore 60, confirm the split and log GR-101. | One entry. Total received 60 and outstanding 40. |
| U03 | Prepare the balance, then enter ` gr-101 ` as the reference. | Duplicate blocked even with a different count. One entry remains. |
| U04 | Restore GR-102 and enter 41. | Excess of 1. Hold all 41 pending review. Outstanding stays 40. |
| U05 | Enter 40 and log it. Export the session. Then change the reference to GR-103. | Two entries, zero outstanding and a closed line. A new reference cannot reopen it. |
| U06 | Select Carton example. Try 9, 10 and 11 cartons of 12. Clear pack size. | Short 12, exact, over 12 and finally blocked. Prior receipts stay separate. |
| U07 | Paste an invalid object such as `{}` in the import panel. | Explain the error and keep the previous session. |
| U08 | Reset. Log 60, then try 20 on a new docket. | Require fresh confirmation. The second approval would leave 20 outstanding. |

## Release decision

Suitable for a local walkthrough. The rule suite exercises quantities, unit conversion, duplicates, confirmation and session isolation. A browser check also exercised the split, changed input, duplicate, excess hold, final receipt, JSON export, carton conversion and import paths. The [saved example](../examples/split-receipt.json) contains only the two accepted deliveries.

Business Central supports [partial receipts and configurable over-receipts](https://learn.microsoft.com/en-us/dynamics365/business-central/purchasing-how-record-purchases). Blocking all excess and requiring a checkbox are choices for this warehouse. The checkbox records an acknowledgement and does not enforce user roles.

Before a pilot, ask purchasing who owns pack factors and tolerances. Confirm how supervisors handle short shipments with no expected balance. Refresh the order before posting, enforce authorisation and duplicate checks on the server, and retain a durable shared log. Two browser sessions can currently accept the same reference independently.
