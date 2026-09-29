import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnInit, Output, ViewChild, inject } from '@angular/core';

import { MatDialog } from '@angular/material/dialog';

import { FsApi } from '@firestitch/api';
import { index } from '@firestitch/common';
import { ItemType } from '@firestitch/filter';
import { FsListAction, FsListComponent, FsListConfig, FsListModule, PaginationStrategy } from '@firestitch/list';

import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

import { LogTypes } from '../../../../consts';

import { FsBadgeModule } from '@firestitch/badge';
import { FsDateModule } from '@firestitch/date';
import { ServerLogComponent } from './components';


@Component({
    selector: 'fs-system-server-logs',
    templateUrl: './server-logs.component.html',
    styleUrls: ['./server-logs.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
    imports: [
        FsListModule,
        FsBadgeModule,
        FsDateModule,
    ],
})
export class ServerLogsComponent implements OnInit {
  private _dialog = inject(MatDialog);
  private _api = inject(FsApi);


  @ViewChild(FsListComponent) 
  public list: FsListComponent;

  /**
   * Optional override. Left unset, the component reads the framework's own
   * system/logs/server endpoint.
   */
  @Input() public loadLogs: (data: any) => Observable<{ data: any[], paging: any }>;

  @Output() public acknowledgedAll: EventEmitter<void> = new EventEmitter();

  public config: FsListConfig = null;
  public actions: FsListAction[] = [];
  public LogTypes = index(LogTypes, 'value', 'name');

  public ngOnInit() {
    this._configList();
  }

  public toggleAcknowledged(log) {
    const acknowledge = log.acknowledged ? 'unacknowledge' : 'acknowledge';
    this._api
      .put(`system/logs/server/${log.id}/${acknowledge}`)
      .subscribe((response) => {
        this.list
          .updateData(response.log,
            (item: any) => {
              return item.id === log.id;
            });
      });
  }

  public open(log) {
    this._dialog
      .open(ServerLogComponent, {
        data: { log: log },
        width: '85%',
      });
  }

  private _configList() {
    this.config = {
      actions: [
        ...this.actions,
        {
          primary: false,
          label: 'Acknowledge all',
          click: () =>  {
            this._api
              .put('system/logs/server/acknowledge')
              .subscribe(() => {
                this.list.reload();
                this.acknowledgedAll.emit();
              });
          },
        },
      ],
      paging:  {
        strategy: PaginationStrategy.Many,
      },
      filters: [
        {
          type: ItemType.Keyword,
          name: 'keyword',
          label: 'Search',
        },
        {
          type: ItemType.DateRange,
          name: 'createDate',
          label: ['From Date', 'To Date'],
        },
        {
          type: ItemType.Select,
          name: 'types',
          label: 'Type',
          multiple: true,
          values: LogTypes,
        },
        {
          type: ItemType.Select,
          name: 'acknowledged',
          label: 'Acknowledged',
          values: [
            { name: 'Acknowledged', value: '1' },
            { name: 'Unacknowledged', value: '0' },
          ],
        },
      ],
      fetch: (query) => {
        return this._logsGet(query);
      },
    };
  }

  private _logsGet(query): Observable<{ data: any[], paging: any }> {
    return this.loadLogs
      ? this.loadLogs(query)
      : this._api.get('system/logs/server', query, { key: null })
        .pipe(
          map((response: any) => ({ data: response.logs, paging: response.paging })),
        );
  }
}
