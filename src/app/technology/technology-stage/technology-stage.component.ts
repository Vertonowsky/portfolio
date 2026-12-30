import {ChangeDetectorRef, Component, ElementRef, OnDestroy, OnInit} from '@angular/core';
import {NgForOf} from "@angular/common";
import config from "../../../assets/config/portfolio.json";

@Component({
  selector: 'app-technology-stage',
  standalone: true,
  imports: [NgForOf],
  templateUrl: './technology-stage.component.html',
  styleUrl: './technology-stage.component.css'
})
export class TechnologyStageComponent implements OnInit, OnDestroy {

  readonly technologies = config.technologies;
  private readonly INTERVAL = 1500;

  selected = 0;
  private timer?: number;
  private observer?: IntersectionObserver;

  constructor(private changeDetector: ChangeDetectorRef, private host: ElementRef<HTMLElement>) {}

  ngOnInit(): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches)
      return;

    this.observer = new IntersectionObserver(([entry]) => entry.isIntersecting ? this.play() : this.stop());
    this.observer.observe(this.host.nativeElement);
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
    this.stop();
  }

  private play(): void {
    this.stop();
    this.timer = window.setInterval(() => {
      this.selected = (this.selected + 1) % this.technologies.length;
      this.changeDetector.markForCheck();
    }, this.INTERVAL);
  }

  private stop(): void {
    clearInterval(this.timer);
    this.timer = undefined;
  }

  select(index: number): void {
    this.selected = index;
    if (this.timer)
      this.play();
  }

}
