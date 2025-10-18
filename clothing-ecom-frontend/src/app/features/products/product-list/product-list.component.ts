// src/app/features/products/product-list/product-list.component.ts
import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subject, takeUntil, debounceTime, distinctUntilChanged } from 'rxjs';
import { FormControl } from '@angular/forms';
import { PageEvent } from '@angular/material/paginator';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ProductService } from '../../../core/services/product.service';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { Product, ProductsResponse, ProductFilters, Category } from '../../../core/models/product.model';
import { getCategoryFallbackImage, isValidImagePath } from '../../../core/utils/image-utils';

@Component({
  selector: 'app-product-list',
  templateUrl: './product-list.component.html',
  styleUrls: ['./product-list.component.scss']
})
export class ProductListComponent implements OnInit, OnDestroy {
  products: Product[] = [];
  categories: Category[] = [];
  selectedCategory: Category | null = null;
  loading = false;
  totalItems = 0;
  currentPage = 1;
  pageSize = 12;
  filters: ProductFilters = {};
  viewMode: 'grid' | 'list' = 'grid';
  Math = Math;
  
  // Form Controls
  searchControl = new FormControl('');
  sortControl = new FormControl('created_at-desc');
  categoryControl = new FormControl('');
  minPriceControl = new FormControl('');
  maxPriceControl = new FormControl('');
  featuredControl = new FormControl(false);
  inStockControl = new FormControl(false);
  
  private destroy$ = new Subject<void>();

  constructor(
    private productService: ProductService,
    private cartService: CartService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadCategories();
    this.setupControls();
    this.loadFiltersFromRoute();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupControls(): void {
    // Search with debounce
    this.searchControl.valueChanges
      .pipe(
        debounceTime(500),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(value => {
        this.filters.search = value || undefined;
        this.resetPagination();
        this.updateRoute();
        this.loadProducts();
      });

    // Sort control
    this.sortControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(value => {
        if (value) {
          const [sortBy, sortOrder] = value.split('-');
          this.filters.sort_by = sortBy;
          this.filters.sort_order = sortOrder as 'asc' | 'desc';
          this.resetPagination();
          this.updateRoute();
          this.loadProducts();
        }
      });

    // Category control
    this.categoryControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(value => {
        this.filters.category = value || undefined;
        this.selectedCategory = this.categories.find(cat => cat.slug === value) || null;
        this.resetPagination();
        this.updateRoute();
        this.loadProducts();
      });

    // Price controls with debounce
    this.minPriceControl.valueChanges
      .pipe(
        debounceTime(1000),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(value => {
        this.filters.min_price = value ? parseFloat(value) : undefined;
        this.resetPagination();
        this.updateRoute();
        this.loadProducts();
      });

    this.maxPriceControl.valueChanges
      .pipe(
        debounceTime(1000),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(value => {
        this.filters.max_price = value ? parseFloat(value) : undefined;
        this.resetPagination();
        this.updateRoute();
        this.loadProducts();
      });

    // Featured control
    this.featuredControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(value => {
        this.filters.featured = value || undefined;
        this.resetPagination();
        this.updateRoute();
        this.loadProducts();
      });

    // In stock control
    this.inStockControl.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(value => {
        this.filters.in_stock = value || undefined;
        this.resetPagination();
        this.updateRoute();
        this.loadProducts();
      });
  }

  private loadFiltersFromRoute(): void {
    this.route.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.filters = {
          search: params['search'] || undefined,
          category: params['category'] || undefined,
          min_price: params['min_price'] ? parseFloat(params['min_price']) : undefined,
          max_price: params['max_price'] ? parseFloat(params['max_price']) : undefined,
          featured: params['featured'] === 'true' || undefined,
          in_stock: params['in_stock'] === 'true' || undefined,
          sort_by: params['sort_by'] || 'created_at',
          sort_order: params['sort_order'] || 'desc',
          page: parseInt(params['page']) || 1,
          per_page: parseInt(params['per_page']) || 12
        };
        
        this.currentPage = this.filters.page || 1;
        this.pageSize = this.filters.per_page || 12;
        
        // Update form controls without triggering events
        this.searchControl.setValue(this.filters.search || '', { emitEvent: false });
        this.categoryControl.setValue(this.filters.category || '', { emitEvent: false });
        this.minPriceControl.setValue(this.filters.min_price?.toString() || '', { emitEvent: false });
        this.maxPriceControl.setValue(this.filters.max_price?.toString() || '', { emitEvent: false });
        this.featuredControl.setValue(!!this.filters.featured, { emitEvent: false });
        this.inStockControl.setValue(!!this.filters.in_stock, { emitEvent: false });
        this.sortControl.setValue(`${this.filters.sort_by}-${this.filters.sort_order}`, { emitEvent: false });
        
        this.loadProducts();
      });
  }

  private updateRoute(): void {
    const queryParams: any = {};
    
    Object.keys(this.filters).forEach(key => {
      const value = (this.filters as any)[key];
      if (value !== undefined && value !== null && value !== '') {
        queryParams[key] = value.toString();
      }
    });
    
    queryParams.page = this.currentPage;
    queryParams.per_page = this.pageSize;
    
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge'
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

  loadProducts(): void {
    this.loading = true;
    const filters = { 
      ...this.filters, 
      page: this.currentPage, 
      per_page: this.pageSize 
    };
    
    this.productService.getProducts(filters).subscribe({
      next: (response: ProductsResponse) => {
        this.products = response.data;
        this.totalItems = response.total;
        this.loading = false;
        window.scrollTo(0, 0);
      },
      error: (error) => {
        this.loading = false;
        this.snackBar.open('Failed to load products', 'Close', { duration: 3000 });
        console.error('Failed to load products:', error);
      }
    });
  }

  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex + 1;
    this.pageSize = event.pageSize;
    this.updateRoute();
    this.loadProducts();
  }

  resetPagination(): void {
    this.currentPage = 1;
  }

  clearFilters(): void {
    this.filters = {};
    this.currentPage = 1;
    
    // Reset form controls
    this.searchControl.setValue('', { emitEvent: false });
    this.categoryControl.setValue('', { emitEvent: false });
    this.minPriceControl.setValue('', { emitEvent: false });
    this.maxPriceControl.setValue('', { emitEvent: false });
    this.featuredControl.setValue(false, { emitEvent: false });
    this.inStockControl.setValue(false, { emitEvent: false });
    this.sortControl.setValue('created_at-desc', { emitEvent: false });
    
    this.selectedCategory = null;
    this.updateRoute();
    this.loadProducts();
  }

  setViewMode(mode: 'grid' | 'list'): void {
    this.viewMode = mode;
    localStorage.setItem('product-view-mode', mode);
  }

  trackByProduct(index: number, product: Product): number {
    return product.id;
  }

  navigateToProduct(slug: string): void {
    this.router.navigate(['/products', slug]);
  }

  getListProductImage(product: Product): string {
    const img = product.images?.[0];
    if (isValidImagePath(img)) return img as string;
    return getCategoryFallbackImage(product.category?.slug);
  }

  onQuickView(product: Product): void {
    // Implement quick view modal or navigate to product detail
    this.navigateToProduct(product.slug);
  }

  addToCart(product: Product): void {
    if (!this.authService.isAuthenticated()) {
      this.snackBar.open('Please login to add items to cart', 'Login', { 
        duration: 5000 
      }).onAction().subscribe(() => {
        this.router.navigate(['/auth/login']);
      });
      return;
    }

    if (!product.in_stock) {
      this.snackBar.open('Product is out of stock', 'Close', { duration: 3000 });
      return;
    }

    const cartData = {
      product_id: product.id,
      quantity: 1
    };

    this.cartService.addToCart(cartData).subscribe({
      next: () => {
        this.snackBar.open('Product added to cart!', 'View Cart', { 
          duration: 3000 
        }).onAction().subscribe(() => {
          this.router.navigate(['/cart']);
        });
      },
      error: (error) => {
        const message = error.error?.message || 'Failed to add product to cart';
        this.snackBar.open(message, 'Close', { duration: 5000 });
      }
    });
  }
}