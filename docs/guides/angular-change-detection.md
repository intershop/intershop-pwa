<!--
kb_guide
kb_pwa
kb_everyone
kb_sync_latest_only
-->

# Angular Change Detection

- [Zones](#zones)
- [Zone Stability](#zone-stability)
- [Using Zone Stability](#using-zone-stability)
  - [SSR](#ssr)
  - [Pitfall: The Zone Must Become Stable](#pitfall-the-zone-must-become-stable)

Change detection is one of the core concepts of Angular.
Component templates contain data bindings that embed data from the component class into the view.
The change detection cycle keeps view and data in sync.
To do so, Angular re-evaluates all data expressions from the templates every time the CD runs.
If the newly returned value differs from the current value, the corresponding DOM element will be updated in the view.
In this way, the template stays synchronized with the underlying data.

## Zones

Change detection needs to be triggered whenever a potential change happens.
Data changes are most likely invoked by async events (timeout/interval or XHR) or user events (click, input, …).
Running CD whenever such an event occurs is – in most cases – enough for establishing a solid view update mechanism.

To access those events, Angular uses the concept of zones.
In short, a zone is an asynchronous execution context that keeps track of all events happening and reports their status to our program.
See also: [Using Zones in Angular for better performance](https://blog.thoughtram.io/angular/2017/02/21/using-zones-in-angular-for-better-performance.html)

Zones wrap asynchronous browser APIs and notify a consumer when an asynchronous task has started or ended.
Angular takes advantage of these APIs to get notified when any asynchronous task is done.
This includes things like XHR calls, `setTimeout()`, and basically all user events like `click`, `submit`, `mousedown`, etc.

When async events happen in the application, the zone informs Angular, which then triggers change detection.

> [!NOTE]
> As of Angular 21, applications bootstrap without Zone.js (zoneless) by default.
> The Intershop PWA explicitly enables zone-based change detection with `provideZoneChangeDetection()` in the [`ZoneChangeDetectionModule`](../../src/app/core/zone-change-detection.module.ts), so the concepts described in this guide still apply.

## Zone Stability

The zone tracks all ongoing async events and also knows whether there are pending tasks in the queue.
If so (e.g., a running timer or XHR), it is likely that some change will happen in the near future.
This makes the zone **unstable**.
Once all async tasks have been finished, the zone enters the **stable** status.

- The zone will never become stable with an endless interval running in the application.

- A **zone is stable** when all pending async tasks have been finished.

The stability of the Angular zone can be used to make decisions in the code. `ApplicationRef.isStable` exposes an Observable stream which gives information about whether the zone is stable or not.

```typescript
import { ApplicationRef, ChangeDetectionStrategy, Component } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  // ...
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MyComponent {
  constructor(private appRef: ApplicationRef) {
    appRef.isStable.pipe(takeUntilDestroyed()).subscribe(stable => {
      if (stable) {
        // the zone is stable, e.g., notify an external tool that rendering has finished
      }
    });
  }
}
```

## Using Zone Stability

Getting to know whether a zone is stable or not is crucial when programmatically accessing the application from the "outside".
Having a stable zone means that Angular has finished rendering and that we do not expect any async tasks to finish in the near future.
The Intershop PWA effectively uses this concept for communication with the CMS Design View.
Also, Angular waits for stability in server-side rendering (SSR).

### SSR

`@angular/platform-server` uses zone stability information internally.
The page will be rendered as soon as the zone is stable.
This is necessary because data from HTTP requests must be resolved to render meaningful content.

### Pitfall: The Zone Must Become Stable

For both these aspects – Design View and SSR – it is essential to get a stable zone at some point.
If not, these aspects will not work properly, e.g.,
SSR will never return the rendered HTML and the Design View will never render the component tree view.

> [!NOTE]
> Avoid long-running timers and intervals. If this is unavoidable, make sure the async tasks do not start before the zone has become stable once.

If you have any intervals in the application, wait for zone stability first before starting them.
