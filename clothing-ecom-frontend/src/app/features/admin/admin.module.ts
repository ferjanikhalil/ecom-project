import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminRoutingModule } from './admin-routing.module';
import { AdminDashboardComponent } from './dashboard/admin-dashboard.component';
import { AdminProductsComponent } from './products/admin-products.component';
import { AdminCategoriesComponent } from './categories/admin-categories.component';
import { AdminOrdersComponent } from './orders/admin-orders.component';
import { AdminCustomersComponent } from './customers/admin-customers.component';
import { AdminLoginComponent } from './login/admin-login.component';
import { AdminProductFormComponent } from './products/admin-product-form.component';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';

@NgModule({
  declarations: [
    AdminDashboardComponent,
    AdminProductsComponent,
    AdminCategoriesComponent,
    AdminOrdersComponent,
    AdminCustomersComponent,
    AdminLoginComponent,
    AdminProductFormComponent,
    AdminLayoutComponent
  ],
  imports: [
    CommonModule,
    AdminRoutingModule,
    FormsModule,
    ReactiveFormsModule
  ]
})
export class AdminModule {}
