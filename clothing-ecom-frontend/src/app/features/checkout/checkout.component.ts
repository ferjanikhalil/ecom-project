import { Component, OnInit } from '@angular/core';
import { CartService } from '../../core/services/cart.service';
import { CartResponse } from '../../core/models/cart.model';
import { ActivatedRoute } from '@angular/router';
import { OrderService } from '../../core/services/order.service';
import { Order } from '../../core/models/order.model';
import { getCategoryFallbackImage, isValidImagePath, normalizeImageUrl } from '../../core/utils/image-utils';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-checkout',
  templateUrl: './checkout.component.html',
  styleUrls: ['./checkout.component.scss']
})
export class CheckoutComponent implements OnInit {
  cart: CartResponse = { items: [], total: 0, count: 0 };
  orderNumber: string | null = null;
  submitted = true; // show 'Order submitted' state by default for this view
  order: Order | null = null;
  displayedItems: any[] = [];

  ngOnInit(): void {
    // prefer to show a created order if the route contains an orderId
    const orderId = Number(this.route.snapshot.queryParamMap.get('orderId')) || null;
    if (orderId) {
      this.orderService.getOrder(orderId).subscribe({
        next: o => {
          this.order = o;
          this.displayedItems = o.items || [];
          this.submitted = true;
          this.orderNumber = o.order_number;
        },
        error: () => {
          // fallback to cart snapshot
          this.loadCartSnapshot();
        }
      });
      return;
    }

    this.loadCartSnapshot();
    // generate a friendly order number for display when no order exists
    this.orderNumber = `ORD-${Date.now().toString().slice(-6)}`;
  }

  private loadCartSnapshot(): void {
    this.cart = this.cartService.getCurrentCart();
  this.displayedItems = this.cart.items || [];
    // try to refresh from server if available
    this.cartService.getCart().subscribe({ next: c => (this.cart = c) });
  }

  printInvoice(): void {
    // wrapper so template doesn't reference global 'window' directly
    window.print();
  }

  constructor(
    private cartService: CartService,
    private route: ActivatedRoute,
    private orderService: OrderService
  ) {}

  getItemImage(item: any): string {
  // check product.images first, then product_snapshot images (orders)
  let img: string | undefined = item.product?.images?.[0] || item.product_snapshot?.images?.[0];
  if (!img) return getCategoryFallbackImage(item.product?.category?.slug);
  const normalized = normalizeImageUrl(img);
  if (normalized) return normalized;

  return getCategoryFallbackImage(item.product?.category?.slug);
  }
}
