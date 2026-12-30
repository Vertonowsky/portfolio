import {AfterViewInit, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit} from '@angular/core';
import {NgForOf} from "@angular/common";
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {Banner} from "./banner.model";
import {Technology} from "../technology/technology.model";
import config from "../../assets/config/portfolio.json";

const COLUMNS = 5;
const ROWS = 8; // zmieniając, popraw też --rows w CSS
const FIRST_ICON = 7;

@Component({
  selector: 'app-banner',
  standalone: true,
  imports: [
    NgForOf,
    TranslateModule,
  ],
  templateUrl: './banner.component.html',
  styleUrl: './banner.component.css'
})
export class BannerComponent implements OnInit, AfterViewInit, OnDestroy {

  model?: Banner;
  columns = this.buildColumns(config.technologies);

  private observer?: IntersectionObserver;
  private listeners = new AbortController();

  constructor(
    private translate: TranslateService,
    private changeDetector: ChangeDetectorRef,
    private host: ElementRef<HTMLElement>,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.translate.stream('banner').subscribe((data: Banner) => {
      this.model = data;
      this.changeDetector.markForCheck();
    });
  }

  ngAfterViewInit(): void {
    const banner = this.host.nativeElement.querySelector<HTMLElement>('#banner')!;

    this.zone.runOutsideAngular(() => {
      this.observer = new IntersectionObserver(([entry]) =>
        banner.classList.toggle('paused', !entry.isIntersecting)
      );
      this.observer.observe(banner);

      if (matchMedia('(prefers-reduced-motion: reduce)').matches)
        return;

      const signal = this.listeners.signal;
      const layers = banner.querySelectorAll<HTMLElement>('.wall, .portrait, #about');
      const set = (name: string, value: number) =>
        layers.forEach(layer => layer.style.setProperty(name, value.toFixed(3)));

      banner.addEventListener('pointermove', (event) => {
        set('--mouse-x', event.clientX / innerWidth * 2 - 1);
        set('--mouse-y', event.clientY / innerHeight * 2 - 1);
      }, {signal});

      let progress = 0;
      let scrollEnd = 0;
      addEventListener('scroll', () => {
        const current = Math.min(scrollY / banner.offsetHeight, 1);
        if (current === progress)
          return;

        set('--progress', progress = current);
        banner.classList.add('scrolling');
        clearTimeout(scrollEnd);
        scrollEnd = window.setTimeout(() => banner.classList.remove('scrolling'), 150);
      }, {signal, passive: true});
    });
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.listeners.abort();
  }

  private buildColumns(technologies: Technology[]): Technology[][] {
    return Array.from({length: COLUMNS}, (_, column) => 
      Array.from({length: ROWS}, (_, row) =>
        technologies[(FIRST_ICON + column * 7 + row * 5) % technologies.length]
      )
    );
  }

}
