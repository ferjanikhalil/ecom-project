import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-size-guide',
  templateUrl: './size-guide.component.html',
  styleUrls: ['./size-guide.component.scss']
})
export class SizeGuideComponent implements OnInit {
  categories = ['Tops', 'Pants', 'Lab Coats', 'Masks', 'Socks', 'Shoes'];
  active = 'Tops';
  gender: 'Women' | 'Men' = 'Women';

  // Tables organized by gender -> category
  tables: Record<string, Record<string, any>> = {
    'Women': {
      'Tops': {
        title: "Women's Tops",
        headers: ['Size','XXS','XS','S','M','L','XL','2XL'],
        rows: [
          { label: 'Bust', cells: ['31-32','33-34','35-36','37-38','39-40','41-43','44-46'] },
          { label: 'Waist', cells: ['23-24','25-26 1/2','27-28 1/2','29-31','32-34','35-37','38-40'] },
          { label: 'Hip', cells: ['33-34','35-36 1/2','37-38 1/2','39-41','42-43','44-46','47-49'] },
          { label: 'US/CA', cells: ['00-0','0-2','4-6','8-10','12','14','16'] },
          { label: 'UK/AU', cells: ['0','2-4','6-8','10-12','14','16','18'] },
          { label: 'EU', cells: ['30','32-34','36-38','40-42','44','46','48'] }
        ]
      },
      'Pants': {
        title: "Women's Pants",
        headers: ['Size','XXS','XS','S','M','L','XL','2XL'],
        rows: [
          { label: 'Waist', cells: ['23-24','25-26 1/2','27-28 1/2','29-31','32-34','35-37','38-40'] },
          { label: 'Hip', cells: ['33-34','35-36 1/2','37-38 1/2','39-41','42-43','44-46','47-49'] },
          { label: 'US/CA', cells: ['00-0','0-2','4-6','8-10','12','14','16'] },
          { label: 'UK/AU', cells: ['0','2-4','6-8','10-12','14','16','18'] },
          { label: 'EU', cells: ['30','32-34','36-38','40-42','44','46','48'] }
        ]
      },
      'Lab Coats': {
        title: "Women's Lab Coat",
        headers: ['Size','XXS','XS','S','M','L','XL','2XL'],
        rows: [
          { label: 'Bust', cells: ['31-32','33-34','35-36','37-38','39-40','41-43','44-46'] },
          { label: 'Waist', cells: ['23-24','25-26 1/2','27-28 1/2','29-31','32-34','35-37','38-40'] },
          { label: 'Hip', cells: ['33-34','35-36 1/2','37-38 1/2','39-41','42-43','44-46','47-49'] },
          { label: 'Coat Length (Bellevue Long)', cells: ['33','33 1/2','34','34 1/2','35','35 1/2','36'] },
          { label: 'US/CA', cells: ['00-0','0-2','4-6','8-10','12','14','16'] }
        ]
      },
      'Masks': {
        title: 'FIONx CORE MASK',
        headers: ['Size','S/M','M/L'],
        rows: [
          { label: 'Width', cells: ['8 3/4','9'] },
          { label: 'Center Height', cells: ['5 3/4','5 7/8'] },
          { label: 'Side Height', cells: ['2 3/8','2 5/8'] },
          { label: 'Elastic Ear Loop Length', cells: ['6','7'] }
        ]
      },
      'Socks': {
        title: "Women's Compression Socks",
        headers: ['Size','S','M','L'],
        rows: [
          { label: 'Calf', cells: ['10-13 1/4','12-15','14-17'] },
          { label: 'Ankle', cells: ['6 1/2-8','8-9 1/2','9 1/2-12'] }
        ]
      },
      'Shoes': {
        title: "Women's Shoes",
        headers: ['US','8','8.5','9','9.5','10','11','12'],
        rows: [
          { label: 'UK', cells: ['6','6.5','7','7.5','8','9','10'] },
          { label: 'EU', cells: ['39','40','40.5','41','41.5','43','44'] },
          { label: 'JP', cells: ['25.5','26','26.5','27','27.5','28','28.5'] }
        ]
      }
    },
    'Men': {
      'Tops': {
        title: "Men's Tops",
        headers: ['Size','XS','S','M','L','XL','2XL','3XL'],
        rows: [
          { label: 'Chest', cells: ['86-91.5','94-99','101.5-107','109-112','114-117','119-122','128-132'] },
          { label: 'Waist', cells: ['71-76','79-84','86-89','91.5-96.5','99-101.5','104-107','115-119'] },
          { label: 'Hip', cells: ['86-91.5','94-99','101.5-107','109-112','114-117','119-122','129-133'] }
        ]
      },
      'Pants': {
        title: "Men's Pants",
        headers: ['Size','XS','S','M','L','XL','2XL','3XL'],
        rows: [
          { label: 'Chest', cells: ['34-36','37-39','40-42','43-44','45-46','47-48','50-52'] },
          { label: 'Waist', cells: ['28-30','31-33','34-35','36-38','39-40','41-42','45-47'] },
          { label: 'Hip', cells: ['34-36','37-39','40-42','43-44','45-46','47-48','51-53'] }
        ]
      },
      'Lab Coats': {
        title: "Men's Lab Coat",
        headers: ['Size','XS','S','M','L','XL','2XL'],
        rows: [
          { label: 'Chest', cells: ['34-36','37-39','40-42','43-44','45-46','47-48'] },
          { label: 'Waist', cells: ['28-30','31-33','34-35','36-38','39-40','41-42'] },
          { label: 'Hip', cells: ['34-36','37-39','40-42','43-44','45-46','47-48'] },
          { label: 'Coat Length (Harlem Long)', cells: ['36 1/2','37','37 1/2','38','38 1/2','39'] },
          { label: 'Coat Length (Harlem Short)', cells: ['30','30 1/2','31','31 1/2','32','32 1/2'] }
        ]
      },
      'Masks': {
        title: 'FIONx CORE MASK',
        headers: ['Size','S/M','M/L'],
        rows: [
          { label: 'Width', cells: ['8 3/4','9'] },
          { label: 'Center Height', cells: ['5 3/4','5 7/8'] },
          { label: 'Side Height', cells: ['2 3/8','2 5/8'] },
          { label: 'Elastic Ear Loop Length', cells: ['6','7'] }
        ]
      },
      'Socks': {
        title: "Men's Compression Socks",
        headers: ['Size','S','M','L'],
        rows: [
          { label: 'Calf', cells: ['11-14','13-17','15-20'] },
          { label: 'Ankle', cells: ['7 1/2-8 1/2','9-10 1/2','10-12'] }
        ]
      },
      'Shoes': {
        title: "Men's Shoes",
        headers: ['US','7','7.5','8','8.5','9','9.5','10','10.5','11','11.5','12','13'],
        rows: [
          { label: 'UK', cells: ['6.5','7','7.5','8','8.5','9','9.5','10','10.5','11','11.5','12','13'] },
          { label: 'EU', cells: ['40','40.5','41','41.5','42.5','43','43.5','44','44.5','45','45.5','46','48'] },
          { label: 'Width', cells: ['D-Standard','D-Standard','D-Standard','D-Standard','D-Standard','D-Standard','D-Standard','D-Standard','D-Standard','D-Standard','D-Standard','D-Standard','D-Standard'] }
        ]
      }
    }
  };

  get currentTable() {
    const g = this.gender === 'Men' ? 'Men' : 'Women';
    return (this.tables[g] && this.tables[g][this.active]) || null;
  }

  constructor() { }

  ngOnInit(): void { }

  setActive(cat: string) { this.active = cat; }
}
