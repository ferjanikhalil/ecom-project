<?php

use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Web Routes
|--------------------------------------------------------------------------
|
| Here is where you can register web routes for your application. These
| routes are loaded by the RouteServiceProvider and all of them will
| be assigned to the "web" middleware group. Make something great!
|
*/

Route::get('/', function () {
    // Redirect root to the frontend application (configurable).
    return redirect(env('FRONTEND_URL', 'http://localhost:4200'));
});

// Admin web routes are disabled to make this backend API-only and avoid rendering server-side views
// which were intentionally removed to let the Angular frontend handle UI.
// To re-enable server-rendered admin pages, set ENABLE_WEB=true in the .env and uncomment the block below.

/*
if (env('ENABLE_WEB', false)) {
    // Admin area
    Route::prefix('admin')->name('admin.')->group(function () {
        Route::get('login', [\App\Http\Controllers\Admin\AuthController::class, 'showLogin'])->name('login');
        Route::post('login', [\App\Http\Controllers\Admin\AuthController::class, 'login'])->name('login.perform');

        Route::middleware(['auth', 'admin'])->group(function () {
            Route::post('logout', [\App\Http\Controllers\Admin\AuthController::class, 'logout'])->name('logout');

            Route::get('/', [\App\Http\Controllers\Admin\DashboardController::class, 'index'])->name('dashboard');

            // Products
            Route::resource('products', \App\Http\Controllers\Admin\ProductController::class)->names('products');

            // Categories
            Route::resource('categories', \App\Http\Controllers\Admin\CategoryController::class)->names('categories');

            // Orders
            Route::get('orders', [\App\Http\Controllers\Admin\OrderController::class, 'index'])->name('orders.index');
            Route::get('orders/{order}', [\App\Http\Controllers\Admin\OrderController::class, 'show'])->name('orders.show');
            Route::post('orders/{order}/status', [\App\Http\Controllers\Admin\OrderController::class, 'updateStatus'])->name('orders.status');

            // Customers
            Route::get('customers', [\App\Http\Controllers\Admin\CustomerController::class, 'index'])->name('customers.index');
            Route::get('customers/{user}', [\App\Http\Controllers\Admin\CustomerController::class, 'show'])->name('customers.show');

            // Settings
            Route::get('settings/password', [\App\Http\Controllers\Admin\SettingsController::class, 'editPassword'])->name('settings.password');
            Route::post('settings/password', [\App\Http\Controllers\Admin\SettingsController::class, 'updatePassword'])->name('settings.password.update');
        });
    });
}
*/
