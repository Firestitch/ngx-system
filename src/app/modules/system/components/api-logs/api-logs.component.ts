import { ChangeDetectionStrategy, Component, Input, OnInit, ViewChild, inject } from '@angular/core';

import { MatDialog } from '@angular/material/dialog';

import { FsApi } from '@firestitch/api';
import { ItemType } from '@firestitch/filter';
import { FsListComponent, FsListConfig, PaginationStrategy, FsListModule } from '@firestitch/list';

import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { ApiLogStates } from '../../consts';
import { indexNameValue } from '../../helpers/index-name-value';
import { ApiLogComponent } from '../api-log/api-log.component';
import { MatIcon } from '@angular/material/icon';
import { NgClass } from '@angular/common';
import { FsDateModule } from '@firestitch/date';


@Component({
    selector: 'fs-system-api-logs',
    templateUrl: './api-logs.component.html',
    styleUrls: ['./api-logs.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        FsListModule,
        MatIcon,
        NgClass,
        FsDateModule,
    ],
})
export class ApiLogsComponent implements OnInit {
  private _dialog = inject(MatDialog);
  private _api = inject(FsApi);


  @ViewChild(FsListComponent, { static: true })
  public list: FsListComponent;

  /**
   * Optional override. Left unset, the component reads the framework's own
   * system/logs/api endpoint.
   */
  @Input() public loadApiLogs: (data: any) => Observable<{ data: any[]; paging: any }>;

  public config: FsListConfig = null;
  public apiLogStates = indexNameValue(ApiLogStates);

  public ngOnInit() {
    this._configList();
  }

  public open(apiLog) {
    this._dialog.open(ApiLogComponent, {
      data: { apiLog },
      width: '85%',
    });
  }

  private _configList() {
    this.config = {
      paging: {
        strategy: PaginationStrategy.Many,
      },
      filters: [
        {
          type: ItemType.Keyword,
          name: 'keyword',
          label: 'Search',
        },
        {
          type: ItemType.Select,
          name: 'state',
          label: 'Status',
          values: ApiLogStates,
        },
        {
          name: 'createDate',
          type: ItemType.DateRange,
          label: ['From Date', 'To Date'],
        },
      ],
      fetch: (query) => {
        return this._apiLogsGet(query);
      },
    };
  }

  private _apiLogsGet(query): Observable<{ data: any[]; paging: any }> {
    return this.loadApiLogs
      ? this.loadApiLogs(query)
      : this._api.get('system/logs/api', query, { key: null })
        .pipe(
          map((response: any) => ({ data: response.apiLogs, paging: response.paging })),
        );
  }
}
