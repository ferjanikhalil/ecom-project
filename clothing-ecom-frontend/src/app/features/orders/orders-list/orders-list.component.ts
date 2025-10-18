import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { OrderService } from '../../../core/services/order.service';
import { Order } from '../../../core/models/order.model';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-orders-list',
  templateUrl: './orders-list.component.html',
  styleUrls: ['./orders-list.component.scss']
})
export class OrdersListComponent implements OnInit {
  orders: Order[] = [];
  loading = false;

  constructor(private orderService: OrderService, private router: Router, private snackBar: MatSnackBar) { }

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading = true;
    this.orderService.getOrders().subscribe({
      next: res => { this.orders = res.data || []; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  view(order: Order): void {
    this.router.navigate(['/orders', order.id]);
  }
  // Cancel operation removed — backend doesn't expose cancel endpoint reliably.
  // If you later add a cancel API, re-enable by calling OrderService and refreshing the list.

  trackByOrder(index: number, order: Order) {
    return order.id;
  }

  thumb(order: Order): string {
  return order?.items?.[0]?.product?.images?.[0] || order?.items?.[0]?.product_snapshot?.image || 'assets/images/placeholder.png';
  }

  itemsSummary(order: Order): string {
    if (!order?.items || order.items.length === 0) return '';
    const names = order.items.slice(0,3).map(i => i.product?.name).filter(Boolean as any);
    const more = order.items.length > 3 ? ` +${order.items.length - 3} more` : '';
    return names.join(', ') + more;
  }
}
