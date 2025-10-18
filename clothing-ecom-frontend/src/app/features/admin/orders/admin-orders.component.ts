import { Component, OnInit } from '@angular/core';
import { OrderService } from '../../../core/services/order.service';
import { Order } from '../../../core/models/order.model';

const STATUSES: Order['status'][] = ['pending','processing','shipped','delivered','cancelled'];

@Component({
  selector: 'app-admin-orders',
  templateUrl: './admin-orders.component.html',
  styleUrls: ['./admin-orders.component.scss']
})
export class AdminOrdersComponent implements OnInit {
  orders: Order[] = [];
  loading = false;
  statuses = STATUSES;
  error: string | null = null;
  constructor(private svc: OrderService) {}
  ngOnInit(): void { this.load(); }
  load() {
    this.error = null;
    this.loading = true;
    this.svc.getAdminOrders().subscribe({
      next: r => { this.orders = r.data; this.loading = false; },
      error: err => {
        console.warn('Admin orders failed, attempting public orders fallback', err);
        // Try public orders as a fallback so admin UI can show something while backend is adjusted
        this.svc.getOrders().subscribe({
          next: r => { this.orders = r.data; this.loading = false; this.error = 'Loaded public orders as a fallback'; },
          error: pubErr => { console.error('Public orders fallback failed', pubErr); this.error = err?.error?.message || err.message || pubErr?.error?.message || pubErr?.message || 'Failed to load orders'; this.loading = false; }
        });
      }
    });
  }

  changeStatus(o: Order, status: Order['status']){ this.svc.updateStatus(o.id, status).subscribe(()=> this.load(), err => { console.error(err); this.error = err?.error?.message || err.message || 'Failed to update status'; }); }

  view(o: Order) { // navigate to order detail page (admin/users can reuse public detail view)
    // if there's a separate admin detail route implement navigation; for now open public order detail route
  window.location.href = `/orders/${o.id}`;
  }

  delete(o: Order) {
    if (!confirm(`Delete order #${o.order_number || o.id}?`)) return;
    this.svc.deleteAdminOrder(o.id).subscribe(() => this.load(), err => console.error(err));
  }
}
