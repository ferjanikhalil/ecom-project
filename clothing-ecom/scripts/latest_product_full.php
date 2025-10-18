<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$kernel = $app->make(Illuminate\Contracts\Console\Kernel::class);
$kernel->bootstrap();
$p = \App\Models\Product::orderBy('id','desc')->first();
if (! $p) { echo json_encode(null); exit; }
echo json_encode(['id' => $p->id, 'slug' => $p->slug, 'images' => $p->images, 'created_at' => (string) $p->created_at], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
