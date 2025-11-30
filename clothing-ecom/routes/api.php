<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\ProductController;
use App\Http\Controllers\API\CategoryController;
use App\Http\Controllers\API\CartController;
use App\Http\Controllers\API\OrderController;
use App\Http\Controllers\API\AddressController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
*/

// Auth Routes
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    
    // Update authenticated user profile
    Route::match(['put', 'patch'], '/user', [AuthController::class, 'updateProfile']);
});

// Public Routes
Route::get('/categories', [CategoryController::class, 'index']);
Route::get('/categories/{slug}', [CategoryController::class, 'show']);

Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/featured', [ProductController::class, 'featured']);
Route::get('/products/{slug}', [ProductController::class, 'show']);

// Protected Routes
Route::middleware('auth:sanctum')->group(function () {
    // Cart Routes
    Route::apiResource('cart', CartController::class)->only(['index', 'store', 'update', 'destroy']);
    Route::delete('/cart', [CartController::class, 'clear']);
    
    // Order Routes
    Route::apiResource('orders', OrderController::class)->only(['index', 'show', 'store']);
    
    // Address Routes
    Route::apiResource('addresses', AddressController::class);
    Route::patch('/addresses/{address}/default', [AddressController::class, 'setDefault']);

    // Admin product management (requires admin user)
    Route::prefix('admin')->group(function () {
    // Admin: list products (returns { data: Product[] })
    Route::get('/products', [\App\Http\Controllers\API\Admin\ProductController::class, 'index']);
        Route::post('/products', [\App\Http\Controllers\API\Admin\ProductController::class, 'store']);
        Route::match(['put','patch'], '/products/{product}', [\App\Http\Controllers\API\Admin\ProductController::class, 'update']);
        Route::delete('/products/{product}', [\App\Http\Controllers\API\Admin\ProductController::class, 'destroy']);
    // Admin: category management (API)
    Route::get('/categories', [\App\Http\Controllers\API\Admin\CategoryController::class, 'index']);
    Route::post('/categories', [\App\Http\Controllers\API\Admin\CategoryController::class, 'store']);
    Route::match(['put','patch'], '/categories/{category}', [\App\Http\Controllers\API\Admin\CategoryController::class, 'update']);
    Route::delete('/categories/{category}', [\App\Http\Controllers\API\Admin\CategoryController::class, 'destroy']);
    // Admin: order management (API)
    Route::get('/orders', [\App\Http\Controllers\API\Admin\OrderController::class, 'index']);
    Route::get('/users', [\App\Http\Controllers\API\Admin\UserController::class, 'index']);
    Route::delete('/users/{identifier}', [\App\Http\Controllers\API\Admin\UserController::class, 'destroy']);
    Route::get('/orders/{order}', [\App\Http\Controllers\API\Admin\OrderController::class, 'show']);
    Route::put('/orders/{order}/status', [\App\Http\Controllers\API\Admin\OrderController::class, 'updateStatus']);
    Route::delete('/orders/{order}', [\App\Http\Controllers\API\Admin\OrderController::class, 'destroy']);
    });
});