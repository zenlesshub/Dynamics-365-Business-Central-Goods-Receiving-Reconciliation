# Goods receiving in Dynamics 365 Business Central

**A warehouse receives 60 of 100 pieces. What should happen when another 40 arrive?**

The second delivery fulfils the order. Comparing that delivery with the original 100 would flag a false shortage. This business systems case study tracks the remaining quantity on a purchase order line, checks delivery references and leaves a reviewable record of each decision.

[Download the demo](https://github.com/zenlesshub/Dynamics-365-Business-Central-Goods-Receiving-Reconciliation/archive/refs/heads/main.zip) · [Business analysis and UAT](docs/acceptance.md) · [Local ERP lab](docs/local-lab.md) · [Example session log](examples/split-receipt.json)

![A first receipt of 60 leaves 40 outstanding. A second delivery of 40 matches the balance.](docs/receiving.png)

## Run the two-delivery example

Extract the ZIP and open **index.html** in a browser. Keep the two JavaScript files alongside it. The example runs offline without a Business Central account.

1. Check **GR-101** for 60 pieces. Tick the split delivery confirmation and select **Log partial receipt**. The order now has 40 outstanding.
2. Choose **Prepare balance of 40 PCS**. Change the reference back to `GR-101` to test duplicate detection. Restore `GR-102` and try 41 pieces to see the over-delivery hold.
3. Enter 40 and select **Log matched receipt**. The balance reaches zero. **Download log** exports the decisions and quantities as JSON.

Select **Carton example** to compare 9, 10 and 11 cartons of 12 pieces against an order for 144 with 24 already received.

## What was tested

| Layer | Evidence | Boundary |
|---|---|---|
| Business Central 29.2 on Windows | Australian CRONUS demo, local service and web client checks, [installation issues and fixes](docs/local-lab.md) | Single-machine demonstration environment |
| Data extraction | [Read-only PowerShell query](scripts/Read-CronusLine.ps1) for one CRONUS order line, checked against its outstanding quantity | Version-specific SQL mapping with a manual JSON hand-off |
| Receiving decisions | [Rule tests](test.js), [browser scenarios](docs/acceptance.md) and [exported evidence](examples/split-receipt.json) | Simulated receipts in memory. No ERP posting or write-back |

**Run the automated checks** with Node.js 20 or later from the project directory.

```sh
node --test test.js
```

The public example uses synthetic data. The [Business Central v2.0 purchase order line](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/resources/dynamics_purchaseorderline) informs the field names. No live API connection, production rollout or stakeholder sign-off is claimed.
