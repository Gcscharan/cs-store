import React from 'react';
import { fireEvent, render, waitFor } from '@testing-library/react-native';
import AddAddressScreen from '../AddAddressScreen';

if (typeof global.clearImmediate !== 'function') {
  (global as any).clearImmediate = clearTimeout;
}
if (typeof global.setImmediate !== 'function') {
  (global as any).setImmediate = (callback: (...args: any[]) => void, ...args: any[]) => setTimeout(callback, 0, ...args);
}

jest.mock('react-native/Libraries/Utilities/Platform', () => {
  const platform = { OS: 'ios', select: (options: any) => options.ios || options.default };
  return { default: platform, ...platform };
});
jest.mock('react-native/Libraries/Alert/Alert', () => {
  return { alert: mockAlert, default: { alert: mockAlert } };
});

const mockRoute = { params: {} as { addressId?: string } };
const mockAddresses: any[] = [];
const mockAddAddress = jest.fn(() => ({ unwrap: async () => ({ success: true }) }));
const mockUpdateAddress = jest.fn(() => ({ unwrap: async () => ({ success: true }) }));
const mockCheckPincode = jest.fn(() => ({
  unwrap: async () => ({ deliverable: true, state: 'Telangana', cities: ['Hyderabad'] }),
}));
const mockGetCurrentPosition = jest.fn();
const mockReverseGeocode = jest.fn();
const mockAlert = jest.fn();
const mockMapCoordinate = { latitude: 17.4, longitude: 78.5 };
const mockRequestPermission = jest.fn();

jest.mock('expo-location', () => ({
  requestForegroundPermissionsAsync: (...args: any[]) => mockRequestPermission(...args),
  getCurrentPositionAsync: (...args: any[]) => mockGetCurrentPosition(...args),
  reverseGeocodeAsync: (...args: any[]) => mockReverseGeocode(...args),
  Accuracy: { Balanced: 3 },
}));

jest.mock('react-native-maps', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    __esModule: true,
    default: ({ children, onPress, ...props }: any) => React.createElement(
      View,
      {
        ...props,
        testID: 'address-map',
        onPress: () => onPress?.({ nativeEvent: { coordinate: mockMapCoordinate } }),
      },
      children,
    ),
    Marker: () => null,
    PROVIDER_GOOGLE: 'google',
  };
});

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));

jest.mock('../../../api/addressesApi', () => ({
  useAddAddressMutation: () => [mockAddAddress, { isLoading: false }],
  useUpdateAddressMutation: () => [mockUpdateAddress, { isLoading: false }],
  useLazyCheckPincodeQuery: () => [mockCheckPincode],
  useGetAddressesQuery: () => ({ data: { addresses: mockAddresses, defaultAddressId: null } }),
}));

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({ goBack: jest.fn(), navigate: jest.fn() }),
  useRoute: () => mockRoute,
}));

describe('AddAddressScreen coordinate payloads', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRoute.params = {};
    mockAddresses.splice(0);
    mockMapCoordinate.latitude = 17.4;
    mockMapCoordinate.longitude = 78.5;
    mockRequestPermission.mockResolvedValue({ status: 'granted', granted: true, canAskAgain: true });
    mockGetCurrentPosition.mockResolvedValue({
      coords: { latitude: 17.385044, longitude: 78.486671, accuracy: 20 },
      timestamp: Date.now(),
    });
    mockReverseGeocode.mockResolvedValue([{
      postalCode: '500081',
      city: 'Hyderabad',
      region: 'Telangana',
      subregion: 'Madhapur',
      street: 'Hitech City Road',
      name: 'Building 5',
      formattedAddress: 'Building 5, Hitech City Road, Madhapur, Hyderabad, Telangana 500081',
    }]);
  });

  const fillRequiredManualFields = (screen: ReturnType<typeof render>) => {
    fireEvent.changeText(screen.getByPlaceholderText('Full Name'), 'Test Customer');
    fireEvent.changeText(screen.getByPlaceholderText('10-digit mobile'), '9876543210');
    fireEvent.changeText(screen.getByPlaceholderText('House / Flat / Building'), 'Flat 3');
    fireEvent.changeText(screen.getByPlaceholderText('Area / Street / Village'), 'MG Road');
    fireEvent.changeText(screen.getByPlaceholderText('000000'), '500081');
  };

  const save = (screen: ReturnType<typeof render>) => {
    fireEvent.press(screen.getByText(/^(save address|update address)$/i).parent);
  };

  it('sends GPS coordinates as a complete canonical pair', async () => {
    const screen = render(<AddAddressScreen />);
    fireEvent.press(screen.getByText(/use current location/i));

    await waitFor(() => expect(screen.getByText(/deliverable/i)).toBeTruthy());
    fireEvent.changeText(screen.getByPlaceholderText('Full Name'), 'Test Customer');
    fireEvent.changeText(screen.getByPlaceholderText('10-digit mobile'), '9876543210');
    save(screen);

    await waitFor(() => expect(mockAddAddress).toHaveBeenCalledWith(expect.objectContaining({
      lat: 17.385044,
      lng: 78.486671,
    })));
  });

  it('omits coordinates for a manually entered address without a validated point', async () => {
    const screen = render(<AddAddressScreen />);
    fillRequiredManualFields(screen);

    await waitFor(() => expect(screen.getByText(/deliverable/i)).toBeTruthy());
    save(screen);

    await waitFor(() => expect(mockAddAddress).toHaveBeenCalledTimes(1));
    const payload = mockAddAddress.mock.calls[0][0];
    expect(payload).not.toHaveProperty('lat');
    expect(payload).not.toHaveProperty('lng');
  });

  it('preserves valid saved coordinates when editing an address', async () => {
    mockRoute.params = { addressId: 'address-1' };
    mockAddresses.push({
      _id: 'address-1',
      name: 'Test Customer',
      phone: '9876543210',
      addressLine: 'Flat 3, MG Road',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500081',
      label: 'HOME',
      isDefault: true,
      lat: 17.385044,
      lng: 78.486671,
    });
    const screen = render(<AddAddressScreen />);

    await waitFor(() => expect(screen.getByText(/deliverable/i)).toBeTruthy());
    save(screen);

    await waitFor(() => expect(mockUpdateAddress).toHaveBeenCalledWith(expect.objectContaining({
      _id: 'address-1',
      lat: 17.385044,
      lng: 78.486671,
    })));
  });

  it('shows the map and saves a manually selected map point', async () => {
    const screen = render(<AddAddressScreen />);

    fireEvent.press(screen.getByText('Choose location on map'));
    expect(screen.getByTestId('address-map')).toBeTruthy();
    fireEvent.press(screen.getByTestId('address-map'));

    await waitFor(() => expect(screen.getByText(/deliverable/i)).toBeTruthy());
    fireEvent.changeText(screen.getByPlaceholderText('Full Name'), 'Map Customer');
    fireEvent.changeText(screen.getByPlaceholderText('10-digit mobile'), '9876543210');
    save(screen);

    await waitFor(() => expect(mockAddAddress).toHaveBeenCalledWith(expect.objectContaining({
      lat: 17.4,
      lng: 78.5,
    })));
  });

  it('does not accept a map point outside India', async () => {
    mockMapCoordinate.latitude = 50;
    const screen = render(<AddAddressScreen />);

    fireEvent.press(screen.getByText('Choose location on map'));
    fireEvent.press(screen.getByTestId('address-map'));

    await waitFor(() => expect(mockAlert).toHaveBeenCalledWith(
      'Invalid Location',
      'Choose a location within India.',
    ));
    expect(mockReverseGeocode).not.toHaveBeenCalled();
  });

  it('handles denied GPS permission without fetching a location', async () => {
    mockRequestPermission.mockResolvedValueOnce({ status: 'denied', granted: false, canAskAgain: false });
    const screen = render(<AddAddressScreen />);

    fireEvent.press(screen.getByText(/use current location/i));

    await waitFor(() => expect(mockAlert).toHaveBeenCalledWith(
      'Permission Denied',
      'Please enable location permissions in settings',
    ));
    expect(mockGetCurrentPosition).not.toHaveBeenCalled();
  });
});
