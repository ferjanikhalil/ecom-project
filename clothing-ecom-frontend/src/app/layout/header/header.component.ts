import { Component, OnInit, OnDestroy, AfterViewInit, ElementRef, ViewChild, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { ProductService } from '../../core/services/product.service';
import { User } from '../../core/models/user.model';
import { CartResponse } from '../../core/models/cart.model';
import { Category } from '../../core/models/product.model';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit, OnDestroy {
  @ViewChild('siteHeader', { static: true }) siteHeader!: ElementRef<HTMLElement>;
  currentUser: User | null = null;
  cart: CartResponse = { items: [], total: 0, count: 0 };
  categories: Category[] = [];
  // search removed
  private destroy$ = new Subject<void>();
  isTransparentHeader = false;
  private scrollThreshold = 40; // px before header becomes solid
  toggleUserMenu = false;
  toggleGuestMenu = false;

  constructor(
    private authService: AuthService,
    private cartService: CartService,
    private productService: ProductService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  // Helper to detect if current route is home
  get isHome(): boolean {
    const url = this.router.url.split('?')[0];
    return url === '/' || url === '';
  }

  // Helper to detect if current route is auth pages (login/register)
  get isAuthPage(): boolean {
    const url = this.router.url.split('?')[0];
    return url === '/auth/login' || url === '/auth/register';
  }

  ngOnInit(): void {
    // set initial transparent state based on route
    this.updateHeaderTransparency();

    // listen for route changes to update header transparency
    this.router.events.pipe(takeUntil(this.destroy$)).subscribe(() => this.updateHeaderTransparency());
    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => {
        this.currentUser = user;
        if (user) {
          this.loadCart();
        } else {
          this.cart = { items: [], total: 0, count: 0 };
        }
      });

    this.cartService.cart$
      .pipe(takeUntil(this.destroy$))
      .subscribe(cart => this.cart = cart);

    // close user menu on route change
  this.router.events.pipe(takeUntil(this.destroy$)).subscribe(() => { this.toggleUserMenu = false; this.toggleGuestMenu = false; });

    // Only load public categories when not in admin area (avoids 401 redirects during admin login)
    const url = this.router.url || '';
    if (!url.startsWith('/admin')) {
      this.loadCategories();
    }
  }

  @HostListener('window:scroll', [])
  onWindowScroll(): void {
    const y = window.scrollY || window.pageYOffset || 0;
    // Apply the same transparent-at-top behavior used on the home page to all non-admin user pages.
    // Admin pages keep the default solid header.
    const url = this.router.url.split('?')[0] || '';
    const isAdmin = url.startsWith('/admin');
    const shouldBeTransparent = !isAdmin && y < this.scrollThreshold;
    if (shouldBeTransparent !== this.isTransparentHeader) {
      this.isTransparentHeader = shouldBeTransparent;
    }
  }

  private updateHeaderTransparency(): void {
    // Apply transparent header at top across all non-admin user pages
    const y = window.scrollY || window.pageYOffset || 0;
    const url = this.router.url.split('?')[0] || '';
    const isAdmin = url.startsWith('/admin');
    this.isTransparentHeader = !isAdmin && y < this.scrollThreshold;
  }

  ngAfterViewInit(): void {
    try {
      const el = this.siteHeader?.nativeElement as HTMLElement | undefined;
      if (el) {
        const height = Math.round(el.getBoundingClientRect().height);
        document.documentElement.style.setProperty('--site-header-height', `${height}px`);
      }
    } catch (err) {
      // ignore silently; fallback CSS var will be used
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    // remove runtime CSS var
    try { document.documentElement.style.removeProperty('--site-header-height'); } catch {}
  }

  private loadCart(): void {
    this.cartService.getCart().subscribe({
      error: (error) => {
        console.error('Failed to load cart:', error);
      }
    });
  }

  private loadCategories(): void {
    this.productService.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
      },
      error: (error) => {
        console.error('Failed to load categories:', error);
      }
    });
  }

  // search removed

  logout(): void {
    this.authService.logout().subscribe({
      next: () => {
        this.snackBar.open('Logged out successfully', 'Close', { duration: 3000 });
        this.toggleUserMenu = false;
        this.router.navigate(['/auth/login']);
      },
      error: () => {
        this.snackBar.open('Logout failed', 'Close', { duration: 3000 });
      }
    });
  }

  navigateToProfile(): void {
    this.toggleUserMenu = false;
    this.router.navigate(['/profile']);
  }

  navigateToOrders(): void {
    this.toggleUserMenu = false;
    this.router.navigate(['/orders']);
  }

  navigateToCategory(categorySlug: string): void {
    this.router.navigate(['/products'], { queryParams: { category: categorySlug } });
  }

  onProductsClick(): void {
    // If user is on home and not authenticated, redirect to login
    if (this.isHome && !this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }

    // Otherwise navigate to products
    this.router.navigate(['/products']);
  }
}