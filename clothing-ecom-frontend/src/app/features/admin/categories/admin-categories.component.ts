import { Component, OnInit } from '@angular/core';
import { AdminCategoryService } from '../../../core/services/admin-category.service';

@Component({
  selector: 'app-admin-categories',
  templateUrl: './admin-categories.component.html',
  styleUrls: ['./admin-categories.component.scss']
})
export class AdminCategoriesComponent implements OnInit {
  categories: any[] = [];
  loading = false;
  constructor(private svc: AdminCategoryService) {}
  ngOnInit(): void { this.load(); }
  load() { this.loading = true; this.svc.list().subscribe({ next: r => { this.categories = r.data; this.loading = false; } }); }
  delete(c: any) {
    if (!confirm(`Delete category "${c.name}"?`)) return;
    const attemptDelete = (identifier: any) => this.svc.delete(identifier).subscribe({
      next: () => {
        console.log(`Category deleted (${identifier})`);
        this.load();
      },
      error: err => {
        console.error(`Delete by identifier=${identifier} failed`, err);
        // If first attempt by id failed with 404 (not found), try slug if available
        if (identifier === c.id && err?.status === 404 && c?.slug) {
          console.warn(`Retrying delete by slug: ${c.slug}`);
          attemptDelete(c.slug);
          return;
        }
        alert(err?.error?.message || 'Failed to delete category. See console for details.');
      }
    });

    attemptDelete(c.id ?? c.slug ?? c);
  }

  // Minimal create flow: prompt for a category name and call API.
  // Keeps the UI small; extend into a proper form if needed.
  onAdd() {
    const name = prompt('Category name:');
    if (!name) return; // cancelled or empty
    const payload = { name: name.trim(), slug: name.trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-') };
    this.svc.create(payload).subscribe({
      next: () => this.load(),
      error: err => { console.error('Create category failed', err); alert(err?.error?.message || 'Create failed'); }
    });
  }
}
