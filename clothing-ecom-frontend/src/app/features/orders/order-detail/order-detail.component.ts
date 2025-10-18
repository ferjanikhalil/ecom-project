import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Location } from '@angular/common';
import { OrderService } from '../../../core/services/order.service';
import { Order } from '../../../core/models/order.model';

@Component({
	selector: 'app-order-detail',
	templateUrl: './order-detail.component.html',
	styleUrls: ['./order-detail.component.scss']
})
export class OrderDetailComponent implements OnInit {
	order?: Order;
	loading = false;

	constructor(private route: ActivatedRoute, private orderService: OrderService, private router: Router, private location: Location) {}

	goBack() {
		this.location.back();
	}

	ngOnInit(): void {
		const id = Number(this.route.snapshot.paramMap.get('id'));
		if (!id) { this.router.navigate(['/orders']); return; }
		this.load(id);
	}

	load(id: number) {
		this.loading = true;
		this.orderService.getOrder(id).subscribe({
			next: o => { this.order = o; this.loading = false; },
			error: () => { this.loading = false; this.router.navigate(['/orders']); }
		});
	}
}

