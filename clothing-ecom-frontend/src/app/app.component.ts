import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './core/services/auth.service';
import { CartService } from './core/services/cart.service';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements OnInit {
  title = 'ecom-frontend';

  constructor(
  private authService: AuthService,
  private cartService: CartService,
  private router: Router
  ) {}

  ngOnInit() {
    // Check if user is authenticated and load user data
    if (this.authService.isAuthenticated()) {
      this.authService.me().subscribe({
        next: () => {
          // Load cart if user is authenticated
          this.cartService.getCart().subscribe();
        },
        error: () => {
          // Token might be expired, logout user
          this.authService.logout().subscribe();
        }
      });
    }
  }

  get showFooter(): boolean {
  const url = this.router.url.split('?')[0];
  // Hide footer on orders pages
  if (url === '/orders' || url.startsWith('/orders')) return false;
  // Hide footer on auth pages, products pages and cart pages
  if (url === '/auth/login' || url === '/auth/register') return false;
  if (url === '/products' || url.startsWith('/products')) return false;
  if (url === '/cart' || url.startsWith('/cart')) return false;
  // Hide footer on checkout page
  if (url === '/checkout' || url.startsWith('/checkout')) return false;
  // Hide footer on profile page
  if (url === '/profile' || url.startsWith('/profile')) return false;
  return true;
  }
  get showHeader(): boolean {
    const url = this.router.url.split('?')[0];
    // Hide global header on admin pages so admin layout provides its own header
    if (url === '/admin' || url.startsWith('/admin')) return false;
    return true;
  }
}