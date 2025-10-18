<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$users = \App\Models\User::orderBy('id','desc')->get(['id','name','email','role','created_at']);
echo json_encode($users, JSON_PRETTY_PRINT);
