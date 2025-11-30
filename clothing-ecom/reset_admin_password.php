<?php
require __DIR__ . '/vendor/autoload.php';
$app = require __DIR__ . '/bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();

echo "Resetting admin password...\n";

$user = \App\Models\User::where('email', 'admin@example.com')->first();

if ($user) {
    // Manually set the password using Hash facade
    $user->password = \Illuminate\Support\Facades\Hash::make('password');
    $user->save();
    
    echo "✓ Password reset successfully\n";
    echo "Testing new password...\n";
    
    if (\Illuminate\Support\Facades\Hash::check('password', $user->password)) {
        echo "✓ Password verification successful!\n";
    } else {
        echo "✗ Password verification failed!\n";
    }
} else {
    echo "User not found\n";
}
