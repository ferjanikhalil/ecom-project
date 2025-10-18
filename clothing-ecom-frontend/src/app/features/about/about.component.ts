import { Component } from '@angular/core';

@Component({
  selector: 'app-about',
  templateUrl: './about.component.html',
  styleUrls: ['./about.component.scss']
})
export class AboutComponent {
  // Path to the provided image/file (PDF wrapper for IM.gpj)
  // Prefer the new valid image; keep previous PDF available if needed
  public filePath = 'assets/images/IM1.gpj.png';
  public fallbackPdf = 'assets/images/IM.gpj.pdf';
}
