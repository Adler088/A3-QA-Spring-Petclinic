$ErrorActionPreference = 'Stop'
try {
    Set-Location (Join-Path $PSScriptRoot 'spring-petclinic-rest')
    $data = Join-Path (Get-Location) 'data'
    New-Item -ItemType Directory -Path $data -Force | Out-Null
    $env:SERVER_ADDRESS = '127.0.0.1'
    if (!$env:PETCLINIC_DEMO_ACCOUNTS) { $env:PETCLINIC_DEMO_ACCOUNTS = 'true' }
    Write-Host 'Crie a conta na pagina de login. Nao e necessario definir senhas no terminal.'
    if ($env:PETCLINIC_DATABASE -eq 'mysql') {
        $env:SPRING_PROFILES_ACTIVE = 'mysql,spring-data-jpa'
        $env:MYSQL_URL = 'jdbc:mysql://localhost:3306/petclinic'
        $env:MYSQL_USER = Read-Host 'Usuario do banco MySQL (Enter = petclinic)'
        if (!$env:MYSQL_USER) { $env:MYSQL_USER = 'petclinic' }
        $secret = Read-Host 'Senha do banco MySQL (nao e a senha do site)' -AsSecureString
        $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
        try { $env:MYSQL_PASS = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
        Write-Host 'MySQL persistente: tabelas criadas sem apagar dados existentes.'
    } else {
        $env:SPRING_PROFILES_ACTIVE = 'h2,h2-file,spring-data-jpa'
        if (!(Test-Path (Join-Path $data 'petclinic.mv.db'))) {
            $env:SPRING_SQL_INIT_DATA_LOCATIONS = 'classpath:db/h2/data.sql'
        } else {
            $env:SPRING_SQL_INIT_DATA_LOCATIONS = 'classpath:db/no-seed.sql'
        }
        Write-Host 'H2 persistente: data/petclinic.mv.db. Contas e registros permanecem apos reiniciar.'
    }
    & .\mvnw.cmd spring-boot:run
    exit $LASTEXITCODE
} finally {
    Remove-Item Env:MYSQL_PASS,Env:SPRING_SQL_INIT_DATA_LOCATIONS -ErrorAction SilentlyContinue
}
