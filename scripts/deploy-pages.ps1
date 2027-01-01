# Run from the repository root with PowerShell 7.
param([string]$Wrangler = '', [string]$Prefix='afterlife-fantom1', [switch]$Reuse)
$ErrorActionPreference='Stop'
if ($Prefix -notmatch '^[a-z0-9][a-z0-9-]{2,36}$') {throw 'Invalid project prefix'}
$env:WRANGLER_SEND_METRICS='false'
function Invoke-AfterlifeWrangler {
    if ($Wrangler) { & $Wrangler @args } else { & npx.cmd --yes wrangler@4 @args }
    if ($LASTEXITCODE -ne 0) {throw 'Wrangler failed. Check Cloudflare login and project access.'}
}
function Get-AfterlifeProjects {
    $result = Invoke-AfterlifeWrangler pages project list --json
    return (($result -join [Environment]::NewLine) | ConvertFrom-Json)
}
$projects = [ordered]@{manufacturer="$Prefix-maker";donor="$Prefix-donor";repair="$Prefix-repair";passport=$Prefix}
$initial = @(Get-AfterlifeProjects)
foreach ($name in $projects.Values) {
    $existing = $initial | Where-Object { $_.'Project Name' -eq $name }
    if ($existing -and (!$Reuse -or $existing.'Git Provider' -eq 'Yes')) {
        throw "Project $name exists. Verify ownership and pass -Reuse only for existing Afterlife Direct Upload projects."
    }
}
foreach ($name in $projects.Values) {
    if ($name -notin $initial.'Project Name') {
        Invoke-AfterlifeWrangler pages project create $name --production-branch main
    }
}
$current = @(Get-AfterlifeProjects)
foreach ($role in $projects.Keys) {
    $entry = $current | Where-Object { $_.'Project Name' -eq $projects[$role] }
    $site = @($entry.'Project Domains' -split ', ' | Where-Object {$_ -match '^[a-z0-9-]+\.pages\.dev$'})
    if ($site.Count -ne 1) { throw "Check assigned Pages URL for $role" }
    [Environment]::SetEnvironmentVariable("AF_$($role.ToUpperInvariant())_ORIGIN","https://$($site[0])",'Process')
    Write-Host "$role https://$($site[0])"
}
node build.mjs --production
if ($LASTEXITCODE -ne 0) {throw 'Production build failed'}
foreach ($role in $projects.Keys) {
    Invoke-AfterlifeWrangler pages deploy "dist/$role" --project-name $projects[$role] --branch main --commit-dirty=true
}
node scripts/check-sites.mjs
if ($LASTEXITCODE -ne 0) {throw 'Deployed but public checks incomplete. Retry after propagation.'}
