import { Component, OnInit } from '@angular/core';
import { AdminProductService } from '../../../core/services/admin-product.service';
import { Product } from '../../../core/models/product.model';
import { environment } from '../../../../environments/environment';
import { normalizeImageUrl } from '../../../core/utils/image-utils';
import { Router } from '@angular/router';

interface TableRow extends Product {}

@Component({
  selector: 'app-admin-products',
  templateUrl: './admin-products.component.html',
  styleUrls: ['./admin-products.component.scss']
})
export class AdminProductsComponent implements OnInit {
  products: TableRow[] = [];
  loading = false;
  errorMessage: string | null = null;
  // Cache resolved image URLs by product id -> url
  imageMap: Record<number, string | null> = {};

  constructor(private svc: AdminProductService, public router: Router) {}

  imageUrl(path?: any): string | null {
    if (!path) return null;

    // If an object is provided (e.g. { image_url: '...' } or {image: '...'}), extract the likely field
    if (typeof path === 'object') {
      const candidate = path.image_url || path.image || path.url || path.path;
      if (!candidate) return null;
      path = candidate;
    }

    // Use centralized normalization to handle various backend shapes and absolute URLs.
    const candidate = typeof path === 'string' ? path : (path && (path.image_url || path.image || path.url || path.path));
    return normalizeImageUrl(candidate) ;
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.errorMessage = null;
    this.svc.list().subscribe({
      next: res => {
        try {
          this.products = res && res.data ? res.data : [];
          // kick off resolving image URLs for visible products
          this.products.forEach(p => this.resolveImageForProduct(p));
        } catch (e) {
          console.error('Invalid list response', res, e);
          this.products = [];
          this.errorMessage = 'Invalid list response from server';
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Failed to load admin products', err);
        this.products = [];
        this.errorMessage = err && err.message ? err.message : 'Failed to load products';
        this.loading = false;
      }
    });
  }

  private async tryUrl(url: string): Promise<boolean> {
    try {
      const resp = await fetch(url, { method: 'HEAD' });
      return resp.ok;
    } catch {
      return false;
    }
  }

  private async resolveImageForProduct(p: TableRow) {
    if (!p || !p.id) return;
    if (this.imageMap[p.id] !== undefined) return; // already resolved or tried

    this.imageMap[p.id] = null; // mark as pending
    const candidates: string[] = [];

    if (p.images && p.images.length) {
      const raw = p.images[0];
      if (typeof raw === 'string') {
        candidates.push(normalizeImageUrl(raw) || raw);
      } else if (typeof raw === 'object') {
        const r: any = raw as any;
        const candidate = r.image_url || r.image || r.url || r.path;
        if (candidate) candidates.push(normalizeImageUrl(candidate) || candidate);
      }
    }

    // Try common filename extensions if file exists without extension
    for (const c of [...candidates]) {
      candidates.push(c.replace(/\.jpg$|\.webp$|\.png$/i, '') + '.webp');
      candidates.push(c.replace(/\.jpg$|\.webp$|\.png$/i, '') + '.jpg');
      candidates.push(c.replace(/\.jpg$|\.webp$|\.png$/i, '') + '.png');
    }

    for (const url of candidates) {
      // eslint-disable-next-line no-await-in-loop
      const ok = await this.tryUrl(url);
      if (ok) {
        this.imageMap[p.id] = url;
        return;
      }
    }

    // nothing worked; leave null
    this.imageMap[p.id] = null;
  }

  edit(p: Product) {
    // navigate to a simple edit page (not yet implemented)
    this.router.navigate([`/admin/products/edit`, p.id]);
  }

  delete(p: Product) {
    if (!confirm('Delete product "' + p.name + '"?')) return;
    const attemptDelete = (identifier: any) => this.svc.delete(identifier).subscribe({
      next: () => this.load(),
      error: err => {
        console.error(`Delete product identifier=${identifier} failed`, err);
        if (identifier === p.id && err?.status === 404 && (p as any)?.slug) {
          attemptDelete((p as any).slug);
          return;
        }
        alert(err?.error?.message || 'Failed to delete product. See console for details.');
      }
    });
    attemptDelete(p.id ?? (p as any).slug ?? p);
  }
}
