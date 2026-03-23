import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ApiService {
  constructor(private readonly httpClient: HttpClient) {}

  getJson(url: string, accessToken: string): Promise<unknown> {
    return firstValueFrom(
      this.httpClient.get(url, {
        headers: new HttpHeaders({
          Authorization: `Bearer ${accessToken}`
        })
      })
    );
  }
}
