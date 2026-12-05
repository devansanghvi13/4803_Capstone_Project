import { dateKey } from '../calendar/holidays';
import { getNearbyEvents, type NearbyEvent } from '../calendar/eventsAPI';
import { saveStoreProfile } from '../settings/storeProfile';
import { getStoreDetails } from './storeDataAPI';
import { getWeather, type WeatherForecast } from './weatherAPI';

export type HomeData = {
  weather?: WeatherForecast;
  nearbyEvents: NearbyEvent[];
  nearbyError: boolean;
};

export function createHomeDataLoader() {
  let controller: AbortController | undefined;
  let storeRequest: ReturnType<typeof getStoreDetails> | undefined;
  let weatherRequest: ReturnType<typeof getWeather> | undefined;
  let eventsRequest: Promise<{ nearbyEvents: NearbyEvent[]; nearbyError: boolean }> | undefined;
  let loadedDay: string | undefined;
  let loadedData: HomeData | undefined;

  async function load(todayKey = dateKey(new Date())) {
    if (loadedDay && loadedDay !== todayKey) {
      weatherRequest = undefined;
      eventsRequest = undefined;
      loadedData = undefined;
    }
    if (loadedData) return loadedData;
    loadedDay = todayKey;
    controller ??= new AbortController();
    const { signal } = controller;

    // Keep the in-flight promises as well as successful results.
    storeRequest ??= getStoreDetails(signal)
      .then((store) => {
        signal.throwIfAborted();
        saveStoreProfile(store);
        return store;
      })
      .catch((error) => {
        if (!signal.aborted) storeRequest = undefined;
        throw error;
      });

    const { store_lat: latitude, store_lon: longitude } = await storeRequest;
    signal.throwIfAborted();
    if (!latitude || !longitude) {
      loadedData = { nearbyEvents: [], nearbyError: false };
      return loadedData;
    }

    weatherRequest ??= getWeather(latitude, longitude, signal).catch((error) => {
      if (!signal.aborted) weatherRequest = undefined;
      throw error;
    });
    eventsRequest ??= getNearbyEvents(latitude, longitude, todayKey, signal)
      .then((nearbyEvents) => ({ nearbyEvents, nearbyError: false }))
      .catch((error) => {
        if (signal.aborted) throw error;
        eventsRequest = undefined;
        return { nearbyEvents: [] as NearbyEvent[], nearbyError: true };
      });

    const [weather, events] = await Promise.all([weatherRequest, eventsRequest]);
    signal.throwIfAborted();
    loadedData = { weather, ...events };
    return loadedData;
  }

  function cancel() {
    controller?.abort();
    controller = undefined;
    storeRequest = undefined;
    weatherRequest = undefined;
    eventsRequest = undefined;
    loadedDay = undefined;
    loadedData = undefined;
  }

  return { load, cancel, getLoadedData: () => loadedData };
}
