# Read one stock item in the default BC 29 Australian demonstration database.
# Windows PowerShell 5.1. No writes, credentials, file output or remote hosts.
$ErrorActionPreference = 'Stop'
$connection = New-Object System.Data.SqlClient.SqlConnection (
    'Server=.\BCDEMO;Initial Catalog=Demo Database BC (29-0);' +
    'Integrated Security=True;Connect Timeout=8;Application Name=Receipt lab read-only;'
)
try {
    $connection.Open()
    $cmd = $connection.CreateCommand()
    $cmd.CommandText = @'
SELECT [No_] AS SKU, [Unit of Measure Code] AS Uom,
       [Quantity] AS Ordered, [Quantity Received] AS Received,
       [Outstanding Quantity] AS Outstanding
FROM [dbo].[CRONUS Australia Pty_ Ltd_$Purchase Line$437dbf0e-84ff-417a-965d-ed2bb9650972]
WHERE [Document Type] = 1 AND [Type] = 2 AND [Document No_] = '104001'
  AND [Line No_] = 10000 AND [No_] = 'LS-MAN-10'
'@
    $rows = New-Object System.Data.DataTable
    $rows.Load($cmd.ExecuteReader())
    if ($rows.Rows.Count -ne 1) { throw 'Expected one matching CRONUS item line.' }
    $r = $rows.Rows[0]
    foreach ($n in @($r.Ordered, $r.Received, $r.Outstanding)) {
        if ($n -is [DBNull] -or $n -lt 0 -or $n -gt 9007199254740991 -or [decimal]::Truncate($n) -ne $n) {
            throw 'The demo expects non-negative, whole-piece quantities.'
        }
    }
    if ($r.Uom -ne 'PCS' -or $r.Ordered -le 0 -or $r.Ordered - $r.Received -ne $r.Outstanding) {
        throw 'Check the order unit and remaining balance in Business Central.'
    }
    # Use a lab identifier instead of exposing an ERP record GUID.
    [ordered]@{
        id = 'lab-au-104001-10000'
        lineType = 'Item'
        lineObjectNumber = [string]$r.SKU
        unitOfMeasureCode = [string]$r.Uom
        quantity = [long]$r.Ordered
        receivedQuantity = [long]$r.Received
    } | ConvertTo-Json
} finally {
    $connection.Dispose()
}
