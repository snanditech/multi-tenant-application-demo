import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  AccountInfo,
  AuthenticationResult,
  InteractionRequiredAuthError,
  PublicClientApplication
} from '@azure/msal-browser';
import { ApiService } from './api.service';
import { apiConfig, msalConfig } from './auth-config';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.css'
})
export class AppComponent implements OnInit {
  private readonly pca = new PublicClientApplication(msalConfig);

  account: AccountInfo | null = null;
  response: unknown = null;
  error = '';

  constructor(private readonly apiService: ApiService) {}

  async ngOnInit(): Promise<void> {
    await this.pca.initialize();

    const accounts = this.pca.getAllAccounts();
    if (accounts.length > 0) {
      this.account = accounts[0];
      this.pca.setActiveAccount(this.account);
    }
  }

  async login(): Promise<void> {
    this.error = '';

    const result = await this.pca.loginPopup({ scopes: ['openid', 'profile', 'offline_access'] });
    this.account = result.account;
    if (this.account) {
      this.pca.setActiveAccount(this.account);
    }
  }

  async callApp2Records(): Promise<void> {
    await this.callApi(apiConfig.app2RecordsUrl, apiConfig.app2Scopes);
  }

  async callApp2ProxyToApp3(): Promise<void> {
    await this.callApi(apiConfig.app2ProxyUrl, apiConfig.app2Scopes);
  }

  async callApp4Records(): Promise<void> {
    await this.callApi(apiConfig.app4RecordsUrl, apiConfig.app4Scopes);
  }

  private async callApi(url: string, scopes: string[]): Promise<void> {
    this.error = '';

    try {
      const token = await this.acquireToken(scopes);
      this.response = await this.apiService.getJson(url, token.accessToken);
    } catch (error: unknown) {
      this.response = null;
      this.error = error instanceof Error ? error.message : 'Request failed.';
    }
  }

  private async acquireToken(scopes: string[]): Promise<AuthenticationResult> {
    const account = this.account ?? this.pca.getActiveAccount();
    if (!account) {
      throw new Error('Sign in first.');
    }

    try {
      return await this.pca.acquireTokenSilent({ account, scopes });
    } catch (error: unknown) {
      if (error instanceof InteractionRequiredAuthError) {
        return this.pca.acquireTokenPopup({ scopes });
      }

      throw error;
    }
  }
}
