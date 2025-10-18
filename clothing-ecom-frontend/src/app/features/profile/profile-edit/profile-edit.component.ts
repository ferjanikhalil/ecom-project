import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../../core/services/auth.service';
import { User } from '../../../core/models/user.model';

@Component({
  selector: 'app-profile-edit',
  templateUrl: './profile-edit.component.html',
  styleUrls: ['./profile-edit.component.scss']
})
export class ProfileEditComponent implements OnInit {
  form: FormGroup;
  loading = false;
  user: User | null = null;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
  password: [''],
  phone: [''],
  date_of_birth: ['']
    });
  }

  ngOnInit(): void {
    this.user = this.authService.getCurrentUser();
    if (this.user) {
      this.form.patchValue({ 
        name: this.user.name, 
        email: this.user.email,
        phone: (this.user as any).phone || '',
        date_of_birth: (this.user as any).date_of_birth ? (this.user as any).date_of_birth.split(' ')[0] : ''
      });
    }
  }

  save(): void {
    if (this.form.invalid) return;
    const payload: any = {
      name: this.form.value.name,
      email: this.form.value.email
    };
    if (this.form.value.password) payload.password = this.form.value.password;
    if (this.form.value.phone) payload.phone = this.form.value.phone;
    if (this.form.value.date_of_birth) payload.date_of_birth = this.form.value.date_of_birth;

    this.loading = true;
    this.authService.updateProfile(payload).subscribe({
      next: (user) => {
        this.loading = false;
        this.snackBar.open('Profile updated', 'OK', { duration: 3000 });
        this.router.navigate(['/profile']);
      },
      error: (err) => {
        this.loading = false;
        const msg = err?.error?.message || 'Failed to update profile';
        this.snackBar.open(msg, 'Close', { duration: 4000 });
      }
    });
  }

  cancel(): void {
    this.router.navigate(['/profile']);
  }
}
