<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        $categories = [
            [
                'name' => 'Men\'s Clothing',
                'description' => 'Stylish clothing for men',
                'image' => 'categories/mens-clothing.jpg'
            ],
            [
                'name' => 'Women\'s Clothing',
                'description' => 'Fashion-forward clothing for women',
                'image' => 'categories/womens-clothing.jpg'
            ],
            [
                'name' => 'Accessories',
                'description' => 'Complete your look with our accessories',
                'image' => 'categories/accessories.jpg'
            ],
            [
                'name' => 'Shoes',
                'description' => 'Comfortable and stylish footwear',
                'image' => 'categories/shoes.jpg'
            ],
            [
                'name' => 'Sportswear',
                'description' => 'Athletic wear for active lifestyle',
                'image' => 'categories/sportswear.jpg'
            ]
        ];

        foreach ($categories as $category) {
            Category::create([
                'name' => $category['name'],
                'slug' => Str::slug($category['name']),
                'description' => $category['description'],
                'image' => $category['image'],
                'is_active' => true
            ]);
        }
    }
}