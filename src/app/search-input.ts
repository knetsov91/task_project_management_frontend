import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounce, distinctUntilChanged, map, of, Subject, timer } from 'rxjs';

export function createSearchInput(onSearch: (term: string) => void) {
  const input = new Subject<string>();
  input.pipe(
    map((value) => value.trim()),
    debounce((term) => term ? timer(300) : of(0)),
    distinctUntilChanged(),
    takeUntilDestroyed(),
  ).subscribe(onSearch);

  return (value: string) => input.next(value);
}
