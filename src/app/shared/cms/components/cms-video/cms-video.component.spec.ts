import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ContentPagelet } from 'ish-core/models/content-pagelet/content-pagelet.model';
import { ContentPageletView, createContentPageletView } from 'ish-core/models/content-view/content-view.model';

import { CMSVideoComponent } from './cms-video.component';

describe('Cms Video Component', () => {
  let component: CMSVideoComponent;
  let fixture: ComponentFixture<CMSVideoComponent>;
  let element: HTMLElement;
  let pageletView: ContentPageletView;
  let pagelet: ContentPagelet;
  let youTubeProcessor: jest.SpyInstance;
  let vimeoProcessor: jest.SpyInstance;
  let defaultProcessor: jest.SpyInstance;

  beforeEach(() => {
    fixture = TestBed.createComponent(CMSVideoComponent);
    component = fixture.componentInstance;
    element = fixture.nativeElement;
    pagelet = {
      domain: 'domain',
      displayName: 'pagelet1',
      definitionQualifiedName: 'fq',
      id: 'id',
      configurationParameters: {
        VideoSizePreset: 'auto',
        Video: 'https://www.youtube.com/watch?v=7DbslbKsQSk',
        Autoplay: 'false',
        CSSClass: 'container',
        Mute: 'false',
      },
    };
    pageletView = createContentPageletView(pagelet);
    fixture.componentRef.setInput('pagelet', pageletView);
    youTubeProcessor = jest.spyOn(component, 'tryProcessYouTubeVideo');
    vimeoProcessor = jest.spyOn(component, 'tryProcessVimeoVideo');
    defaultProcessor = jest.spyOn(component, 'tryProcessDefaultVideo');
  });

  it('should be created', () => {
    expect(component).toBeTruthy();
    expect(element).toBeTruthy();
    expect(() => fixture.detectChanges()).not.toThrow();
  });

  it('should only call YouTube processor for YouTube URL', () => {
    fixture.detectChanges();
    expect(youTubeProcessor).toHaveBeenCalledTimes(1);
    expect(vimeoProcessor).not.toHaveBeenCalled();
    expect(defaultProcessor).not.toHaveBeenCalled();
  });

  it('should only call Vimeo processor for Vimeo URL', () => {
    pagelet.configurationParameters.Video = 'https://vimeo.com/8531948';
    fixture.componentRef.setInput('pagelet', createContentPageletView(pagelet));

    fixture.detectChanges();
    expect(youTubeProcessor).toHaveBeenCalledTimes(1);
    expect(vimeoProcessor).toHaveBeenCalledTimes(1);
    expect(defaultProcessor).not.toHaveBeenCalled();
  });

  it('should only call default processor for misc video URL', () => {
    pagelet.configurationParameters.Video = 'https://example.com/myvideo.mp4';
    fixture.componentRef.setInput('pagelet', createContentPageletView(pagelet));

    fixture.detectChanges();
    expect(youTubeProcessor).toHaveBeenCalledTimes(1);
    expect(vimeoProcessor).toHaveBeenCalledTimes(1);
    expect(defaultProcessor).toHaveBeenCalledTimes(1);
  });
});
