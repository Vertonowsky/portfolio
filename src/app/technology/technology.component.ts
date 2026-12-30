import {ChangeDetectorRef, Component, OnDestroy, OnInit} from '@angular/core';
import {Subscription} from "rxjs";
import {TechnologySection} from "./technology.model";
import {TranslateService} from "@ngx-translate/core";
import {AppModule} from "../app.module";
import {TechnologyStageComponent} from "./technology-stage/technology-stage.component";

@Component({
  selector: 'app-technology',
  standalone: true,
  imports: [
    AppModule,
    TechnologyStageComponent
  ],
  templateUrl: './technology.component.html',
  styleUrl: './technology.component.css'
})
export class TechnologyComponent implements OnInit, OnDestroy {

  model?: TechnologySection;
  private subscription?: Subscription;

  constructor(private translate: TranslateService, private changeDetector: ChangeDetectorRef) {}

  ngOnInit(): void {
    this.subscription = this.translate.stream('technologySection').subscribe((data: TechnologySection) => {
      this.model = data;
      this.changeDetector.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

}
