import { Component } from '@angular/core';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  templateUrl: './admin-layout.component.html',
  styleUrls: ['./admin-layout.component.scss']
})
export class AdminLayoutComponent {
  constructor(public auth: AuthService, private router: Router) {}

  logout() {
    // call backend logout then navigate to admin login
    this.auth.logout().subscribe({ next: () => this.router.navigate(['/admin/login']), error: () => this.router.navigate(['/admin/login']) });
  }
}
