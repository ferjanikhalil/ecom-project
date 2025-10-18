import { Component, OnInit } from '@angular/core';
import { AdminProductService } from '../../../core/services/admin-product.service';
import { OrderService } from '../../../core/services/order.service';
import { AdminUserService } from '../../../core/services/admin-user.service';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss']
})
export class AdminDashboardComponent implements OnInit {
  stats = {
    products: 0,
    orders: 0,
    customers: 0,
    revenue: 0
  };

  loading = false;

  constructor(
    private products: AdminProductService,
    private orders: OrderService,
    private users: AdminUserService,
    private auth: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    forkJoin({
      products: this.products.list().pipe(catchError(() => of({ data: [] }))),
      orders: this.orders.getOrders().pipe(catchError(() => of({ data: [] }))),
      users: this.users.list().pipe(catchError(() => of({ data: [] })))
    }).subscribe({
      next: res => {
        this.stats.products = (res.products.data || []).length;
        this.stats.orders = (res.orders.data || []).length;
        this.stats.customers = (res.users.data || []).length;
  const ordersArr: any[] = (res.orders && (res.orders as any).data) || [];
  this.stats.revenue = ordersArr.reduce((s: number, x: any) => s + (x.total_amount || 0), 0);
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  logout() {
    this.auth.logout().subscribe(() => this.router.navigate(['/']));
  }
}
