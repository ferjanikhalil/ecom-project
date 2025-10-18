import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, tap, catchError, of, finalize } from 'rxjs';
import { map } from 'rxjs/operators';
import { User, AuthResponse, RegisterRequest, LoginRequest } from '../models/user.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private apiUrl = `${environment.apiUrl}/api`;
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();
  private tokenSubject = new BehaviorSubject<string | null>(this.getStoredToken());
  public token$ = this.tokenSubject.asObservable();

  constructor(private http: HttpClient) {
    this.loadStoredUser();
  }

  register(data: RegisterRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/register`, data).pipe(
      tap(response => this.handleAuthSuccess(response))
    );
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, data).pipe(
      tap(response => this.handleAuthSuccess(response))
    );
  }

  logout(): Observable<any> {
    // Call backend logout but always clear client state (resilient logout)
    return this.http.post(`${this.apiUrl}/logout`, {}).pipe(
      catchError(() => of(null)),
      finalize(() => this.handleLogout())
    );
  }

  me(): Observable<User> {
    return this.http.get<User>(`${this.apiUrl}/me`).pipe(
      tap(user => this.currentUserSubject.next(user))
    );
  }

  updateProfile(data: Partial<User>): Observable<User> {
    // backend exposes update at /user and returns { message, user }
    return this.http.put<{ message?: string; user: User }>(`${this.apiUrl}/user`, data).pipe(
      map(res => res.user),
      tap(user => {
        // update stored user and subject
        localStorage.setItem('user', JSON.stringify(user));
        this.currentUserSubject.next(user);
      })
    );
  }

  private handleAuthSuccess(response: any): void {
    // Support multiple common response shapes from different backends:
    // - { token, user }
    // - { access_token, token_type, user }
    // - { data: { token, user } }
    const token = response?.token ?? response?.access_token ?? response?.data?.token ?? null;
    const user = response?.user ?? response?.data?.user ?? response?.data ?? null;

    if (token) {
      localStorage.setItem('token', token);
      this.tokenSubject.next(token);
    }

    if (user) {
      localStorage.setItem('user', JSON.stringify(user));
      this.currentUserSubject.next(user);
    }
  }

  private handleLogout(): void {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    this.tokenSubject.next(null);
    this.currentUserSubject.next(null);
  }

  private getStoredToken(): string | null {
    return localStorage.getItem('token');
  }

  private loadStoredUser(): void {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      this.currentUserSubject.next(JSON.parse(storedUser));
    }
  }

  isAuthenticated(): boolean {
    return !!this.getStoredToken();
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  getToken(): string | null {
    return this.tokenSubject.value;
  }
}