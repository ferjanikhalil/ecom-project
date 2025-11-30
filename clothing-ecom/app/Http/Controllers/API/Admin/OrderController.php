<?php

namespace App\Http\Controllers\API\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Order;
use Illuminate\Support\Facades\Log;

class OrderController extends Controller
{
    // List orders (admin view)
    public function index(Request $request)
    {
        $authHeader = $request->header('Authorization');
        Log::info('Admin orders.index called', ['auth' => $authHeader]);

        $user = $request->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $with = ['items', 'user'];
        if (method_exists(Order::class, 'billingAddress')) {
            $with[] = 'billingAddress';
        }

        // Return all orders for admin (no user_id filter)
        $orders = Order::with($with)
                       ->orderBy('created_at', 'desc')
                       ->get();

        Log::info('Admin orders fetched', ['count' => $orders->count()]);

        $payload = ['data' => $orders->map(function ($order) {
            return [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'total_amount' => $order->total_amount,
                'status' => $order->status,
                'billing_address' => $order->billing_address,
                'user' => $order->user ? [
                    'id' => $order->user->id,
                    'email' => $order->user->email,
                    'name' => $order->user->name,
                ] : null,
                'items' => $order->items->map(function ($item) {
                    return [
                        'product_id' => $item->product_id,
                        'name' => $item->product_snapshot['name'] ?? null,
                        'qty' => $item->quantity,
                        'price' => $item->price,
                    ];
                }),
                'created_at' => $order->created_at->toIso8601String(),
            ];
        })];

        return response()->json($payload, 200);
    }

    // Single order
    public function show(Request $request, Order $order)
    {
        $authHeader = $request->header('Authorization');
        Log::info('Admin orders.show called', ['auth' => $authHeader, 'order_id' => $order->id]);

        $user = $request->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $with = ['items', 'user'];
        if (method_exists(Order::class, 'billingAddress')) {
            $with[] = 'billingAddress';
        }

        $order->load($with);

        $response = [
            'id' => $order->id,
            'order_number' => $order->order_number,
            'total_amount' => $order->total_amount,
            'status' => $order->status,
            'billing_address' => $order->billing_address,
            'user' => $order->user ? [
                'id' => $order->user->id,
                'email' => $order->user->email,
                'name' => $order->user->name,
            ] : null,
            'items' => $order->items->map(function ($item) {
                return [
                    'product_id' => $item->product_id,
                    'name' => $item->product_snapshot['name'] ?? null,
                    'qty' => $item->quantity,
                    'price' => $item->price,
                ];
            }),
            'created_at' => $order->created_at->toIso8601String(),
        ];

        return response()->json($response, 200);
    }

    // Update only status (admin action)
    public function updateStatus(Request $request, Order $order)
    {
        $data = $request->validate([
            'status' => 'required|string|in:pending,processing,shipped,delivered,cancelled'
        ]);

        $user = $request->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $order->status = $data['status'];
        $order->save();

        Log::info('Order status updated', ['order_id' => $order->id, 'status' => $order->status]);

        return response()->json(['message' => 'Status updated', 'data' => $order], 200);
    }

    // Delete order
    public function destroy(Order $order)
    {
        $user = request()->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        // Soft-delete if model uses SoftDeletes, otherwise delete
        if (method_exists($order, 'delete')) {
            $order->delete();
            Log::info('Order deleted by admin', ['order_id' => $order->id]);
        }

        return response()->json(['message' => 'Order deleted'], 200);
    }
}
