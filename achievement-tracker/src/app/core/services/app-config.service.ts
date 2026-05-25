import { Injectable } from '@angular/core';
import { environment } from '@environments/environment';

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  public readonly ssoBaseUrl = environment.ssoBaseUrl;
  public readonly graphqlUrl = environment.graphqlUrl;
}
