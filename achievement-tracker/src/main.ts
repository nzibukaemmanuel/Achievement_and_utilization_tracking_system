import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/config/bootstrap/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => {
  throw err;
});
