import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { TemplatePreviewModalComponent } from './template-preview-modal.component';
import type { Question } from '@core/types/form-template.types';

const questions: Question[] = [
  {
    id: 'q-1',
    type: 'SHORT_TEXT',
    label: 'What went well?',
    helpText: null,
    required: true,
    position: 0,
    config: null,
    isSatisfactionQuestion: false,
  },
];

describe('TemplatePreviewModalComponent', () => {
  const create = (loading = false) => {
    const fixture = TestBed.createComponent(TemplatePreviewModalComponent);
    fixture.componentRef.setInput('title', 'End of PI Survey');
    fixture.componentRef.setInput('questions', questions);
    fixture.componentRef.setInput('loading', loading);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TemplatePreviewModalComponent],
      providers: [provideRouter([])],
    });
  });

  it('emits closed when onClose is called', () => {
    const fixture = create();
    const emitted: void[] = [];
    fixture.componentInstance.closed.subscribe(() => emitted.push(undefined));
    fixture.componentInstance['onClose']();
    expect(emitted).toHaveLength(1);
  });

  it('renders the given title', () => {
    const fixture = create();
    const heading = fixture.nativeElement.querySelector('#template-preview-title');
    expect(heading.textContent).toContain('End of PI Survey');
  });

  it('stays unmounted while loading, to avoid resizing once data arrives', () => {
    const fixture = create(true);
    expect(fixture.nativeElement.querySelector('dialog')).toBeFalsy();
    expect(fixture.nativeElement.querySelector('auts-form-renderer')).toBeFalsy();
  });

  it('renders the form renderer once loaded', () => {
    const fixture = create(false);
    expect(fixture.nativeElement.querySelector('auts-form-renderer')).toBeTruthy();
  });
});
