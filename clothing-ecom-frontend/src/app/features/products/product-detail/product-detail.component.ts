import { Component, OnInit, OnDestroy } from '@angular/core';
import { Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProductService } from '../../../core/services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { Product } from '../../../core/models/product.model';
import { getCategoryFallbackImage, isValidImagePath, normalizeImageUrl } from '../../../core/utils/image-utils';

@Component({
  selector: 'app-product-detail',
  templateUrl: './product-detail.component.html',
  styleUrls: ['./product-detail.component.scss']
})
export class ProductDetailComponent implements OnInit, OnDestroy {
  product: Product | null = null;
  loading = false;
  addingToCart = false;
  selectedSize: string | null = null;
  selectedColor: string | null = null;
  quantity = 1;
  selectedImageIndex = 0;
  // Tracks the image URL currently hovered in the color thumbnails
  hoveredColorImage: string | null = null;
  // normalized color objects: { name, image_url?, hex? }
  colorObjects: Array<{ name: string; image_url?: string | null; hex?: string | null }> = [];
  // Single computed array used by template to render thumbnails (deduplicated)
  displayImages: string[] = [];

  // Provide a typed iterable for the template. Prefer normalized colorObjects, fallback to product.colors (string[])
  get colorIterable(): Array<any> {
    if (this.colorObjects && this.colorObjects.length) return this.colorObjects;
    if (this.product && Array.isArray(this.product.colors)) return this.product.colors as any[];
    return [];
  }

  // Safe helper to get color name (works if color is string or object)
  getColorName(color: any): string {
    if (!color) return '';
    if (typeof color === 'string') return color;
    if (typeof color === 'object') return color.name || color.label || '';
    return String(color);
  }

  // Safe helper to get per-color image URL if available
  getColorImage(color: any, index: number): string | null {
    if (!this.product) return null;
    if (color && typeof color === 'object' && color.image_url) return color.image_url;
    if (this.product.images && Array.isArray(this.product.images) && this.product.images[index]) return this.product.images[index];
    return null;
  }

  // Helper to extract a hex value from a color entry if available.
  // Supports color strings that are hex values ("#ef4444") or color objects with a `hex` property.
  getColorHex(color: any): string | null {
    if (!color) return null;
    if (typeof color === 'string') {
      const s = color.trim();
      if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s)) return s;
      return null;
    }
    if (typeof color === 'object') {
      const hex = (color.hex || color.color || color.value || '').toString().trim();
      if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex)) return hex;
      return null;
    }
    return null;
  }
  
  private destroy$ = new Subject<void>();

  constructor(
    private route: ActivatedRoute,
    private productService: ProductService,
    private cartService: CartService,
    private authService: AuthService,
    private router: Router,
  private snackBar: MatSnackBar,
  private location: Location
  ) {}

    goBack(): void {
      this.location.back();
    }

  ngOnInit(): void {
    this.route.params
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.loadProduct(params['slug']);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadProduct(slug: string): void {
    this.loading = true;
    this.productService.getProduct(slug).subscribe({
      next: (product) => {
        this.product = product;
        this.loading = false;
        // Set default selections
        if (product.sizes && product.sizes.length > 0) {
          this.selectedSize = product.sizes[0];
        }
        // Normalize colors into objects and ensure per-color images are available
        this.normalizeColorsAndImages();
        // Set default selected color (use first normalized name)
        if (this.colorObjects && this.colorObjects.length > 0) {
          this.selectedColor = this.colorObjects[0].name;
        } else if (product.colors && product.colors.length > 0) {
          // fallback to raw colors
          this.selectedColor = (product.colors as any[])[0];
        }
  // compute and set display images for template
  this.displayImages = this.computeDisplayImages();
  this.selectedImageIndex = 0;
        // build color->image index map if backend provided per-color images
        this.buildColorImageMap();
      },
      error: () => {
        this.loading = false;
        this.snackBar.open('Product not found', 'Close', { duration: 3000 });
      }
    });
  }

  // Builds a map linking color names to the index of the image that represents that color
  // Supports multiple backend shapes: colors can be strings or objects {name, image_url}
  // Ensures per-color images are present in `product.images` and maps color names to image index
  colorImageMap: Record<string, number> = {};

  private buildColorImageMap(): void {
    this.colorImageMap = {};
    if (!this.product) return;
    const imgs = Array.isArray(this.product.images) ? this.uniqueImages : [];
    // Use normalized colorObjects when available
    if (this.colorObjects && this.colorObjects.length) {
      this.colorObjects.forEach((cObj, idx) => {
        if (!cObj || !cObj.name) return;
        if (cObj.image_url) {
          const foundIdx = imgs.indexOf(cObj.image_url);
          if (foundIdx !== -1) {
            this.colorImageMap[(cObj.name || '').toLowerCase()] = foundIdx;
          }
        } else {
          // fallback: try to map by index if imgs length matches colors length
          if (imgs[idx]) {
            this.colorImageMap[(cObj.name || '').toLowerCase()] = idx;
          }
        }
      });
    } else {
      // legacy: product.colors are strings and images aligned by index
      const cols = Array.isArray(this.product.colors) ? this.product.colors : [];
      cols.forEach((c: string, idx: number) => {
        if (imgs[idx]) {
          this.colorImageMap[(c || '').toLowerCase()] = idx;
        }
      });
    }
  }

  // Normalize colors into objects and ensure per-color images are included in product.images
  private normalizeColorsAndImages(): void {
    if (!this.product) return;
    const rawColors = Array.isArray(this.product.colors) ? (this.product.colors as any[]) : [];
    const imgs = Array.isArray(this.product.images) ? (this.product.images as any[]).slice() : [];
    this.colorObjects = rawColors.map((c: any, idx: number) => {
      if (!c) return { name: String(c), image_url: null, hex: null };
      // string could be a simple name or a hex like "#ef4444"
      if (typeof c === 'string') {
        const s = c.trim();
        const isHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(s);
          const rawImage = imgs[idx] || null;
          const image_url = rawImage ? (normalizeImageUrl(rawImage) || rawImage) : null;
          return { name: s, image_url, hex: isHex ? s : null };
      }
      if (typeof c === 'object') {
        const name = c.name || c.label || String(c);
          const rawImage = c.image_url || c.image || imgs[idx] || null;
          const image_url = rawImage ? (normalizeImageUrl(rawImage) || rawImage) : null;
        const hexCandidate = (c.hex || c.color || c.value || '').toString().trim();
        const hex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hexCandidate) ? hexCandidate : null;
        return { name, image_url, hex };
      }
        const rawImage = imgs[idx] || null;
        return { name: String(c), image_url: rawImage ? (normalizeImageUrl(rawImage) || rawImage) : null, hex: null };
    });

    // Do not mutate `product.images` here. We'll compute a deduplicated `displayImages`
    // later from the union of `product.images` and any per-color image URLs.

    // Also, if product.colors was objects, convert product.colors to array of names to keep templates working
    if (rawColors.length && typeof rawColors[0] === 'object') {
      try {
        (this.product as any).colors = this.colorObjects.map(c => c.name);
      } catch (e) {
        // ignore
      }
    }
  }

  onAddToCart(): void {
    if (!this.authService.isAuthenticated()) {
      // redirect to login and include returnUrl so user can be returned to this product page
      const returnUrl = this.router.url || this.location.path();
      this.router.navigate(['/auth/login'], { queryParams: { returnUrl } });
      return;
    }

    if (!this.product) return;

    if (this.product.sizes && this.product.sizes.length > 0 && !this.selectedSize) {
      this.snackBar.open('Please select a size', 'Close', { duration: 3000 });
      return;
    }

    if (this.product.colors && this.product.colors.length > 0 && !this.selectedColor) {
      this.snackBar.open('Please select a color', 'Close', { duration: 3000 });
      return;
    }

    this.addingToCart = true;

    const cartData = {
      product_id: this.product.id,
      quantity: this.quantity,
      size: this.selectedSize || undefined,
      color: this.selectedColor || undefined
    };
  // Attach the exact image URL representing the selected color/selection so cart can render it
    const imgs = this.uniqueImages;
    let selectedImage: string | undefined;
    if (this.selectedColor) {
      const key = (this.selectedColor || '').toLowerCase();
      if (this.colorImageMap && this.colorImageMap.hasOwnProperty(key)) {
        const idx = this.colorImageMap[key];
        selectedImage = imgs && imgs[idx] ? imgs[idx] : undefined;
      } else if (this.colorObjects && this.colorObjects.length) {
        const found = this.colorObjects.find(c => (c.name || '').toLowerCase() === key && c.image_url);
        if (found && found.image_url) selectedImage = found.image_url || undefined;
      }
    }
    // Prefer hovered color thumbnail image when available
    const candidate = this.hoveredColorImage || selectedImage;
    if (!candidate) selectedImage = this.getCurrentProductImage(this.selectedImageIndex) || undefined;
    else selectedImage = candidate as string;
    // Normalize to absolute URL when possible
    (cartData as any).selected_image = selectedImage ? (normalizeImageUrl(selectedImage) || selectedImage) : undefined;

    this.cartService.addToCart(cartData).subscribe({
      next: () => {
        this.addingToCart = false;
        this.snackBar.open('Product added to cart!', 'Close', { duration: 3000 });
      },
      error: (error) => {
        this.addingToCart = false;
        const message = error.error?.message || 'Failed to add product to cart';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }

  onImageChange(index: number): void {
    const imgs = this.uniqueImages;
    if (!imgs || imgs.length === 0) return;
    // clamp index to available images
    this.selectedImageIndex = Math.max(0, Math.min(index, imgs.length - 1));
  }

  onColorSelect(color: string, index: number): void {
    this.selectedColor = color;
    // Set hovered/selected image for clicked color so add-to-cart uses the exact thumbnail image
    try {
      const colorObj = (this.colorObjects && this.colorObjects[index]) || null;
      const img = this.getColorImage(colorObj || (this.product?.colors || [])[index], index);
      this.hoveredColorImage = img ? (normalizeImageUrl(img) || img) : null;
    } catch (e) {
      this.hoveredColorImage = null;
    }
    const key = (color || '').toLowerCase();
    if (this.colorImageMap && this.colorImageMap.hasOwnProperty(key)) {
      this.onImageChange(this.colorImageMap[key]);
    } else {
      // if no per-color image mapping, try to find an image that contains the color name
      const imgs = this.uniqueImages;
      if (imgs && imgs.length) {
        // fallback: if index is within uniqueImages, use it
        if (index < imgs.length) {
          this.onImageChange(index);
        }
      }
    }
  }

  onColorHover(imageUrl: string | null, index: number): void {
    this.hoveredColorImage = imageUrl ? (normalizeImageUrl(imageUrl) || imageUrl) : null;
  }

  getCurrentProductImage(index = 0): string {
    const imgs = this.uniqueImages;
    if (imgs.length === 0) return getCategoryFallbackImage(this.product?.category?.slug);
    const i = Math.max(0, Math.min(index, imgs.length - 1));
    return imgs[i] || getCategoryFallbackImage(this.product?.category?.slug);
  }

  // Return deduplicated, valid image URLs for the product
  get uniqueImages(): string[] {
    if (!this.product?.images) return [];
    try {
      const mapped = (this.product.images as any[])
        .map(img => normalizeImageUrl(img) || img)
        .filter(Boolean) as string[];
      // deduplicate preserving order
      return Array.from(new Set(mapped));
    } catch (e) {
      return [];
    }
  }

  // Compute a deduplicated list of images suitable for UI display
  private computeDisplayImages(): string[] {
  const imgs = Array.isArray(this.product?.images) ? (this.product!.images as string[]).map(i => normalizeImageUrl(i) || i) : [];
    // include per-color images returned in colorObjects
    const colorImgs = (this.colorObjects || []).map(c => c.image_url).filter(Boolean) as string[];
    const all = [...imgs, ...colorImgs].map(i => (i || '').trim()).filter(Boolean);

    // normalize by filename (strip query/hash and directories) to collapse duplicates
    const map = new Map<string, string>();
    for (const u of all) {
      try {
        const resolved = normalizeImageUrl(u) || u;
        const parsed = new URL(resolved, window.location.origin);
        const name = (parsed.pathname || '').split('/').pop() || parsed.pathname || resolved;
        const key = name.split('?')[0].split('#')[0].toLowerCase();
        if (!map.has(key)) map.set(key, resolved);
      } catch (e) {
        const name = u.split('/').pop() || u;
        const key = name.split('?')[0].split('#')[0].toLowerCase();
        if (!map.has(key)) map.set(key, u);
      }
    }
    return Array.from(map.values());
  }

  incrementQuantity(): void {
    if (this.product && this.quantity < this.product.stock_quantity) {
      this.quantity++;
    }
  }

  decrementQuantity(): void {
    if (this.quantity > 1) {
      this.quantity--;
    }
  }

  getCurrentPrice(): number {
    return this.product?.sale_price || this.product?.price || 0;
  }

  isOnSale(): boolean {
    return !!(this.product?.sale_price && this.product.sale_price < this.product.price);
  }

  getDiscountPercentage(): number {
    if (!this.product) return 0;
    const current = this.getCurrentPrice();
    if (!this.product.price || current >= this.product.price) return 0;
    return Math.round(((this.product.price - current) / this.product.price) * 100);
  }
}