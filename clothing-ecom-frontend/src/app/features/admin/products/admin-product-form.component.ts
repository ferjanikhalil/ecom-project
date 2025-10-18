import { Component, OnInit } from '@angular/core';
import { ViewChildren, QueryList, ElementRef } from '@angular/core';
import { FormBuilder, FormGroup, Validators, FormArray, FormControl } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AdminProductService } from '../../../core/services/admin-product.service';
import { ProductService } from '../../../core/services/product.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-admin-product-form',
  templateUrl: './admin-product-form.component.html',
  styleUrls: ['./admin-product-form.component.scss']
})
export class AdminProductFormComponent implements OnInit {
  form: FormGroup;
  loading = false;
  isEdit = false;
  id?: number;
  categories: any[] = [];
  colorPreviews: Array<string | null> = [];
  colorFiles: Array<File | null> = [];
  // simple predefined palette to pick from
  colorPalette = [
    { name: 'White', hex: '#ffffff' },
    { name: 'Black', hex: '#111827' },
    { name: 'Red', hex: '#ef4444' },
    { name: 'Blue', hex: '#2563eb' },
    { name: 'Green', hex: '#10b981' },
    { name: 'Yellow', hex: '#f59e0b' },
    { name: 'Purple', hex: '#7c3aed' },
    { name: 'Gray', hex: '#6b7280' }
  ];

  @ViewChildren('fileInput') fileInputs!: QueryList<ElementRef<HTMLInputElement>>;

  constructor(
    private fb: FormBuilder,
    private svc: AdminProductService,
    private productSvc: ProductService,
    private route: ActivatedRoute,
    private router: Router,
    private snackBar: MatSnackBar
  ) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      price: [0, Validators.required],
      stock_quantity: [0, Validators.required],
      category_id: [null, Validators.required],
      image: [null],
      colors: this.fb.array([]),
      sizes: this.fb.array([])
    });
  }

  // Max image size accepted client-side (bytes). Default: 10 MB.
  readonly MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;
  // Server-side validation limit (Laravel returned message shows 4096 KB)
  readonly SERVER_MAX_IMAGE_BYTES = 4096 * 1024; // 4 MB

  // Compression/resizing settings
  readonly MAX_IMAGE_DIMENSION = 2000; // px (max width/height when scaling down)

  get colors(): FormArray {
    return this.form.get('colors') as FormArray;
  }

  get sizes(): FormArray {
    return this.form.get('sizes') as FormArray;
  }

  ngOnInit(): void {
    this.productSvc.getCategories().subscribe(c => this.categories = c || []);
    this.route.paramMap.subscribe(params => {
      const id = params.get('id');
      if (id) {
        this.isEdit = true;
        this.id = Number(id);
        this.svc.get(this.id).subscribe({
          next: p => {
            try {
              // Map common server field names to our form controls
              const pp = p as any;
              const patch: any = {
                name: p.name ?? pp.title ?? '',
                description: p.description ?? pp.body ?? '',
                price: (p.price ?? pp.amount ?? 0),
                stock_quantity: p.stock_quantity ?? pp.stock ?? pp.stockQuantity ?? 0,
                // category may come as id, as category object, or as category_id
                category_id: (p.category_id ?? (p.category && (p.category.id ?? p.category_id ?? null)) ?? null)
              };

              this.form.patchValue(patch);

              // load colors and image previews if present
              this.loadExistingColors(p);
              // load sizes if present (some backends call it sizes or available_sizes)
              if (Array.isArray(p.sizes) && p.sizes.length) {
                this.loadExistingSizes(p);
              } else if (Array.isArray((p as any).available_sizes) && (p as any).available_sizes.length) {
                this.loadExistingSizes({ sizes: (p as any).available_sizes });
              }

              if (p.images && Array.isArray(p.images) && p.images.length) {
                // show first image as main preview
                this.imagePreview = p.images[0];
              } else if (pp.image) {
                // some backends return single image under 'image'
                this.imagePreview = pp.image;
              }
            } catch (err) {
              console.error('Failed to patch product form', err, p);
            }
          },
          error: err => {
            console.error('Failed to load product for edit id=' + this.id, err);
            this.snackBar.open('Failed to load product details for editing', 'Close', { duration: 4000 });
          }
        });
      }
    });
  }

  private loadExistingSizes(p: any): void {
    while (this.sizes.length) this.sizes.removeAt(0);
    if (!p) return;
    const existingSizes = Array.isArray(p.sizes) ? p.sizes : [];
    existingSizes.forEach((s: string) => this.addSizeControl(s || ''));
  }

  private loadExistingColors(p: any): void {
    // Clear any existing controls
    while (this.colors.length) this.colors.removeAt(0);
    this.colorPreviews = [];
    this.colorFiles = [];

    if (!p) return;
    const existingColors = Array.isArray(p.colors) ? p.colors : [];
    const existingImages = Array.isArray(p.images) ? p.images : [];

    existingColors.forEach((col: string, idx: number) => {
      this.addColorControl(col || '');
      // if there is a corresponding image URL, use it as preview
      if (existingImages[idx]) {
        this.colorPreviews[idx] = existingImages[idx];
      }
    });
  }

  private addColorControl(name: string = '') {
    this.colors.push(this.fb.group({ name: [name], hex: [''] }));
    this.colorPreviews.push(null);
    this.colorFiles.push(null);
  }

  private addSizeControl(size: string = '') {
    this.sizes.push(this.fb.control(size));
  }

  addSizeFromInput(value: string) {
    const v = (value || '').toString().trim();
    if (!v) return;
    const exists = this.sizes.controls.some(c => (c.value || '').toString().toLowerCase() === v.toLowerCase());
    if (exists) return;
    this.addSizeControl(v);
  }

  removeSize(index: number) {
    if (index < 0 || index >= this.sizes.length) return;
    this.sizes.removeAt(index);
  }

  addColor(name: string = ''): void {
    this.addColorControl(name);
  }

  addColorFromPalette(p: { name: string; hex: string }): number {
    // avoid duplicates by name
    const exists = this.colors.controls.some(c => ((c.value.name || '') || '').toLowerCase() === (p.name || '').toLowerCase() || (c.value.hex || '') === (p.hex || ''));
  if (exists) return -1;
    const idx = this.colors.length;
    this.colors.push(this.fb.group({ name: [p.name], hex: [p.hex] }));
    this.colorPreviews.push(null);
    this.colorFiles.push(null);
    return idx;
  }

  removeColor(index: number): void {
    if (index < 0 || index >= this.colors.length) return;
    this.colors.removeAt(index);
    this.colorPreviews.splice(index, 1);
    this.colorFiles.splice(index, 1);
  }

  // invoked when a swatch from the palette is clicked
  onPickPaletteColor(p: { name: string; hex: string }) {
    const idx = this.addColorFromPalette(p);
    if (typeof idx !== 'number' || idx === -1) return;
    // small timeout to wait for template to render the new file input
    setTimeout(() => this.openFileInputForIndex(idx), 50);
  }

  openCustomColorPicker() {
    // add an empty color control that the user can name and pick a hex later
    const idx = this.colors.length;
    this.addColorControl('');
    setTimeout(() => this.openFileInputForIndex(idx), 50);
  }

  private openFileInputForIndex(idx: number) {
    const inputs = this.fileInputs.toArray();
    if (inputs && inputs[idx]) {
      const el = inputs[idx].nativeElement;
      el.click();
    }
  }

  onColorFileChange(event: any, index: number): void {
    const file = event.target.files?.[0];
    if (!file) return;
    // If file exceeds server limit, attempt to compress/resize first
    const processFile = async (f: File) => {
      let finalFile = f;
      if (f.size > this.SERVER_MAX_IMAGE_BYTES) {
        const compressed = await this.compressImage(f, this.SERVER_MAX_IMAGE_BYTES);
        if (compressed) finalFile = compressed;
      }
      if (finalFile.size > this.MAX_IMAGE_SIZE_BYTES) {
        this.snackBar.open(`Color image is too large. Max ${(this.MAX_IMAGE_SIZE_BYTES/1024/1024).toFixed(0)} MB.`, 'Close', { duration: 5000 });
        (event.target as HTMLInputElement).value = '';
        return;
      }
      this.colorFiles[index] = finalFile;
      const reader = new FileReader();
      reader.onload = () => this.colorPreviews[index] = reader.result as string;
      reader.readAsDataURL(finalFile);
    };
    processFile(file).catch(err => {
      console.error('Color file processing failed', err);
      this.snackBar.open('Failed to process color image', 'Close', { duration: 5000 });
      (event.target as HTMLInputElement).value = '';
    });
  }

  onFileChange(event: any) {
    const file = event.target.files[0];
    if (file) {
      const handleMain = async (f: File) => {
        let finalFile = f;
        if (f.size > this.SERVER_MAX_IMAGE_BYTES) {
          const compressed = await this.compressImage(f, this.SERVER_MAX_IMAGE_BYTES);
          if (compressed) finalFile = compressed;
        }
        if (finalFile.size > this.MAX_IMAGE_SIZE_BYTES) {
          this.snackBar.open(`Main image is too large. Max ${(this.MAX_IMAGE_SIZE_BYTES/1024/1024).toFixed(0)} MB.`, 'Close', { duration: 5000 });
          (event.target as HTMLInputElement).value = '';
          return;
        }
        this.form.patchValue({ image: finalFile });
      };
      handleMain(file).catch(err => {
        console.error('Main file processing failed', err);
        this.snackBar.open('Failed to process main image', 'Close', { duration: 5000 });
        (event.target as HTMLInputElement).value = '';
      });
    }
  }

  imagePreview: string | ArrayBuffer | null = null;

  onFileChangeWithPreview(event: any) {
    const file = event.target.files[0];
    if (file) {
      const handlePreview = async (f: File) => {
        let finalFile = f;
        if (f.size > this.SERVER_MAX_IMAGE_BYTES) {
          const compressed = await this.compressImage(f, this.SERVER_MAX_IMAGE_BYTES);
          if (compressed) finalFile = compressed;
        }
        if (finalFile.size > this.MAX_IMAGE_SIZE_BYTES) {
          this.snackBar.open(`Main image is too large. Max ${(this.MAX_IMAGE_SIZE_BYTES/1024/1024).toFixed(0)} MB.`, 'Close', { duration: 5000 });
          (event.target as HTMLInputElement).value = '';
          return;
        }
        this.form.patchValue({ image: finalFile });
        const reader = new FileReader();
        reader.onload = () => this.imagePreview = reader.result;
        reader.readAsDataURL(finalFile);
      };
      handlePreview(file).catch(err => {
        console.error('Preview file processing failed', err);
        this.snackBar.open('Failed to process preview image', 'Close', { duration: 5000 });
        (event.target as HTMLInputElement).value = '';
      });
    }
  }

  // Compress/resize image using canvas; targets a maxBytes size if possible.
  private compressImage(file: File, targetMaxBytes: number): Promise<File | null> {
    const self = this;
    return new Promise((resolve, reject) => {
      try {
        const img = new Image();
        const reader = new FileReader();
        reader.onload = (e: any) => {
          img.onload = async () => {
            // compute target dimensions preserving aspect ratio
            let { width, height } = img;
            const maxDim = self.MAX_IMAGE_DIMENSION;
            if (width > maxDim || height > maxDim) {
              const ratio = Math.min(maxDim / width, maxDim / height);
              width = Math.round(width * ratio);
              height = Math.round(height * ratio);
            }
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(null);
            ctx.drawImage(img, 0, 0, width, height);

            // Binary search for quality to hit target size
            let quality = 0.92;
            let minQ = 0.1;
            let maxQ = 0.92;
            let blob: Blob | null = null;
            for (let i = 0; i < 8; i++) {
              const q = (minQ + maxQ) / 2;
              // eslint-disable-next-line @typescript-eslint/ban-ts-comment
              // @ts-ignore
              blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', q));
              if (!blob) break;
              if (blob.size > targetMaxBytes) {
                // need more compression
                maxQ = q;
              } else {
                minQ = q;
              }
            }
            if (!blob) return resolve(null);
            // if still too big, give up
            if (blob.size > self.MAX_IMAGE_SIZE_BYTES) return resolve(null);
            const outFile = new File([blob], file.name.replace(/\.[^/.]+$/, '.jpg'), { type: 'image/jpeg' });
            resolve(outFile);
          };
          img.onerror = (err) => reject(err);
          img.src = e.target.result as string;
        };
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
      } catch (err) {
        reject(err);
      }
    });
  }

  submit() {
    // mark all controls touched so validation messages appear
    this.form.markAllAsTouched();
    if (this.form.invalid) {
      console.warn('Form invalid', this.form.value, this.form.errors);
      return;
    }
    console.log('Submitting product', this.form.value);
  const fd = new FormData();
  const name = (this.form.value.name || '').toString();
    // generate a slug client-side so the backend insert won't fail when DB requires it
    const slug = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');

    fd.append('name', name);
    fd.append('slug', slug);
    fd.append('description', this.form.value.description || '');
    fd.append('price', this.form.value.price.toString());
    fd.append('stock_quantity', this.form.value.stock_quantity.toString());
    try {
      const catId = this.form.value.category_id;
      fd.append('category_id', (catId !== undefined && catId !== null) ? catId.toString() : '0');
    } catch (e) {
      fd.append('category_id', '0');
    }
    if (this.form.value.image) fd.append('image', this.form.value.image);

  // Append colors as nested fields and per-color images.
    // Many backends expect nested keys like colors[0][name] and colors[0][image].
    this.colors.controls.forEach((c, i) => {
      const name = c.value.name || '';
      fd.append(`colors[${i}][name]`, name);
      const hex = (c.value.hex || '').toString().trim();
      if (hex) fd.append(`colors[${i}][hex]`, hex);
      const f = this.colorFiles[i];
      if (f) {
        // include the per-color image in a nested field
        fd.append(`colors[${i}][image]`, f, f.name);
        // also append to images[] so it becomes part of the main product images array
        fd.append('images[]', f, f.name);
      }
    });

    // append sizes (simple array)
    if (this.sizes && this.sizes.length) {
      this.sizes.controls.forEach(sCtrl => {
        const s = (sCtrl.value || '').toString().trim();
        if (s) fd.append('sizes[]', s);
      });
    }

    // Debug: log FormData keys for inspection (File values won't show content)
    try {
      // eslint-disable-next-line no-console
      console.debug('[AdminProductForm] FormData entries:');
      for (const pair of (fd as any).entries()) {
        // Show filenames for files
        const val = pair[1] && (pair[1] instanceof File) ? `(File: ${pair[1].name})` : pair[1];
        // eslint-disable-next-line no-console
        console.debug(pair[0], val);
      }
    } catch (e) {}

    this.loading = true;
    if (this.isEdit && this.id) {
      this.svc.update(this.id, fd).subscribe({
        next: () => this.router.navigate(['/admin/products']),
        error: err => {
          console.error('Update failed', err);
          alert(err?.error?.message || 'Update failed');
          this.loading = false;
        }
      });
    } else {
      this.svc.create(fd).subscribe({
        next: (res) => { console.log('Create response', res); this.router.navigate(['/admin/products']); },
        error: err => {
          console.error('Create failed', err);
          const serverMsg = (err && (err.error?.message || err.message || '')).toString();

          // Detect common "slug taken" responses and attempt a single automatic retry
          const isSlugTaken = (() => {
            if (!serverMsg) return false;
            const msg = serverMsg.toLowerCase();
            return msg.includes('slug has already been taken') || msg.includes('slug has already') || msg.includes('slug already') || (err.status === 422 && !!err.error?.errors?.slug);
          })();

          if (isSlugTaken) {
            // produce a short unique suffix and retry once
            const base = slug || ((this.form.value.name || '') as string)
              .trim()
              .toLowerCase()
              .replace(/[^a-z0-9\s-]/g, '')
              .replace(/\s+/g, '-')
              .replace(/-+/g, '-');
            const suffix = `-${Date.now().toString().slice(-4)}`;
            const newSlug = `${base}${suffix}`;

            try {
              // replace slug field in FormData and retry
              if (typeof (fd as any).delete === 'function') {
                (fd as any).delete('slug');
              }
              fd.append('slug', newSlug);
            } catch (e) {
              console.warn('Failed to modify FormData slug in-place, will not retry automatically', e);
              this.snackBar.open(serverMsg || 'Create failed', 'Close', { duration: 5000 });
              this.loading = false;
              return;
            }

            this.snackBar.open(`Slug was taken, trying "${newSlug}" instead...`, 'Close', { duration: 5000 });
            this.svc.create(fd).subscribe({
              next: (res2) => { console.log('Create response (retry)', res2); this.router.navigate(['/admin/products']); },
              error: err2 => {
                console.error('Retry create failed', err2);
                this.snackBar.open(err2?.error?.message || 'Create failed after retry', 'Close', { duration: 6000 });
                this.loading = false;
              }
            });
            return;
          }

          // Fallback: show a visible message for other errors
          this.snackBar.open(serverMsg || 'Create failed', 'Close', { duration: 6000 });
          this.loading = false;
        }
      });
    }
  }
}
