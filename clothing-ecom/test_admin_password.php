<?php
require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

$user = \App\Models\User::where('email', 'admin@example.com')->first();

if ($user) {
    echo "User found!\n";
    echo "Email: " . $user->email . "\n";
    echo "Role: " . $user->role . "\n";
    
    $passwordToTest = 'password';
    if (Illuminate\Support\Facades\Hash::check($passwordToTest, $user->password)) {
        echo "✓ Password '$passwordToTest' is CORRECT\n";
    } else {
        echo "✗ Password '$passwordToTest' is WRONG\n";
    }
} else {
    echo "User NOT found\n";
}
