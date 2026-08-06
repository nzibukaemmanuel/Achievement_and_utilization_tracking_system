import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import type { CdkDragDrop } from '@angular/cdk/drag-drop';
import { QuestionsListComponent } from './questions-list.component';
import type { Question } from '@core/types/form-template.types';

const makeQuestion = (overrides: Partial<Question> = {}): Question => ({
  id: 'q-1',
  type: 'SHORT_TEXT',
  label: 'How was your experience?',
  helpText: null,
  required: false,
  position: 1,
  config: null,
  isSatisfactionQuestion: false,
  ...overrides,
});

describe('QuestionsListComponent', () => {
  const create = (questions: Question[], locked = false) => {
    const fixture = TestBed.createComponent(QuestionsListComponent);
    fixture.componentRef.setInput('questions', questions);
    fixture.componentRef.setInput('locked', locked);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [QuestionsListComponent],
      providers: [provideRouter([])],
    });
  });

  afterEach(() => vi.clearAllMocks());

  it('renders the empty state when there are no questions', () => {
    const fixture = create([]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain("No questions yet — use 'Add Question' to add one.");
  });

  it('renders a question label, help text, and type badge', () => {
    const fixture = create([
      makeQuestion({ label: 'Rate the project', helpText: 'Be honest', type: 'LONG_TEXT' }),
    ]);
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Rate the project');
    expect(text).toContain('Be honest');
    expect(text).toContain('Long Text');
  });

  it('hides the delete button when locked', () => {
    const fixture = create([makeQuestion()], true);
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '[aria-label^="Delete"]',
    );
    expect(buttons.length).toBe(0);
  });

  it('shows the delete button when not locked', () => {
    const fixture = create([makeQuestion()], false);
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '[aria-label^="Delete"]',
    );
    expect(buttons.length).toBe(1);
  });

  it('emits editRequest with the question id', () => {
    const fixture = create([makeQuestion({ id: 'q-9' })]);
    let emitted: string | undefined;
    fixture.componentInstance.editRequest.subscribe((id) => (emitted = id));

    const editBtn = (fixture.nativeElement as HTMLElement).querySelector(
      '[aria-label^="Edit"] button',
    ) as HTMLElement;
    editBtn.click();

    expect(emitted).toBe('q-9');
  });

  it('emits deleteRequest with the question id', () => {
    const fixture = create([makeQuestion({ id: 'q-9' })]);
    let emitted: string | undefined;
    fixture.componentInstance.deleteRequest.subscribe((id) => (emitted = id));

    const deleteBtn = (fixture.nativeElement as HTMLElement).querySelector(
      '[aria-label^="Delete"] button',
    ) as HTMLElement;
    deleteBtn.click();

    expect(emitted).toBe('q-9');
  });

  it('never renders a drag handle for the satisfaction question', () => {
    const fixture = create([
      makeQuestion({ id: 'q-1' }),
      makeQuestion({ id: 'q-nps', isSatisfactionQuestion: true, type: 'NPS' }),
    ]);
    const handles = (fixture.nativeElement as HTMLElement).querySelectorAll('[cdkDragHandle]');
    expect(handles.length).toBe(1);
  });

  it('reordered emits the new question order with the satisfaction question kept last', () => {
    const fixture = create([
      makeQuestion({ id: 'q-1', position: 1 }),
      makeQuestion({ id: 'q-2', position: 2 }),
      makeQuestion({ id: 'q-nps', isSatisfactionQuestion: true, position: 3 }),
    ]);
    let emitted: string[] | undefined;
    fixture.componentInstance.reordered.subscribe((ids) => (emitted = ids));

    const dropEvent = { previousIndex: 0, currentIndex: 1 } as CdkDragDrop<Question[]>;
    (
      fixture.componentInstance as unknown as { onDrop: (e: CdkDragDrop<Question[]>) => void }
    ).onDrop(dropEvent);

    expect(emitted).toEqual(['q-2', 'q-1', 'q-nps']);
  });
});
