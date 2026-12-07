import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import WishlistScreen from '../WishlistScreen';
import { isWishlistItemAvailable, normalizeWishlistResponse } from '../../../utils/wishlist';

const mockAddToCart = jest.fn();
const mockRemove = jest.fn();
const mockDispatch = jest.fn();
const mockGetWishlist = jest.fn();
const mockProduct = {
  _id: 'p1', name: 'Tea', price: 25, image: 'https://example.test/tea.jpg',
  stock: 10, reservedStock: 2, availableStock: 8, isAvailable: true,
};

jest.mock('react-redux', () => ({ useDispatch: () => mockDispatch }));
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }));
jest.mock('../../../components/ScreenHeader', () => ({ ScreenHeader: () => null }));
jest.mock('../../../components/SmartImage', () => ({ SmartImage: () => null }));
jest.mock('../../../api/wishlistApi', () => ({
  useGetWishlistQuery: () => mockGetWishlist(),
  useRemoveFromWishlistMutation: () => [mockRemove, { isLoading: false }],
}));
jest.mock('../../../api/cartApi', () => ({ useAddToCartMutation: () => [mockAddToCart, { isLoading: false }] }));

describe('mobile wishlist', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetWishlist.mockReturnValue({ data: { count: 1, items: [{ productId: 'p1', product: mockProduct, isAvailable: true }] }, isLoading: false, isFetching: false, isError: false, refetch: jest.fn() });
    mockAddToCart.mockReturnValue({ unwrap: () => Promise.resolve({}) });
    mockRemove.mockReturnValue({ unwrap: () => Promise.resolve({ removed: true }) });
  });

  it('normalizes the backend envelope and preserves current hydrated availability', () => {
    expect(normalizeWishlistResponse({
      success: true,
      data: { count: 1, items: [{ productId: 'p1', product: mockProduct, isAvailable: true }] },
    })).toEqual({ count: 1, items: [{ productId: 'p1', product: mockProduct, isAvailable: true }] });
    expect(isWishlistItemAvailable({ productId: 'p1', product: mockProduct, isAvailable: true })).toBe(true);
    expect(isWishlistItemAvailable({ productId: 'p1', product: { ...mockProduct, isAvailable: false }, isAvailable: false })).toBe(false);
  });

  it('adds an available current product to cart without removing wishlist membership', async () => {
    const screen = render(<WishlistScreen navigation={{ navigate: jest.fn() }} />);
    fireEvent.press(screen.getByLabelText('Add Tea to cart'));

    await waitFor(() => expect(mockAddToCart).toHaveBeenCalledWith({ productId: 'p1', quantity: 1 }));
    expect(mockRemove).not.toHaveBeenCalled();
    expect(screen.getByText('Tea')).toBeTruthy();
  });

  it('shows unavailable state and disables add-to-cart for unavailable hydrated products', () => {
    mockGetWishlist.mockReturnValue({
      data: { count: 1, items: [{ productId: 'p1', product: { ...mockProduct, isAvailable: false }, isAvailable: false }] },
      isLoading: false, isFetching: false, isError: false, refetch: jest.fn(),
    });
    const screen = render(<WishlistScreen navigation={{ navigate: jest.fn() }} />);
    expect(screen.getByText('Currently unavailable')).toBeTruthy();
    expect(screen.getByLabelText('Add Tea to cart').props.accessibilityState.disabled).toBe(true);
  });
});
