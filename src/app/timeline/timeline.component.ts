import {AfterViewInit, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit} from '@angular/core';
import {AppModule} from "../app.module";
import {NgForOf, NgIf} from "@angular/common";
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {Job, Timeline} from "./timeline.model";

@Component({
  selector: 'app-timeline',
  standalone: true,
  imports: [
    AppModule,
    NgForOf,
    TranslateModule,
    NgIf
  ],
  templateUrl: './timeline.component.html',
  styleUrl: './timeline.component.css'
})
export class TimelineComponent implements OnInit, AfterViewInit, OnDestroy {

  model?: Timeline;

  private resizeObserver?: ResizeObserver;
  private frame = 0;
  private shownYears = new Set<number>();

  constructor(
    private translate: TranslateService,
    private changeDetector: ChangeDetectorRef,
    private host: ElementRef<HTMLElement>,
    private zone: NgZone
  ) {}

  ngOnInit(): void {
    this.translate.stream('timeline').subscribe((data: Timeline) => {
      this.model = data;
      this.changeDetector.markForCheck();
      this.requestUpdate();
    });
  }

  ngAfterViewInit(): void {
    this.zone.runOutsideAngular(() => {
      window.addEventListener('scroll', this.requestUpdate, {passive: true});
      this.resizeObserver = new ResizeObserver(this.requestUpdate);
      this.resizeObserver.observe(this.host.nativeElement);
      this.resizeObserver.observe(document.documentElement);
    });
  }

  ngOnDestroy(): void {
    window.removeEventListener('scroll', this.requestUpdate);
    this.resizeObserver?.disconnect();
    cancelAnimationFrame(this.frame);
  }

  private requestUpdate = (): void => {
    cancelAnimationFrame(this.frame);
    this.frame = this.zone.runOutsideAngular(() => requestAnimationFrame(() => this.updateBeam()));
  }

  private updateBeam(): void {
    const beam = this.host.nativeElement.querySelector<HTMLElement>('.beam');
    if (!beam)
      return;

    const light = innerHeight * 0.6;
    const {top, bottom, height} = beam.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight)
      return;

    const fill = Math.min(1, Math.max(0, (light - top) / height));
    const nodes = Array.from(this.host.nativeElement.querySelectorAll<HTMLElement>('.timeline-block'));
    const reached = nodes.map(node => node.getBoundingClientRect().top + 18 < light);

    beam.style.setProperty('--fill', fill.toFixed(4));
    beam.style.setProperty('--head', `${(fill * height).toFixed(1)}px`);

    let year = '2000';
    nodes.forEach((node, i) => {
      node.querySelector('.timeline-img')!.classList.toggle('reached', reached[i]);

      if (reached[i])
        this.shownYears.add(i);

      const startYear = this.startYear(this.model!.jobs[i]);
      const shown = this.shownYears.has(i) ? startYear : year;
      year = startYear;

      const counter = node.querySelector('.year')!;
      counter.classList.toggle('shown', this.shownYears.has(i));
      counter.classList.toggle('current', reached[i] && !reached[i + 1]);
      counter.querySelectorAll<HTMLElement>('.reel').forEach((reel, d) => reel.style.setProperty('--d', shown[d]));
    });
  }

  untilNow(job: Job): string | undefined {
    return [...(job.promotions ?? []), job].find(({current}) => current)?.date.split(' - ')[1];
  }

  startYear(job: Job): string {
    return job.date.match(/\d{4}/)?.[0] ?? '0000';
  }

}
