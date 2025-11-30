<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$u = \App\Models\User::where('role','admin')->first();
if (! $u) { echo "no admin"; exit; }
$token = $u->createToken('cli-test-token');
echo json_encode(['plainTextToken' => $token->plainTextToken], JSON_UNESCAPED_SLASHES);
