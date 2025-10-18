import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminDashboardComponent } from './dashboard/admin-dashboard.component';
import { AdminProductsComponent } from './products/admin-products.component';
import { AdminCategoriesComponent } from './categories/admin-categories.component';
import { AdminOrdersComponent } from './orders/admin-orders.component';
import { AdminCustomersComponent } from './customers/admin-customers.component';
import { AdminLoginComponent } from './login/admin-login.component';
import { AdminProductFormComponent } from './products/admin-product-form.component';
import { AdminGuard } from '../../core/guards/admin.guard';

import { AdminLayoutComponent } from './admin-layout/admin-layout.component';

const routes: Routes = [
  { path: 'login', component: AdminLoginComponent },
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', component: AdminDashboardComponent, canActivate: [AdminGuard] },
      { path: 'products', component: AdminProductsComponent, canActivate: [AdminGuard] },
      { path: 'products/create', component: AdminProductFormComponent, canActivate: [AdminGuard] },
      { path: 'products/edit/:id', component: AdminProductFormComponent, canActivate: [AdminGuard] },
      { path: 'categories', component: AdminCategoriesComponent, canActivate: [AdminGuard] },
      { path: 'orders', component: AdminOrdersComponent, canActivate: [AdminGuard] },
  { path: 'customers', component: AdminCustomersComponent, canActivate: [AdminGuard] }
    ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AdminRoutingModule {}
