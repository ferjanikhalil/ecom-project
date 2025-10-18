import { Component, OnInit } from '@angular/core';
import { AdminUserService } from '../../../core/services/admin-user.service';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';


@Component({
  selector: 'app-admin-customers',
  templateUrl: './admin-customers.component.html',
  styleUrls: ['./admin-customers.component.scss']
})
export class AdminCustomersComponent implements OnInit {
  customers: any[] = [];
  loading = false;
  // UI state
  filtered: any[] = [];
  query = '';
  message: { type: 'info'|'success'|'error', text: string } | null = null;
  // diagnostics
  tokenPresent = false;
  tokenPreview: string | null = null;
  adminApiUrl = '';
  debugResponse: any = null;

  constructor(private svc: AdminUserService, private auth: AuthService, private router: Router) {}
  ngOnInit(): void { this.load(); }
  load(){
    try { const t = this.auth.getToken(); this.tokenPresent = !!t; this.tokenPreview = t ? `${t.substring(0,8)}...${t.substring(Math.max(0,t.length-8))}` : null; } catch(e) { this.tokenPresent = false; }
    this.adminApiUrl = `${environment.apiUrl}/api/admin/users`;
    this.loading = true;
    this.debugResponse = null;
    this.svc.list().subscribe({ next: (r: any) => {
      console.debug('AdminUserService.list() response:', r);
      this.debugResponse = r;
      if (Array.isArray(r)) {
        this.customers = r;
      } else if (r && Array.isArray(r.data)) {
        this.customers = r.data;
      } else if (r && r.data && typeof r.data === 'object') {
        // sometimes backend returns paginated object like { data: [...], meta: {...} }
        this.customers = Array.isArray(r.data) ? r.data : [];
      } else {
        // unknown shape — try to be forgiving
        this.customers = [];
      }

      this.filtered = [...this.customers];
      this.loading = false;

      if (!this.customers.length) {
        this.setMessage('info', 'No customers found from the admin API. Check the API or refresh.');
      }

    }, error: err => { console.error('Failed to load customers', err); this.loading = false; this.setMessage('error', err?.error?.message || err.message || 'Failed to load customers'); } });
  }

  setMessage(type: 'info'|'success'|'error', text: string) { this.message = { type, text }; setTimeout(()=> { if (this.message?.text === text) this.message = null; }, 5000); }

  onSearch(q: string) { this.query = q || ''; const ql = this.query.toLowerCase().trim(); this.filtered = !ql ? [...this.customers] : this.customers.filter(c => (c.name||'').toLowerCase().includes(ql) || (c.email||'').toLowerCase().includes(ql)); }

  viewCustomer(c: any){ // navigate to admin/customer detail if available, else show basic info
    // If there's an admin detail route implement navigation here. For now open public profile/orders if available
    const id = c.id || c.user_id || c.email;
    this.router.navigate(['/admin/customers', id]);
  }

  deleteCustomer(c: any) {
    if (!confirm(`Delete customer ${c.name || c.email}?`)) return;
    const tryDelete = (identifier: any) => {
      this.svc.delete(identifier).subscribe({ next: () => { this.setMessage('success','Customer deleted'); this.load(); }, error: err => {
        console.error(`Delete attempt for '${identifier}' failed`, err);
        // If 404 and we still have alternate identifiers, try next
        if (err?.status === 404) {
          // fallthrough handled by caller
        } else {
          this.setMessage('error', err?.error?.message || 'Failed to delete customer');
        }
      } });
    };

    // Attempt delete by id first, then fallback to email, then name/slug
    this.svc.delete(c.id).subscribe({ next: () => { this.setMessage('success','Customer deleted'); this.load(); }, error: err => {
      console.warn('Delete by id failed, will attempt fallback identifiers', err);
      if (err?.status !== 404) {
        console.error('Delete customer failed', err);
        this.setMessage('error', err?.error?.message || 'Failed to delete customer');
        return;
      }

      // try by email
      const emailId = c.email ? encodeURIComponent(c.email) : null;
      if (emailId) {
        this.svc.delete(emailId).subscribe({ next: () => { this.setMessage('success','Customer deleted (by email)'); this.load(); }, error: err2 => {
          console.warn('Delete by email failed', err2);
          if (err2?.status !== 404) { this.setMessage('error', err2?.error?.message || 'Failed to delete customer'); return; }

          // try by name/slug
          const nameId = (c.slug || c.name) ? encodeURIComponent(c.slug || c.name) : null;
          if (nameId) {
            this.svc.delete(nameId).subscribe({ next: () => { this.setMessage('success','Customer deleted (by name)'); this.load(); }, error: err3 => {
              console.error('All delete attempts failed', err3);
              // final user-facing message with hint for backend
              this.setMessage('error', 'Delete failed: admin delete route not found. Check backend admin user delete route.');
            } });
          } else {
            this.setMessage('error', 'Delete failed: no alternate identifier to try.');
          }
        } });
      } else {
        this.setMessage('error', 'Delete failed: user id not found and no email to try');
      }
    } });
  }
}
