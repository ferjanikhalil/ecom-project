import { Component, OnInit, AfterViewInit, ElementRef, ViewChild, Renderer2 } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { forkJoin, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { getCategoryFallbackImage, isValidImagePath, normalizeImageUrl } from '../../core/utils/image-utils';
import { Product, Category } from '../../core/models/product.model';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  @ViewChild('heroCopy', { static: true }) heroCopy!: ElementRef<HTMLElement>;
  featuredProducts: Product[] = [];
  picksLoading = false;
  categories: Category[] = [];
  loading = false;
  categoriesLoading = false;

  // Picks for the homepage — load from API (featured products)
  picksForYou: Product[] = [];

  heroSlides = [
    {
      image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?ixlib=rb-4.0.3',
      title: 'Summer Collection 2024',
      subtitle: 'Discover the latest trends in fashion',
      buttonText: 'Shop Now',
      link: '/products'
    },
    {
      image: 'https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3',
      title: 'New Arrivals',
      subtitle: 'Fresh styles just landed',
      buttonText: 'Explore',
      link: '/products?sort_by=created_at&sort_order=desc'
    },
    {
      image: 'https://images.unsplash.com/photo-1472851294608-062f824d29cc?ixlib=rb-4.0.3',
      title: 'Sale Up to 50% Off',
      subtitle: 'Limited time offer on selected items',
      buttonText: 'Shop Sale',
      link: '/products?featured=true'
    }
  ];

  currentSlide = 0;

  constructor(
    private productService: ProductService,
    private router: Router,
    private authService: AuthService
    , private renderer: Renderer2
  ) {}

  ngOnInit(): void {
    this.loadFeaturedProducts();
    this.loadCategories();
    this.startSlideShow();
  }

  ngAfterViewInit(): void {
    // Add small delay to allow paint then reveal copy
    setTimeout(() => {
      try { this.renderer.addClass(this.heroCopy.nativeElement, 'is-visible'); } catch {}
    }, 120);
  }

  private loadFeaturedProducts(): void {
    this.picksLoading = true;
    this.productService.getFeaturedProducts().subscribe({
      next: (products) => {
        this.featuredProducts = products || [];
        if (!this.featuredProducts.length) {
          // fallback: load recent products
          this.productService.getProducts({ per_page: 8, page: 1 }).subscribe({ next: resp => { this.featuredProducts = resp.data || []; this.picksLoading = false; }, error: () => { this.picksLoading = false; } });
        } else {
          this.picksLoading = false;
        }
      },
      error: (error) => {
        console.error('Failed to load featured products:', error);
        // fallback to recent
        this.productService.getProducts({ per_page: 8, page: 1 }).subscribe({ next: resp => { this.featuredProducts = resp.data || []; this.picksLoading = false; }, error: () => { this.picksLoading = false; } });
      }
    });
  }

  private loadCategories(): void {
    this.categoriesLoading = true;
    this.productService.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories || [];
        // For each category fetch a single product to use its image as thumbnail
        const calls = this.categories.map(cat => this.productService.getProducts({ category: cat.slug, per_page: 1, page: 1 }).pipe(
          map(resp => ({ cat, product: (resp && resp.data && resp.data[0]) || null })),
          catchError(err => { console.warn('Failed to fetch product thumbnail for', cat.slug, err); return of({ cat, product: null }); })
        ));
        forkJoin(calls).subscribe(results => {
          results.forEach(r => {
            if (r.product && r.product.images && r.product.images.length) {
              r.cat.image = r.product.images[0];
            }
          });
          this.categoriesLoading = false;
        }, err => { console.error('Failed to fetch category thumbnails', err); this.categoriesLoading = false; });
      },
      error: (error) => {
        console.error('Failed to load categories:', error);
        this.categoriesLoading = false;
      }
    });
  }

  private startSlideShow(): void {
    setInterval(() => {
      this.nextSlide();
    }, 5000);
  }

  nextSlide(): void {
    this.currentSlide = (this.currentSlide + 1) % this.heroSlides.length;
  }

  prevSlide(): void {
    this.currentSlide = this.currentSlide === 0 ? this.heroSlides.length - 1 : this.currentSlide - 1;
  }

  goToSlide(index: number): void {
    this.currentSlide = index;
  }

  navigateToProducts(queryParams?: any): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }

    this.router.navigate(['/products'], { queryParams });
  }

  navigateToCategory(categorySlug: string): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }

    this.router.navigate(['/products'], { queryParams: { category: categorySlug } });
  }

  navigateToSlideLink(link: string): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/auth/login']);
      return;
    }

    if (link.includes('?')) {
      const [path, query] = link.split('?');
      const queryParams: any = {};
      query.split('&').forEach(param => {
        const [key, value] = param.split('=');
        queryParams[key] = value;
      });
      this.router.navigate([path], { queryParams });
    } else {
      this.router.navigate([link]);
    }
  }

  // trackBy functions used in template for performance
  trackByCategory(index: number, category: Category): number {
    return category.id;
  }

  trackByProduct(index: number, product: Product): number {
    return product.id;
  }

  // Build absolute image URL for category images. If backend returns a full URL, use it as-is.
  getImageUrl(path?: string, categorySlug?: string): string {
    const normalized = normalizeImageUrl(path || undefined);
    if (normalized) return normalized;
    return getCategoryFallbackImage(categorySlug);
  }

  onImgError(ev: Event, cat?: Category) {
    const img = ev.target as HTMLImageElement;
    const fallback = getCategoryFallbackImage(cat?.slug || undefined);
    if (img && fallback) {
      img.src = fallback;
    }
  }
}
