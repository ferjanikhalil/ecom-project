<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Cart;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function __construct()
    {
        $this->middleware('auth:sanctum');
    }

    public function index(Request $request)
    {
        $orders = Order::with('items.product')
            ->where('user_id', $request->user()->id)
            ->orderBy('created_at', 'desc')
            ->paginate(10);

        return response()->json($orders);
    }

    public function show(Request $request, $id)
    {
        $order = Order::with('items.product')
            ->where('id', $id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        return response()->json($order);
    }

    public function store(Request $request)
    {
        $request->validate([
            'billing_address' => 'required|array',
            'shipping_address' => 'required|array',
            'payment_method' => 'required|string',
            'notes' => 'nullable|string'
        ]);

        $user = $request->user();
        $cartItems = Cart::with('product')->where('user_id', $user->id)->get();

        if ($cartItems->isEmpty()) {
            return response()->json([
                'message' => 'Cart is empty'
            ], Response::HTTP_BAD_REQUEST);
        }

        // Check stock for all items
        foreach ($cartItems as $item) {
            if ($item->product->manage_stock && $item->quantity > $item->product->stock_quantity) {
                return response()->json([
                    'message' => "Not enough stock for {$item->product->name}"
                ], Response::HTTP_BAD_REQUEST);
            }
        }

        DB::beginTransaction();

        try {
            $subtotal = $cartItems->sum('total');
            $taxAmount = $subtotal * 0.1; // 10% tax
            $shippingAmount = 10.00; // Fixed shipping
            $totalAmount = $subtotal + $taxAmount + $shippingAmount;

            $order = Order::create([
                'user_id' => $user->id,
                'subtotal' => $subtotal,
                'tax_amount' => $taxAmount,
                'shipping_amount' => $shippingAmount,
                'total_amount' => $totalAmount,
                'billing_address' => $request->billing_address,
                'shipping_address' => $request->shipping_address,
                'payment_method' => $request->payment_method,
                'notes' => $request->notes
            ]);

            foreach ($cartItems as $item) {
                OrderItem::create([
                    'order_id' => $order->id,
                    'product_id' => $item->product_id,
                    'quantity' => $item->quantity,
                    'price' => $item->product->getCurrentPrice(),
                    'size' => $item->size,
                    'color' => $item->color,
                    'product_snapshot' => $item->product->toArray()
                ]);

                // Update stock
                if ($item->product->manage_stock) {
                    $item->product->decrement('stock_quantity', $item->quantity);
                    $item->product->update([
                        'in_stock' => $item->product->stock_quantity > 0
                    ]);
                }
            }

            // Clear cart
            Cart::where('user_id', $user->id)->delete();

            DB::commit();

            // Dispatch OrderCreated event so admin UI can react in realtime (optional)
            try {
                event(new \App\Events\OrderCreated($order->load('items.product','user')));
            } catch (\Throwable $e) {
                // Non-fatal: broadcasting may not be configured in dev; swallow errors
            }

            return response()->json([
                'message' => 'Order placed successfully',
                'order' => $order->load('items.product')
            ], Response::HTTP_CREATED);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'message' => 'Failed to place order'
            ], Response::HTTP_INTERNAL_SERVER_ERROR);
        }
    }
}