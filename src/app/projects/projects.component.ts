import {AfterViewInit, ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit, QueryList, ViewChildren} from '@angular/core';
import {AppModule} from "../app.module";
import {TranslateModule, TranslateService} from "@ngx-translate/core";
import {Subscription} from "rxjs";
import {ProjectSection} from "./projects.model";
import config from "../../assets/config/portfolio.json";
import {NgForOf} from "@angular/common";
import {ProjectItemComponent} from "./project-item/project-item.component";
import {ProjectImageComponent} from "./project-image/project-image.component";

@Component({
  selector: 'app-projects',
  standalone: true,
  imports: [
    AppModule,
    TranslateModule,
    NgForOf,
    ProjectItemComponent,
    ProjectImageComponent
  ],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.css'
})
export class ProjectsComponent implements OnInit, AfterViewInit, OnDestroy {

  readonly glowColors = config.projectGlows;

  @ViewChildren('panel') private panels!: QueryList<ElementRef<HTMLElement>>;

  model?: ProjectSection;

  private subscriptions = new Subscription();
  private resizeObserver?: ResizeObserver;
  private frame = 0;

  constructor(
    private translate: TranslateService,
    private changeDetector: ChangeDetectorRef,
    private host: ElementRef<HTMLElement>,
    private zone: NgZone
  ) {}

  ngOnInit() {
    this.subscriptions.add(this.translate.stream('projectSection').subscribe((data: ProjectSection) => {
      this.model = data;
      this.changeDetector.markForCheck();
    }));
  }

  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => {
      this.resizeObserver = new ResizeObserver(this.measure);
      this.observePanels();
      window.addEventListener('scroll', this.requestUpdate, {passive: true});
      window.addEventListener('resize', this.measure);
    });
    this.subscriptions.add(this.panels.changes.subscribe(() => this.observePanels()));
  }

  ngOnDestroy() {
    this.subscriptions.unsubscribe();
    this.resizeObserver?.disconnect();
    window.removeEventListener('scroll', this.requestUpdate);
    window.removeEventListener('resize', this.measure);
    cancelAnimationFrame(this.frame);
  }

  private observePanels(): void {
    this.resizeObserver?.disconnect();
    this.panels.forEach(panel => this.resizeObserver?.observe(panel.nativeElement));
    this.measure();
  }

  private measure = (): void => {
    const style = this.host.nativeElement.style;
    style.removeProperty('--panel-height');
    const height = Math.max(0, ...this.panels.map(panel => panel.nativeElement.offsetHeight));
    style.setProperty('--panel-height', `${height}px`);
    this.requestUpdate();
  }

  private requestUpdate = (): void => {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => this.update());
  }

  private update(): void {
    const section = this.host.nativeElement.getBoundingClientRect();
    if (section.bottom < 0 || section.top > window.innerHeight)
      return;

    const clamp = (value: number) => Math.min(1, Math.max(0, value));
    const elements = this.panels.map(panel => panel.nativeElement);
    const tops = elements.map(element => element.getBoundingClientRect().top);

    elements.forEach((element, i) => {
      const height = element.offsetHeight;
      const covered = i + 1 < elements.length ? clamp(1 - (tops[i + 1] - tops[i]) / height) : 0;
      const article = element.querySelector<HTMLElement>('article')!;
      article.style.setProperty('--covered', covered.toFixed(3));
      article.querySelector<HTMLElement>('app-project-image')!.style.setProperty('--enter', clamp((window.innerHeight - tops[i]) / height).toFixed(3));
    });
  }

}
