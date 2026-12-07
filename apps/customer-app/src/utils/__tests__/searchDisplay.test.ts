import { resolveSearchDisplayProducts } from '../searchResponse';

describe('resolveSearchDisplayProducts', () => {
  const apple = { _id: '1', name: 'Apple' };
  const applesauce = { _id: '2', name: 'Apple Sauce' };
  const catalogProducts = [applesauce, apple];

  it('uses a temporary local preview only before the debounced request starts', () => {
    expect(resolveSearchDisplayProducts({
      query: 'apple',
      debouncedQuery: '',
      catalogProducts,
      isFetching: false,
      isLoading: false,
      hasError: false,
    })).toEqual([applesauce, apple]);
  });

  it('does not show results from a previous query or page while the current request loads', () => {
    expect(resolveSearchDisplayProducts({
      query: 'apple',
      debouncedQuery: 'apple',
      catalogProducts,
      isFetching: true,
      isLoading: true,
      hasError: false,
    })).toEqual([]);
  });

  it('preserves an authoritative empty server result instead of bypassing filters locally', () => {
    expect(resolveSearchDisplayProducts({
      query: 'apple',
      debouncedQuery: 'apple',
      currentResults: { products: [] },
      catalogProducts,
      isFetching: false,
      isLoading: false,
      hasError: false,
    })).toEqual([]);
  });

  it('does not replace a failed server search with unfiltered local matches', () => {
    expect(resolveSearchDisplayProducts({
      query: 'apple',
      debouncedQuery: 'apple',
      catalogProducts,
      isFetching: false,
      isLoading: false,
      hasError: true,
    })).toEqual([]);
  });
});
