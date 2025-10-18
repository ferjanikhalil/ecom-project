<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ProductSeeder extends Seeder
{
    public function run(): void
    {
        $categories = Category::all();

        $products = [
            [
                'name' => 'Classic White T-Shirt',
                'description' => 'A timeless classic white t-shirt made from 100% cotton. Perfect for everyday wear.',
                'short_description' => 'Classic cotton t-shirt',
                'price' => 29.99,
                'sale_price' => 24.99,
                'stock_quantity' => 100,
                'is_featured' => true,
                'brand' => 'Urban Style',
                'sizes' => ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
                'colors' => ['White', 'Black', 'Gray'],
                'images' => [
                    'products/white-tshirt-1.jpg',
                    'products/white-tshirt-2.jpg',
                    'products/white-tshirt-3.jpg'
                ]
            ],
            [
                'name' => 'Denim Jeans - Slim Fit',
                'description' => 'Premium quality denim jeans with a modern slim fit. Crafted from durable cotton blend.',
                'short_description' => 'Slim fit denim jeans',
                'price' => 89.99,
                'stock_quantity' => 75,
                'is_featured' => true,
                'brand' => 'Denim Co.',
                'sizes' => ['28', '30', '32', '34', '36', '38'],
                'colors' => ['Dark Blue', 'Light Blue', 'Black'],
                'images' => [
                    'products/denim-jeans-1.jpg',
                    'products/denim-jeans-2.jpg'
                ]
            ],
            [
                'name' => 'Summer Floral Dress',
                'description' => 'Beautiful floral print dress perfect for summer occasions. Light and breathable fabric.',
                'short_description' => 'Floral summer dress',
                'price' => 69.99,
                'sale_price' => 54.99,
                'stock_quantity' => 50,
                'is_featured' => true,
                'brand' => 'Floral Fashion',
                'sizes' => ['XS', 'S', 'M', 'L', 'XL'],
                'colors' => ['Pink', 'Blue', 'Yellow'],
                'images' => [
                    'products/floral-dress-1.jpg',
                    'products/floral-dress-2.jpg',
                    'products/floral-dress-3.jpg'
                ]
            ],
            [
                'name' => 'Running Shoes',
                'description' => 'High-performance running shoes with advanced cushioning and support.',
                'short_description' => 'Professional running shoes',
                'price' => 129.99,
                'stock_quantity' => 40,
                'is_featured' => false,
                'brand' => 'SportMax',
                'sizes' => ['7', '8', '9', '10', '11', '12'],
                'colors' => ['Black', 'White', 'Blue', 'Red'],
                'images' => [
                    'products/running-shoes-1.jpg',
                    'products/running-shoes-2.jpg'
                ]
            ],
            [
                'name' => 'Leather Handbag',
                'description' => 'Elegant leather handbag perfect for both casual and formal occasions.',
                'short_description' => 'Premium leather handbag',
                'price' => 159.99,
                'stock_quantity' => 25,
                'is_featured' => true,
                'brand' => 'Luxury Leather',
                'colors' => ['Black', 'Brown', 'Tan'],
                'images' => [
                    'products/leather-handbag-1.jpg',
                    'products/leather-handbag-2.jpg',
                    'products/leather-handbag-3.jpg'
                ]
            ]
        ];

        foreach ($products as $index => $productData) {
            $category = $categories->random();
            
            Product::create([
                'name' => $productData['name'],
                'slug' => Str::slug($productData['name']),
                'description' => $productData['description'],
                'short_description' => $productData['short_description'],
                'price' => $productData['price'],
                'sale_price' => $productData['sale_price'] ?? null,
                'sku' => 'SKU-' . strtoupper(Str::random(8)),
                'stock_quantity' => $productData['stock_quantity'],
                'is_featured' => $productData['is_featured'],
                'brand' => $productData['brand'],
                'sizes' => $productData['sizes'] ?? null,
                'colors' => $productData['colors'],
                'images' => $productData['images'],
                'category_id' => $category->id,
                'status' => 'active',
                'in_stock' => true,
                'manage_stock' => true
            ]);
        }
    }
}