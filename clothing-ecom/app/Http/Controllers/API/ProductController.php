<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(Request $request)
    {
        $query = Product::with('category')->where('status', 'active');

        // Search
        if ($request->has('search')) {
            $query->where('name', 'like', '%' . $request->search . '%');
        }

        // Category filter
        if ($request->has('category')) {
            $query->whereHas('category', function ($q) use ($request) {
                $q->where('slug', $request->category);
            });
        }

        // Price range
        if ($request->has('min_price')) {
            $query->where('price', '>=', $request->min_price);
        }
        if ($request->has('max_price')) {
            $query->where('price', '<=', $request->max_price);
        }

        // Featured products
        if ($request->has('featured')) {
            $query->where('is_featured', true);
        }

        // Sorting
        $sortBy = $request->get('sort_by', 'created_at');
        $sortOrder = $request->get('sort_order', 'desc');
        $query->orderBy($sortBy, $sortOrder);

        $products = $query->paginate($request->get('per_page', 12));

        // Convert image paths to public URLs for each item in the paginator
        $products->getCollection()->transform(function ($p) {
            if (!empty($p->images) && is_array($p->images)) {
                $p->images = array_map(fn($img) => asset('storage/' . $img), $p->images);
            }
            if (!empty($p->colors) && is_array($p->colors)) {
                $p->colors = array_map(function ($c) {
                    return [
                        'name' => $c['name'] ?? null,
                        'hex' => $c['hex'] ?? null,
                        'image_url' => !empty($c['image_url']) ? asset('storage/' . $c['image_url']) : null,
                    ];
                }, $p->colors);
            }
            // Ensure sizes is an array of strings for the frontend
            if (!empty($p->sizes) && is_array($p->sizes)) {
                $p->sizes = array_values($p->sizes);
            }
            return $p;
        });

        return response()->json($products);
    }

    public function show($slug)
    {
        $product = Product::with('category')->where('slug', $slug)->firstOrFail();
        if (!empty($product->images) && is_array($product->images)) {
            $product->images = array_map(fn($img) => asset('storage/' . $img), $product->images);
        }
        if (!empty($product->colors) && is_array($product->colors)) {
            $product->colors = array_map(function ($c) {
                return [
                    'name' => $c['name'] ?? null,
                    'hex' => $c['hex'] ?? null,
                    'image_url' => !empty($c['image_url']) ? asset('storage/' . $c['image_url']) : null,
                ];
            }, $product->colors);
        }

        if (!empty($product->sizes) && is_array($product->sizes)) {
            $product->sizes = array_values($product->sizes);
        }

        return response()->json($product);
    }

    public function featured()
    {
        $products = Product::with('category')
            ->where('is_featured', true)
            ->where('status', 'active')
            ->limit(8)
            ->get();

        $products->transform(function ($p) {
            if (!empty($p->images) && is_array($p->images)) {
                $p->images = array_map(fn($img) => asset('storage/' . $img), $p->images);
            }
            return $p;
        });

        return response()->json($products);
    }
}