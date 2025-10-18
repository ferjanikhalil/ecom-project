// src/app/features/products/product-card/product-card.component.ts
import { Component, Input, Output, EventEmitter } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { Product } from '../../../core/models/product.model';
import { getCategoryFallbackImage, isValidImagePath } from '../../../core/utils/image-utils';

@Component({
  selector: 'app-product-card',
  templateUrl: './product-card.component.html',
  styleUrls: ['./product-card.component.scss']
})
export class ProductCardComponent {
  @Input() product!: Product;
  @Output() quickView = new EventEmitter<Product>();
  
  loading = false;

  constructor(
    private cartService: CartService,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  onAddToCart(event: Event): void {
    event.preventDefault();
    event.stopPropagation();

    if (!this.authService.isAuthenticated()) {
      this.snackBar.open('Please login to add items to cart', 'Login', { 
        duration: 5000 
      }).onAction().subscribe(() => {
        this.router.navigate(['/auth/login']);
      });
      return;
    }

    if (!this.product.in_stock) {
      this.snackBar.open('Product is out of stock', 'Close', { duration: 3000 });
      return;
    }

    this.loading = true;

    const cartData = {
      product_id: this.product.id,
      quantity: 1
    };

    this.cartService.addToCart(cartData).subscribe({
      next: () => {
        this.loading = false;
        this.snackBar.open('Product added to cart!', 'View Cart', { 
          duration: 3000 
        }).onAction().subscribe(() => {
          this.router.navigate(['/cart']);
        });
      },
      error: (error) => {
        this.loading = false;
        const message = error.error?.message || 'Failed to add product to cart';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }

  // Returns the best image url for the product: first backend image, then category fallback
  getProductImage(): string {
    const first = this.product.images?.[0];
    if (isValidImagePath(first)) {
      return first!;
    }
    return getCategoryFallbackImage(this.product.category?.slug);
  }

  onQuickView(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    // Emit for parent handlers (e.g., modal) and also navigate to detail as fallback
    this.quickView.emit(this.product);
    // Navigate to the product detail page so user ends up on the product even
    // if a parent does not handle quickView.
    const routeKey = this.product.slug || String(this.product.id);
    this.router.navigate(['/products', routeKey]);
  }

  onCardClick(): void {
    const routeKey = this.product.slug || String(this.product.id);
    this.router.navigate(['/products', routeKey]);
  }

  getCurrentPrice(): number {
    return this.product.sale_price || this.product.price;
  }

  isOnSale(): boolean {
    return !!(this.product.sale_price && this.product.sale_price < this.product.price);
  }

  getDiscountPercentage(): number {
    if (!this.isOnSale()) return 0;
    return Math.round(((this.product.price - this.getCurrentPrice()) / this.product.price) * 100);
  }

}

