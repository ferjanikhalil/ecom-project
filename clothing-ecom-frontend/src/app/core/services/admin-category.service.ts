import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AdminCategoryService {
  private apiUrl = `${environment.apiUrl}/api/admin`;
  constructor(private http: HttpClient) {}

  list(): Observable<{ data: any[] }> {
    return this.http.get<{ data: any[] }>(`${this.apiUrl}/categories`);
  }

  create(data: any) { return this.http.post(`${this.apiUrl}/categories`, data); }
  update(id: number, data: any) { return this.http.put(`${this.apiUrl}/categories/${id}`, data); }
  delete(id: number) { return this.http.delete(`${this.apiUrl}/categories/${id}`); }
}
