
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Order, CreateOrderRequest, Address } from '../models/order.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class OrderService {
  private apiUrl = `${environment.apiUrl}/api`;

  constructor(private http: HttpClient) {}

  getOrders(): Observable<{ data: Order[] }> {
    return this.http.get<{ data: Order[] }>(`${this.apiUrl}/orders`);
  }

  // Admin: list all orders with admin-level data
  getAdminOrders(): Observable<{ data: Order[] }> {
    return this.http.get<{ data: Order[] }>(`${this.apiUrl}/admin/orders`);
  }

  getOrder(id: number): Observable<Order> {
    return this.http.get<Order>(`${this.apiUrl}/orders/${id}`);
  }

  // Admin: get single order (admin view)
  getAdminOrder(id: number): Observable<Order> {
    return this.http.get<Order>(`${this.apiUrl}/admin/orders/${id}`);
  }

  createOrder(data: CreateOrderRequest): Observable<{ order: Order; message: string }> {
    return this.http.post<{ order: Order; message: string }>(`${this.apiUrl}/orders`, data);
  }

  // Admin: update order status
  updateStatus(id: number, status: Order['status']) {
    return this.http.put(`${this.apiUrl}/admin/orders/${id}/status`, { status });
  }

  // Admin: delete an order
  deleteAdminOrder(id: number) {
    return this.http.delete(`${this.apiUrl}/admin/orders/${id}`);
  }

  getAddresses(): Observable<Address[]> {
    return this.http.get<Address[]>(`${this.apiUrl}/addresses`);
  }

  createAddress(data: Address): Observable<{ address: Address; message: string }> {
    return this.http.post<{ address: Address; message: string }>(`${this.apiUrl}/addresses`, data);
  }

  updateAddress(id: number, data: Address): Observable<{ address: Address; message: string }> {
    return this.http.put<{ address: Address; message: string }>(`${this.apiUrl}/addresses/${id}`, data);
  }

  deleteAddress(id: number): Observable<{ message: string }> {
    return this.http.delete<{ message: string }>(`${this.apiUrl}/addresses/${id}`);
  }
}