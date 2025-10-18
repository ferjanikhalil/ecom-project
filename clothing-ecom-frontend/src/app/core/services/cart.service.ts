import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap } from 'rxjs';
import { CartItem, CartResponse, AddToCartRequest } from '../models/cart.model';
import { isValidImagePath, normalizeImageUrl } from '../utils/image-utils';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private apiUrl = `${environment.apiUrl}/api`;
  private cartSubject = new BehaviorSubject<CartResponse>({ items: [], total: 0, count: 0 });
  public cart$ = this.cartSubject.asObservable();
  // Temporary map to remember the selected image URL we sent when calling addToCart.
  // Keyed by `${product_id}::${size || ''}::${color || ''}` -> selected_image
  private lastSelectedImageMap: Record<string, string> = {};

  constructor(private http: HttpClient) {}

  getCart(): Observable<CartResponse> {
    return this.http.get<CartResponse>(`${this.apiUrl}/cart`).pipe(
      tap(cart => {
        // Ensure items have selected_image when backend didn't provide it.
        try {
          if (cart && Array.isArray(cart.items)) {
            cart.items = cart.items.map(item => {
              // Attempt to rehydrate selected_image from lastSelectedImageMap first
              try {
                const key = `${item.product_id}::${item.size || ''}::${item.color || ''}`;
                if (!item.selected_image && this.lastSelectedImageMap[key]) {
                  // DEBUG: log rehydration attempt
                  // eslint-disable-next-line no-console
                  console.debug('[CartService] rehydrate key=', key, 'value=', this.lastSelectedImageMap[key]);
                  item.selected_image = this.lastSelectedImageMap[key];
                  // Optionally clear the map entry after using it once
                  delete this.lastSelectedImageMap[key];
                }
              } catch (e) {}
              if (!item.selected_image) {
                const imgs = Array.isArray(item.product?.images) ? (item.product.images as string[]).map(s => normalizeImageUrl(s)).filter(Boolean) as string[] : [];
                // try to find image by color mapping
                if (item.color && imgs.length) {
                  const colorStr = String(item.color).toLowerCase();
                  // if product.colors aligns
                  if (Array.isArray(item.product.colors)) {
                    for (let i = 0; i < (item.product.colors as any[]).length; i++) {
                      const raw = (item.product.colors as any[])[i];
                      let name = '';
                      if (raw && typeof raw === 'object') {
                        if (raw.image_url) { item.selected_image = normalizeImageUrl(raw.image_url) || raw.image_url; break; }
                        name = (raw.name || raw.label || '').toString().toLowerCase();
                      } else if (raw && typeof raw === 'string') {
                        name = raw.toString().toLowerCase();
                      }
                      if (name && name === colorStr && imgs[i]) { item.selected_image = imgs[i]; break; }
                    }
                  }
                  // fallback: filename contains color
                  if (!item.selected_image) {
                    for (const u of imgs) {
                      try {
                        const filename = new URL(u, window.location.origin).pathname.split('/').pop() || '';
                        if (filename.toLowerCase().includes(colorStr)) { item.selected_image = u; break; }
                      } catch (e) {
                        const filename = u.split('/').pop() || u;
                        if (filename.toLowerCase().includes(colorStr)) { item.selected_image = u; break; }
                      }
                    }
                  }
                }
                // last fallback: first image
                if (!item.selected_image && imgs.length) item.selected_image = imgs[0];
              }
              return item;
            });
            // DEBUG: show resulting selected_image values after normalize/rehydrate
            try {
              // eslint-disable-next-line no-console
              console.debug('[CartService] cart items after rehydrate:', cart.items.map(i => ({ id: i.id, selected_image: (i as any).selected_image, color: i.color, size: i.size }))); 
            } catch (e) {}
          }
        } catch (e) {
          // ignore normalization errors
        }

        this.cartSubject.next(cart);
      })
    );
  }

  addToCart(data: AddToCartRequest): Observable<any> {
    // Remember the selected_image locally so we can merge it into the cart item when the cart refreshes
    try {
      const key = `${data.product_id}::${(data as any).size || ''}::${(data as any).color || ''}`;
      if ((data as any).selected_image) {
        const normalized = normalizeImageUrl((data as any).selected_image as string) || (data as any).selected_image as string;
        // eslint-disable-next-line no-console
        console.debug('[CartService] storing selected_image key=', key, 'value=', normalized);
        this.lastSelectedImageMap[key] = normalized;
      }
    } catch (e) {}

    return this.http.post(`${this.apiUrl}/cart`, data).pipe(
      tap(() => this.getCart().subscribe())
    );
  }

  updateCartItem(itemId: number, quantity: number): Observable<any> {
    return this.http.put(`${this.apiUrl}/cart/${itemId}`, { quantity }).pipe(
      tap(() => this.getCart().subscribe())
    );
  }

  removeFromCart(itemId: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/cart/${itemId}`).pipe(
      tap(() => this.getCart().subscribe())
    );
  }

  clearCart(): Observable<any> {
    return this.http.delete(`${this.apiUrl}/cart`).pipe(
      tap(() => this.cartSubject.next({ items: [], total: 0, count: 0 }))
    );
  }

  getCurrentCart(): CartResponse {
    return this.cartSubject.value;
  }
}