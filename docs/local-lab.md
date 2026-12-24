# Australian Business Central lab

## What was verified

A single-machine installation of [Business Central 29.2 AU](https://support.microsoft.com/help/5142386) used the [Install Demo option](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/deployment/deploy-demonstration-environment) with SQL Server Express, IIS and the CRONUS Australia demonstration company. The [demo licence](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/developer/properties/devenv-demolicense-properties) is for exploration and development. Client date entry is limited to November, December, January and February.

The server, database and IIS services were running. The internal health check and the Windows-authenticated web client returned HTTP 200. A read-only query verified an open purchase line. The browser prototype loaded that six-field snapshot and simulated two deliveries. No receipts, invoices or inventory movements were posted to Business Central.

## Two deployment issues

| Symptom | Diagnosis | Resolution and verification |
|---|---|---|
| Setup stopped at Hosting Bundle validation with code 1003 | IIS was enabled after the hosting bundle. The ASP.NET Core Module V2 file was absent. | Followed the [Microsoft repair guidance](https://learn.microsoft.com/en-us/aspnet/core/host-and-deploy/iis/hosting-bundle). Repaired the bundled installer after enabling IIS. The validation then returned 0. |
| Service remained in Start Pending and the reporting process failed | The default service ports fell inside a Windows excluded TCP range. A socket test confirmed that they could not bind. | Backed up the instance and web client settings, selected available service ports, synchronised HTTP reservations and restricted external inbound access. Verified the reporting, client and management listeners and the health endpoint. |

Use local checks before choosing ports. This repository omits host-specific configuration, raw installation logs, database backups and user details.

## Reproduce the read-only hand-off

The helper targets the standard local BC 29 Australian CRONUS demo only. It uses the current Windows user's existing SQL permissions. Do not point it at operational systems. Other releases and companies can have different table names. A deleted or changed sample line may fail validation.

1. In the demonstration company, open **Purchase Orders**, order **104001**, line **10000**, item **LS-MAN-10**. Compare the ordered, received and outstanding quantities. Leave the order unchanged.
2. From the extracted project directory, run this in Windows PowerShell 5.1.

```powershell
.\scripts\Read-CronusLine.ps1
```

3. Copy the JSON into **Test another Business Central v2.0 line (JSON)** in the browser prototype. Select **Load test line**. Verify the SKU and balance before entering a count.
4. For a fresh 100-piece line, simulate 60 under GR-101. Confirm the split, prepare the balance and enter GR-102 for 40. Run the query again. The ERP quantities should be unchanged.

## Mapping

| Demo field | Prototype field | Interpretation |
|---|---|---|
| Lab identifier | id | A stable identifier for this exercise, independent of the ERP GUID |
| Type | lineType | Only inventory item lines |
| No. | lineObjectNumber | Item identifier checked against the physical label |
| Unit of Measure Code | unitOfMeasureCode | PCS only |
| Quantity | quantity | Original order quantity |
| Quantity Received | receivedQuantity | Previously received quantity at extraction |
| Outstanding Quantity | Validation only | Must equal ordered less received in this exercise |

The [v2.0 resource](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/resources/dynamics_purchaseorderline) also includes `receiveQuantity`. That is the amount proposed for receipt. Using it as the historical quantity could make an open order appear complete.

A future integration should use an authorised [purchase order line GET request](https://learn.microsoft.com/en-us/dynamics365/business-central/dev-itpro/api-reference/v2.0/api/dynamics_purchaseorderline_get), refresh the balance at decision time and avoid direct dependencies on the SQL schema. Keep any local extracts outside version control.
