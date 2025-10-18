import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CartService } from '../../core/services/cart.service';
import { OrderService } from '../../core/services/order.service';
import { CreateOrderRequest, Address } from '../../core/models/order.model';
import { AuthService } from '../../core/services/auth.service';
import { CartItem, CartResponse } from '../../core/models/cart.model';
import { getCategoryFallbackImage, isValidImagePath, normalizeImageUrl } from '../../core/utils/image-utils';

@Component({
  selector: 'app-cart',
  templateUrl: './cart.component.html',
  styleUrls: ['./cart.component.scss']
})
export class CartComponent implements OnInit, OnDestroy {
  cart: CartResponse = { items: [], total: 0, count: 0 };
  loading = false;
  updatingItems: Set<number> = new Set();

  private destroy$ = new Subject<void>();

  constructor(
    private cartService: CartService,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar,
    private orderService: OrderService
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }

    this.cartService.cart$
      .pipe(takeUntil(this.destroy$))
      .subscribe(cart => {
        this.cart = cart;
      });

    this.loadCart();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadCart(): void {
    this.loading = true;
    this.cartService.getCart().subscribe({
      next: () => {
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.snackBar.open('Failed to load cart', 'Close', { duration: 3000 });
      }
    });
  }

  updateQuantity(item: CartItem, quantity: number): void {
    if (quantity < 1 || quantity > item.product.stock_quantity) {
      return;
    }

    this.updatingItems.add(item.id);

    this.cartService.updateCartItem(item.id, quantity).subscribe({
      next: () => {
        this.updatingItems.delete(item.id);
      },
      error: (error) => {
        this.updatingItems.delete(item.id);
        const message = error.error?.message || 'Failed to update quantity';
        this.snackBar.open(message, 'Close', { duration: 3000 });
      }
    });
  }

  removeItem(item: CartItem): void {
    this.cartService.removeFromCart(item.id).subscribe({
      next: () => {
        this.snackBar.open('Item removed from cart', 'Close', { duration: 2000 });
      },
      error: () => {
        this.snackBar.open('Failed to remove item', 'Close', { duration: 3000 });
      }
    });
  }

  clearCart(): void {
    this.cartService.clearCart().subscribe({
      next: () => {
        this.snackBar.open('Cart cleared', 'Close', { duration: 2000 });
      },
      error: () => {
        this.snackBar.open('Failed to clear cart', 'Close', { duration: 3000 });
      }
    });
  }

  proceedToCheckout(): void {
    if (this.cart.items.length === 0) {
      this.snackBar.open('Your cart is empty', 'Close', { duration: 3000 });
      return;
    }
    // Build a minimal order payload using current user info as fallback for addresses.
    const user = this.authService.getCurrentUser();
    const nameParts = (user?.name || 'Customer').split(' ');
    const firstName = nameParts.shift() || 'Customer';
    const lastName = nameParts.join(' ') || '';

    const address: Address = {
      type: 'shipping',
      first_name: firstName,
      last_name: lastName,
      company: '',
      address_line_1: 'Not provided',
      address_line_2: '',
      city: '',
      state: '',
      postal_code: '',
      country: '',
      is_default: true
    };

    const payload: CreateOrderRequest = {
      billing_address: address,
      shipping_address: address,
      payment_method: 'cod',
      notes: ''
    };

    this.snackBar.open('Placing order...', undefined, { duration: 1500 });
    this.orderService.createOrder(payload).subscribe({
      next: res => {
        const orderId = res?.order?.id;
        // Clear cart locally and navigate to checkout with orderId so the Checkout page shows the created order
        this.cartService.clearCart().subscribe({ next: () => {}, error: () => {} });
        if (orderId) this.router.navigate(['/checkout'], { queryParams: { orderId } });
      },
      error: err => {
        const msg = err?.error?.message || err?.message || 'Failed to create order';
        this.snackBar.open(msg, 'Close', { duration: 4000 });
      }
    });
  }

  continueShopping(): void {
    this.router.navigate(['/products']);
  }

  getItemTotal(item: CartItem): number {
    const price = item.product.sale_price || item.product.price;
    return price * item.quantity;
  }

  isUpdating(itemId: number): boolean {
    return this.updatingItems.has(itemId);
  }

  trackByItemId(index: number, item: CartItem): number {
    return item.id;
  }
  
  getCartItemImage(item: CartItem): string {
    // If the cart item already has an explicit selected image, prefer it
    if (item.selected_image) return normalizeImageUrl(item.selected_image) || item.selected_image;

    // Try to preferentially return the image that corresponds to the selected color
  const imgs = Array.isArray(item.product.images) ? (item.product.images as string[]).map(s => normalizeImageUrl(s)).filter(Boolean) as string[] : [];

    // If the cart item has a selected color, try to map it to a per-color image
    if (item.color) {
      const colorStr = String(item.color).toLowerCase().trim();

      // If product.colors is present and aligned with images by index, prefer that mapping
      if (item.product.colors && Array.isArray(item.product.colors)) {
        for (let i = 0; i < (item.product.colors as any[]).length; i++) {
          const raw = (item.product.colors as any[])[i];
          let name = '';

          if (raw && typeof raw === 'object') {
            name = (raw.name || raw.label || '').toString().toLowerCase();
            // If color object contains an explicit image_url, use it immediately
            if (raw.image_url) return normalizeImageUrl(raw.image_url) || raw.image_url;
            // Also check common aliases
            if (raw.hex && String(raw.hex).toLowerCase() === colorStr && imgs[i]) return imgs[i];
          } else if (raw && typeof raw === 'string') {
            name = raw.toString().toLowerCase();
          }

          if (name && name === colorStr && imgs[i]) return imgs[i];
        }
      }

      // Fallback: try to find an image whose filename or url contains the color string
      for (const u of imgs) {
        try {
          const urlObj = new URL(u, window.location.origin);
          const filename = (urlObj.pathname || '').split('/').pop() || '';
          if (filename.toLowerCase().includes(colorStr)) return normalizeImageUrl(u) || u;
          if (u.toLowerCase().includes(colorStr)) return normalizeImageUrl(u) || u;
        } catch (e) {
          const filename = u.split('/').pop() || u;
          if (filename.toLowerCase().includes(colorStr)) return normalizeImageUrl(u) || u;
          if (u.toLowerCase().includes(colorStr)) return normalizeImageUrl(u) || u;
        }
      }
    }

    // Default to first valid product image or category fallback
    if (imgs && imgs.length > 0) return imgs[0] as string;
    return getCategoryFallbackImage(item.product.category?.slug);
  }
  
}
