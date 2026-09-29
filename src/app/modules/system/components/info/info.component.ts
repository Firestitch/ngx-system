import { AfterViewInit, ChangeDetectionStrategy, Component, ElementRef, Input, ViewChild, inject } from '@angular/core';

import { FsApi } from '@firestitch/api';

import { Observable } from 'rxjs';


@Component({
    selector: 'fs-system-info',
    templateUrl: './info.component.html',
    styleUrls: ['./info.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
})
export class InfoComponent implements AfterViewInit {
  private _api = inject(FsApi);


  @ViewChild('iframe') 
  public iframe: ElementRef;

  /**
   * Optional override. Left unset, the component reads the framework's own
   * system/info endpoint.
   */
  @Input() public load: () => Observable<any>;

  public ngAfterViewInit() {
    this._load();
  }

  private _infoGet(): Observable<any> {
    return this.load
      ? this.load()
      : this._api.get('system/info', {}, { key: 'info' });
  }

  private _load() {
    this._infoGet()
      .subscribe((info) => {

        info += '<style>body { background: transparent; }</style>';

        const doc =  this.iframe.nativeElement.contentDocument || this.iframe.nativeElement.contentWindow;
        doc.open();
        doc.write(info);
        doc.close();
        const scrollHeight = (this.iframe.nativeElement.contentWindow.document.documentElement.scrollHeight + 100);
        this.iframe.nativeElement.style.height = `${scrollHeight}px`;
      });
  }
}
