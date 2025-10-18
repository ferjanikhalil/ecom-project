// src/app/layout/footer/footer.component.ts
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';

@Component({
  selector: 'app-footer',
  templateUrl: './footer.component.html',
  styleUrls: ['./footer.component.scss']
})
export class FooterComponent implements OnInit {
  currentYear = new Date().getFullYear();

  quickLinks = [
    { label: 'Home', route: '/' },
    { label: 'Products', route: '/products' },
    { label: 'About Us', route: '/about' },
    { label: 'Contact', route: '/contact' }
  ];

  categories = [
    { label: "Men's Clothing", route: '/products', queryParams: { category: 'mens-clothing' } },
    { label: "Women's Clothing", route: '/products', queryParams: { category: 'womens-clothing' } },
    { label: 'Accessories', route: '/products', queryParams: { category: 'accessories' } },
    { label: 'Shoes', route: '/products', queryParams: { category: 'shoes' } }
  ];

  customerService = [
    { label: 'Help Center', route: '/help' },
    { label: 'Shipping Info', route: '/shipping' },
    { label: 'Returns', route: '/returns' },
    { label: 'Size Guide', route: '/size-guide' }
  ];

  constructor(private router: Router, private snackBar: MatSnackBar) {}

  ngOnInit(): void {}

  navigateTo(route: string, queryParams?: any): void {
    if (queryParams) {
      this.router.navigate([route], { queryParams });
    } else {
      this.router.navigate([route]);
    }
  }

  openExternalLink(url: string): void {
    window.open(url, '_blank');
  }

  subscribe(email: string | null | undefined): void {
    const e = (email || '').trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!e) {
      this.snackBar.open('Please enter your email address', 'Close', { duration: 3000 });
      return;
    }

    if (!emailRegex.test(e)) {
      this.snackBar.open('Please enter a valid email address', 'Close', { duration: 3000 });
      return;
    }

    // Here you would call the backend to subscribe the email.
    // For now show a friendly confirmation.
    this.snackBar.open('Thanks — check your inbox for a welcome email!', 'Close', { duration: 4000 });
  }
}