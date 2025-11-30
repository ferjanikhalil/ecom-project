<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Order;
use App\Models\User;

class DashboardController extends Controller
{
    public function index()
    {
        $products = Product::count();
        $orders = Order::count();
        $customers = User::where('role', '!=', 'admin')->count();
        $revenue = Order::sum('total_amount');

        return view('admin.dashboard.index', compact('products', 'orders', 'customers', 'revenue'));
    }
}
