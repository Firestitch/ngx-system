import { ChangeDetectionStrategy, Component, Input, OnInit, ViewChild, inject } from '@angular/core';

import { FsApi } from '@firestitch/api';
import { ItemType } from '@firestitch/filter';
import { FsListComponent, FsListConfig, FsListModule } from '@firestitch/list';

import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { FsDateModule } from '@firestitch/date';


@Component({
    selector: 'fs-system-upgrade-logs',
    templateUrl: './upgrade-logs.component.html',
    styleUrls: ['./upgrade-logs.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [FsListModule, FsDateModule],
})
export class UpgradeLogsComponent implements OnInit {
  private _api = inject(FsApi);


  @ViewChild(FsListComponent, { static: true })
  public list: FsListComponent;

  /**
   * Optional override. Left unset, the component reads the framework's own
   * system/logs/upgrade endpoint.
   */
  @Input() public loadUpgradeLogs: (data: any) => Observable<{ data: any[], paging: any }>;

  public config: FsListConfig = null;
  public logTypes = [];

  public ngOnInit() {
    this._configList();
  }

  private _configList() {

    this.config = {
      paging: false,
      filters: [
        {
          type: ItemType.Keyword,
          name: 'keyword',
          label: 'Search',
        },
      ],
      fetch: (query) => {
        return this._upgradeLogsGet(query);
      },
    };
  }

  private _upgradeLogsGet(query): Observable<{ data: any[], paging: any }> {
    return this.loadUpgradeLogs
      ? this.loadUpgradeLogs(query)
      : this._api.get('system/logs/upgrade', query, { key: null })
        .pipe(
          map((response: any) => ({ data: response.upgrades, paging: response.paging })),
        );
  }
}
