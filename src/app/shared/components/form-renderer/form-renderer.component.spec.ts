import { TestBed } from '@angular/core/testing';
import { FormRendererComponent } from './form-renderer.component';
import type { Question } from '@core/types/form-template.types';

const shortTextQuestion: Question = {
  id: 'q1',
  type: 'SHORT_TEXT',
  label: 'What went well?',
  helpText: null,
  required: true,
  position: 0,
  config: null,
  isSatisfactionQuestion: false,
};

const npsQuestion: Question = {
  id: 'q2',
  type: 'NPS',
  label: 'How likely are you to recommend us?',
  helpText: null,
  required: true,
  position: 1,
  config: '{"min":0,"max":10}',
  isSatisfactionQuestion: false,
};

const matrixQuestion: Question = {
  id: 'q3',
  type: 'MATRIX',
  label: 'Rate each area',
  helpText: null,
  required: true,
  position: 2,
  config: '{"rows":["Communication","Delivery"],"columns":["Poor","Good","Great"]}',
  isSatisfactionQuestion: false,
};

const satisfactionQuestion: Question = {
  id: 'q4',
  type: 'NPS',
  label: 'How satisfied are you overall?',
  helpText: null,
  required: true,
  position: 3,
  config: '{"min":0,"max":10}',
  isSatisfactionQuestion: true,
};

describe('FormRendererComponent', () => {
  const create = (questions: Question[]) => {
    const fixture = TestBed.createComponent(FormRendererComponent);
    fixture.componentRef.setInput('questions', questions);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [FormRendererComponent] });
  });

  describe('isValid', () => {
    it('is false when a required question has no answer', () => {
      const fixture = create([shortTextQuestion]);
      expect(fixture.componentInstance.isValid()).toBe(false);
    });

    it('becomes true once the required question is answered', () => {
      const fixture = create([shortTextQuestion]);
      fixture.componentInstance['setValue'](shortTextQuestion, 'Great teamwork');
      expect(fixture.componentInstance.isValid()).toBe(true);
    });

    it('requires every matrix row to be answered', () => {
      const fixture = create([matrixQuestion]);
      fixture.componentInstance['setValue'](matrixQuestion, 'Good', 'Communication');
      expect(fixture.componentInstance.isValid()).toBe(false);
      fixture.componentInstance['setValue'](matrixQuestion, 'Great', 'Delivery');
      expect(fixture.componentInstance.isValid()).toBe(true);
    });
  });

  describe('satisfaction question note', () => {
    it('shows the clarifying note next to the fixed satisfaction question', () => {
      const fixture = create([satisfactionQuestion]);
      const content = fixture.nativeElement.textContent;
      expect(content).toContain('overall satisfaction rating for the team');
    });

    it('does not show the note for a regular question', () => {
      const fixture = create([shortTextQuestion]);
      const content = fixture.nativeElement.textContent;
      expect(content).not.toContain('overall satisfaction rating for the team');
    });
  });

  describe('answers', () => {
    it('builds one AnswerInput per non-matrix question with a null rowKey', () => {
      const fixture = create([shortTextQuestion, npsQuestion]);
      fixture.componentInstance['setValue'](shortTextQuestion, 'Great teamwork');
      fixture.componentInstance['setValue'](npsQuestion, '9');
      expect(fixture.componentInstance.answers()).toEqual(
        expect.arrayContaining([
          { questionId: 'q1', rowKey: null, value: 'Great teamwork' },
          { questionId: 'q2', rowKey: null, value: '9' },
        ]),
      );
    });

    it('builds one AnswerInput per matrix row, keyed by rowKey', () => {
      const fixture = create([matrixQuestion]);
      fixture.componentInstance['setValue'](matrixQuestion, 'Good', 'Communication');
      fixture.componentInstance['setValue'](matrixQuestion, 'Great', 'Delivery');
      expect(fixture.componentInstance.answers()).toEqual(
        expect.arrayContaining([
          { questionId: 'q3', rowKey: 'Communication', value: 'Good' },
          { questionId: 'q3', rowKey: 'Delivery', value: 'Great' },
        ]),
      );
    });

    it('omits unanswered questions', () => {
      const fixture = create([shortTextQuestion]);
      expect(fixture.componentInstance.answers()).toEqual([]);
    });
  });

  describe('markAllTouched()', () => {
    it('surfaces validation errors for every question without requiring individual interaction', () => {
      const fixture = create([shortTextQuestion]);
      expect(fixture.componentInstance['showError'](shortTextQuestion)).toBe(false);
      fixture.componentInstance.markAllTouched();
      expect(fixture.componentInstance['showError'](shortTextQuestion)).toBe(true);
    });
  });

  describe('preview mode', () => {
    it('disables interaction', () => {
      const fixture = TestBed.createComponent(FormRendererComponent);
      fixture.componentRef.setInput('questions', [shortTextQuestion]);
      fixture.componentRef.setInput('mode', 'preview');
      fixture.detectChanges();
      expect(fixture.componentInstance['disabled']()).toBe(true);
    });
  });

  describe('review mode', () => {
    it('disables interaction', () => {
      const fixture = TestBed.createComponent(FormRendererComponent);
      fixture.componentRef.setInput('questions', [shortTextQuestion]);
      fixture.componentRef.setInput('mode', 'review');
      fixture.detectChanges();
      expect(fixture.componentInstance['disabled']()).toBe(true);
    });

    it('pre-populates values from initialAnswers', () => {
      const fixture = TestBed.createComponent(FormRendererComponent);
      fixture.componentRef.setInput('questions', [shortTextQuestion, npsQuestion]);
      fixture.componentRef.setInput('mode', 'review');
      fixture.componentRef.setInput('initialAnswers', [
        { questionId: 'q1', rowKey: null, value: 'Great teamwork' },
        { questionId: 'q2', rowKey: null, value: '9' },
      ]);
      fixture.detectChanges();
      expect(fixture.componentInstance['valueFor'](shortTextQuestion)).toBe('Great teamwork');
      expect(fixture.componentInstance['valueFor'](npsQuestion)).toBe('9');
    });

    it('pre-populates matrix rows keyed by rowKey', () => {
      const fixture = TestBed.createComponent(FormRendererComponent);
      fixture.componentRef.setInput('questions', [matrixQuestion]);
      fixture.componentRef.setInput('mode', 'review');
      fixture.componentRef.setInput('initialAnswers', [
        { questionId: 'q3', rowKey: 'Communication', value: 'Good' },
        { questionId: 'q3', rowKey: 'Delivery', value: 'Great' },
      ]);
      fixture.detectChanges();
      expect(fixture.componentInstance['valueFor'](matrixQuestion, 'Communication')).toBe('Good');
      expect(fixture.componentInstance['valueFor'](matrixQuestion, 'Delivery')).toBe('Great');
    });
  });
});
