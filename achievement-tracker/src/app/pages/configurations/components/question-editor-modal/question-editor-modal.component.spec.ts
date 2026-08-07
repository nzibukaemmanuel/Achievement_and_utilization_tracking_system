import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { QuestionEditorModalComponent } from './question-editor-modal.component';
import type { Question } from '@core/types/form-template.types';

const dropdownQuestion: Question = {
  id: 'q-1',
  type: 'DROPDOWN',
  label: 'Preferred contact method',
  helpText: null,
  required: true,
  position: 0,
  config: '{"options":["Email","Slack"]}',
  isSatisfactionQuestion: false,
};

describe('QuestionEditorModalComponent', () => {
  const create = (question: Question | null = null, structuralLocked = false) => {
    const fixture = TestBed.createComponent(QuestionEditorModalComponent);
    fixture.componentRef.setInput('question', question);
    fixture.componentRef.setInput('structuralLocked', structuralLocked);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [QuestionEditorModalComponent],
      providers: [provideRouter([])],
    });
  });

  describe('add mode', () => {
    it('requires a label', () => {
      const fixture = create();
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('requires at least two options for a DROPDOWN question', () => {
      const fixture = create();
      fixture.componentInstance['type'].set('DROPDOWN');
      fixture.componentInstance['label'].set('Preferred contact method');
      fixture.componentInstance['choiceOptions'].set(['Email']);
      expect(fixture.componentInstance['canSave']()).toBe(false);
      fixture.componentInstance['choiceOptions'].set(['Email', 'Slack']);
      expect(fixture.componentInstance['canSave']()).toBe(true);
    });

    it('requires min < max for an NPS question', () => {
      const fixture = create();
      fixture.componentInstance['type'].set('NPS');
      fixture.componentInstance['label'].set('How likely?');
      fixture.componentInstance['npsMin'].set(10);
      fixture.componentInstance['npsMax'].set(0);
      expect(fixture.componentInstance['canSave']()).toBe(false);
    });

    it('flags the NPS min/max fields, not the label, when min >= max', () => {
      const fixture = create();
      fixture.componentInstance['type'].set('NPS');
      fixture.componentInstance['label'].set('How likely?');
      fixture.componentInstance['npsMin'].set(6);
      fixture.componentInstance['npsMax'].set(6);
      fixture.componentInstance['touched'].set(true);

      expect(fixture.componentInstance['labelHasError']()).toBe(false);
      expect(fixture.componentInstance['npsRangeHasError']()).toBe(true);
    });

    it('emits a QuestionInput with a JSON config on confirm', () => {
      const fixture = create();
      const emitted: unknown[] = [];
      fixture.componentInstance.saved.subscribe((v) => emitted.push(v));
      fixture.componentInstance['type'].set('DROPDOWN');
      fixture.componentInstance['label'].set('Preferred contact method');
      fixture.componentInstance['choiceOptions'].set(['Email', 'Slack']);
      fixture.componentInstance['onConfirm']();
      expect(emitted).toEqual([
        {
          type: 'DROPDOWN',
          label: 'Preferred contact method',
          helpText: undefined,
          required: true,
          config: '{"options":["Email","Slack"]}',
        },
      ]);
    });
  });

  describe('edit mode', () => {
    it('seeds fields from the existing question and config', () => {
      const fixture = create(dropdownQuestion);
      expect(fixture.componentInstance['label']()).toBe('Preferred contact method');
      expect(fixture.componentInstance['choiceOptions']()).toEqual(['Email', 'Slack']);
      expect(fixture.componentInstance['isEditMode']()).toBe(true);
    });
  });

  describe('structuralLocked', () => {
    it('ignores structural validation and omits required/config from the emitted payload', () => {
      const fixture = create(dropdownQuestion, true);
      const emitted: unknown[] = [];
      fixture.componentInstance.saved.subscribe((v) => emitted.push(v));
      fixture.componentInstance['choiceOptions'].set(['Email']);
      expect(fixture.componentInstance['canSave']()).toBe(true);
      fixture.componentInstance['onConfirm']();
      expect(emitted).toEqual([
        {
          type: 'DROPDOWN',
          label: 'Preferred contact method',
          helpText: undefined,
        },
      ]);
    });
  });
});
