import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { OrderService } from '../../core/services/order.service';
import { User } from '../../core/models/user.model';
import { Order } from '../../core/models/order.model';
import { Address } from '../../core/models/order.model';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit {
  user: User | null = null;
  orders: Order[] = [];
  addresses: Address[] = [];
  loadingOrders = false;

  constructor(
    private authService: AuthService,
    private orderService: OrderService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }

    this.user = this.authService.getCurrentUser();
    // Attempt to refresh user data from server as well
    this.authService.me().subscribe({ next: user => this.user = user, error: () => {} });

    this.loadOrders();
  }

  loadOrders(): void {
    this.loadingOrders = true;
    this.orderService.getOrders().subscribe({
      next: res => {
        this.orders = res.data || [];
        this.loadingOrders = false;
      },
      error: () => {
        this.loadingOrders = false;
        this.snackBar.open('Failed to load orders', 'Close', { duration: 3000 });
      }
    });
  }

  logout(): void {
    this.authService.logout().subscribe({
      next: () => this.router.navigate(['/auth/login']),
      error: () => {
        this.snackBar.open('Logout failed', 'Close', { duration: 3000 });
      }
    });
  }

  trackByOrderId(index: number, order: Order): number {
    return order.id;
  }

  viewOrder(order: Order): void {
    if (!order || !order.id) return;
    this.router.navigate(['/orders', order.id]);
  }
}
