import { Injectable, inject } from '@angular/core';

import { FsApi, RequestConfig } from '@firestitch/api';

import { Observable } from 'rxjs';


@Injectable({
  providedIn: 'root',
})
export class SettingData {
  private _api = inject(FsApi);


  public gets(data: any = {}, config: RequestConfig = {}): Observable<any> {
    return this._api.get('system/settings', data, { key: 'settings', ...config });
  }

  public bulk(data: any = {}, config: RequestConfig = {}): Observable<any> {
    return this._api.post('system/settings/bulk', data, { key: 'settings', ...config });
  }

  public fileUpload(settingId: number | string, data: any = {}, config: RequestConfig = {}): Observable<any> {
    return this._api.post(`system/settings/${settingId}/files`, data, { key: 'setting', ...config });
  }

  public fileDelete(settingId: number | string, data: any = {}, config: RequestConfig = {}): Observable<any> {
    return this._api.delete(`system/settings/${settingId}/files`, data, { key: 'setting', ...config });
  }
}
