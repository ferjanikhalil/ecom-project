<?php

namespace App\Http\Controllers\API\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Product;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    /**
     * Return a list of products for the admin UI.
     * Response shape matches frontend expectation: { data: Product[] }
     */
    public function index(Request $request)
    {
        $user = $request->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $products = Product::with('category')->get();

        // Convert relative storage paths to full public URLs for the frontend
        $products->transform(function ($p) {
            if (!empty($p->images) && is_array($p->images)) {
                $p->images = array_map(fn($img) => asset('storage/' . $img), $p->images);
            }
            return $p;
        });

        return response()->json(['data' => $products]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        // Validate basic fields
        $data = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|alpha_dash|unique:products,slug',
            'sku' => 'nullable|string|unique:products,sku',
            'description' => 'nullable|string',
            'price' => 'required|numeric',
            'stock_quantity' => 'required|integer',
            'sizes' => 'nullable|array',
            'sizes.*' => 'string|max:50',
            'category_id' => 'required|exists:categories,id',
        ]);

        // Validate files
        $fileRules = [
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'images.*' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ];
        // Dynamically add rules for per-color images
        foreach ($request->allFiles() as $key => $file) {
            if (preg_match('/^colors\\[\\d+\\]\\[image\\]$/', $key)) {
                $fileRules[$key] = 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096';
            }
        }
        $request->validate($fileRules);

        // Handle main image
        $images = [];
        if ($request->hasFile('image')) {
            $mainPath = $request->file('image')->store('products', 'public');
            $images[] = $mainPath;
        }
        // Handle additional images[]
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $imgFile) {
                $imgPath = $imgFile->store('products', 'public');
                $images[] = $imgPath;
            }
        }

        // Handle colors and per-color images
        $colors = [];
        $colorIndex = 0;
        while (true) {
            $colorName = $request->input("colors.$colorIndex.name");
            if ($colorName === null) {
                break;
            }
            $colorHex = $request->input("colors.$colorIndex.hex");
            $colorImageField = "colors.$colorIndex.image";
            $colorImageUrl = null;
            if ($request->hasFile($colorImageField)) {
                $colorImgPath = $request->file($colorImageField)->store('products', 'public');
                $images[] = $colorImgPath;
                $colorImageUrl = $colorImgPath;
            }
            $colors[] = [
                'name' => $colorName,
                'hex' => $colorHex,
                'image_url' => $colorImageUrl,
            ];
            $colorIndex++;
        }

        // Store images as relative paths
        $data['images'] = $images;
        // Store colors as array of objects
        $data['colors'] = $colors;

        // Persist sizes if provided
        if ($request->has('sizes')) {
            $sizes = $request->input('sizes');
            if (is_array($sizes)) {
                $data['sizes'] = array_values($sizes);
            }
        }

        if (empty($data['sku'])) {
            $data['sku'] = $this->generateUniqueSku();
        }

        $product = Product::create($data);

        // Build response shape
        $response = $product->toArray();
        $response['images'] = array_map(fn($img) => asset('storage/' . $img), $product->images ?? []);
        $response['colors'] = array_map(function($c) {
            return [
                'name' => $c['name'],
                'image_url' => $c['image_url'] ? asset('storage/' . $c['image_url']) : null
            ];
        }, $product->colors ?? []);

        return response()->json($response, 201);
    }

    public function update(Request $request, $id)
    {
        $product = Product::findOrFail($id);
        $user = $request->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'nullable|string|max:255|alpha_dash|unique:products,slug,' . $product->id,
            'sku' => 'nullable|string|unique:products,sku,' . $product->id,
            'description' => 'nullable|string',
            'price' => 'required|numeric',
            'stock_quantity' => 'required|integer',
            'sizes' => 'nullable|array',
            'sizes.*' => 'string|max:50',
            'category_id' => 'required|exists:categories,id',
        ]);

        $fileRules = [
            'image' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
            'images.*' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096',
        ];
        foreach ($request->allFiles() as $key => $file) {
            if (preg_match('/^colors\\[\\d+\\]\\[image\\]$/', $key)) {
                $fileRules[$key] = 'nullable|image|mimes:jpg,jpeg,png,webp|max:4096';
            }
        }
        $request->validate($fileRules);

        // Images: merge new uploads with existing unless replaced
        $images = $product->images ?? [];
        if ($request->hasFile('image')) {
            // Optionally: delete old main image
            $mainPath = $request->file('image')->store('products', 'public');
            array_unshift($images, $mainPath);
        }
        if ($request->hasFile('images')) {
            foreach ($request->file('images') as $imgFile) {
                $imgPath = $imgFile->store('products', 'public');
                $images[] = $imgPath;
            }
        }

        // Colors: update or append
        $colors = [];
        $colorIndex = 0;
        while (true) {
            $colorName = $request->input("colors.$colorIndex.name");
            if ($colorName === null) {
                break;
            }
            $colorHex = $request->input("colors.$colorIndex.hex");
            $colorImageField = "colors.$colorIndex.image";
            $colorImageUrl = null;
            if ($request->hasFile($colorImageField)) {
                $colorImgPath = $request->file($colorImageField)->store('products', 'public');
                $images[] = $colorImgPath;
                $colorImageUrl = $colorImgPath;
            } else if (!empty($product->colors[$colorIndex]['image_url'])) {
                $colorImageUrl = $product->colors[$colorIndex]['image_url'];
            }

            // Preserve existing hex if not provided in request
            if ($colorHex === null && !empty($product->colors[$colorIndex]['hex'])) {
                $colorHex = $product->colors[$colorIndex]['hex'];
            }

            $colors[] = [
                'name' => $colorName,
                'hex' => $colorHex,
                'image_url' => $colorImageUrl,
            ];
            $colorIndex++;
        }

        $data['images'] = $images;
        $data['colors'] = $colors;

        // Persist sizes if provided (replace existing)
        if ($request->has('sizes')) {
            $sizes = $request->input('sizes');
            if (is_array($sizes)) {
                $data['sizes'] = array_values($sizes);
            }
        }

        $product->update($data);

        $response = $product->toArray();
        $response['images'] = array_map(fn($img) => asset('storage/' . $img), $product->images ?? []);
        $response['colors'] = array_map(function($c) {
            return [
                'name' => $c['name'] ?? null,
                'hex' => $c['hex'] ?? null,
                'image_url' => !empty($c['image_url']) ? asset('storage/' . $c['image_url']) : null,
            ];
        }, $product->colors ?? []);

        return response()->json($response);
    }

    public function destroy(Request $request, $id)
    {
        $product = Product::findOrFail($id);
        $user = $request->user();
        if (! $user || ! method_exists($user, 'isAdmin') || ! $user->isAdmin()) {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        if (!empty($product->images) && is_array($product->images)) {
            foreach ($product->images as $img) {
                if (Storage::disk('public')->exists($img)) {
                    Storage::disk('public')->delete($img);
                }
            }
        }

        $product->delete();

        return response()->json(['message' => 'Product deleted']);
    }

    private function generateUniqueSku(?int $ignoreId = null): string
    {
        do {
            $sku = 'SKU-' . strtoupper(Str::random(8));
            $exists = Product::where('sku', $sku)
                ->when($ignoreId, fn($q) => $q->where('id', '!=', $ignoreId))
                ->exists();
        } while ($exists);

        return $sku;
    }
}
