# promote_admin.ps1
$email = Read-Host "Enter admin email"
$fullName = Read-Host "Enter admin full name"
$mobile = Read-Host "Enter admin mobile number"

$containerName = "freshcart-postgres"
$dbName = "freshcart"
$dbUser = "postgres"

Write-Host "Inserting new Administrator account: $email"

# Inserting with a placeholder password_hash. 
# ASP.NET Core PasswordHasher will not accept this until you reset it via 'Forgot Password'
$query = "INSERT INTO users (full_name, email, mobile_number, role, is_active, created_at, password_hash) 
          VALUES ('$fullName', '$email', '$mobile', 'Administrator', true, NOW(), 'NeedsReset');"

docker exec -it $containerName psql -U $dbUser -d $dbName -c "$query"

Write-Host "Account created. IMPORTANT: Go to /login and use 'Forgot password' to set the actual secure password."
